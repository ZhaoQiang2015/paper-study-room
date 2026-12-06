"""Fit two Gaussian centers on one 64×36 view. Requires CUDA and gsplat 1.5.3."""

import torch
from gsplat import DefaultStrategy, rasterization


def render(params, viewmats, intrinsics, means=None):
    return rasterization(
        means=params["means"] if means is None else means,
        quats=params["quats"],                 # wxyz
        scales=params["scales"].exp(),         # Optimization stores log scale.
        opacities=params["opacities"].sigmoid(),
        colors=params["colors"],               # Direct RGB when sh_degree=None.
        viewmats=viewmats, Ks=intrinsics, width=64, height=36,
        sh_degree=None, render_mode="RGB", packed=False,
    )


def fit_centers():
    if not torch.cuda.is_available():
        raise RuntimeError("This example uses the gsplat CUDA renderer.")
    device = torch.device("cuda")
    truth = torch.tensor([[-1., 0., 5.], [-1.6, 0., 8.]], device=device)
    delta = torch.tensor([0.3, 0.0, 0.0], device=device)
    viewmats = torch.eye(4, device=device)[None]
    intrinsics = torch.tensor([[[40., 0., 32.], [0., 40., 18.], [0., 0., 1.]]], device=device)
    params = torch.nn.ParameterDict({
        "means": torch.nn.Parameter(truth + delta),
        "quats": torch.nn.Parameter(torch.tensor([[1., 0., 0., 0.]] * 2, device=device)),
        "scales": torch.nn.Parameter(torch.tensor([[.40, .25, .30], [.35, .60, .30]], device=device).log()),
        "opacities": torch.nn.Parameter(torch.tensor([.60, .50], device=device).logit()),
        "colors": torch.nn.Parameter(torch.tensor([[1., .25, .10], [.15, .65, 1.]], device=device)),
    })
    optimizers = {
        name: torch.optim.Adam([param], lr=0.025 if name == "means" else 0.0)
        for name, param in params.items()
    }
    strategy = DefaultStrategy(refine_start_iter=500)
    strategy.check_sanity(params, optimizers)
    state = strategy.initialize_state(scene_scale=1.0)
    with torch.no_grad():
        target, _, _ = render(params, viewmats, intrinsics, means=truth)

    for step in range(30):
        image, alpha, info = render(params, viewmats, intrinsics)
        assert image.shape == (1, 36, 64, 3) and alpha.shape == (1, 36, 64, 1)
        strategy.step_pre_backward(params, optimizers, state, step, info)
        loss = (image - target).square().mean()
        loss.backward()
        strategy.step_post_backward(params, optimizers, state, step, info, packed=False)
        for optimizer in optimizers.values():
            optimizer.step()
            optimizer.zero_grad(set_to_none=True)
        if step in (0, 29):
            print(f"step {step:02d} loss {loss.item():.8f}")
    print("centers", params["means"].detach().cpu().tolist())


if __name__ == "__main__":
    fit_centers()
