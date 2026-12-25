/**
 * Roof inspection: a gabled house whose near slope is laid with round-ended
 * tiles, and a drone over it with its camera's view falling on the roof. The
 * drone flies to the pointer along the ridge and down the slope; the tiles
 * inside its view lift off the battens, less with distance. At rest it hovers
 * at one end, bright. The slider is how wide the camera sees.
 *
 * The pattern: a continuous follow (springs) with a falloff under it.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 42, Y = 23, H = 20, OV = 5, PITCH = 36 * Math.PI / 180, CO = 8, RO = 4, MAX = 9, FLY = 27;
const CP = Math.cos(PITCH), SP = Math.sin(PITCH), T = SP / CP;
const RIDGE = H + Y * T, LEN = (Y + OV) / CP, RX = X + 4, EAVE = H - OV * T, REST = [-22, LEN * 0.62];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-X - 8, -Y - 5, -3], [X + 12, -Y - 5, -3], [X + 12, Y + 13, -3], [-X - 8, Y + 13, -3], [-32, -8, RIDGE + FLY + 6], [32, 8, RIDGE + FLY + 6]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const qy = (x0, x1, z0, z1) => poly([P(x0, Y, z0), P(x1, Y, z0), P(x1, Y, z1), P(x0, Y, z1)]);
  const qx = (y0, y1, z0, z1) => poly([P(X, y0, z0), P(X, y1, z0), P(X, y1, z1), P(X, y0, z1)]);

  // plot, walls with the gable end, openings and step
  box(g, -X - 8, -Y - 5, X + 12, Y + 13, -3, 0, 5, 1.6);
  const end = (x) => [P(x, -Y, 0), P(x, Y, 0), P(x, Y, H), P(x, 0, RIDGE), P(x, -Y, H)];
  mk("path", { class: "sil", d: poly(hull(end(-X).concat(end(X)))) }, g);
  mk("path", { class: "nf lo", d: qy(-34, -20, 6, 15) + seg(P(-27, Y, 6), P(-27, Y, 15)) + qy(-6, 4, 0, 15) + qy(16, 32, 6, 15) + seg(P(24, Y, 6), P(24, Y, 15))
    + qx(-15, -4, 6, 16) + qx(4, 15, 6, 16) + poly(circ(3.6, 24).map((q) => P(X, q.u, H + 7 + q.v))) }, g);
  box(g, -8, Y, 6, Y + 5, 0, 1.6);

  // the roof: far slope, then the near slope's deck
  const at = (x, s, up = 0) => P(x, Y + OV - s * CP + up * SP, EAVE + s * SP + up * CP);
  mk("path", { class: "sil", d: poly(hull([-RX, RX].flatMap((x) => [P(x, 0, RIDGE), P(x, -Y - OV, EAVE), P(x, -Y - OV, EAVE + 2), P(x, 0, RIDGE + 2.4)]))) }, g);
  mk("path", { class: "sil", d: poly(hull([-RX, RX].flatMap((x) => [at(x, 0), at(x, LEN), at(x, LEN, 2), at(x, 0, 2)]))) }, g);

  // the tiles, painted from the ridge down
  const PW = (2 * RX - 2) / CO, PH = (LEN - 2) / RO, tiles = [];
  for (let r = RO - 1; r >= 0; r--) for (let c = 0; c < CO; c++) {
    tiles.push({ x: -RX + 1 + (c + 0.5) * PW, s: 1 + r * PH, el: mk("path", {}, g), sp: spring(0), last: NaN });
  }
  function lay(t) {
    const u = t.sp.x;
    if (u === t.last) return;
    t.last = u;
    const a = PW / 2 - 0.5, sh = (up) => fillet([at(t.x - a, t.s, up), at(t.x + a, t.s, up), at(t.x + a, t.s + PH - 1, up), at(t.x - a, t.s + PH - 1, up)], [9, 9, 1, 1], 5);
    t.el.setAttribute("d", poly(hull(sh(2 + u).concat(sh(3.2 + u)))));
  }

  // the camera's view, then the drone, drawn over the origin and moved
  const beam = mk("path", { class: "nf dash" }, g), patch = mk("path", { class: "nf dash" }, g), dg = mk("g", {}, g);
  const ring = (x, y, r, z) => ringAt(P, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  const parts = [], part = (d, cls = "sil") => parts.push(mk("path", { class: cls, d }, dg));
  const rotor = (x, y, a) => {
    part(poly(hull(ring(x, y, 1.4, 1).concat(ring(x, y, 1.4, 5)))));
    part(poly(ring(x, y, 8, 5)));
    mk("path", { class: "nf lo", d: seg(P(x - 7 * Math.cos(a), y - 7 * Math.sin(a), 5), P(x + 7 * Math.cos(a), y + 7 * Math.sin(a), 5)) }, dg);
  };
  const arm = (x, y) => part(poly(hull(ring(0, 0, 1.4, 2).concat(ring(x, y, 1.4, 2), ring(0, 0, 1.4, 3.6), ring(x, y, 1.4, 3.6)))));
  arm(-12, -12); arm(12, -12); arm(-12, 12);
  rotor(-12, -12, 0.5); rotor(12, -12, 1.4); rotor(-12, 12, 2.2);
  part(poly(hull(ring(0, 0, 3, -5).concat(ring(0, 0, 3, 0)))));
  parts.push(box(dg, -8, -6, 8, 6, 0, 6, 3.5, 1.4).sil);
  arm(12, 12); rotor(12, 12, 0.1);
  parts.forEach((e) => e.classList.add("hi"));

  const px = spring(REST[0]), ps = spring(REST[1]), O = P(0, 0, 0);
  let key = "";
  function fly() {
    const k = px.x + "," + ps.x + "," + wide;
    if (k === key) return;
    key = k;
    const y = Y + OV - ps.x * CP, z = RIDGE + FLY, q = P(px.x, y, z), lens = P(px.x, y, z - 5);
    dg.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    const w = wide * 0.55, s0 = clamp(ps.x - w, 0.5, LEN - 1), s1 = clamp(ps.x + w, 0.5, LEN - 1), x0 = clamp(px.x - w, -RX, RX), x1 = clamp(px.x + w, -RX, RX);
    const c = [at(x0, s0, 4 + MAX), at(x1, s0, 4 + MAX), at(x1, s1, 4 + MAX), at(x0, s1, 4 + MAX)];
    patch.setAttribute("d", poly(c));
    beam.setAttribute("d", c.map((p) => seg(lens, p)).join(""));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [px, ps]) if (stepS(s, dt)) m = true;
    for (const t of tiles) { if (stepS(t.sp, dt)) m = true; lay(t); }
    fly();
    return m;
  });
  bag.add(B.unregister);

  const mid = P(0, 0, 34);
  function aim(p) {
    const on = p && Math.abs(p[0] - mid[0]) < 165 && Math.abs(p[1] - mid[1]) < 140;
    if (on) {
      const [wx, wy] = unproj(C, p[0], p[1], (RIDGE + EAVE) / 2);
      px.t = clamp(wx, -32, 32); ps.t = clamp((Y + OV - wy) / CP, LEN * 0.3, LEN * 0.8);
    } else [px.t, ps.t] = REST;
    for (const t of tiles) { const f = clamp(1.25 - Math.hypot(t.x - px.t, t.s + PH / 2 - ps.t) / wide, 0, 1); t.sp.t = (on ? MAX : MAX * 0.6) * f; }
    read.textContent = on ? Math.round(8 + (px.t + 32) * 1.75) + " m²" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; aim(null); }, destroy: bag.dispose };
}

hairline({
  name: "roofinspection",
  means: "A drone inspecting a tiled roof: it flies to the pointer along the ridge, and the tiles in its camera's view lift.",
  rules: [1, 3, 5, 8],
  range: [14, 19, 26],
  tour: [[150, 150], [200, 170], [260, 190], null],
  mount,
});
