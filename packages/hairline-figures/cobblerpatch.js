/**
 * Cobbler patch: a leather shoe on a cobbler's block with a stretcher inside
 * it, only its threaded rod and T-handle showing out of the collar. The
 * pointer is how far the stretcher is wound: toward the toe the handle turns
 * and the shoe's upper widens around the stretcher, toward the heel it
 * relaxes, on a spring. At rest the shoe is a little stretched, the handle
 * bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (terrain's spring, on one width); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, prism, proj, facing, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.6, REST = 0.25, CY = 15;
const OUT = fillet([[0, 5], [48, -1], [80, 4], [80, 26], [48, 31], [0, 25]], [5, 16, 11, 11, 16, 5], 5);
const topZ = (x) => 27 - x * 0.17;

function tube(pts, r) {
  const n = pts.length, L = [], R = [], nr = [], dr = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dr.push(d); nr.push([-d[1], d[0]]);
    L.push([pts[i][0] + nr[i][0] * r, pts[i][1] + nr[i][1] * r]); R.push([pts[i][0] - nr[i][0] * r, pts[i][1] - nr[i][1] * r]);
  }
  const cap = (p, nn, d) => { const o = []; for (let k = 1; k < 8; k++) { const t = (k / 8) * Math.PI; o.push([p[0] + r * (Math.cos(t) * nn[0] + Math.sin(t) * d[0]), p[1] + r * (Math.cos(t) * nn[1] + Math.sin(t) * d[1])]); } return o; };
  const e = n - 1;
  return poly(L.concat(cap(pts[e], nr[e], dr[e]), R.reverse(), cap(pts[0], [-nr[0][0], -nr[0][1]], [-dr[0][0], -dr[0][1]])));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = 60 + value * 1.4;
  const C = Cam(45, 0.5, S);
  fit(C, [[-16, -14, -6], [94, 44, -6], [94, -14, -6], [-16, 44, -6], [-12, CY, 46]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-16, -14, 94, 44, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, -6, 0));
  const sole = mk("path", { class: "sil" }, g);
  sole.setAttribute("d", poly(hull(OUT.map(([x, y]) => P(x, y, 0)).concat(OUT.map(([x, y]) => P(x, y, 3.5))))));
  const upper = mk("path", { class: "sil" }, g), welt = mk("path", { class: "nf lo" }, g);
  const collar = mk("path", {}, g), laces = mk("path", { class: "nf lo" }, g);
  const rod = mk("path", { class: "sil" }, g), handle = mk("path", { class: "sil" }, g);

  const w = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const sw = 1 + 0.4 * v, sy = (y, f) => CY + (y - CY) * f;
    const mid = OUT.map(([x, y]) => P(x, sy(y, 0.98 * sw), 11));
    const top = OUT.map(([x, y]) => P(5 + x * 0.88, sy(y, 0.5 * sw), topZ(5 + x * 0.88)));
    upper.setAttribute("d", poly(hull(OUT.map(([x, y]) => P(x, sy(y, 0.97), 3.5)).concat(mid, top))));
    welt.setAttribute("d", open(OUT.filter(([x, y]) => y > CY - 2 || x > 70).map(([x, y]) => P(x, sy(y, 0.97), 4.5))));
    const col = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, x = 20 + 15 * Math.cos(a); col.push(P(x, CY + 7.5 * sw * Math.sin(a), topZ(x) + 0.6)); }
    collar.setAttribute("d", poly(col));
    let l = "";
    for (let j = 0; j < 4; j++) { const x = 40 + j * 5; l += seg(P(x, CY - 5 * sw, topZ(x)), P(x + 2, CY + 5 * sw, topZ(x + 2))); }
    laces.setAttribute("d", l);
    const a = [18, CY, topZ(18) - 2], b = [-10, CY, 40];
    rod.setAttribute("d", tube([P(...a), P(...b)], 1.3 * S));
    const th = v * Math.PI * 2.2 + 0.5, hy = 11 * Math.cos(th), hz = 4 * Math.sin(th);
    handle.setAttribute("d", tube([P(b[0], CY - hy, b[2] - hz), P(b[0], CY + hy, b[2] + hz)], 1.7 * S));
    read.textContent = act ? "+" + Math.round(v * 12) + " mm" : "rest";
  }

  let act = false;
  const B = register(stage, (dt) => { const m = stepS(w, dt); draw(w.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const on = x > -16 && x < 94 && y > -14 && y < 44;
    if (on !== act) { act = on; upper.classList.toggle("hi", on); handle.classList.toggle("hi", !on); }
    w.k = k;
    w.t = on ? clamp(x / 80, 0, 1) : REST;
    last = NaN;
    B.wake();
  }
  handle.classList.add("hi");
  draw(REST);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { k = 60 + v * 1.4; }, destroy: bag.dispose };
}

hairline({
  name: "cobblerpatch",
  means: "A shoe with a stretcher inside: toward the toe the handle winds and the leather widens; toward the heel it relaxes.",
  rules: [1, 3, 5, 8],
  range: [0, 50, 100],
  tour: [[137, 112], [183, 151], [271, 204], null],
  mount,
});
