/**
 * Open-plan office: four sit-stand desks, each with a screen, a laptop and a
 * chair, beside a glass meeting booth, a sofa and plants under tall windows.
 * The desk under the pointer rises to standing height and the others follow,
 * less and later the farther they are. At rest one desk stands and the others
 * are at four heights. The slider is how much the neighbours rise.
 *
 * The pattern: a discrete choice among four (a tween per desk, staggered by
 * distance); the hit is the nearest desk on its own rest top.
 */
const { Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const S = 1.46, R = 150, H = 54, LOW = 13, HIGH = 34;
const DESKS = [[46, 42], [106, 42], [46, 102], [106, 102]], W = 38, D = 20;
const REST = [29, 12, 33, 24];

/** The scene's kit: boxes, drums, wall panels and lines, all rounded, all opaque. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2) => { const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...a) => { const s = solid(to); put(s, boxD(...a)); return s; };
  const drum = (to, x, y, R, z0, z1) => { const s = solid(to), at = (r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); put(s, prism(P, front, at(R), at(R > 3 ? R - 1 : R * 0.7), z0, z1)); return s; };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (...runs) => runs.map((pts) => open(pts.map((q) => P(...q)))).join("");
  const line = (to, cls, ...runs) => mk("path", { class: cls, d: path(...runs) }, to);
  const solidOf = (to, pts, ...runs) => { mk("path", { class: "sil", d: poly(hull(pts.map((q) => P(...q)))) }, to); return line(to, "nf lo", ...runs); };
  const plant = (to, x, y, z, R, h) => {
    drum(to, x, y, R * 0.55, z, z + h * 0.3);
    for (const [a, l] of [[-0.75, 0.8], [0.75, 0.85], [-0.3, 1], [0.35, 0.95]]) {
      const [bx, by] = P(x, y, z + h * 0.3), L = h * l * S * 0.62, tx = bx + Math.sin(a) * L, ty = by - Math.cos(a) * L, nx = Math.cos(a) * L * 0.2, ny = Math.sin(a) * L * 0.2, mx = (bx + tx) / 2, my = (by + ty) / 2;
      mk("path", { d: `M${bx},${by}Q${mx - nx * 1.6},${my - ny * 1.6} ${tx},${ty}Q${mx + nx * 1.6},${my + ny * 1.6} ${bx},${by}Z` }, to);
    }
  };
  return { P, front, boxD, box, drum, onX, onY, path, line, solidOf, plant };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let share = value;
  fit(C, [[-4, R, -5], [R, -4, -5], [R, R, -5], [-4, -4, H]], 200, 164);
  const { P, boxD, box, drum, onX, onY, path, line, solidOf, plant } = kit(C), g = mk("g", {}, svg);
  box(g, -4, -4, R, R, -5, 0, 3);
  box(g, -4, -4, 0, R, 0, H, 0.8);
  box(g, 0, -4, R, 0, 0, H, 0.8);
  // tall windows on the right wall
  for (const x of [54, 83, 112]) { onY(g, 0, x, 10, x + 25, 48, 1); line(g, "nf lo", [[x + 12.5, 0, 10], [x + 12.5, 0, 48]], [[x, 0, 36], [x + 25, 0, 36]]); }
  // the glass booth: a table and a stool seen through its panes
  box(g, 3, 3, 42, 40, 0, 2, 2);
  drum(g, 22, 20, 1.5, 2, 18); drum(g, 22, 20, 9, 18, 20); drum(g, 33, 31, 5, 2, 12);
  onY(g, 40, 3, 2, 42, 46, 1, "nf"); onX(g, 42, 3, 2, 40, 46, 1, "nf");
  onX(g, 42, 12, 3, 30, 40, 1, "nf lo"); line(g, "nf", [[42, 27, 18], [42, 27, 26]]);
  box(g, 2, 2, 43, 41, 46, 50, 2);
  plant(g, 134, 12, 0, 11, 42);
  // the sofa on the left wall, its low table, and a plant at the end
  box(g, 1, 58, 8, 108, 0, 25, 3); box(g, 1, 56, 24, 63, 0, 18, 3);
  box(g, 7, 63, 25, 82.5, 4, 13, 3); box(g, 7, 83.5, 25, 103, 4, 13, 3);
  box(g, 1, 103, 24, 110, 0, 18, 3);
  plant(g, 13, 128, 0, 12, 42);
  // the desks
  const els = DESKS.map(([x, y]) => {
    const G = mk("g", {}, g), my = y + D / 2;
    box(G, x + 4, y + 2, x + 8, y + D - 2, 0, 2, 1); box(G, x + W - 8, y + 2, x + W - 4, y + D - 2, 0, 2, 1);
    const legs = [solid(G), solid(G)], top = mk("g", {}, G), slab = box(top, x, y, x + W, y + D, 0, 3, 2);
    box(top, x + 12, y + 4, x + 16, y + 7, 3, 7, 0.6); box(top, x + 2, y + 4, x + 26, y + 6.5, 6, 21, 1); onY(top, y + 6.5, x + 4, 8, x + 24, 19, 0.8, "nf lo");
    box(top, x + 7, y + 11, x + 21, y + 16, 3, 4, 0.8);
    const cx = x + 19, cy = y + D + 11;
    drum(G, cx, cy, 7, 0, 2); drum(G, cx, cy, 1.3, 2, 9); box(G, cx - 7, cy - 7, cx + 7, cy + 6, 9, 12, 3); box(G, cx - 6.5, cy + 5, cx + 6.5, cy + 7.5, 13, 27, 1.5);
    return { legs, top, slab, x, y, my, last: NaN };
  });
  const up = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  function lift(i, h) {
    const e = els[i];
    if (Math.abs(h - e.last) < 0.01) return;
    e.last = h;
    e.top.setAttribute("transform", `translate(0 ${(h * up).toFixed(2)})`);
    [e.x + 4.5, e.x + W - 7.5].forEach((x, k) => put(e.legs[k], boxD(x, e.my - 2, x + 3, e.my + 2, 2, h + 1, 0.8)));
  }
  const gap = (i, j) => Math.hypot(DESKS[i][0] - DESKS[j][0], DESKS[i][1] - DESKS[j][1]) / 60;
  const tw = REST.map((v) => tween(v));
  REST.forEach((v, i) => lift(i, v));
  const B = register(stage, (dt, now) => { let m = false; tw.forEach((t, i) => { lift(i, tval(t, now)); if (!tdone(t, now)) m = true; }); return m; });
  bag.add(B.unregister);
  let sel = -2;
  function choose(j) {
    const now = performance.now();
    tw.forEach((t, i) => tset(t, j < 0 ? REST[i] : LOW + (HIGH - LOW) * (i === j ? 1 : share * Math.max(0, 1.5 - gap(i, j))), now, j < 0 ? 0 : gap(i, j) * 60));
    els.forEach((e, i) => e.slab.sil.classList.toggle("hi", i === (j < 0 ? 2 : j)));
    read.textContent = j < 0 ? "rest" : "118 cm";
    sel = j; B.wake();
  }
  function move([px, py]) {
    let best = -1, bd = 34;
    DESKS.forEach(([x, y], i) => { const [u, v] = unproj(C, px, py, REST[i]), d = Math.hypot(u - x - W / 2, v - y - D / 2 - 4); if (d < bd) { bd = d; best = i; } });
    if (best !== sel) choose(best);
  }
  choose(-1);
  bag.add(pointer(stage, { move, leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { share = v; if (sel >= 0) choose(sel); }, destroy: bag.dispose };
}

hairline({
  name: "openoffice",
  means: "An open-plan office: the desk under the pointer rises to standing height and its neighbours follow.",
  rules: [2, 3, 5, 8],
  range: [0, 0.5, 1],
  tour: [[266, 191], [202, 218], [204, 147], null],
  mount,
});
