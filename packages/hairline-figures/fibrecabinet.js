/**
 * Fibre cabinet: a street cabinet on a concrete plinth, with an overhanging
 * lid, louvres on its side and two doors on its front, hinged at the outer
 * edges, over five rows of six ports. The pointer picks a row by height: both
 * doors swing wide and the rows down to it are patched in, staggered from
 * it, the chosen row bright. At rest the left door is open and the right one
 * ajar. The slider is the stagger.
 */
const {
  Cam, fit, proj, facing, rings, prism, put, solid, mk, poly, seg, rad,
  tween, tset, tval, tdone, register, pointer, disposer,
} = HL;

const W = 48, D = 24, Z0 = 6, Z1 = 70, NR = 5, NC = 6, REST = 1;
const rowZ = (r) => Z1 - 14 - r * 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.75);
  const reach = W / 2;
  fit(C, [[-4, -4, 0], [W + 4, D + 4, 0], [W + 4, -4, 0], [-4, D + reach + 2, 0], [W, D + reach, 0], [-4, -4, Z1 + 4], [W + 4, D + 4, Z1 + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-4, -4, W + 4, D + 4, 2, 1); put(solid(g), prism(P, front, r, i, 0, Z0)); }
  { const [r, i] = rings(0, 0, W, D, 2, 1.2); put(solid(g), prism(P, front, r, i, Z0, Z1)); }
  { const [r, i] = rings(-2, -2, W + 2, D + 2, 2, 1); put(solid(g), prism(P, front, r, i, Z1, Z1 + 3)); }
  let lv = ""; for (let k = 0; k < 6; k++) { const z = Z1 - 12 - k * 4; lv += seg(P(W, 5, z), P(W, D - 5, z)); }
  mk("path", { d: lv, class: "nf lo" }, g);
  // the open bay: a recessed panel and its ports
  mk("path", { d: poly([P(3, D, Z0 + 3), P(W - 3, D, Z0 + 3), P(W - 3, D, Z1 - 3), P(3, D, Z1 - 3)]), class: "nf lo" }, g);
  const rows = [];
  for (let r = 0; r < NR; r++) {
    let d = "";
    const z = rowZ(r);
    for (let c = 0; c < NC; c++) { const x = 6 + c * 7.2; d += poly([P(x, D, z), P(x + 4, D, z), P(x + 4, D, z + 4), P(x, D, z + 4)]); }
    rows.push({ r, el: mk("path", { d, class: "nf lo" }, g), on: tween(r <= REST ? 1 : 0), cls: "" });
  }
  const doorL = mk("path", {}, g), doorR = mk("path", {}, g);
  const aL = tween(100), aR = tween(28);

  function door(el, hx, sign, a) {
    const t = rad(a), w = W / 2 - 0.5, fx = hx + sign * w * Math.cos(t), fy = D + w * Math.sin(t);
    const hz0 = Z0 + 2, hz1 = Z1 - 2, mx = hx + sign * w * 0.85 * Math.cos(t), my = D + w * 0.85 * Math.sin(t);
    el.setAttribute("d", poly([P(hx, D, hz0), P(fx, fy, hz0), P(fx, fy, hz1), P(hx, D, hz1)]) + seg(P(mx, my, 36), P(mx, my, 44)));
  }
  let last = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const l = tval(aL, now), r = tval(aR, now), key = l.toFixed(2) + "," + r.toFixed(2);
    if (key !== last) { last = key; door(doorL, 0.5, 1, l); door(doorR, W - 0.5, -1, r); }
    if (!tdone(aL, now) || !tdone(aR, now)) moving = true;
    for (const row of rows) {
      const cls = "nf" + (tval(row.on, now) > 0.5 ? "" : " lo") + (row.r === row.hi ? " hi" : "");
      if (cls !== row.cls) { row.cls = cls; row.el.setAttribute("class", cls); }
      if (!tdone(row.on, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const ys = rows.map((row) => P(W / 2, D, rowZ(row.r) + 2));
  function hit([sx, sy]) {
    const xl = P(0, D, 0)[0] - 10, xr = P(W, D, 0)[0] + 10;
    if (sx < xl || sx > xr) return -1;
    let best = -1, bd = Infinity;
    ys.forEach((m, k) => { const d = Math.abs(m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 14 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    tset(aL, a < 0 ? 100 : 112, now, 0); tset(aR, a < 0 ? 28 : 112, now, 0);
    rows.forEach((row, k) => { row.hi = to; tset(row.on, k <= to ? 1 : 0, now, Math.abs(k - to) * stag); });
    read.textContent = a < 0 ? "rest" : (a + 1) * NC + " ports";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fibrecabinet",
  means: "A street fibre cabinet: its doors swing wide and the port rows down to the one under the pointer are patched in.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[198, 130], [198, 160], [198, 195], null],
  mount,
});
