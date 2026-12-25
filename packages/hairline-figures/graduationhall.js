/**
 * Graduation: a stage with two steps, a flowered arch and a lectern, and
 * three rows of folding chairs before it with a cap on every seat. The
 * pointer picks a seat: its cap flies up and tilts, and the caps round it
 * follow, lower and later the further they are. At rest one cap is already
 * in the air, bright. The slider is the stagger.
 *
 * The pattern: a field with a falloff; the pick is the seat whose rest
 * middle is nearest the pointer on screen.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, D = 112, SD = 36, SH = 9, NC = 4, NR = 3, GX = 28, GY = 23, X0 = 16, Y0 = 57, SEAT = 10, UP = 44, FAV = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, -5], [45, 15, 84]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));

  box(g, -3, -3, W + 3, D + 3, -5, 0, 5, 1.6);
  // the stage and its steps
  box(g, 4, 2, W - 4, SD, 0, SH, 4, 1.6);
  box(g, 78, SD - 1, 102, SD + 9, 0, 3, 1.2, 0.8);
  box(g, 78, SD - 1, 102, SD + 4.5, 3, 6, 1.2, 0.8);
  ln(g, seg(P(9, SD, 3), P(74, SD, 3)));

  // the arch: a round-headed band with real thickness, wound with blooms
  const AX = 54, AR = 25, AB = 5, AZ = SH + 32;
  const bow = (r, y) => [P(AX - r, y, SH), ...Array.from({ length: 25 }, (_, k) => P(AX - r * Math.cos(rad(k * 7.5)), y, AZ + r * Math.sin(rad(k * 7.5)))), P(AX + r, y, SH)];
  ln(g, poly([...bow(AR, 8), ...bow(AR - AB, 8).reverse()]), "");
  // the top of the band, seen from the front right: the gap between its two outer edges
  ln(g, poly([...bow(AR, 8), ...bow(AR, 15).reverse()]), "");
  ln(g, poly([...bow(AR - AB, 8), ...bow(AR - AB, 15).reverse()]), "");
  ln(g, poly([...bow(AR, 15), ...bow(AR - AB, 15).reverse()]), "sil");
  const bloom = (a, z0, r) => {
    const m = a === null ? P(AX - AR + AB / 2, 15.5, z0) : a === "r" ? P(AX + AR - AB / 2, 15.5, z0) : P(AX - (AR - AB / 2) * Math.cos(rad(a)), 15.5, AZ + (AR - AB / 2) * Math.sin(rad(a)));
    const u = r * C.S, pts = [];
    for (let k = 0; k < 40; k++) { const t = k * 9, q = u * (0.84 + 0.2 * Math.abs(Math.sin(rad(t * 2.5)))); pts.push([m[0] + q * Math.cos(rad(t)), m[1] + q * Math.sin(rad(t))]); }
    ln(g, poly(pts), "");
    ln(g, poly(Array.from({ length: 14 }, (_, k) => [m[0] + u * 0.3 * Math.cos(k * 0.4488), m[1] + u * 0.3 * Math.sin(k * 0.4488)])));
  };
  bloom(null, SH + 5, 4.4); bloom(null, SH + 15, 3.8); bloom(null, SH + 25, 4.4);
  for (const [a, r] of [[2, 3.8], [26, 4.6], [50, 3.8], [72, 4.6], [94, 4], [118, 4.6], [142, 3.8], [166, 4.6]]) bloom(a, 0, r);
  bloom("r", SH + 25, 3.8); bloom("r", SH + 15, 4.4); bloom("r", SH + 5, 4);

  // the lectern: a post on a foot, a slanted top with a sheet on it
  const LX = 54, LY = 25;
  box(g, LX - 8, LY - 5, LX + 8, LY + 6, SH, SH + 2, 2, 0.8);
  box(g, LX - 5.5, LY - 3, LX + 5.5, LY + 3, SH + 2, SH + 19, 1, 0.6);
  const desk = (z) => [[-9, -6, 5], [9, -6, 5], [9, 7, 0], [-9, 7, 0]].map(([x, y, h]) => P(LX + x, LY + y, SH + 18 + h + z));
  const dk = hull([...desk(0), ...desk(2.4)]);
  ln(g, poly(fillet(dk, dk.map(() => 2), 3)), "sil");
  ln(g, poly(fillet(desk(2.4).map((q) => [q[0], q[1]]), [3, 3, 3, 3], 3)));
  ln(g, open([P(LX + 4, LY - 4, SH + 25), P(LX + 4, LY - 5, SH + 31), P(LX + 3, LY - 1, SH + 34)]), "nf sil");

  // the chairs, backs to the viewer: crossed legs, a seat, two posts and a top rail
  const seats = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const x = X0 + c * GX, y = Y0 + r * GY;
    ln(g, [-5.6, 5.6].map((d) => seg(P(x + d, y - 5, 0), P(x + d, y + 5, SEAT)) + seg(P(x + d, y - 5, SEAT), P(x + d, y + 6, 0))).join(""), "nf");
    box(g, x - 6.6, y - 6, x + 6.6, y + 6, SEAT - 1.6, SEAT, 1.6, 0.8);
    ln(g, seg(P(x - 5.6, y + 6, SEAT - 1), P(x - 5.6, y + 7.4, SEAT + 5)) + seg(P(x + 5.6, y + 6, SEAT - 1), P(x + 5.6, y + 7.4, SEAT + 5)), "nf");
    box(g, x - 7, y + 6.6, x + 7, y + 8.2, SEAT + 3.4, SEAT + 6.6, 0.7, 0.3);
    seats.push({ i: r * NC + c, r, c, x, y: y - 1, z: tween(0), last: NaN, yaw: rad([8, -12, 16, -6, 12][(c + r * 2) % 5]) });
  }
  // the caps: a skull cap under a square board, a button and a tassel
  for (const s of seats) { s.el = mk("g", {}, g); s.skull = ln(s.el, "", ""); s.top = ln(s.el, "", "sil"); s.cr = ln(s.el, ""); s.tas = ln(s.el, "", "nf"); }
  function draw(s, z) {
    const t = z / UP, ty = -t * rad(15), tx = t * rad(s.c % 2 ? 16 : -14), yaw = s.yaw + t * 0.7, zc = SEAT + 5.5 + z;
    const at = (a, b, h) => {
      const x = a * Math.cos(yaw) - b * Math.sin(yaw), y = a * Math.sin(yaw) + b * Math.cos(yaw);
      const y1 = y * Math.cos(ty) - h * Math.sin(ty), h1 = y * Math.sin(ty) + h * Math.cos(ty);
      return P(s.x + x * Math.cos(tx) + h1 * Math.sin(tx), s.y + y1, zc - x * Math.sin(tx) + h1 * Math.cos(tx));
    };
    const disc = (r, h) => Array.from({ length: 20 }, (_, k) => at(r * Math.cos(k * Math.PI / 10), r * Math.sin(k * Math.PI / 10), h));
    s.skull.setAttribute("d", poly(hull([...disc(5, -5), ...disc(4.6, 0)])));
    const sq = rrect(-7.6, -7.6, 7.6, 7.6, 0.8, 3), hi = sq.map((q) => at(q.u, q.v, 1.3));
    s.top.setAttribute("d", poly(hull([...sq.map((q) => at(q.u, q.v, 0)), ...hi])));
    s.cr.setAttribute("d", poly(rrect(-6.5, -6.5, 6.5, 6.5, 0.6, 3).map((q) => at(q.u, q.v, 1.3))));
    const e = at(7.2, 2, 1.3), l = 5.5 * C.S, sw = t * 3 * C.S;
    s.tas.setAttribute("d", poly(disc(0.9, 1.5)) + open([at(0, 0, 1.6), e, [e[0] + sw, e[1] + l * 0.6], [e[0] + sw * 1.4 - 1.6, e[1] + l]]) + seg([e[0] + sw, e[1] + l * 0.6], [e[0] + sw * 1.4 + 1.6, e[1] + l]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of seats) { const z = tval(s.z, now); if (z !== s.last) { s.last = z; draw(s, z); } if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = seats.map((s) => P(s.x, s.y, SEAT + 5));
  function hit([sx, sy]) {
    let best = -1, bd = 64;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), n = a < 0 ? FAV : a, f = seats[n];
    act = a;
    let up = 0;
    for (const s of seats) {
      const d = Math.hypot(s.c - f.c, s.r - f.r), z = a < 0 ? (s.i === FAV ? 20 : 0) : UP * Math.max(0, 1 - d / 3.2) ** 1.15;
      if (z > 5) up++;
      tset(s.z, z, now, d * stag);
      s.top.classList.toggle("hi", s.i === n);
    }
    read.textContent = a < 0 ? "rest" : up + " caps";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "graduationhall",
  means: "A graduation: the cap on the seat under the pointer flies up before the stage, and the caps round it follow, lower and later.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 110],
  tour: [[141, 159], [150, 194], [195, 247], null],
  mount,
});
