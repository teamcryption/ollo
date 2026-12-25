/**
 * Security light: the corner of a house, hipped roof, door, windows, with a
 * floodlight and its round motion sensor on a bracket under the eaves, and a
 * path of stepping stones across the yard. The pointer is the movement the
 * sensor catches: the lamp head pans and tilts to it on a spring, a dashed
 * beam falls to a pool on the ground, and the stone nearest the pool is
 * bright. At rest the lamp watches the path. The slider is how fast it turns.
 *
 * The pattern: a continuous aim on the ground's plane, which never moves; the
 * lamp head is the hull of a turned box, its lens face drawn only facing us.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const STONES = [[-25, 9], [-15, 18], [-3, 25], [10, 29], [22, 31], [34, 33]];
const REST = 0, LAMP = [7, 7, 36], WH = 44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 1.95, C = Cam(45, 0.5, S);
  fit(C, [[-38, -38, -3], [44, -38, -3], [-38, 44, -3], [44, 44, -3], [-18, -18, 64]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const flat = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  flat(-38, -38, 44, 44, -3, 0, 5, 2.2);
  flat(-36, -36, 0, 0, 0, WH, 1.5, 0.8);
  // hipped roof: a foot ring under the eaves, a short ridge on top
  const foot = rrect(-39, -39, 3, 3, 1.5, 4), top = rrect(-22, -20, -14, -16, 1, 4), inner = rrect(-21.2, -19.2, -14.8, -16.8, 0.6, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, WH).concat(ringAt(P, top, WH + 20)))), crease: open(ringAt(P, run(inner, front), WH + 20)) });
  mk("path", { class: "nf lo", d: seg(P(2.6, 2.6, WH), P(-14.4, -16.4, WH + 20)) + open([P(-39, 3, WH + 0.1), P(3, 3, WH + 0.1), P(3, -39, WH + 0.1)]) }, g);
  // door and windows on the two faces we see
  const onY = (x0, x1, z0, z1) => open([P(x0, 0, z0), P(x0, 0, z1), P(x1, 0, z1), P(x1, 0, z0)]);
  const onX = (y0, y1, z0, z1) => poly([P(0, y0, z0), P(0, y0, z1), P(0, y1, z1), P(0, y1, z0)]);
  mk("path", { class: "nf", d: onY(-30, -20, 0, 30) + onY(-15, -5, 18, 34) + onX(-29, -17, 18, 34) + onX(-12, -4, 18, 34) }, g);
  mk("path", { class: "nf lo", d: seg(P(-10, 0, 18), P(-10, 0, 34)) + seg(P(0, -23, 18), P(0, -23, 34)) + seg(P(0, -8, 18), P(0, -8, 34)) + seg(P(-15, 0, 26), P(-5, 0, 26)) }, g);
  flat(-31.5, 0, -18.5, 5, 0, 2, 1, 0.5);

  const stones = STONES.map(([x, y], i) => flat(x - 5, y - 3.6, x + 5, y + 3.6, 0, 1.4, 3.2, 1.1));
  const pool = mk("path", { class: "nf dash" }, g);
  const beam = mk("path", { class: "nf dash" }, g);

  // bracket, arm, sensor, lamp head
  flat(-1, -1, 3, 3, LAMP[2] - 4, LAMP[2] + 4, 1.2, 0.5);
  mk("path", { class: "nf sil", d: seg(P(1.5, 1.5, LAMP[2]), P(LAMP[0], LAMP[1], LAMP[2])) }, g);
  const sp = P(3.5, 3.5, LAMP[2] - 8);
  mk("ellipse", { class: "sil", cx: sp[0], cy: sp[1], rx: 2.8 * S, ry: 2.8 * S }, g);
  const head = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);

  const k0 = 100 * value, c0 = 18 * Math.sqrt(value);
  const tx = spring(STONES[REST][0], { k: k0, c: c0 }), ty = spring(STONES[REST][1], { k: k0, c: c0 });
  let over = false, drawn = "", lit = -1;

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const [px, py, pz] = LAMP, dx = tx.x - px, dy = ty.x - py, hd = Math.hypot(dx, dy) || 1;
    const psi = Math.atan2(dy, dx), th = Math.atan2(pz, hd);
    const a = [Math.cos(th) * Math.cos(psi), Math.cos(th) * Math.sin(psi), -Math.sin(th)];
    const b = [-Math.sin(psi), Math.cos(psi), 0];
    const c = [Math.sin(th) * Math.cos(psi), Math.sin(th) * Math.sin(psi), Math.cos(th)];
    const pt = (u, v, w) => P(px + a[0] * u + b[0] * v + c[0] * w, py + a[1] * u + b[1] * v + c[1] * w, pz + a[2] * u + b[2] * v + c[2] * w);
    const back = [pt(0, -7, -4.6), pt(0, 7, -4.6), pt(0, 7, 4.6), pt(0, -7, 4.6)];
    const face = [pt(7, -8, -5.4), pt(7, 8, -5.4), pt(7, 8, 5.4), pt(7, -8, 5.4)];
    const h = hull(back.concat(face));
    head.setAttribute("d", poly(fillet(h, h.map(() => 1.6), 3)));
    lens.setAttribute("d", a[0] + a[1] > -0.2 ? poly(fillet(face, [1.4, 1.4, 1.4, 1.4], 3)) : "");
    const ring = circ(13, 48).map((q) => P(tx.x + q.u, ty.x + q.v, 0.2));
    pool.setAttribute("d", poly(ring));
    beam.setAttribute("d", seg(face[0], P(tx.x - b[0] * 13, ty.x - b[1] * 13, 0.2)) + seg(face[1], P(tx.x + b[0] * 13, ty.x + b[1] * 13, 0.2)));
    read.textContent = over ? Math.round(th * 180 / Math.PI) + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m1 = stepS(tx, dt), m2 = stepS(ty, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function mark() {
    let near = REST, bd = Infinity;
    if (over) STONES.forEach(([x, y], i) => { const d = Math.hypot(x - tx.t, y - ty.t); if (d < bd) { bd = d; near = i; } });
    if (near !== lit) { lit = near; stones.forEach((s, i) => s.sil.classList.toggle("hi", i === near)); }
    drawn = "";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -40 && x < 46 && y > -40 && y < 46 && (x > 0 || y > 0);
      let ax = clamp(x, -28, 32), ay = clamp(y, -28, 32);
      if (ax < 14 && ay < 14) { if (ax > ay) ax = 14; else ay = 14; }
      tx.t = over ? ax : STONES[REST][0];
      ty.t = over ? ay : STONES[REST][1];
      mark();
    },
    leave: () => { over = false; tx.t = STONES[REST][0]; ty.t = STONES[REST][1]; mark(); },
  }));
  bag.add(() => svg.replaceChildren());
  mark();
  draw();
  return {
    set: (v) => { for (const s of [tx, ty]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "securitylight",
  means: "A floodlight on a house corner: it pans and tilts to the pointer, a beam falls on the yard, and the stone it lights is bright.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[201, 243], [250, 215], [150, 215], null],
  mount,
});
