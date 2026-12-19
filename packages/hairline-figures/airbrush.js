/**
 * Airbrush: a slim pen-shaped body lying on its side, a gravity cup on top,
 * a trigger button behind the cup and a tapered nozzle with its needle. The
 * pointer is where the paint should land along the spray's axis: the trigger
 * pulls back and the spray fans wider and longer, on a spring. At rest the
 * trigger is barely pressed and the needle tip is bright.
 * The slider is how quickly the spray follows.
 *
 * The pattern: a continuous reach on one axis; the hit is on the fixed plane
 * through the body's axis.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 7, TIP = 104, REST = 0.25;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, -8, 0], [TIP + 62, 0, Z - 18], [TIP + 62, 0, Z + 18], [0, 8, Z + 8], [60, 0, 28], [TIP + 62, 18, Z]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, r * Math.cos(a), Z + r * Math.sin(a)); });
  const tube = (x0, x1, r0, r1, cls = "sil") => {
    mk("path", { class: cls, d: poly(hull(ring(x0, r0).concat(ring(x1, r1)))) }, g);
  };
  // the body, back to front along x: handle, barrel, nozzle cone, needle cap
  tube(0, 42, 5.5, 6.5);
  mk("path", { class: "nf lo", d: poly(ring(42, 6.5)) }, g);
  tube(42, 86, 7.5, 7.5);
  // the trigger: a stem and a cap riding on the barrel's top
  const trig = mk("g", {}, g);
  const stem = mk("path", { class: "nf" }, trig), cap = mk("path", { class: "sil" }, trig);
  // the cup, nearer than the trigger
  const cup = solid(g);
  put(cup, prism(P, front, disc(64, 0, 3.2), disc(64, 0, 2.4), Z + 6, Z + 12));
  put(solid(g), prism(P, front, disc(64, 0, 9, 36), disc(64, 0, 7.6, 36), Z + 12, Z + 22));
  tube(86, 100, 7.5, 2.4);
  mk("path", { class: "nf lo", d: poly(ring(86, 7.5)) }, g);
  tube(100, TIP, 1.6, 0.6);
  const spray = mk("path", { class: "nf dash" }, g), mouth = mk("path", { class: "nf dash" }, g);
  const tipDot = mk("circle", { r: 2.4, class: "dot" }, g);
  const tp = P(TIP, 0, Z);
  tipDot.setAttribute("cx", tp[0]); tipDot.setAttribute("cy", tp[1]);

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;
  function draw() {
    const t = Math.round(s.x * 500) / 500;
    if (t === last) return;
    last = t;
    const tx = lerp(46, 38, t), base = Z + 7, top = base + lerp(5, 2.5, t);
    stem.setAttribute("d", poly(hull(disc(tx, 0, 1.6, 16).map((q) => P(q.u, q.v, base - 1)).concat(disc(tx, 0, 1.6, 16).map((q) => P(q.u, q.v, top))))));
    const c0 = disc(tx, 0, 3.4, 20).map((q) => P(q.u, q.v, top)), c1 = disc(tx, 0, 3.4, 20).map((q) => P(q.u, q.v, top + 2));
    cap.setAttribute("d", poly(hull(c0.concat(c1))));
    const L = lerp(14, 60, t), R = lerp(2, 16, t), end = ring(TIP + L, R, 36);
    spray.setAttribute("d", poly(hull([tp].concat(end))));
    mouth.setAttribute("d", poly(end));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    on = t !== null;
    s.t = on ? t : REST;
    cap.classList.toggle("hi", on);
    tipDot.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round(10 + 30 * t) + " psi" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z);
      aim(Math.abs(y) > 34 || x < -10 || x > TIP + 80 ? null : clamp((x - 70) / (TIP + 60 - 70), 0.05, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "airbrush",
  means: "An airbrush on its side: point along the spray and the trigger pulls back as the spray fans wider and longer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[220, 158], [273, 185], [326, 211], null],
  mount,
});
