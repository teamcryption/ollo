/**
 * Besom broom: a long round handle with a bundle of twigs bound round its
 * foot by two cords, the twigs splaying out flat where they meet the floor.
 * The handle's top is held still; the pointer is where the floor wants
 * sweeping: the bundle swings across the floor toward it, within an arc. At
 * rest it leans toward the reader, the binding cord bright. The slider is how
 * quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const TOP = [0, 0, 100], R = 42, LO = rad(-35), HI = rad(125), REST = rad(45), BL = 30;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const VIEW = norm([1, 1, 1.15]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [TOP, add(TOP, [0, 0, 4])];
  for (let k = 0; k <= 8; k++) { const f = LO + ((HI - LO) * k) / 8; ext.push([(R + 15) * Math.cos(f), (R + 15) * Math.sin(f), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const arc = [];
  for (let k = 0; k <= 24; k++) { const f = LO + ((HI - LO) * k) / 24; arc.push(P((R + 4) * Math.cos(f), (R + 4) * Math.sin(f), 0)); }
  mk("path", { class: "nf dash", d: open(arc) }, g);
  const handle = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const bundle = mk("path", { class: "sil" }, g), twigs = mk("path", { class: "nf lo" }, g);
  const band2 = mk("path", { class: "nf lo" }, g), band = mk("path", { class: "nf hi" }, g);
  const ph = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const ring = (c, e1, e2, r1, r2, n = 24) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return { p: add(add(c, e1, r1 * Math.cos(t)), e2, r2 * Math.sin(t)), n: add([0, 0, 0], add(e1.map((x) => x * Math.cos(t)), e2, Math.sin(t))) };
  });
  const pts = (rg) => rg.map((q) => P(...q.p));
  const frontHalf = (rg) => { const i0 = rg.findIndex((q, i) => dot(q.n, VIEW) > 0 && dot(rg[(i + rg.length - 1) % rg.length].n, VIEW) <= 0); return Array.from({ length: rg.length / 2 + 1 }, (_, j) => P(...rg[(i0 + j) % rg.length].p)); };

  function draw() {
    if (Math.abs(ph.x - drawn) < 1e-5) return;
    drawn = ph.x;
    const f = ph.x, F = [R * Math.cos(f), R * Math.sin(f), 0];
    const a = norm(add(TOP, F, -1)), s = norm(cross(a, [0, 0, 1])), w = cross(s, a);
    const B = add(F, a, BL);
    handle.setAttribute("d", poly(hull(pts(ring(B, s, w, 2.4, 2.4, 14)).concat(pts(ring(TOP, s, w, 2, 2, 14))))));
    knob.setAttribute("d", poly(hull(pts(ring(add(TOP, a, 1), s, w, 2.6, 2.6, 14)).concat(pts(ring(add(TOP, a, 4.5), s, w, 2.6, 2.6, 14))))));
    // twigs: a flat fan on the floor, across the sweep, closing to the binding
    const across = [-Math.sin(f), Math.cos(f), 0], along = [Math.cos(f), Math.sin(f), 0];
    const foot = ring(F, across, along, 15, 6), mid = ring(add(F, a, 12), s, w, 9, 6);
    bundle.setAttribute("d", poly(hull(pts(foot).concat(pts(mid), pts(ring(add(B, a, 1), s, w, 4.6, 4.6))))));
    const nearSide = dot(along, VIEW) > 0 ? 1 : -1;
    let tw = "";
    for (let i = -3; i <= 3; i++) {
      const t = i / 3.6;
      tw += seg(P(...add(add(B, a, -5), s, 4.4 * t)), P(...add(add(F, across, 14 * t), along, 5.5 * nearSide * Math.sqrt(1 - t * t))));
    }
    twigs.setAttribute("d", tw);
    band.setAttribute("d", open(frontHalf(ring(add(B, a, -1), s, w, 5, 5))));
    band2.setAttribute("d", open(frontHalf(ring(add(B, a, -5), s, w, 5.6, 5.6))));
  }
  const L = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(L.unregister);

  function retarget(t) {
    ph.t = t ?? REST;
    read.textContent = t === null ? "rest" : Math.round(((t - REST) * 180) / Math.PI) + "°";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      let f = Math.atan2(y, x);
      if (f < LO - rad(45)) f += Math.PI * 2;
      retarget(r < 8 || r > R + 40 ? null : clamp(f, LO, HI));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { ph.k = 100 * v; ph.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "besombroom",
  means: "A besom broom held by its handle top: the twig bundle sweeps across the floor toward the pointer, within its arc.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[252, 269], [111, 240], [289, 240], null],
  mount,
});
