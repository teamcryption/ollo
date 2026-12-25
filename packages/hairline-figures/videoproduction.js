/**
 * Video production set: on a studio floor, a paper sweep hung from two
 * stands curves down into the floor; two softboxes on poles turn in toward
 * it; in front, a camera rides a slider rail on two feet. The pointer's
 * place along the rail is where the carriage dollies to, on a spring. At
 * rest the camera is parked a third of the way along, its body bright.
 * The slider is the parking spot.
 *
 * The pattern: one continuous value along a line; the hit is read on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const FX = 150, FY = 112, SX0 = 22, SX1 = 112, SH = 82, SR = 22, SY = 52, RX0 = 24, RX1 = 128, RY0 = 90, RY1 = 96, RZ = 15;

function rot(ring, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let park = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-2, -2, -2], [FX, -2, -2], [-2, FY, -2], [FX, FY, -2], [SX0, 4, SH + 4], [SX1 + 3, 4, SH + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const m = Math.min(x1 - x0, y1 - y0) / 2, [o, i] = rings(x0, y0, x1, y1, Math.min(r, m), Math.min(b, m * 0.6)), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // the floor, the sweep's stands and bar, then the sweep curving into the floor
  box(-2, -2, FX, FY, -2, 0, 3, 1.4);
  box(SX0 - 5, 0, SX0 - 2, 3, 0, SH + 4, 1, 0.4);
  box(SX1 + 2, 0, SX1 + 5, 3, 0, SH + 4, 1, 0.4);
  box(SX0 - 5, 0, SX1 + 5, 3, SH + 1, SH + 4, 1, 0.4);
  const prof = [[3, SH]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push([3 + SR - SR * Math.cos(a), SR - SR * Math.sin(a)]); }
  prof.push([SY, 0.2]);
  const at = (x) => prof.map(([y, z]) => P(x, y, z));
  mk("path", { class: "sil", d: poly(at(SX0).concat(at(SX1).reverse())) }, g);
  mk("path", { class: "nf lo", d: seg(P(SX0, 3, SR), P(SX1, 3, SR)) + seg(P(SX0, 3 + SR, 0.2), P(SX1, 3 + SR, 0.2)) }, g);

  // two softboxes on poles; their heads turn to follow the camera
  const lights = [[12, 66, -0.6], [134, 34, 0.9]].map(([cx, cy, a]) => {
    box(cx - 7, cy - 7, cx + 7, cy + 7, 0, 1.6, 6, 1);
    box(cx - 1.2, cy - 1.2, cx + 1.2, cy + 1.2, 1.6, 44, 1, 0.4);
    const head = solid(g);
    return { cx, cy, a, head, face: mk("path", { class: "nf lo" }, head.g) };
  });
  function aim(L, a) {
    const { cx, cy } = L;
    put(L.head, prism(P, front, rot(rrect(-11, -4, 11, 4, 2, 4), cx, cy, a), rot(rrect(-10, -3, 10, 3, 1, 4), cx, cy, a), 42, 62));
    const c = Math.cos(a), s = Math.sin(a), fx = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
    L.face.setAttribute("d", poly([[-9, 44], [9, 44], [9, 60], [-9, 60]].map(([u, z]) => P(...fx(u, 4.1), z))));
  }

  // the rail on two feet
  for (const x of [RX0, RX1 - 8]) box(x, RY0 - 4, x + 8, RY1 + 4, 0, RZ, 2, 0.8);
  box(RX0 - 3, RY0, RX1 + 3, RY1, RZ, RZ + 3.5, 1.5, 0.6);
  const lens = mk("path", { class: "sil" }, g), lensCr = mk("path", { class: "nf lo" }, g);
  const cart = solid(g), body = solid(g), vf = solid(g), bodyCr = mk("path", { class: "nf lo" }, body.g);
  body.sil.classList.add("hi");
  const home = () => lerp(RX0 + 12, RX1 - 12, park / 100);
  const sp = spring(home());
  let last = NaN;
  function draw(x) {
    if (x === last) return;
    last = x;
    lights.forEach((L, k) => aim(L, L.a + (x - home()) * (k ? -0.014 : 0.014)));
    let [o, i] = rings(x - 12, RY0 - 3, x + 12, RY1 + 3, 2, 0.8);
    put(cart, prism(P, front, o, i, RZ + 3.5, RZ + 6.5));
    [o, i] = rings(x - 10, RY0 - 6, x + 10, RY1 + 2, 2.5, 1.2);
    put(body, prism(P, front, o, i, RZ + 6.5, RZ + 24));
    [o, i] = rings(x - 4, RY0 - 1, x + 4, RY1 + 1, 1.5, 0.6);
    put(vf, prism(P, front, o, i, RZ + 24, RZ + 29));
    const zc = RZ + 15, ring = (y) => Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return P(x + 6 * Math.cos(a), y, zc + 6 * Math.sin(a)); });
    lens.setAttribute("d", poly(hull(ring(RY0 - 6).concat(ring(RY0 - 22)))));
    lensCr.setAttribute("d", poly(ring(RY0 - 22)));
    bodyCr.setAttribute("d", open([P(x + 10, RY0 - 2, RZ + 11), P(x + 10, RY0 + 4, RZ + 11), P(x + 10, RY0 + 4, RZ + 20)]));
  }

  let act = false;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw(sp.x);
    read.textContent = !act ? "rest" : Math.round((sp.t - RX0) * 1.2) + " cm";
    return m;
  });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -2 || x > FX || y < -2 || y > FY + 6) return leave();
    act = true;
    sp.t = clamp(x, RX0 + 10, RX1 - 10);
    B.wake();
  }
  function leave() { act = false; sp.t = home(); B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { park = v; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "videoproduction",
  means: "A video set with a paper sweep and two softboxes: the camera dollies along its slider rail to the point under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 30, 100],
  tour: [[119, 193], [164, 215], [209, 238], null],
  mount,
});
