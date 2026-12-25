/**
 * Newspaper office: a two-wall newsroom. Eight page proofs hang in two rows on
 * the page wall, the archive stands against the other wall with its bound
 * volumes, and two desks, a tied bundle of papers and a tall bin of rolled
 * proofs fill the floor. The proofs near the pointer flip up on their top
 * edge, showing the page pinned beneath. At rest one proof hangs open, bright.
 * The slider is how far a proof may flip.
 *
 * The pattern: a falloff over a field on a wall (terrain), one spring per
 * proof; the pick is by each proof's resting middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Builders for boxes, drums, rods and marks on a plane, all from world points. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (p, cls, d = "") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.7) : null, z0, z1));
    return s;
  };
  const rodD = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 14).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const faceD = (pts, r = 1.2) => poly(fillet(pts.map((a) => P(...a)), pts.map(() => r * S), 4));
  const lineD = (...pts) => open(pts.map((a) => P(...a)));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => faceD([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => faceD([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const top = (z, x0, y0, x1, y1, r = 0.8) => faceD([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  return { C, P, front, g, path, box, drum, rodD, faceD, lineD, fy, fx, top };
}
/** A slab and two back walls standing on it as one L. */
function room(K, W, D, H, T = 4) {
  const { P, g, box, faceD, lineD } = K, b = 0.9;
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: faceD([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 1.2),
    crease: lineD([W - b, -b, H], [-b, -b, H], [-b, D - b, H]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}
const W = 128, D = 112, H = 82, PW = 20, PH = 27, X0 = 27, FAV = 2, REST = [0.03, 0.01, 0.5, 0.08, 0, 0.06, 0.02, 0.04];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.62;
  const K = kit(svg, S, [[-4, -4, H], [W, -4, 0], [-4, D, 0], [W, D, -4], [W, -4, H], [-4, D, H]]);
  const { P, g, path, box, drum, rodD, faceD, lineD, fy, fx } = K;
  let reach = value;
  room(K, W, D, H);

  // the archive: a case on the side wall, three shelves of bound volumes
  box(g, 0, 22, 15, 100, 0, 66, 1.6);
  [[4, 17], [24, 17], [44, 18]].forEach(([z, h], r) => {
    path(g, "", fx(15, 25, z, 97, z + h, 0.8));
    const n = [5, 6, 4][r];
    for (let i = 0, y = 27; i < n; i++) {
      const w = 10, t = h - 2.5 - ((i * 5 + r * 3) % 4) * 1.2;
      path(g, "", fx(15, y, z, y + w, z + t, 0.7));
      y += w + 0.5 + (i === 2 ? 5 : 0);
    }
  });

  // the page wall: a rail, and for each place the page beneath and the proof over it
  const pages = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const k = pages.length, x = X0 + c * (PW + 4), z = 45 - r * (PH + 4);
    path(g, "", fy(0, x, z, x + PW, z + PH, 0.6));
    path(g, "", fy(0, x + 3, z + 10, x + PW - 3, z + PH - 4, 0.5));
    path(g, "nf lo", lineD([x + 3, 0, z + 6.5], [x + PW - 3, 0, z + 6.5]) + lineD([x + 3, 0, z + 3.5], [x + PW - 8, 0, z + 3.5]));
    pages.push({ k, x, z: z + PH, at: P(x + PW / 2, 0, z + PH / 2), sp: spring(REST[k]), last: NaN });
  }
  for (const p of pages) {
    const G = mk("g", {}, g);
    p.E = ["sil", "", "nf lo"].map((c) => path(G, c));
    box(G, p.x + PW / 2 - 3, 0, p.x + PW / 2 + 3, 2, p.z - 1.5, p.z + 1.5, 0.5, 0.4);
  }
  // each proof's layout: a headline, a picture, and columns, in page units across and down
  const PIC = [[2, 9, 11, 17], [8, 9, 18, 18], [2, 9, 18, 17], [2, 13, 10, 22]];
  function draw(p, t) {
    const a = t * 1.8, at = (u, v) => [p.x + u, 1 + v * Math.sin(a) + 0.8 * Math.sin(v / PH * Math.PI) * t * 3, p.z - v * Math.cos(a)];
    const edge = (u) => Array.from({ length: 9 }, (_, i) => at(u, PH * i / 8));
    p.E[0].setAttribute("d", poly(edge(0).concat(edge(PW).reverse()).map((q) => P(...q))));
    // past the line of sight only the back of the sheet shows, so its print goes
    const seen = Math.cos(a) * 0.612 + Math.sin(a) * 0.5 > 0 && t < 0.97;
    const [x0, y0, x1, y1] = PIC[p.k % 4];
    p.E[1].setAttribute("d", seen ? faceD([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], 0.5) : "");
    const ln = [[2, 18, 3], [2, 14, 6]];
    for (let v = 20; v < 26; v += 2.4) ln.push([2, 9, v + (p.k % 4 === 3 ? 4 : 0)], [11, 18, v]);
    p.E[2].setAttribute("d", seen ? ln.filter((q) => q[2] < 26).map(([u0, u1, v]) => lineD(at(u0, v), at(u1, v))).join("") : "");
  }

  // a newsroom desk with a screen facing the chair, a keyboard and a paper
  const desk = (x, y) => {
    for (const [a, b] of [[x + 1, y + 1], [x + 35, y + 1]]) box(g, a, b, a + 4, b + 18, 0, 17, 0.8, 0.5);
    box(g, x, y, x + 40, y + 20, 17, 19.5, 1.4);
    box(g, x + 11, y + 4, x + 19, y + 8, 19.5, 21, 0.8, 0.4); box(g, x + 5, y + 5, x + 25, y + 7, 23, 37, 1); path(g, "nf lo", fy(y + 7, x + 6.6, 24.6, x + 23.4, 35.4));
    box(g, x + 7, y + 11, x + 23, y + 16, 19.5, 20.6, 0.8, 0.5);
    path(g, "", K.top(19.6, x + 28, y + 5, x + 37, y + 16)); path(g, "nf lo", lineD([x + 30, y + 8, 19.6], [x + 35, y + 8, 19.6]) + lineD([x + 30, y + 10.5, 19.6], [x + 35, y + 10.5, 19.6]));
  };
  desk(78, 34);
  // the bundles: folded papers tied with string
  const bundle = (x, y, z, n) => {
    for (let i = 0; i < n; i++) box(g, x + (i % 2) * 0.8, y - (i % 3) * 0.5, x + 24, y + 18, z + i * 3, z + i * 3 + 3, 1.2, 0.8);
    const t = z + n * 3;
    path(g, "", K.top(t, x + 4, y + 8, x + 12, y + 15, 0.5)); path(g, "nf lo", lineD([x + 4, y + 4, t], [x + 20, y + 4, t]) + [9, 12, 15].map((v) => lineD([x + 14, y + v, t], [x + 20, y + v, t])).join(""));
  };
  // the bin of rolled proofs
  for (const [x, y, h] of [[30, 52, 38], [36, 50, 44], [33, 57, 34], [39, 56, 40]]) drum(g, x, y, 2.4, 6, h);
  drum(g, 35, 54, 8.5, 0, 20);
  desk(30, 80); bundle(88, 74, 0, 5);

  const B = register(stage, (dt) => {
    let m = false;
    for (const p of pages) {
      if (stepS(p.sp, dt)) m = true;
      if (Math.abs(p.sp.x - p.last) < 1e-3) continue;
      p.last = p.sp.x; draw(p, Math.max(0, p.sp.x));
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = FAV, bd = Infinity;
    if (over) for (const p of pages) { const d = Math.hypot(p.at[0] - over[0], p.at[1] - over[1]); if (d < bd) { bd = d; near = p.k; } }
    const q = pages[near].at, far = Math.max(0, bd - 24);
    let open = 0;
    for (const p of pages) {
      const d = Math.hypot(p.at[0] - q[0], p.at[1] - q[1]);
      p.sp.t = over ? clamp(reach * Math.max(0.04, Math.exp(-((d / 100) ** 2))) * Math.exp(-((far / 130) ** 2)), 0, 1) : REST[p.k];
      if (p.sp.t > 0.3) open++;
      p.E[0].classList.toggle("hi", p.k === near);
    }
    read.textContent = over ? open + " pages" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "newspaperoffice",
  means: "A newsroom with its page wall: the proofs near the pointer flip up on their top edge, showing the page beneath.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.1],
  tour: [[233, 92], [261, 106], [316, 177], null],
  mount,
});
