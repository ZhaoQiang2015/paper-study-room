(() => {
  const { layouts, warpSize, sectorBytes } = window.COMPUTE_LAYOUT;
  const byId = (id) => document.getElementById(id);
  const layoutChoice = byId("layout-choice");
  const widthChoice = byId("layout-width");
  const offsetChoice = byId("layout-offset");
  const laneList = byId("layout-lanes");
  const sectorList = byId("layout-sectors");
  let selected = 0;
  let addresses = [];
  let width = 4;
  let stride = 1;

  function selectLane(lane, focus = false) {
    selected = lane;
    const address = addresses[lane];
    const sector = Math.floor(address / sectorBytes);
    for (const button of laneList.children) {
      const active = Number(button.dataset.lane) === lane;
      button.setAttribute("aria-pressed", String(active));
      button.tabIndex = active ? 0 : -1;
    }
    for (const cell of sectorList.children) {
      cell.classList.toggle("is-active", Number(cell.dataset.sector) === sector);
    }
    byId("layout-selected").textContent =
      "lane " + lane + " · +" + address + " 至 +" + (address + width - 1) + " B · sector " + sector;
    if (focus) laneList.children[lane].focus();
  }

  function render() {
    const layout = layouts.find((item) => item.id === layoutChoice.value);
    width = Number(widthChoice.value);
    stride = layout.strides[1];
    const offset = Number(offsetChoice.value);
    addresses = Array.from({ length: warpSize }, (_, lane) => (offset + lane * stride) * width);

    const lanesBySector = new Map();
    const uniqueBytes = new Set();
    const buttons = addresses.map((address, lane) => {
      const sector = Math.floor(address / sectorBytes);
      lanesBySector.set(sector, (lanesBySector.get(sector) || 0) + 1);
      for (let byte = address; byte < address + width; byte += 1) uniqueBytes.add(byte);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.lane = lane;
      button.textContent = String(lane).padStart(2, "0");
      button.setAttribute("aria-label", "Lane " + lane + "，起始偏移 " + address + " 字节");
      return button;
    });
    const sectors = [...lanesBySector].map(([sector, laneCount]) => {
      const cell = document.createElement("li");
      cell.dataset.sector = sector;
      const name = document.createElement("strong");
      name.textContent = "S" + String(sector).padStart(2, "0");
      const count = document.createElement("small");
      count.textContent = laneCount + " lane";
      cell.append(name, count);
      return cell;
    });
    laneList.replaceChildren(...buttons);
    sectorList.replaceChildren(...sectors);

    byId("layout-shape").textContent = layout.shape.join(" × ");
    byId("layout-stride").textContent = "(" + layout.strides.join(", ") + ")";
    byId("layout-sector-count").textContent = lanesBySector.size;
    byId("layout-bytes").textContent = uniqueBytes.size + " / " + (lanesBySector.size * sectorBytes) + " B";
    byId("layout-explanation").textContent = stride === 0
      ? "32 个 lane 读取同一元素。请求重复，独立字节数等于一个元素的大小。"
      : "相邻 lane 相差 " + (stride * width) + " B，共命中 " + lanesBySector.size + " 个 sector。";
    selectLane(selected);
  }

  for (const control of [layoutChoice, widthChoice, offsetChoice]) {
    control.addEventListener("change", render);
  }
  laneList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-lane]");
    if (button) selectLane(Number(button.dataset.lane));
  });
  laneList.addEventListener("keydown", (event) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      selectLane((selected + delta + warpSize) % warpSize, true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      selectLane(event.key === "Home" ? 0 : warpSize - 1, true);
    }
  });
  render();
})();
