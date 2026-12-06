"""Runnable CPU examples targeting PyTorch 2.8."""

import argparse
import io

import torch
import torch.nn.functional as F
from torch.func import jacfwd, jacrev, jvp, vjp, vmap


def storage_layout():
    x = torch.arange(32 * 64).reshape(32, 64)
    view = x.t()
    dense = view.contiguous()
    broadcast = x[:, :1].expand_as(x)
    assert x.stride() == (64, 1) and view.stride() == (1, 64)
    assert dense.stride() == (32, 1) and broadcast.stride() == (64, 0)
    assert view.untyped_storage().data_ptr() == x.untyped_storage().data_ptr()
    assert dense.untyped_storage().data_ptr() != x.untyped_storage().data_ptr()
    clipped = x[:, 1:]
    assert clipped.storage_offset() == 1
    assert clipped.data_ptr() == x.data_ptr() + x.element_size()
    image = torch.empty(2, 3, 4, 5).contiguous(memory_format=torch.channels_last)
    assert image.shape == (2, 3, 4, 5) and image.stride() == (60, 1, 15, 3)
    print("stride", x.stride(), view.stride(), dense.stride(), broadcast.stride())


def function_transforms():
    def f(point):
        x, y = point.unbind()
        return torch.stack((x.square() + 3 * y, x * y))

    point = torch.tensor([2., 1.])
    direction = torch.tensor([1., -1.])
    cotangent = torch.tensor([1., 2.])
    output, forward = jvp(f, (point,), (direction,))
    _, pullback = vjp(f, point)
    backward, = pullback(cotangent)
    jacobian = jacrev(f)(point)
    torch.testing.assert_close(output, torch.tensor([7., 2.]))
    torch.testing.assert_close(jacobian, torch.tensor([[4., 3.], [1., 2.]]))
    torch.testing.assert_close(jacfwd(f)(point), jacobian)
    torch.testing.assert_close(forward, torch.tensor([1., -1.]))
    torch.testing.assert_close(backward, torch.tensor([6., 7.]))
    torch.testing.assert_close(cotangent @ forward, direction @ backward)
    points = torch.stack((point, point * 2))
    independent = vmap(jacrev(f))(points)
    joint = jacrev(vmap(f))(points)
    assert independent.shape == (2, 2, 2) and joint.shape == (2, 2, 2, 2)
    torch.testing.assert_close(independent[0], joint[0, :, 0, :])
    torch.testing.assert_close(joint[0, :, 1, :], torch.zeros((2, 2)))
    print("Jv", forward.tolist(), "Jᵀu", backward.tolist())


def attention_mask():
    # B=1, H=1, L=2, S=3, d_k=2, d_v=1.
    kwargs = {"dtype": torch.float64}
    q = torch.tensor([[[[1., 0.], [0., 1.]]]], **kwargs)
    k = torch.tensor([[[[1., 0.], [0., 1.], [1., 1.]]]], **kwargs)
    v = torch.tensor([[[[2.], [4.], [8.]]]], **kwargs)
    keep = torch.tensor([[True, True, False], [False, True, True]])
    logits = (q @ k.transpose(-1, -2)) / q.shape[-1] ** 0.5
    reference = logits.masked_fill(~keep, -torch.inf).softmax(dim=-1) @ v
    actual = F.scaled_dot_product_attention(q, k, v, attn_mask=keep, dropout_p=0.0)
    torch.testing.assert_close(actual, reference)
    assert actual.shape == (1, 1, 2, 1)
    torch.testing.assert_close(actual[0, 0, 1, 0], torch.tensor(6., **kwargs))
    print("SDPA", actual.flatten().tolist())


def weighted_accumulation():
    x = torch.arange(1., 6.)
    weight = torch.tensor(2., requires_grad=True)
    (weight * x).square().mean().backward()
    full = weight.grad.detach().clone()
    weight.grad = None
    for microbatch in x.split([2, 3]):
        loss = (weight * microbatch).square().sum() / x.numel()
        loss.backward()
    torch.testing.assert_close(weight.grad, full)
    torch.testing.assert_close(full, torch.tensor(44.))
    print("整批 / 累积", full.item(), weight.grad.item())


def checkpoint_roundtrip():
    def new_run():
        model = torch.nn.Linear(1, 1)
        optimizer = torch.optim.AdamW(model.parameters(), lr=0.01)
        scheduler = torch.optim.lr_scheduler.StepLR(optimizer, step_size=1, gamma=0.9)
        return model, optimizer, scheduler

    def update(model, optimizer, scheduler):
        x = torch.rand(5, 1)
        optimizer.zero_grad(set_to_none=True)
        loss = model(x).square().mean()
        loss.backward()
        optimizer.step()
        scheduler.step()
        return loss.detach()

    torch.manual_seed(42)
    model, optimizer, scheduler = new_run()
    update(model, optimizer, scheduler)
    checkpoint = io.BytesIO()
    torch.save({
        "model": model.state_dict(), "optimizer": optimizer.state_dict(),
        "scheduler": scheduler.state_dict(), "rng": torch.random.get_rng_state(), "step": 1,
    }, checkpoint)
    reference_loss = update(model, optimizer, scheduler)

    checkpoint.seek(0)
    saved = torch.load(checkpoint, map_location="cpu", weights_only=True)
    resumed, new_optimizer, new_scheduler = new_run()
    resumed.load_state_dict(saved["model"])
    new_scheduler.load_state_dict(saved["scheduler"])
    new_optimizer.load_state_dict(saved["optimizer"])
    torch.random.set_rng_state(saved["rng"])
    restored_loss = update(resumed, new_optimizer, new_scheduler)

    torch.testing.assert_close(restored_loss, reference_loss, rtol=0, atol=0)
    for actual, expected in zip(resumed.parameters(), model.parameters()):
        torch.testing.assert_close(actual, expected, rtol=0, atol=0)
    assert saved["step"] == 1 and new_scheduler.get_last_lr() == scheduler.get_last_lr()
    print("断点恢复与连续训练的第二步 loss、参数和学习率一致")


@torch.library.custom_op("paper_study::affine_relu", mutates_args=())
def affine_relu(x: torch.Tensor, scale: float, bias: float) -> torch.Tensor:
    return (x * scale + bias).relu().contiguous()


@affine_relu.register_fake
def affine_relu_fake(x, scale, bias):
    return torch.empty_like(x, memory_format=torch.contiguous_format)


def save_affine_inputs(ctx, inputs, output):
    x, ctx.scale, ctx.bias = inputs
    ctx.save_for_backward(x)


def affine_relu_backward(ctx, grad_out):
    x, = ctx.saved_tensors
    keep = x * ctx.scale + ctx.bias > 0
    return grad_out * keep * ctx.scale, None, None


affine_relu.register_autograd(affine_relu_backward, setup_context=save_affine_inputs)


def custom_operator():
    x = torch.tensor([[-2., 1.], [2., -1.]], dtype=torch.double).t().requires_grad_()
    scale, bias = 1.5, 0.25
    result = affine_relu(x, scale, bias)
    torch.testing.assert_close(result, (x * scale + bias).relu())
    assert result.is_contiguous()
    torch.library.opcheck(affine_relu, (x, scale, bias))
    assert torch.autograd.gradcheck(lambda t: affine_relu(t, scale, bias), (x,))
    print("自定义算子输出", result.tolist())


CASES = {
    "layout": storage_layout, "func": function_transforms,
    "attention": attention_mask, "accumulate": weighted_accumulation,
    "resume": checkpoint_roundtrip, "dispatch": custom_operator,
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", nargs="?", choices=(*CASES, "all"), default="all")
    args = parser.parse_args()
    for name in CASES if args.case == "all" else (args.case,):
        CASES[name]()
