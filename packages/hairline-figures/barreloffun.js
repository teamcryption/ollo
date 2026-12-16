/**
 * Barrel of fun: a big walk-through barrel lying on its cradles, banded by two
 * hoops, its staves running end to end. The pointer is the motor: along the
 * barrel it sets the speed, and the barrel turns on its spring to match, the
 * staves rolling round. At rest it stands still, one stave bright. The slider
 * is how quickly the barrel answers (a stiffer or softer spring).
 *
 * The pattern: a continuous aim on one solid; the hit is a fixed screen band.
 */
const {
  Cam, fit, proj, facing, rings, prism, poly, open, hull, seg, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 76, R = 24, Z = 34, NS = 12, T0 = Math.atan2(0.5, 0.612), MAX = 40;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const box = [[-8, -26, 0], [L + 8, 26, 0], [-8, 26, 0], [L + 8, -26, 0], [0, 0, Z + R], [L, 0, Z + R], [0, R, Z], [L, R, Z]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-8, -22, L + 8, 22, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  for (const x0 of [6, L - 16]) { const [r, i] = rings(x0, -17, x0 + 10, 17, 3, 1.2); put(solid(g), prism(P, front, r, i, 4, Z - R + 8)); }

  const at = (x, t, r = R) => P(x, r * Math.cos(t), Z + r * Math.sin(t));
  const ring = (x, r, a0 = 0, a1 = Math.PI * 2, n = 48) => { const o = []; for (let i = 0; i <= n; i++) o.push(at(x, a0 + ((a1 - a0) * i) / n, r)); return o; };
  const body = mk("path", { class: "sil", d: poly(hull(ring(0, R).concat(ring(L, R)))) }, g);
  for (const x of [L * 0.2, L * 0.8]) mk("path", { class: "nf", d: open(ring(x, R, T0 - Math.PI / 2, T0 + Math.PI / 2, 32)) }, g);
  const staves = mk("path", { class: "nf lo" }, g), mark = mk("path", { class: "nf" }, g);
  mk("path", { d: poly(ring(L, R)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(L, R - 3)) }, g);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    let d = "", m = "";
    for (let k = 0; k < NS; k++) {
      const t = T0 + 0.4 + (k / NS) * Math.PI * 2 + sp.x;
      if (Math.abs(wrap(t - T0)) > Math.PI / 2 - 0.12) continue;
      const s = seg(at(0, t), at(L, t));
      if (k === 0) m = s; else d += s;
    }
    staves.setAttribute("d", d);
    mark.setAttribute("d", m || "M0 0");
  }
  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(); return mv; });
  bag.add(B.unregister);

  const sx0 = at(0, T0)[0], sx1 = at(L, T0)[0];
  const pts = box.map((q) => P(...q)), bx0 = Math.min(...pts.map((p) => p[0])) - 12, bx1 = Math.max(...pts.map((p) => p[0])) + 12;
  const by0 = Math.min(...pts.map((p) => p[1])) - 12, by1 = Math.max(...pts.map((p) => p[1])) + 12;
  function set(rpm) {
    sp.t = rpm == null ? 0 : rpm * 0.1;
    body.classList.toggle("hi", rpm != null);
    mark.classList.toggle("hi", rpm == null);
    read.textContent = rpm == null ? "rest" : rpm + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      if (x < bx0 || x > bx1 || y < by0 || y > by1) return set(null);
      set(Math.round(clamp((x - sx0) / (sx1 - sx0), 0, 1) * MAX));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "barreloffun",
  means: "A walk-through barrel on its cradles: along it the pointer sets the speed, and the barrel rolls its staves round to match.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 80], [200, 105], [250, 130], null],
  mount,
});
