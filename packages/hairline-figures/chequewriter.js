/**
 * Cheque writer: a desk machine, a heavy base with a stepped housing, a row
 * of print wheels along its top, a cheque fed through its throat and a pull
 * lever with a ball grip on its side. The pointer's place across the machine
 * pulls the lever down on a spring, and the print wheels it has stamped
 * light one by one. At rest the lever stands back and the cheque is the
 * bright mark.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, ringAt, rrect, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 8, PX = 60, PY = 17, PZ = 18, L = 22, A0 = -28, A1 = 105, TOPZ = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, 0, 0], [56, 52, 0], [64, 0, 0], [0, 52, 0], [PX, PY - 12, PZ + L + 4], [0, 0, TOPZ]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(0, 0, 56, 36, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 12));
  // the cheque, fed through the throat and out the front
  const cheque = mk("path", { d: poly(hull(ringAt(P, rrect(8, 20, 48, 52, 1.2, 2), 12).concat(ringAt(P, rrect(8, 20, 48, 52, 1.2, 2), 12.6)))) }, g);
  // the housing, narrower at its top
  const foot = rrect(4, 3, 52, 30, 6, 6), top = rrect(9, 6, 47, 24, 5, 6), inner = rrect(10.5, 7.5, 45.5, 22.5, 3.5, 6);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, 12).concat(ringAt(P, top, TOPZ)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, inner, TOPZ)) }, g);
  // print wheels: a dot each along the top
  const dots = [];
  for (let k = 0; k < N; k++) {
    const d = mk("circle", { class: "dot off", r: 1.7 }, g);
    place(d, P(14 + k * 4, 15, TOPZ));
    dots.push(d);
  }
  // the lever's hub on the side, then the arm and its grip
  const hub = [];
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; hub.push(P(57, PY + 5 * Math.cos(a), PZ + 5 * Math.sin(a))); }
  mk("path", { d: poly(hull(hub.concat(hub.map(([x, y]) => [x + 2, y - 1])))) }, g);
  const arm = solid(g);

  const at = spring(A0);
  let last = NaN, lit = -1;
  function draw() {
    const a = Math.round(at.x * 10) / 10;
    if (a === last) return;
    last = a;
    const ey = PY + L * Math.sin(rad(a)), ez = PZ + L * Math.cos(rad(a));
    const disk = (y, z, r) => circ(r, 16).map((q) => P(PX, y + q.u, z + q.v)).concat(circ(r, 16).map((q) => P(PX + 2.5, y + q.u, z + q.v)));
    arm.sil.setAttribute("d", poly(hull(disk(PY, PZ, 2).concat(disk(ey, ez, 1.6)))) + poly(hull(circ(4, 20).flatMap((q) => [P(PX + 1.25 + q.u, ey, ez + q.v), P(PX + 1.25, ey + q.u, ez + q.v), P(PX + 1.25 + q.u, ey + q.v, ez)]))));
    const n = Math.round(clamp((a - A0) / (A1 - A0), 0, 1) * N);
    if (n !== lit) { lit = n; dots.forEach((d, k) => d.setAttribute("class", k < n ? "dot m" : "dot off")); }
  }
  const B = register(stage, (dt) => { const m = stepS(at, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(0, 52, 0)[0], sx1 = P(64, 0, 0)[0], sy0 = P(PX, PY, PZ + L + 4)[1] - 8, sy1 = P(56, 52, 0)[1] + 8;
  let on = null;
  function move([sx, sy]) {
    if (sx < sx0 - 10 || sx > sx1 + 10 || sy < sy0 || sy > sy1) return leave();
    const t = clamp((sx - sx0) / (sx1 - sx0), 0, 1);
    at.t = lerp(A0, A1, t * reach / 100);
    if (on !== true) { on = true; arm.sil.classList.add("hi"); cheque.classList.remove("hi"); }
    read.textContent = Math.round(((at.t - A0) / (A1 - A0)) * N) + " dig";
    B.wake();
  }
  function leave() {
    at.t = A0;
    if (on !== false) { on = false; arm.sil.classList.remove("hi"); cheque.classList.add("hi"); }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  draw();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "chequewriter",
  means: "A cheque writer: the pointer across the machine pulls its side lever down, and the print wheels it has stamped light one by one.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[120, 200], [215, 123], [310, 210], null],
  mount,
});
