/**
 * Rope lock: the clamp on a fly rail that holds a counterweight set. A lock
 * body is bolted to the rail's face, two purchase lines run through it, and a
 * long handle with a safety ring hangs from its cam. The pointer lifts the
 * handle: the higher it stands above the cam, the further the handle swings
 * up and the cam lets go. At rest the handle hangs just off the lines,
 * bright. The slider is how quickly the handle follows (a stiffer spring).
 *
 * The pattern: a continuous lift on one spring; the hit is a fixed box made
 * from the rest pose, and the angle reads the pointer, never the handle.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const PIV = [0, 24, 56], L = 40, REST = 14, MAX = 80;
const ball = (P, c, r, n = 12) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = Math.sin(a) * r, k = Math.cos(a) * r;
    o.push(P(c[0] + k, c[1] + s, c[2]), P(c[0] + k, c[1], c[2] + s), P(c[0], c[1] + k, c[2] + s));
  }
  return o;
};
const rod = (P, a, b, r) => poly(hull(ball(P, a, r).concat(ball(P, b, r))));
const tip = (deg, l) => { const b = ((25 + deg) * Math.PI) / 180; return [PIV[0], PIV[1] + l * Math.sin(b), PIV[2] - l * Math.cos(b)]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-46, -8, 36], [46, 8, 52], [0, 13, 0], [0, 13, 112], tip(0, L + 10), tip(MAX, L + 10), [0, 6, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // two purchase lines, behind the body they run through
  for (const x of [-4.5, 4.5]) mk("path", { class: "sil", d: rod(P, [x, 13, 0], [x, 13, 112], 1.5) }, g);
  const [rr, ri] = rings(-46, -8, 46, 6, 2, 1.2);
  put(solid(g), prism(P, front, rr, ri, 40, 50));
  const [br, bi] = rings(-10, 6, 10, 21, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 32, 60));
  // bolt heads on the body's face
  for (const z of [38, 54]) for (const x of [-6, 6]) mk("path", { class: "nf lo", d: poly(circ(1.3, 12).map((q) => P(x + q.u, 21, z + q.v))) }, g);
  // the cam drum the handle turns on
  const drum = [];
  for (const x of [-7, 7]) drum.push(...circ(6, 24).map((q) => P(x, PIV[1] + q.u, PIV[2] + q.v)));
  mk("path", { d: poly(hull(drum)) }, g);
  mk("path", { class: "nf lo", d: poly(circ(6, 24).map((q) => P(7, PIV[1] + q.u, PIV[2] + q.v))) }, g);
  const arm = mk("path", { class: "sil" }, g), ring = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.01) return;
    drawn = a;
    arm.setAttribute("d", rod(P, PIV, tip(a, L), 2.4));
    const c = tip(a, L + 6.5);
    ring.setAttribute("d", poly(circ(6, 28).map((q) => P(c[0], c[1] + q.u, c[2] + q.v))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit box and the angle come from the rest pose and the pivot, which never move
  const box = [[-46, -8, 36], [46, 8, 52], [0, 13, 0], [0, 13, 112], tip(MAX, L + 12), tip(0, L + 12)].map((p) => P(...p));
  const x0 = Math.min(...box.map((p) => p[0])) - 16, x1 = Math.max(...box.map((p) => p[0])) + 16;
  const y0 = Math.min(...box.map((p) => p[1])) - 10, y1 = Math.max(...box.map((p) => p[1])) + 10;
  const p0 = P(...PIV), low = P(...tip(0, L))[1];
  function set(p) {
    const on = p && p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
    sp.t = on ? clamp(((low - p[1]) / (low - p0[1] + 40)) * MAX, 0, MAX) : REST;
    arm.classList.toggle("hi", true);
    ring.classList.toggle("hi", true);
    read.textContent = on ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(p), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ropelock",
  means: "A rope lock on a fly rail: the pointer lifts its handle, higher the further it stands above the cam.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[167, 142], [189, 116], [207, 55], null],
  mount,
});
