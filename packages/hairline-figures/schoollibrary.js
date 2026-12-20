/**
 * School library: a round reading corner on one slab. A low curved bookcase
 * of two shelves wraps the far side with a reading tree spreading over it,
 * and beanbags wait round a low table where a book lies open. The pointer
 * picks a place on the bookcase: the books there slide out of their shelf,
 * the furthest under the pointer and less to either side, staggered from it.
 * At rest one book is half drawn and bright. The slider is the stagger.
 *
 * The pattern: a wave along a row, bent round an arc; the pick is the book
 * whose rest spine is nearest the pointer on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 62, RI = 50, RO = 62, A0 = 150, A1 = 300, N = 15, TZ = 17, HT = 36, OUT = 16, FAV = 6;
const TALL = [12, 13.4, 11, 12.6, 13.6, 10.6, 13, 11.6, 13.2, 12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.92), RF = R0 + 12;
  const rim = [];
  for (let k = 0; k < 12; k++) rim.push([RF * Math.cos(rad(k * 30)), RF * Math.sin(rad(k * 30)), -5]);
  fit(C, [...rim, [-47, -47, 90]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (p, x, y, r, z0, z1, b = 1.2) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const at = (r, a, z) => P(r * Math.cos(rad(a)), r * Math.sin(rad(a)), z);
  const arc = (r, z, a0 = A0, a1 = A1) => Array.from({ length: 41 }, (_, k) => at(r, a0 + (a1 - a0) * k / 40, z));

  drum(g, 0, 0, RF, -5, 0, 2);
  ln(g, poly(ringAt(P, disc(0, 0, 40, 72), 0)));
  // the reading tree, rooted behind the bookcase and painted before it
  const o = P(-47, -47, 0), u = C.S, q = (x, z) => [o[0] + x * u, o[1] - z * u];
  ln(g, poly(fillet([[-6, 4], [-4, 30], [-15, 46], [-10, 48], [-0.5, 38], [9, 48], [14, 46], [4, 30], [6, 4]].map((v) => q(...v)), [3, 14, 3, 3, 6, 3, 3, 14, 3], 6)), "sil");
  const cloud = (cx, cz, r, n, ph) => {
    const pts = [];
    for (let k = 0; k < n; k++) for (let j = 0; j < 8; j++) { const a = ph + ((k + j / 8) / n) * Math.PI * 2, rr = r * (0.9 + 0.16 * Math.sin((j / 8) * Math.PI)); pts.push(q(cx + rr * Math.cos(a) * 1.15, cz + rr * Math.sin(a) * 0.86)); }
    ln(g, poly(pts), "sil");
    ln(g, [[-0.42, 0.2], [0.1, 0.42], [0.36, -0.1]].map(([x, z]) => open([-1, -0.5, 0, 0.5, 1].map((t) => q(cx + r * (x + t * 0.15), cz + r * (z - 0.07 * t * t))))).join(""));
  };
  cloud(1, 64, 18, 8, 0.2); cloud(-18, 52, 15, 7, 0.5); cloud(18, 53, 14.5, 7, 0.1);

  // the bookcase: its back, then each board with the books that stand on it
  const board = (z) => {
    const d = (r, a, zz) => at(r, a, zz), o = arc(RO, z + 2.4), i = arc(RI, z + 2.4).reverse();
    ln(g, poly([...o, d(RI, A1, z), ...arc(RI, z).reverse(), d(RO, A0, z)]), "");
    ln(g, open(i));
  };
  ln(g, poly([...arc(RO, HT), ...arc(RO, 0).reverse()]), "sil");
  const books = [];
  for (let t = 0; t < 2; t++) {
    board(t * TZ);
    const row = [];
    for (let k = 0; k < N; k++) {
      const a = A0 + 3.5 + (k + 0.5) * (A1 - A0 - 7) / N, h = TALL[(k * 3 + t * 4) % 10];
      row.push({ i: t * N + k, t, k, a, h, z: t * TZ + 2.4, s: tween(0), last: NaN });
    }
    // far to near: the middle of the arc first, its ends last
    row.sort((p, q) => Math.cos(rad(p.a - 45)) - Math.cos(rad(q.a - 45)));
    for (const b of row) { b.el = mk("g", {}, g); b.sil = ln(b.el, "", ""); b.spine = ln(b.el, ""); b.band = ln(b.el, ""); books.push(b); }
  }
  books.sort((p, q) => p.i - q.i);
  // the end panels and the top board
  const cap = (a) => ln(g, poly(fillet([at(RI - 0.6, a, 0), at(RO, a, 0), at(RO, a, HT), at(RI - 0.6, a, HT)], [1, 1, 1, 1], 3)), "");
  cap(A0); cap(A1);
  ln(g, poly([...arc(RO + 0.8, HT + 2.4, A0 - 1, A1 + 1), at(RI - 1.4, A1 + 1, HT + 2.4), at(RI - 1.4, A1 + 1, HT), ...arc(RI - 1.4, HT, A0 - 1, A1 + 1).reverse(), at(RO + 0.8, A0 - 1, HT)]), "sil");
  ln(g, open(arc(RI - 1.4, HT + 2.4, A0 - 1, A1 + 1)));

  function draw(b, s) {
    const ca = Math.cos(rad(b.a)), sa = Math.sin(rad(b.a)), r0 = RI + 1.5 - s, r1 = RI + 10, w = Math.min(3.7, r0 * 0.081);
    const p = (r, u, z) => P(r * ca - u * sa, r * sa + u * ca, z);
    const c = []; for (const r of [r0, r1]) for (const u of [-1, 1]) for (const z of [b.z, b.z + b.h]) c.push(p(r, u * (r === r0 ? w : 3.7), z));
    const h = hull(c);
    b.sil.setAttribute("d", poly(fillet(h, h.map(() => 1.6), 3)));
    b.spine.setAttribute("d", poly(fillet([p(r0, -w, b.z), p(r0, w, b.z), p(r0, w, b.z + b.h), p(r0, -w, b.z + b.h)], [1.6, 1.6, 1.6, 1.6], 3)));
    b.band.setAttribute("d", [0.24, 0.76].map((f) => seg(p(r0, -w + 0.6, b.z + b.h * f), p(r0, w - 0.6, b.z + b.h * f))).join(""));
  }

  // the middle of the room: a low round table with a book lying open on it
  drum(g, 0, 0, 5, 0, 8, 0.8);
  drum(g, 0, 0, 14, 8, 10.4, 1.4);
  const pg = (x, y, z) => P(x * 0.94 - y * 0.34, x * 0.34 + y * 0.94, 10.6 + z);
  ln(g, poly(fillet([pg(-8, -5.5, 0.6), pg(-4, -5.5, 2), pg(0, -5.5, 0.4), pg(4, -5.5, 2), pg(8, -5.5, 0.6), pg(8, 5.5, 0.6), pg(4, 5.5, 2), pg(0, 5.5, 0.4), pg(-4, 5.5, 2), pg(-8, 5.5, 0.6)], [1, 6, 1, 6, 1, 1, 6, 1, 6, 1], 4)), "");
  ln(g, seg(pg(0, -5.5, 0.4), pg(0, 5.5, 0.4)) + [-2.4, 0.4, 3].map((y) => seg(pg(-6.6, y, 1.2), pg(-2, y, 1.3)) + seg(pg(2, y, 1.3), pg(6.6, y, 1.2))).join(""));

  // the beanbags: a sagging bag with a dent and a seam
  const bean = (x, y, r) => {
    const m = P(x, y, 0), f = (a, b) => [m[0] + a * r * u, m[1] - b * r * u];
    ln(g, poly(fillet([f(-1.05, 0.02), f(-0.8, -0.42), f(0, -0.56), f(0.8, -0.42), f(1.05, 0.02), f(0.72, 0.62), f(0.28, 1.16), f(-0.26, 1.16), f(-0.72, 0.62)], [9, 12, 14, 12, 9, 12, 7, 7, 12].map((k) => k * r / 9), 6)), "sil");
    ln(g, open(Array.from({ length: 13 }, (_, k) => { const t = -1 + k / 6; return f(t * 0.6, 0.2 + 0.28 * t * t); })) + open([f(0.02, 1.1), f(0.1, 0.7), f(0.02, 0.24)]) + open([f(-0.5, 0.1), f(-0.46, -0.18), f(-0.34, -0.42)]));
  };
  bean(-12, 40, 12.5); bean(40, -12, 12.5); bean(36, 36, 13.5);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of books) { const s = tval(b.s, now); if (s !== b.last) { b.last = s; draw(b, s); } if (!tdone(b.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = books.map((b) => at(RI, b.a, b.z + b.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 80;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), n = a < 0 ? FAV : a, c = books[n];
    act = a;
    for (const b of books) {
      const d = Math.abs(b.k - c.k), own = b.t === c.t;
      const s = a < 0 ? (b.i === FAV ? 12 : (b.k * 5 + b.t * 3) % 7 === 0 ? 3 : 0) : own ? [OUT, 13.5, 11.5, 9.5, 7.5, 5, 3][d] || 0 : [12, 11, 9.5, 8, 6, 4, 2][d] || 0;
      tset(b.s, s, now, d * stag);
      b.sil.setAttribute("class", b.i === n ? "sil hi" : "");
      b.spine.setAttribute("class", b.i === n ? "nf hi" : "nf lo");
    }
    read.textContent = a < 0 ? "rest" : `book ${c.t + 1}·${c.k + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "schoollibrary",
  means: "A school library under a reading tree: books slide out of the curved shelves under the pointer, less to either side of it.",
  rules: [1, 2, 3, 5],
  range: [0, 35, 70],
  tour: [[112, 167], [214, 144], [290, 173], null],
  mount,
});
