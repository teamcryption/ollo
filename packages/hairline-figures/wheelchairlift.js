/**
 * Wheelchair lift: a low-floor bus at a raised kerb, windows along its side,
 * a front door and a ramp plate folded up against it. The pointer's place
 * along the bus is how far the ramp folds out: the bus kneels toward the kerb
 * and the ramp swings down until it rests on the pavement. At rest the ramp
 * is just folding out, bright. The slider is how far the bus kneels.
 *
 * The pattern: one continuous value on a spring, read from the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 130, BY = 32, ZF = 15, ZT = 54, DX0 = 88, DX1 = 106, L = 26, KERB = 6, KY0 = 46, KY1 = 74;
const REST = 72;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let kneel = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[-8, -6, -3], [BX + 8, KY1, -3], [BX + 8, -6, -3], [-8, KY1, -3], [0, 0, ZT], [BX, BY, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // road slab and the raised pavement on the near side
  { const [r, i] = rings(-8, -6, BX + 8, KY1, 6, 2); put(solid(g), prism(P, front, r, i, -3, 0)); }
  { const [r, i] = rings(-8, KY0, BX + 8, KY1, 3, 1.4); put(solid(g), prism(P, front, r, i, 0, KERB)); }

  const body = solid(g), side = mk("path", { class: "nf lo" }, body.g);
  const wheels = mk("path", { class: "" }, g), hubs = mk("path", { class: "nf lo" }, g);
  const ramp = mk("path", { class: "sil hi" }, g), rampLip = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST);
  let last = "";

  const disc = (x, y, z, R) => { const p = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; p.push(P(x + R * Math.cos(a), y, z + R * Math.sin(a))); } return poly(p); };
  const quad = (pts) => poly(fillet(pts, [1.2, 1.2, 1.2, 1.2], 3));

  function draw(a) {
    const key = a.toFixed(2) + kneel;
    if (key === last) return;
    last = key;
    const t = clamp((90 - a) / 100, 0, 1), dz = -kneel * t, zf = ZF + dz;
    const [r, i] = rings(0, 0, BX, BY, 9, 1.8);
    put(body, prism(P, front, r, i, 6 + dz, ZT + dz));
    const win = [];
    for (let x = 8; x < DX0 - 6; x += 16) win.push(quad([P(x, BY, 34 + dz), P(x + 13, BY, 34 + dz), P(x + 13, BY, 47 + dz), P(x, BY, 47 + dz)]));
    win.push(quad([P(DX0, BY, zf), P(DX1, BY, zf), P(DX1, BY, 49 + dz), P(DX0, BY, 49 + dz)]));
    win.push(quad([P(BX, 6, 30 + dz), P(BX, BY - 6, 30 + dz), P(BX, BY - 6, 48 + dz), P(BX, 6, 48 + dz)]));
    win.push(seg(P(4, BY, 26 + dz), P(DX0 - 4, BY, 26 + dz)));
    side.setAttribute("d", win.join(""));
    wheels.setAttribute("d", disc(26, BY + 0.6, 8, 8) + disc(118, BY + 0.6, 8, 8));
    hubs.setAttribute("d", disc(26, BY + 0.8, 8, 3.5) + disc(118, BY + 0.8, 8, 3.5));
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    const ty = BY + 1 + L * c, tz = zf + L * s;
    ramp.setAttribute("d", quad([P(DX0 + 1, BY + 1, zf), P(DX1 - 1, BY + 1, zf), P(DX1 - 1, ty, tz), P(DX0 + 1, ty, tz)]));
    rampLip.setAttribute("d", seg(P(DX0 + 1, BY + 1 + 3 * c, zf + 3 * s), P(DX1 - 1, BY + 1 + 3 * c, zf + 3 * s)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  const lo = () => -Math.asin(clamp((ZF - kneel - KERB) / L, 0, 1)) * 180 / Math.PI;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -8 || x > BX + 8 || y < -6 || y > KY1) return leave();
    const f = clamp(x / BX, 0, 1);
    ang.t = Math.round(lerp90(f));
    read.textContent = ang.t + "°";
    B.wake();
  }
  const lerp90 = (f) => 90 + (lo() - 90) * f;
  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { kneel = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wheelchairlift",
  means: "A bus at the kerb: along its side the pointer folds the door ramp out, the bus kneels and the ramp lands on the pavement.",
  rules: [1, 3, 5, 8],
  range: [0, 4, 6],
  tour: [[166, 142], [205, 185], [243, 227], null],
  mount,
});
