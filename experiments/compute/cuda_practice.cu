#include <cuda_runtime.h>
#include <cub/device/device_scan.cuh>

#include <cstdlib>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

#define CUDA_CHECK(call)                                                       \
    do {                                                                       \
        const cudaError_t status = (call);                                     \
        if (status != cudaSuccess) {                                           \
            std::cerr << __FILE__ << ':' << __LINE__ << " "                      \
                      << #call << " " << cudaGetErrorString(status) << '\n';    \
            std::exit(EXIT_FAILURE);                                            \
        }                                                                      \
    } while (false)

constexpr int TILE = 32;
constexpr int ROWS_PER_BLOCK = 8;
constexpr int WARP = 32;
constexpr int REDUCE_THREADS = 128;
constexpr int POINTWISE_THREADS = 256;

void require(bool matches, const char* message) {
    if (!matches) {
        std::cerr << message << '\n';
        std::exit(EXIT_FAILURE);
    }
}

int ceil_div(int n, int width) {
    return (n + width - 1) / width;
}

__global__ void transpose_naive(const float* input, float* output, int rows, int cols) {
    const int col = blockIdx.x * TILE + threadIdx.x;
    const int first_row = blockIdx.y * TILE + threadIdx.y;
    for (int dy = 0; dy < TILE; dy += ROWS_PER_BLOCK) {
        const int row = first_row + dy;
        if (row < rows && col < cols) {
            output[col * rows + row] = input[row * cols + col];
        }
    }
}

template <int STRIDE>
__global__ void transpose_tiled(const float* input, float* output, int rows, int cols) {
    __shared__ float tile[TILE][STRIDE];
    const int in_col = blockIdx.x * TILE + threadIdx.x;
    const int in_first_row = blockIdx.y * TILE + threadIdx.y;
    for (int dy = 0; dy < TILE; dy += ROWS_PER_BLOCK) {
        const int row = in_first_row + dy;
        if (row < rows && in_col < cols) {
            tile[threadIdx.y + dy][threadIdx.x] = input[row * cols + in_col];
        }
    }
    __syncthreads();

    const int out_col = blockIdx.y * TILE + threadIdx.x;
    const int out_first_row = blockIdx.x * TILE + threadIdx.y;
    for (int dy = 0; dy < TILE; dy += ROWS_PER_BLOCK) {
        const int row = out_first_row + dy;
        if (row < cols && out_col < rows) {
            output[row * rows + out_col] = tile[threadIdx.x][threadIdx.y + dy];
        }
    }
}

__device__ int warp_sum(int value) {
    for (int delta = WARP / 2; delta > 0; delta /= 2) {
        value += __shfl_down_sync(0xffffffffu, value, delta);
    }
    return value;
}

__global__ void reduce_blocks(const int* input, int n, int* partial) {
    __shared__ int warp_totals[REDUCE_THREADS / WARP];
    const int lane = threadIdx.x % WARP;
    const int warp = threadIdx.x / WARP;
    int total = 0;
    for (int i = blockIdx.x * blockDim.x + threadIdx.x;
         i < n; i += gridDim.x * blockDim.x) {
        total += input[i];
    }
    total = warp_sum(total);
    if (lane == 0) {
        warp_totals[warp] = total;
    }
    __syncthreads();

    if (warp == 0) {
        const int value = lane < REDUCE_THREADS / WARP ? warp_totals[lane] : 0;
        const int block_sum = warp_sum(value);
        if (lane == 0) {
            partial[blockIdx.x] = block_sum;
        }
    }
}

__global__ void fill_indices(int* output, int n) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        output[i] = i + 1;
    }
}

__global__ void affine_pass(const float* input, float* tmp, int n, float scale, float bias) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        tmp[i] = input[i] * scale + bias;
    }
}

__global__ void relu_pass(const float* tmp, float* output, int n) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        output[i] = fmaxf(tmp[i], 0.0f);
    }
}

__global__ void fused_affine_relu(const float* input, float* output, int n,
                                  float scale, float bias) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        output[i] = fmaxf(input[i] * scale + bias, 0.0f);
    }
}

template <typename Launch>
float average_ms(Launch launch, int repeats) {
    for (int i = 0; i < 5; ++i) {
        launch();
    }
    CUDA_CHECK(cudaGetLastError());
    cudaEvent_t start, stop;
    CUDA_CHECK(cudaEventCreate(&start));
    CUDA_CHECK(cudaEventCreate(&stop));
    CUDA_CHECK(cudaEventRecord(start));
    for (int i = 0; i < repeats; ++i) {
        launch();
    }
    CUDA_CHECK(cudaGetLastError());
    CUDA_CHECK(cudaEventRecord(stop));
    CUDA_CHECK(cudaEventSynchronize(stop));
    float elapsed_ms;
    CUDA_CHECK(cudaEventElapsedTime(&elapsed_ms, start, stop));
    CUDA_CHECK(cudaEventDestroy(start));
    CUDA_CHECK(cudaEventDestroy(stop));
    return elapsed_ms / repeats;
}

void run_transpose() {
    // Neither extent is divisible by TILE.
    constexpr int rows = 257;
    constexpr int cols = 1003;
    const size_t bytes = rows * cols * sizeof(float);
    const dim3 block(TILE, ROWS_PER_BLOCK);
    const dim3 grid(ceil_div(cols, TILE), ceil_div(rows, TILE));
    std::vector<float> input(rows * cols), actual(rows * cols), expected(rows * cols);
    std::iota(input.begin(), input.end(), 0.0f);
    for (int row = 0; row < rows; ++row) {
        for (int col = 0; col < cols; ++col) {
            expected[col * rows + row] = input[row * cols + col];
        }
    }

    float *device_in, *device_out;
    CUDA_CHECK(cudaMalloc(&device_in, bytes));
    CUDA_CHECK(cudaMalloc(&device_out, bytes));
    CUDA_CHECK(cudaMemcpy(device_in, input.data(), bytes, cudaMemcpyHostToDevice));
    const auto measure = [&](const char* name, auto launch) {
        // The input reference is nonnegative. Fill unwritten locations with a distinct NaN.
        CUDA_CHECK(cudaMemset(device_out, 0xff, bytes));
        const float ms = average_ms(launch, 30);
        CUDA_CHECK(cudaMemcpy(actual.data(), device_out, bytes, cudaMemcpyDeviceToHost));
        require(actual == expected, "transpose mismatch");
        std::cout << "transpose " << name << " " << ms << " ms\n";
    };
    measure("naive", [&] { transpose_naive<<<grid, block>>>(device_in, device_out, rows, cols); });
    measure("tile32", [&] { transpose_tiled<32><<<grid, block>>>(device_in, device_out, rows, cols); });
    measure("tile33", [&] { transpose_tiled<33><<<grid, block>>>(device_in, device_out, rows, cols); });
    CUDA_CHECK(cudaFree(device_out));
    CUDA_CHECK(cudaFree(device_in));
}

void run_reduce() {
    constexpr int n = 100003;
    constexpr int blocks = 128;
    std::vector<int> input(n), partial(blocks), scanned(n);
    for (int i = 0; i < n; ++i) {
        input[i] = i % 5 + 1;
    }
    int *device_in, *device_partial, *device_scan;
    CUDA_CHECK(cudaMalloc(&device_in, n * sizeof(int)));
    CUDA_CHECK(cudaMalloc(&device_partial, blocks * sizeof(int)));
    CUDA_CHECK(cudaMalloc(&device_scan, n * sizeof(int)));
    CUDA_CHECK(cudaMemcpy(device_in, input.data(), n * sizeof(int), cudaMemcpyHostToDevice));

    reduce_blocks<<<blocks, REDUCE_THREADS>>>(device_in, n, device_partial);
    CUDA_CHECK(cudaGetLastError());
    CUDA_CHECK(cudaMemcpy(partial.data(), device_partial,
                          blocks * sizeof(int), cudaMemcpyDeviceToHost));
    const int total = std::accumulate(partial.begin(), partial.end(), 0);
    require(total == 300006, "reduce mismatch");

    // CUB queries the scratch size before the operation is enqueued.
    void* scratch = nullptr;
    size_t scratch_bytes = 0;
    CUDA_CHECK(cub::DeviceScan::ExclusiveSum(scratch, scratch_bytes, device_in, device_scan, n));
    CUDA_CHECK(cudaMalloc(&scratch, scratch_bytes));
    CUDA_CHECK(cub::DeviceScan::ExclusiveSum(scratch, scratch_bytes, device_in, device_scan, n));
    CUDA_CHECK(cudaMemcpy(scanned.data(), device_scan, n * sizeof(int), cudaMemcpyDeviceToHost));
    int prefix = 0;
    for (int i = 0; i < n; ++i) {
        require(scanned[i] == prefix, "exclusive scan mismatch");
        prefix += input[i];
    }
    require(prefix == total, "scan and reduce disagree");
    std::cout << "reduce " << total << ", exclusive scan last " << scanned.back() << '\n';
    CUDA_CHECK(cudaFree(scratch));
    CUDA_CHECK(cudaFree(device_scan));
    CUDA_CHECK(cudaFree(device_partial));
    CUDA_CHECK(cudaFree(device_in));
}

void run_stream() {
    constexpr int n = 65537;
    int *device, *host;
    cudaStream_t producer, consumer;
    cudaEvent_t ready, done;
    CUDA_CHECK(cudaMalloc(&device, n * sizeof(int)));
    CUDA_CHECK(cudaMallocHost(&host, n * sizeof(int)));
    CUDA_CHECK(cudaStreamCreateWithFlags(&producer, cudaStreamNonBlocking));
    CUDA_CHECK(cudaStreamCreateWithFlags(&consumer, cudaStreamNonBlocking));
    CUDA_CHECK(cudaEventCreateWithFlags(&ready, cudaEventDisableTiming));
    CUDA_CHECK(cudaEventCreateWithFlags(&done, cudaEventDisableTiming));

    fill_indices<<<ceil_div(n, POINTWISE_THREADS), POINTWISE_THREADS, 0, producer>>>(device, n);
    CUDA_CHECK(cudaGetLastError());
    CUDA_CHECK(cudaEventRecord(ready, producer));
    CUDA_CHECK(cudaStreamWaitEvent(consumer, ready, 0));
    CUDA_CHECK(cudaMemcpyAsync(host, device, n * sizeof(int), cudaMemcpyDeviceToHost, consumer));
    CUDA_CHECK(cudaEventRecord(done, consumer));
    CUDA_CHECK(cudaEventSynchronize(done));

    for (int i = 0; i < n; ++i) {
        require(host[i] == i + 1, "stream copy mismatch");
    }
    std::cout << "stream copy first " << host[0] << ", last " << host[n - 1] << '\n';
    CUDA_CHECK(cudaEventDestroy(done));
    CUDA_CHECK(cudaEventDestroy(ready));
    CUDA_CHECK(cudaStreamDestroy(consumer));
    CUDA_CHECK(cudaStreamDestroy(producer));
    CUDA_CHECK(cudaFreeHost(host));
    CUDA_CHECK(cudaFree(device));
}

void run_fusion() {
    constexpr int n = (1 << 20) + 3;
    constexpr float scale = 1.25f, bias = 0.5f;
    const size_t bytes = n * sizeof(float);
    const int blocks = ceil_div(n, POINTWISE_THREADS);
    std::vector<float> input(n), expected(n), actual(n);
    for (int i = 0; i < n; ++i) {
        input[i] = static_cast<float>(i % 17 - 8);
        const float y = scale * input[i] + bias;
        expected[i] = y > 0 ? y : 0;
    }

    float *device_in, *device_tmp, *device_out;
    CUDA_CHECK(cudaMalloc(&device_in, bytes));
    CUDA_CHECK(cudaMalloc(&device_tmp, bytes));
    CUDA_CHECK(cudaMalloc(&device_out, bytes));
    CUDA_CHECK(cudaMemcpy(device_in, input.data(), bytes, cudaMemcpyHostToDevice));
    const auto measure = [&](const char* name, auto launch) {
        CUDA_CHECK(cudaMemset(device_out, 0xff, bytes));
        const float ms = average_ms(launch, 50);
        CUDA_CHECK(cudaMemcpy(actual.data(), device_out, bytes, cudaMemcpyDeviceToHost));
        require(actual == expected, "affine ReLU mismatch");
        std::cout << "affine_relu " << name << " " << ms << " ms\n";
    };
    measure("two_passes", [&] {
        affine_pass<<<blocks, POINTWISE_THREADS>>>(device_in, device_tmp, n, scale, bias);
        CUDA_CHECK(cudaGetLastError());
        relu_pass<<<blocks, POINTWISE_THREADS>>>(device_tmp, device_out, n);
    });
    measure("fused", [&] {
        fused_affine_relu<<<blocks, POINTWISE_THREADS>>>(device_in, device_out, n, scale, bias);
    });

    CUDA_CHECK(cudaFree(device_out));
    CUDA_CHECK(cudaFree(device_tmp));
    CUDA_CHECK(cudaFree(device_in));
}

int main(int argc, char** argv) {
    const std::string mode = argc == 1 ? "all" : argv[1];
    if (argc > 2 || (mode != "all" && mode != "transpose" && mode != "reduce" &&
                     mode != "stream" && mode != "fusion")) {
        std::cerr << "usage: cuda_practice [all|transpose|reduce|stream|fusion]\n";
        return EXIT_FAILURE;
    }
    if (mode == "all" || mode == "transpose") run_transpose();
    if (mode == "all" || mode == "reduce") run_reduce();
    if (mode == "all" || mode == "stream") run_stream();
    if (mode == "all" || mode == "fusion") run_fusion();
}
