/**
 * Gas chromatograph: a long low benchtop instrument, an autosampler turret
 * on its top (a carousel of vials round an injector tower), a display on
 * the front, and the oven door on the front's left. The pointer swings the
 * door open on its hinge, wider the further along the instrument it stands,
 * and the coiled column inside lights. At rest the door is ajar, bright.
 * The slider is how wide the door can swing.
 *
 * The pattern: one part answering where the pointer stands (terrain); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, D = 46, H = 34, HX = 7, DW = 38, DT = 2.4, DZ0 = 5, DZ1 = 30, AJAR = 14, CX = HX + DW / 2, CZ = 17.5;
const TX = 72, TY = 21, NV = 12;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D + DW, 0], [HX + DW, D + DW, 0], [TX, TY, H + 26]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the body, and the marks on its front: the oven's cavity and the display
  const [br, bi] = rings(0, 0, W, D, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  const face = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 3).map(([x, z]) => P(x, D, z)));
  mk("path", { class: "nf lo", d: face(HX + 1.5, DZ0 + 1.5, HX + DW - 1.5, DZ1 - 1.5, 2) + face(56, 17, W - 10, 27, 1.5) + seg(P(56, D, 11), P(70, D, 11)) }, g);

  // the column: loops wound round the oven's middle
  let cd = "";
  for (let k = 0; k < 6; k++) {
    const r = 10.5 - k * 0.9, ox = (k - 2.5) * 0.7, c = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; c.push(P(CX + ox + r * Math.cos(a), D, CZ + r * Math.sin(a))); }
    cd += poly(c);
  }
  cd += seg(P(CX + 1, D, CZ + 10), P(CX + 3, D, DZ1 - 1.5));
  const coil = mk("path", { class: "nf lo", d: cd }, g);

  // the autosampler on top: carousel, vials (far ones first), the injector tower, near vials
  put(solid(g), prism(P, front, disc(TX, TY, 15, 40), disc(TX, TY, 13.6, 40), H, H + 4));
  const vials = [];
  for (let i = 0; i < NV; i++) { const a = (i / NV) * Math.PI * 2; vials.push([TX + 11 * Math.cos(a), TY + 11 * Math.sin(a)]); }
  const vial = ([x, y], parent) => put(solid(parent), prism(P, front, disc(x, y, 1.8, 12), disc(x, y, 1.1, 12), H + 4, H + 8));
  vials.filter(([x, y]) => x + y < TX + TY).forEach((v) => vial(v, g));
  const [tr, ti] = rings(TX - 5, TY - 5, TX + 5, TY + 5, 2.5, 1);
  put(solid(g), prism(P, front, tr, ti, H + 4, H + 24));
  vials.filter(([x, y]) => x + y >= TX + TY).forEach((v) => vial(v, g));

  // the oven door: a thin plate turning on its hinge at x = HX
  const door = solid(g), handle = mk("path", { class: "nf lo" }, door.g);
  const plate = rrect(0, 0, DW, DT, 1, 3), inner = rrect(0.6, 0.6, DW - 0.6, DT - 0.6, 0.5, 3);
  const turn = (ring, c, s) => ring.map((q) => ({ u: HX + q.u * c - q.v * s, v: D + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  const sp = spring(AJAR);
  let last = NaN;
  function draw(th) {
    const t = Math.round(th * 100) / 100;
    if (t === last) return;
    last = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t));
    put(door, prism(P, front, turn(plate, c, s), turn(inner, c, s), DZ0, DZ1));
    const hx = HX + (DW - 4) * c - DT * s, hy = D + (DW - 4) * s + DT * c;
    handle.setAttribute("d", seg(P(hx, hy, 11), P(hx, hy, 24)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(AJAR);

  let on = null;
  function light(a) {
    if (a === on) return;
    on = a;
    door.sil.classList.toggle("hi", !a);
    coil.classList.toggle("hi", a);
    coil.classList.toggle("lo", !a);
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -20 || x > W + 20 || y < -30 || y > D + DW + 10) return leave();
    const u = clamp(x / W, 0, 1);
    sp.t = lerp(AJAR + 20, reach, u);
    light(true);
    read.textContent = Math.round(lerp(40, 320, u)) + "°C";
    B.wake();
  }
  function leave() { sp.t = AJAR; light(false); read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "gc",
  means: "A gas chromatograph: the pointer swings the oven door open, wider further along, and the coiled column inside lights.",
  rules: [1, 3, 5, 6],
  range: [60, 95, 110],
  tour: [[155, 158], [193, 213], [249, 241], null],
  mount,
});
