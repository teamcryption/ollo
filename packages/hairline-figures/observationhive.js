/**
 * Observation hive: a narrow glass-sided hive on a plinth, under a lid, two
 * comb frames standing behind its glass face, and a wooden shutter hinged at
 * one end of that face. The shutter swings open toward the pointer on a
 * spring: it turns about its hinge until its free edge points at it. At rest
 * it stands ajar, bright. The slider is how far it may open.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on a fixed plane at the hive's mid height.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 18, Z0 = 8, Z1 = 60, HX = 1, HY = 20.5, L = 62, REST = 30, MIN = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.55);
  const ex = (a) => [HX + L * Math.cos(rad(a)), HY + L * Math.sin(rad(a))];
  fit(C, [[-4, -4, 0], [X1 + 4, -4, 0], [X1 + 4, Y1 + 4, 0], [-4, Y1 + 4, 0], [-3, -3, Z1 + 5], [X1 + 3, -3, Z1 + 5], [...ex(120), Z0], [...ex(120), Z1 - 2], [...ex(70), Z0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plinth, the hive's body and its lid, far to near
  const [pr, pi] = rings(-4, -4, X1 + 4, Y1 + 2, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, Z0));
  const [br, bi] = rings(0, 0, X1, Y1, 2.5, 1.2);
  const body = solid(g);
  put(body, prism(P, front, br, bi, Z0, Z1));
  const [lr, li] = rings(-3, -3, X1 + 3, Y1 + 3, 3, 1.4);
  put(solid(g), prism(P, front, lr, li, Z1, Z1 + 5));
  // the glass face: two comb frames behind it, and the entrance at the far end
  const fy = Y1 + 0.1, fr = (x0, z0, x1, z1) => poly([P(x0, fy, z0), P(x1, fy, z0), P(x1, fy, z1), P(x0, fy, z1)]);
  let comb = fr(5, Z0 + 4, X1 - 5, 34) + fr(5, 36, X1 - 5, Z1 - 4);
  for (const z of [Z0 + 12, 22, 44, 52]) comb += seg(P(9, fy, z), P(X1 - 9, fy, z));
  mk("path", { class: "nf lo", d: comb }, body.g);
  const ent = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ent.push(P(X1 + 0.1, 9 + 3.5 * Math.cos(a), Z0 + 5 + 1.6 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(ent) }, body.g);

  // the shutter: a board turning about a vertical hinge at the face's far end
  const sh = mk("g", {}, g);
  const board = mk("path", { class: "sil hi" }, sh), edge = mk("path", { class: "nf lo" }, sh);
  const hinge = mk("path", { class: "nf lo", d: seg(P(HX, HY, Z0 + 6), P(HX, HY, Z0 + 12)) + seg(P(HX, HY, Z1 - 12), P(HX, HY, Z1 - 6)) }, g);
  const ang = spring(REST);
  let last = NaN;

  function draw() {
    const a = Math.round(ang.x * 20) / 20;
    if (a === last) return;
    last = a;
    const [fx, fyy] = ex(a), n = [-Math.sin(rad(a)) * 1.6, Math.cos(rad(a)) * 1.6];
    const zb = Z0 + 1, zt = Z1 - 1;
    board.setAttribute("d", poly([P(HX, HY, zb), P(fx, fyy, zb), P(fx + n[0], fyy + n[1], zb + 0.01), P(fx + n[0], fyy + n[1], zt), P(fx, fyy, zt), P(HX, HY, zt)]));
    const kx = HX + (L - 6) * Math.cos(rad(a)), ky = HY + (L - 6) * Math.sin(rad(a));
    edge.setAttribute("d", seg(P(HX, HY, zt - 3), P(fx, fyy, zt - 3)) + seg(P(kx, ky, 30), P(kx, ky, 38)));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  hinge.after(sh);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 34);
    if (x < -50 || x > X1 + 30 || y < -20 || y > 110) return leave();
    const a = clamp((Math.atan2(y - HY, x - HX) * 180) / Math.PI, MIN, max);
    ang.t = a;
    read.textContent = Math.round(a) + "°";
    B.wake();
  }
  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "observationhive",
  means: "An observation hive: its wooden shutter swings open on its hinge toward the pointer, showing the comb behind the glass.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 120],
  tour: [[175, 206], [110, 180], [240, 250], null],
  mount,
});
