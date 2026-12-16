/**
 * Chicken plucker: a round tub on its motor stand, rubber fingers sticking in
 * from the tub's wall and up from its drum floor. The pointer, moving across
 * the tub, sets how fast the floor spins: the floor and its fingers turn
 * under the fixed wall fingers. At rest the floor sits still, bright. The
 * slider is the most the floor turns.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, unproj,
} = HL;

const R = 32, ZB = 26, ZT = 60, ZF = 50, SR = 20, REST = 12;
const disc = (r, n = 48) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R, -R, ZB], [R, R, ZB], [R, -R, ZT], [-R, R, ZT], [-SR - 4, SR + 4, 0], [SR + 4, -SR - 4, 0], [SR + 4, SR + 4, 0]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the stand: a foot ring and the motor drum the tub sits on
  put(solid(g), prism(P, front, disc(SR + 4), disc(SR + 2.6), 0, 3));
  put(solid(g), prism(P, front, disc(SR), disc(SR - 1.4), 3, ZB));
  // the tub's body, filled, so the stand stops at it
  const outer = disc(R, 56), inner = disc(R - 2.4, 56);
  mk("path", { class: "fo", d: poly(hull(ringAt(P, outer, ZB).concat(ringAt(P, outer, ZT)))) }, g);
  // inside: the wall's fingers (far half only, the near wall hides the rest), the floor and its fingers
  let wf = "";
  for (let k = 0; k < 16; k++) {
    const t = rad(k * 22.5 + 11), cx = Math.cos(t), cy = Math.sin(t);
    if (cx + cy > 0.2) continue;
    for (const z of [ZF + 3, ZF + 7]) wf += seg(P((R - 2.4) * cx, (R - 2.4) * cy, z), P((R - 8) * cx, (R - 8) * cy, z + 1.5));
  }
  mk("path", { class: "nf lo", d: wf }, g);
  const floor = mk("path", { class: "nf", d: poly(ringAt(P, disc(R - 2.4), ZF)) }, g);
  const fingers = mk("path", { class: "nf" }, g), ribs = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: poly(hull(ringAt(P, disc(4.5, 20), ZF).concat(ringAt(P, disc(4.5, 20), ZF + 3)))) }, g);
  // the near wall: everything under the rim's near arc, down to the tub's foot
  const nearTop = ringAt(P, run(inner, front), ZT), nearFoot = ringAt(P, run(outer, front), ZB).reverse();
  mk("path", { class: "fo", d: poly(nearTop.concat(nearFoot)) }, g);
  mk("path", { class: "sil nf", d: poly(hull(ringAt(P, outer, ZB).concat(ringAt(P, outer, ZT)))) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, inner, ZT)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(outer, front), ZT - 6)) }, g);

  const a = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    let d = "", rb = "";
    for (const [r, n, o] of [[11, 6, 0], [20, 9, 20]]) for (let k = 0; k < n; k++) {
      const t = rad(deg + o + (k * 360) / n), x = r * Math.cos(t), y = r * Math.sin(t);
      d += seg(P(x, y, ZF), P(x, y, ZF + 7));
    }
    for (let k = 0; k < 3; k++) { const t = rad(deg + 60 + k * 120); rb += seg(P(5 * Math.cos(t), 5 * Math.sin(t), ZF), P((R - 4) * Math.cos(t), (R - 4) * Math.sin(t), ZF)); }
    fingers.setAttribute("d", d);
    ribs.setAttribute("d", rb);
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the rim's plane, inside the tub; how far across it is the speed
  const X0 = P(-R, R, ZT)[0], X1 = P(R, -R, ZT)[0];
  let on = -2;
  function set(f) {
    if (f === on) return;
    on = f;
    a.t = f < 0 ? REST : REST + 40 + f * most;
    floor.classList.toggle("hi", true);
    read.textContent = f < 0 ? "rest" : Math.round(120 + f * 180) + " rpm";
    B.wake();
  }
  set(-1);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, (ZT + ZB) / 2);
    if (Math.hypot(x, y) > R + 14) return -1;
    return Math.round(clamp((sx - X0) / (X1 - X0), 0, 1) * 10) / 10;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; if (on >= 0) { a.t = REST + 40 + on * most; B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "chickenplucker",
  means: "A tub chicken plucker: the pointer across the tub spins its drum floor, the rubber fingers turning under the wall's.",
  rules: [1, 3, 4, 5],
  range: [90, 180, 300],
  tour: [[170, 110], [200, 74], [240, 110], null],
  mount,
});
