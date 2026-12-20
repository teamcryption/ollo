/**
 * Martial arts dojo: a timber hall with a matted floor, a rack of swords and
 * staffs, a big drum on its stand and a wall of sliding paper screens. The
 * screens slide apart where the pointer is and the bamboo garden shows behind.
 * At rest they stand a little open. The slider is how far they part.
 *
 * The pattern: a tween per screen, staggered from the pointer; the hit is the
 * pointer's place along the wall's own line, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, register, rings, solid, tset, tval, tdone, tween, disposer,
} = HL;

const S = 2.12, OX = -44, PW = 24, N = 4, Z0 = 3, Z1 = 41, WALL = 54;
const REST = [0, 13, 59, 72], OPEN = [[48, 48, 72, 72], [0, 0, 72, 72], [0, 0, 24, 24]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-62, -52, WALL + 5], [-62, 54, -6], [62, -52, -6], [62, 54, -6]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0, n = 24) => { const at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p); put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);
  // a limb: the hull of round joints [x, y, z, r]
  const limb = (js) => poly(hull(js.flatMap(([x, y, z, r]) => { const [a, b] = P(x, y, z); return Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * 0.4488), b + r * S * Math.sin(i * 0.4488)]); })));
  box(g, -62, -52, 62, 54, -6, 0, 2, 1.4);
  // the left wall: plaster between posts, with the rack hung on it
  box(g, -60, -50, -56, 52, 0, WALL, 0.8, 0.8);
  // the screen wall: a frame round one long opening, and the garden through it
  box(g, -60, -50, 60, -46, 0, WALL, 0.8, 0.8);
  face(g, [[OX, -46, Z0], [OX + 96, -46, Z0], [OX + 96, -46, Z1], [OX, -46, Z1]], "sil");
  for (const [x, w] of [[6, 1.6], [17, 1.2], [27, 1.8], [40, 1.3], [51, 1.7], [64, 1.2], [73, 1.8], [86, 1.4]]) {
    const u = OX + x;
    face(g, [[u - w, -46, Z0], [u + w, -46, Z0], [u + w, -46, Z1], [u - w, -46, Z1]]);
    for (const z of [12, 22, 32]) line(g, [[u - w, -46, z + (x % 5)], [u + w, -46, z + (x % 5)]], "nf");
    for (const [dz, s] of [[24, 1], [17, -1], [33, -1]]) { const z = dz + (x % 4); face(g, [[u + s * w, -46, z], [u + s * (w + 2.4), -46, z + 2.6], [u + s * (w + 5), -46, z + 2], [u + s * (w + 2.4), -46, z + 0.6]]); }
  }
  // the four screens, the odd ones on the nearer track
  const screens = [];
  for (const k of [0, 2, 1, 3]) {
    const y = k % 2 ? -43.2 : -44.8, p = mk("g", {}, g);
    const q = [[0, Z0], [PW, Z0], [PW, Z1], [0, Z1]].map(([u, z]) => [OX + u, y, z]);
    const sil = face(p, q, "sil"), b = 1.8, lo = 12;
    const pane = face(p, [[OX + b, y, lo], [OX + PW - b, y, lo], [OX + PW - b, y, Z1 - b], [OX + b, y, Z1 - b]], "nf");
    for (let i = 1; i < 4; i++) { const u = OX + b + ((PW - 2 * b) * i) / 4; line(p, [[u, y, lo], [u, y, Z1 - b]]); }
    for (let i = 1; i < 5; i++) { const z = lo + ((Z1 - b - lo) * i) / 5; line(p, [[OX + b, y, z], [OX + PW - b, y, z]]); }
    p.append(pane); // its frame lies over the ends of the lattice
    screens[k] = { k, p, sil, pane, tw: tween(REST[k]), drawn: NaN };
  }
  box(g, OX - 2, -46, OX + 98, -42, 0, Z0, 0.6, 0.5);
  box(g, OX - 2, -46, OX + 98, -42, Z1, Z1 + 3.4, 0.6, 0.5);
  // posts, and the long beams over them with their ends standing proud
  for (const x of [-52, 56]) box(g, x - 2.4, -46.4, x + 2.4, -42, 0, WALL, 0.6, 0.5);
  for (const y of [4, 49]) box(g, -56.4, y - 2.4, -52, y + 2.4, 0, WALL, 0.6, 0.5);
  box(g, -62, -51, -51, 56, WALL, WALL + 5, 0.8, 0.8);
  box(g, -62, -51, 64, -41, WALL, WALL + 5, 0.8, 0.8);
  // the mats: long ones laid round square corners, bordered
  const mat = (a, b, c, d) => { face(g, [[a, b, 0], [c, b, 0], [c, d, 0], [a, d, 0]], ""); line(g, [[a + 1.6, b + 1.6, 0], [c - 1.6, b + 1.6, 0], [c - 1.6, d - 1.6, 0], [a + 1.6, d - 1.6, 0], [a + 1.6, b + 1.6, 0]]); };
  for (const m of [[-30, -28, 14, -6], [14, -28, 36, 16], [36, -28, 58, 16], [-30, -6, -8, 38], [-8, -6, 14, 38], [14, 16, 58, 38]]) mat(...m);
  // the rack: two uprights on the left wall, swords and staffs across them
  for (const y of [13, 37]) box(g, -56, y - 1.2, -51, y + 1.2, 8, 47, 0.6, 0.4);
  for (let i = 0; i < 4; i++) {
    const z = 13 + i * 9.4, x = -50;
    if (i % 2) mk("path", { class: "sil", d: limb([[x, 8, z, 0.9], [x, 44, z, 0.9]]) }, g);
    else {
      const blade = [0, 0.25, 0.5, 0.75, 1].map((t) => [x, lerp(19, 45, t), z - 6 * t * (1 - t) + 1.5 * t]);
      mk("path", { class: "sil", d: poly([...blade.map(([a, b, c]) => P(a, b, c + 1)), ...blade.reverse().map(([a, b, c]) => P(a, b, c - 1))]) }, g);
      mk("path", { class: "sil", d: limb([[x, 7, z + 1.2, 1.1], [x, 17.5, z, 1.1]]) }, g);
      mk("path", { class: "sil", d: limb([[x, 18.4, z - 1.8, 0.7], [x, 18.4, z + 1.8, 0.7]]) }, g);
    }
  }
  // the drum, lying on a low stand with one skin to the room
  const DX = -40, DY = -22, DZ = 18, R = 11, skin = (x, r) => Array.from({ length: 40 }, (_, i) => P(x, DY + r * Math.cos(i * 0.15708), DZ + r * Math.sin(i * 0.15708)));
  for (const y of [DY - 8, DY + 8]) box(g, DX - 7, y - 1.3, DX + 7, y + 1.3, 0, 11, 0.6, 0.4);
  mk("path", { class: "sil", d: poly(hull([...skin(DX - 9, R - 1.5), ...skin(DX, R + 1), ...skin(DX + 9, R - 1.5)])) }, g);
  mk("path", { class: "", d: poly(skin(DX + 9, R - 1.5)) }, g);
  mk("path", { class: "nf lo", d: poly(skin(DX + 9, R - 3.4)) }, g);
  // two students on the mats, facing each other in a low stance
  const man = (x, y, f) => {
    const q = (u, v, z, r) => [x + u * f, y + v * f, z, r];
    for (const j of [[q(-6, -1, 1, 1.3), q(-1.5, 0, 10, 2)], [q(-1, -5, 10.6, 0), q(-1, -5, 10.6, 0)], [q(6, 1, 1, 1.3), q(4, 0.6, 6, 1.6), q(0, 0, 10, 2)], [q(-1, 0, 10, 2.4), q(0.4, 0, 18, 2.9)], [q(0, 2.4 * f, 18, 1.3), q(5, 2.6 * f, 15.5, 1.1), q(9, 1, 18, 1.1)], [q(0.8, 0, 23.4, 2.6)]].filter((j) => j[0][3]))
      mk("path", { class: "sil", d: limb(j) }, g);
    line(g, [q(-3, 1.4, 11.6, 0).slice(0, 3), q(2.6, 1.4, 11.6, 0).slice(0, 3)], "nf");
  };
  man(1, 5, 1);
  man(31, 5, -1);

  let over = null, amt = value;
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const s of screens) {
      const u = tval(s.tw, now);
      if (!tdone(s.tw, now)) m = true;
      if (Math.abs(u - s.drawn) < 0.01) continue;
      s.drawn = u;
      const a = P(0, 0, 0), b = P(u, 0, 0);
      s.p.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now(), slot = over === null ? 1 : clamp(Math.round(over / PW - 1), 0, 2);
    const closed = (k) => k * PW;
    const near = over === null ? 1 : slot === 2 ? 3 : 1;
    for (const s of screens) {
      const to = over === null ? REST[s.k] : lerp(closed(s.k), OPEN[slot][s.k], amt);
      tset(s.tw, to, now, over === null ? 0 : Math.abs(s.k - over / PW + 0.5) * 45);
      for (const el of [s.sil, s.pane]) el.classList.toggle("hi", s.k === near);
    }
    read.textContent = over === null ? "rest" : Math.round(2 * PW * amt * 3.8) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      // the pointer's place along the screens, read from its screen x on their line
      const a = P(OX, -44, 0)[0], b = P(OX + 96, -44, 0)[0], u = ((p[0] - a) / (b - a)) * 96;
      over = u < -20 || u > 116 || p[1] > 290 ? null : clamp(u, 0, 96);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "martialartsdojo",
  means: "A martial arts dojo: the paper screens slide apart at the pointer and the bamboo garden shows behind them.",
  rules: [1, 2, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[327, 172], [273, 145], [207, 112], null],
  mount,
});
