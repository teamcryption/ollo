/**
 * Church: a nave with a pitched roof and pointed windows, and a tower at its
 * door end with a louvred stage, an open belfry and a spire. The pointer's
 * place across the frame swings the bell between the belfry's piers, and the
 * wider it swings the higher the spire lifts off to show it. At rest the bell
 * hangs a little tipped, bright. The slider is the swing's reach.
 *
 * The pattern: one object answering a continuous input (swing).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 28, TH = 14, SILL = 58, CAP = 86, APEX = 46, LIFT = 30, REST = 9, WALL = 30, RIDGE = 54, Q = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-64, -28, 0], [56, 28, 0], [-64, 28, 0], [56, -28, 0], [TX, 0, CAP + APEX + LIFT - 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 1.2, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (a, b, cls = "nf", par = g) => mk("path", { d: seg(P(...a), P(...b)), class: cls }, par);
  // a pointed arch, as [offset, z] pairs about its middle
  const lancet = (w, z0, h) => {
    const out = [[-w, z0]];
    for (let i = 0; i <= 8; i++) { const a = rad(60 * i / 8); out.push([w - 2 * w * Math.cos(a), h + 2 * w * Math.sin(a)]); }
    for (let i = 7; i >= 0; i--) { const a = rad(60 * i / 8); out.push([2 * w * Math.cos(a) - w, h + 2 * w * Math.sin(a)]); }
    return out.concat([[w, z0]]);
  };
  const onY = (y, x, pts, cls) => mk("path", { d: poly(pts.map(([o, z]) => P(x + o, y, z))), class: cls }, g);
  const onX = (x, y, pts, cls) => mk("path", { d: poly(pts.map(([o, z]) => P(x, y + o, z))), class: cls }, g);

  box(-64, -28, 56, 28, 0, 3, 5, 2);
  // the nave: walls, then a roof that overhangs them
  box(-56, -19, 18, 19, 3, WALL);
  const rf = []; for (const x of [-59, 19]) rf.push(P(x, -22, WALL - 2), P(x, 22, WALL - 2), P(x, 0, RIDGE));
  mk("path", { d: poly(hull(rf)), class: "sil" }, g);
  const eave = [P(-59, 22, WALL - 2), P(19, 22, WALL - 2)];
  mk("path", { d: poly([P(19, 22, WALL - 2), P(19, 0, RIDGE), P(19, -22, WALL - 2)]) }, g);
  for (const t of [0.1, 0.4, 0.7]) mk("path", { d: seg(P(-59, 22 - 22 * t, WALL - 2 + t * (RIDGE - WALL + 2)), P(19, 22 - 22 * t, WALL - 2 + t * (RIDGE - WALL + 2))), class: t < 0.2 ? "nf" : "nf lo" }, g);
  mk("path", { d: seg(...eave), class: "nf sil" }, g);
  for (const x of [-45, -26, -7]) onY(19, x, lancet(4, 9, 17), "");
  for (const x of [-56, -35.5, -16.5]) box(x - 1.5, 19, x + 1.5, 23, 3, 21, 0.8, 0.6);

  // the tower, its string course, door, steps and louvres
  box(TX - TH, -TH, TX + TH, TH, 3, SILL);
  box(TX - TH - 1.5, -TH - 1.5, TX + TH + 1.5, TH + 1.5, 34, 36.5, 1, 1);
  onX(TX + TH, 0, lancet(6, 6, 17), "sil"); onX(TX + TH, 0, lancet(3.8, 6, 16), "lo");
  box(TX + TH, -9, TX + TH + 8, 9, 3, 4.6, 0.8, 0.8); box(TX + TH, -8, TX + TH + 4, 8, 4.6, 6.2, 0.8, 0.8);
  onY(TH, TX, lancet(3.5, 12, 21), "");
  const slats = (put1) => { for (let z = 42; z <= 50; z += 2.7) put1(z); };
  onX(TX + TH, 0, lancet(5, 40, 47), ""); onY(TH, TX, lancet(5, 40, 47), "");
  slats((z) => { const w = z > 47 ? 4.2 : 5; line([TX + TH, -w, z], [TX + TH, w, z], "nf lo"); line([TX - w, TH, z], [TX + w, TH, z], "nf lo"); });
  box(TX - TH - 2, -TH - 2, TX + TH + 2, TH + 2, SILL, SILL + 3, 1, 1.4);

  // the belfry: three piers, the bell, the near pier
  const E = TH - 1.6, pier = (x, y) => box(TX + x - 1.7, y - 1.7, TX + x + 1.7, y + 1.7, SILL + 3, CAP, 0.6, 0.5);
  pier(-E, -E); pier(E, -E); pier(-E, E);
  const bell = mk("path", { class: "sil hi" }, g), lip = mk("path", { class: "nf hi" }, g);
  const beam = (o) => circ(1.3, 10).map((q) => P(TX + o * Q + q.u, o * Q + q.v, CAP - 3));
  mk("path", { d: poly(hull(beam(-15).concat(beam(15)))) }, g);
  pier(E, E);
  const spire = mk("g", {}, g), cap = solid(spire), cone = mk("path", { class: "sil" }, spire), hip = mk("path", { class: "nf lo" }, spire), ball = mk("path", {}, spire);

  const Z0 = CAP - 3, sw = spring(REST), up = spring(2);
  // the bell turns across the view, about the beam
  const ring = (r, z, a, n = 28) => circ(r, n).map((q) => {
    const dz = z - Z0, p = q.u * Math.cos(a) + dz * Math.sin(a), zz = Z0 - q.u * Math.sin(a) + dz * Math.cos(a);
    return P(TX + Q * p + Q * q.v, -Q * p + Q * q.v, zz);
  });
  let last = "";
  function draw() {
    const key = sw.x.toFixed(2) + "," + up.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = rad(-sw.x), pts = [];
    for (const [r, z] of [[2.5, Z0], [4.5, Z0 - 2], [5.6, Z0 - 8], [7, Z0 - 14], [9.4, Z0 - 18]]) pts.push(...ring(r, z, a));
    bell.setAttribute("d", poly(hull(pts))); lip.setAttribute("d", poly(ring(7.8, Z0 - 17.4, a)));
    const z = CAP + up.x, [c0, c1] = rings(TX - 17, -17, TX + 17, 17, 1, 1.4);
    put(cap, prism(P, front, c0, c1, z, z + 3));
    const tip = P(TX, 0, z + APEX);
    cone.setAttribute("d", poly(hull(ringAt(P, rrect(TX - 14.5, -14.5, TX + 14.5, 14.5, 1), z + 3).concat([tip]))));
    // the hip, and the courses of the spire's slates
    let d = open([P(TX + 14, 14, z + 3), tip]);
    for (const f of [0.17, 0.34, 0.51, 0.68]) { const w = 14.5 * (1 - f), h = z + 3 + (APEX - 3) * f; d += open([P(TX - w, w, h), P(TX + w, w, h), P(TX + w, -w, h)]); }
    hip.setAttribute("d", d);
    ball.setAttribute("d", poly(circ(2.2, 20).map((q) => [tip[0] + q.u * C.S, tip[1] + q.v * C.S])));
  }
  const B = register(stage, (dt) => { const m = stepS(sw, dt), n = stepS(up, dt); draw(); return m || n; });
  bag.add(B.unregister); draw();
  const rest = () => { sw.t = REST; up.t = 2; read.textContent = "rest"; B.wake(); };
  rest();
  bag.add(pointer(stage, {
    move: ([sx]) => {
      const f = clamp((sx - 200) / 120, -1, 1), deg = f * reach;
      sw.t = deg; up.t = 1 + (LIFT - 6) * Math.abs(f) + 5 * Math.abs(f) * reach / 34;
      read.textContent = Math.round(Math.abs(deg)) + "°"; B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "church",
  means: "A church with a steeple: the pointer across the frame swings the belfry's bell, and the spire lifts to show it.",
  rules: [3, 4, 5, 8],
  range: [16, 28, 34],
  tour: [[90, 180], [310, 180], [240, 120], null],
  mount,
});
