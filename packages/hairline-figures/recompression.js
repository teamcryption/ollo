/**
 * Recompression chamber: a steel tank lying on two saddles, with hoops round
 * it, portholes along its side and a round hatch with a handwheel on its end.
 * The pointer's place along the floor toward the hatch is how far the hatch
 * swings open on its hinge, on a spring; the read-out is the pressure left
 * inside. At rest the hatch stands ajar, its handwheel bright. The slider is
 * how far the hatch may open.
 *
 * The pattern: a continuous swing (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const { Cam, clamp, fit, hull, open, poly, proj, prism, facing, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const VIEW = [0.612, 0.612, 0.5], X0 = -55, X1 = 45, R = 24, ZC = 30, HR = 17, HY = 19, REST = 16;
const add = (...v) => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
const mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => mul(v, 1 / Math.hypot(...v));
function ring(c, d, r, N = 32) {
  let a = cross(d, [0, 0, 1]); if (Math.hypot(...a) < 1e-6) a = [1, 0, 0];
  a = norm(a); const b = cross(d, a);
  return Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2; const o = add(mul(a, Math.cos(t)), mul(b, Math.sin(t))); return { p: add(c, mul(o, r)), o }; });
}
function door(phi) {
  const f = (phi * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f), rz = ([a, b, z]) => [a * c - b * s, a * s + b * c, z];
  return { c: add([X1, HY, ZC], rz([1.2, -HY, 0])), d: rz([1, 0, 0]) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.0);
  const ext = [[X0, -R, 0], [X0, R, 0], [X1, -R, 0], [X1, R, 0], [X0, 0, ZC + R], [X1, 0, ZC + R]];
  for (const ph of [0, 100]) { const D = door(ph); ring(D.c, D.d, HR + 2).forEach((q) => ext.push(add(q.p, mul(D.d, 6)))); }
  fit(C, ext, 200, 166);
  const P = proj(C), Pp = (v) => P(v[0], v[1], v[2]), front = facing(C), g = mk("g", {}, svg);
  for (const x of [-36, 26]) { const [r0, r1] = rings(x - 6, -17, x + 6, 17, 3, 1.2); put(solid(g), prism(P, front, r0, r1, 0, 14)); }
  const ax = [1, 0, 0], tankPts = ring([X0, 0, ZC], ax, R, 48).concat(ring([X1, 0, ZC], ax, R, 48)).map((q) => Pp(q.p));
  mk("path", { d: poly(hull(tankPts)), class: "sil" }, g);
  mk("path", { d: poly(ring([X1, 0, ZC], ax, R - 1.5, 48).map((q) => Pp(q.p))), class: "nf lo" }, g);
  const half = (c, d, r) => open(ring(c, d, r, 40).filter((q) => q.o[0] * VIEW[0] + q.o[1] * VIEW[1] + q.o[2] * VIEW[2] > 0.02).map((q) => Pp(q.p)));
  mk("path", { d: half([-18, 0, ZC], ax, R + 0.6) + half([8, 0, ZC], ax, R + 0.6), class: "nf lo" }, g);
  for (const x of [-37, -5]) { const a = 0.9, nrm = [0, Math.sin(a), Math.cos(a)]; mk("path", { d: poly(ring(add([x, 0, ZC], mul(nrm, R + 0.3)), nrm, 4.5, 20).map((q) => Pp(q.p))), class: "nf" }, g); }
  mk("path", { d: poly(ring([X1 + 0.3, 0, ZC], ax, HR - 1, 40).map((q) => Pp(q.p))), class: "nf" }, g);
  const hinge = mk("path", { class: "sil" }, g), body = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const wheel = mk("path", { class: "nf" }, g), spokes = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN, over = null;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const { c, d } = door(sp.x), out = add(c, mul(d, 3));
    hinge.setAttribute("d", poly(hull(ring([X1 + 1, HY + 1.5, ZC - 9], [0, 0, 1], 2, 12).concat(ring([X1 + 1, HY + 1.5, ZC + 9], [0, 0, 1], 2, 12)).map((q) => Pp(q.p)))));
    body.setAttribute("d", poly(hull(ring(c, d, HR, 40).concat(ring(out, d, HR, 40)).map((q) => Pp(q.p)))));
    const vis = d[0] * VIEW[0] + d[1] * VIEW[1] > 0, f = vis ? out : c, sgn = vis ? 1 : -1;
    face.setAttribute("d", poly(ring(f, d, HR - 2.5, 40).map((q) => Pp(q.p))));
    const w = add(f, mul(d, 4 * sgn)), wr = ring(w, d, 6, 24);
    wheel.setAttribute("d", poly(wr.map((q) => Pp(q.p))));
    spokes.setAttribute("d", [0, 6, 12, 18].map((i) => seg(Pp(wr[i].p), Pp(f))).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    sp.t = over === null ? REST : clamp(over / 70, 0, 1) * maxA;
    body.classList.toggle("hi", over !== null);
    wheel.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${(1 + 1.8 * (1 - sp.t / 100)).toFixed(1)} bar`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZC);
      over = Math.abs(y) > 60 || x < X0 - 15 || x > X1 + 70 ? null : x - X0;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxA = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "recompression",
  means: "A steel recompression chamber on saddles, portholes along its side: its round end hatch swings open toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [50, 90, 100],
  tour: [[234, 128], [150, 120], [330, 210], null],
  mount,
});
