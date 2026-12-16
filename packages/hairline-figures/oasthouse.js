/**
 * Oast house: a round brick kiln with a tall conical roof, and on its tip a
 * white cowl, a hooded drum with a fly board standing out over its mouth.
 * The pointer is where the wind comes from: the cowl swings on a spring to
 * turn its back to it, the fly trailing downwind. At rest the cowl looks off
 * to the right and its fly is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is a fixed
 * plane at the cowl's height, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, run, prism, proj, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RK = 26, HK = 42, RR = 30, HR = 92, RT = 5, CW = 9, C0 = HR - 1, C1 = HR + 18, REST = -0.55;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const ext = [[RR, RR, 0], [-RR, -RR, 0], [RR, -RR, 0], [-RR, RR, 0], [0, 0, C1 + 6]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([20 * Math.cos(a), 20 * Math.sin(a), C1]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), dx = P(1, 0, 0), dy = P(0, 1, 0), dz = P(0, 0, 1);
  const r1 = [dx[0] - o[0], dy[0] - o[0], dz[0] - o[0]], r2 = [dx[1] - o[1], dy[1] - o[1], dz[1] - o[1]];
  const V = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
  const vh = V[2] < 0 ? [-V[0], -V[1]] : [V[0], V[1]];
  const g = mk("g", {}, svg);
  // the kiln: a brick drum, a door, a few courses, then the cone with its eave
  put(solid(g), prism(P, front, circ(RK, 64), circ(RK - 1.4, 64), 0, HK));
  const front2 = (a) => Math.cos(a) * vh[0] + Math.sin(a) * vh[1] > 0.05;
  let courses = "";
  for (const z of [11, 22, 33]) for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, b = ((i + 1) / 64) * Math.PI * 2;
    if (front2((a + b) / 2)) courses += seg(P(RK * Math.cos(a), RK * Math.sin(a), z), P(RK * Math.cos(b), RK * Math.sin(b), z));
  }
  mk("path", { class: "nf lo", d: courses }, g);
  const DA = Math.PI / 4 + 0.35, door = [];
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI, a = DA + 0.17 * Math.cos(t); door.push(P(RK * Math.cos(a), RK * Math.sin(a), 13 + 4 * Math.sin(t))); }
  door.push(P(RK * Math.cos(DA - 0.17), RK * Math.sin(DA - 0.17), 0), P(RK * Math.cos(DA + 0.17), RK * Math.sin(DA + 0.17), 0));
  mk("path", { d: poly([door[door.length - 1], ...door.slice(0, -2), door[door.length - 2]]) }, g);
  put(solid(g), {
    sil: poly(hull(ringAt(P, circ(RR, 64), HK).concat(ringAt(P, circ(RT, 24), HR)))),
    crease: open(ringAt(P, run(circ(RR - 1.6, 64), front), HK + 1.2)),
  });
  // the cowl: a drum with a domed hood, its mouth and fly on the downwind side
  const flyBack = mk("path", { class: "sil hi" }, g);
  const cowl = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf" }, g);
  const flyFront = mk("path", { class: "sil hi" }, g);
  const wind = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    const a = wind.x;
    if (a === last) return;
    last = a;
    const pts = ringAt(P, circ(CW, 32), C0).concat(ringAt(P, circ(CW, 32), C1 - 4));
    for (let i = 1; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, circ(CW * Math.cos(t) + 0.01, 32), C1 - 4 + 6 * Math.sin(t))); }
    cowl.setAttribute("d", poly(hull(pts)));
    const m = [];
    for (let i = 0; i <= 8; i++) { const b = a - 0.75 + (i / 8) * 1.5; m.push(P(CW * Math.cos(b), CW * Math.sin(b), C1 - 4)); }
    for (let i = 8; i >= 0; i--) { const b = a - 0.75 + (i / 8) * 1.5; m.push(P(CW * Math.cos(b), CW * Math.sin(b), C0 + 3)); }
    const facingUs = Math.cos(a) * vh[0] + Math.sin(a) * vh[1] > 0.1;
    mouth.setAttribute("d", facingUs ? poly(m) : "");
    const c = Math.cos(a), s = Math.sin(a), Q = (r, z) => P(r * c, r * s, z);
    const fly = poly([Q(CW * 0.4, C1 + 1.5), Q(CW + 18, C1 - 1), Q(CW + 18, C1 - 8), Q(CW * 0.4, C1 - 6)]);
    flyFront.setAttribute("d", facingUs ? fly : "");
    flyBack.setAttribute("d", facingUs ? "" : fly);
  }
  const B = register(stage, (dt) => { const m = stepS(wind, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) { const t = Math.atan2(-over[1], -over[0]); wind.t = wind.t + wrap(t - wind.t); }
    else wind.t = wind.t + wrap(REST - wind.t);
    cowl.classList.toggle("hi", !!over);
    const b = Math.round(((Math.atan2(over ? over[1] : 0, over ? over[0] : 1) * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? String(b).padStart(3, "0") + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], C0);
      if (Math.hypot(x, y) > 6) over = [x, y];
      else if (!over) over = [-6, 6];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wind.k = 100 * v; wind.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "oasthouse",
  means: "An oast house kiln: the white cowl on its conical roof turns its back to the pointer, as it would to the wind.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 80], [300, 90], [200, 250], null],
  mount,
});
