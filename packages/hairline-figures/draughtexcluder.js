/**
 * Draught proofing: a front door in its wall, standing a finger's width off
 * the floor, with a brush strip along its foot. The pointer along the door
 * lowers the strip, block by block from the point nearest it, until the gap
 * is sealed. At rest the strip sits raised above the gap, bright. The slider
 * is the stagger.
 *
 * The pattern: a row spreading from the pointer; the pick is the block whose
 * resting middle is nearest the pointer's x on screen.
 */
const { Cam, facing, fit, prism, proj, rings, tdone, tset, tval, tween, disposer, mk, place, pointer, put, register, solid } = HL;

const N = 8, DW = 52, GAP = 9, SH = 7, BW = DW / N;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-20, -8, -3], [DW + 20, 28, -3], [DW + 20, -8, -3], [-20, 28, -3], [-16, 0, 104], [DW + 16, 0, 104]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -20, -8, DW + 20, 28, -3, 0, 4, 1.6);
  box(solid(g), -16, 0, 0, 8, 0, 104, 1.5, 0.8);
  box(solid(g), 0, 0, DW, 8, 92, 104, 1.5, 0.8);
  box(solid(g), 0, 1, DW, 5, GAP, 92, 1.2, 0.6);
  // the door's panels, and its handle
  const F = (x, z) => P(x, 5, z);
  const pan = (x0, x1, z0, z1) => "M" + [F(x0, z0), F(x1, z0), F(x1, z1), F(x0, z1)].map((p) => p.join(",")).join("L") + "Z";
  mk("path", { class: "nf lo", d: pan(6, 24, 54, 86) + pan(28, 46, 54, 86) + pan(6, 24, 20, 48) + pan(28, 46, 20, 48) }, g);
  box(solid(g), 42, 5, 48, 9, 50, 53, 1, 0.5);
  const blocks = Array.from({ length: N }, (_, k) => ({ k, el: solid(g), tw: tween(GAP + 1), last: NaN }));
  box(solid(g), DW, 0, DW + 16, 8, 0, 104, 1.5, 0.8);
  // a draught, as a dashed guide on the floor under the door, painted just after the slab
  const dr = mk("path", { class: "dash nf" }, g);
  g.insertBefore(dr, g.children[1]);
  const drD = "M" + P(DW / 2, -6, 0.3).join(",") + "L" + P(DW / 2, 22, 0.3).join(",");

  function draw(b, z) {
    if (z === b.last) return;
    b.last = z;
    box(b.el, b.k * BW + 0.3, 5, (b.k + 1) * BW - 0.3, 8, z, z + SH, 0.8, 0.4);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of blocks) { draw(b, tval(b.tw, now)); if (!tdone(b.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = blocks.map((b) => P((b.k + 0.5) * BW, 8, 40));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    blocks.forEach((b, k) => {
      tset(b.tw, a < 0 ? GAP + 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.add("hi");
    });
    dr.setAttribute("d", a < 0 ? drD : "");
    read.textContent = a < 0 ? "rest" : "0 mm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "draughtexcluder",
  means: "A door with a gap at its foot: the brush strip lowers block by block from the pointer until the draught is sealed.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[180, 200], [220, 220], null],
  mount,
});
