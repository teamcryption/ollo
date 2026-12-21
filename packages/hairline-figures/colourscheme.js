/**
 * Colour scheme: the corner of a room being painted. Three test panels, one
 * colour in three depths, hang on the wall by their right edges; a pole
 * roller stands against the other wall on the stripe it has just painted, with
 * open tins on the floor. The panel under the pointer swings out like a page
 * and shows the patch behind it; the others follow a little, staggered. At
 * rest the middle one is ajar, bright. The slider is how far they swing.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 116, Y = 78, H = 80, W = 30, T = 2, Z0 = 14, Z1 = 68, FAV = 1;
const HINGE = [38, 74, 110], SHADE = [4, 7, 12], REST = [14, 38, 8];
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-4, -4, -5], [X, Y, -5], [X, -4, -5], [-4, Y, -5], [-4, -4, H], [X, -4, H], [-4, Y, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);

  box(-4, -4, X, Y, -5, 0, 2, 1);
  box(-4, -4, 0, Y, 0, H, 1, 0.8);
  box(-4, -4, X, 0, 0, H, 1, 0.8);
  line(open([P(0.3, Y - 1, 5), P(0.3, 0.3, 5), P(X - 1, 0.3, 5)])); // the skirting

  // the stripe on the left wall, its foot left ragged by the roller, and the pole roller on it
  const wl = (y, z) => P(0.2, y, z);
  line(poly([wl(22, 66), wl(46, 66), wl(46, 24), wl(40, 24), wl(40, 18), wl(33, 18), wl(33, 27), wl(27, 27), wl(27, 21), wl(22, 21)]), "nf");
  for (const y of [28, 34, 40]) line(seg(wl(y, 64), wl(y, 30)));
  {
    const ends = [23, 45].map((y) => circ(3.6, 20).map((q) => P(4 + q.u, y, 62 + q.v)));
    const cage = [[4, 47, 62], [8, 49, 60], [9, 49, 54], [12, 36, 48], [13, 35, 43]].map((p) => P(...p));
    mk("path", { d: open(cage), class: "nf" }, g);
    mk("path", { d: poly(hull(ends[0].concat(ends[1]))), class: "sil" }, g);
    mk("path", { d: poly(ends[1]), class: "nf lo" }, g);
    const rod = (x, y, z, r) => circ(r, 10).map((q) => P(x + q.u, y + q.v, z));
    mk("path", { d: poly(hull(rod(13, 35, 44, 1.6).concat(rod(26, 34, 0.5, 1.6)))), class: "sil" }, g);
  }

  // the panels, hinged on their right edges; behind each, the patch it leaves on the wall
  const items = HINGE.map((hx, k) => {
    mk("path", { d: poly(fillet([P(hx - W + 2, 0.2, Z0 + 3), P(hx - 2, 0.2, Z0 + 3), P(hx - 2, 0.2, Z1 - 3), P(hx - W + 2, 0.2, Z1 - 3)], [4, 4, 4, 4])), class: "nf lo" }, g);
    return { k, hx };
  });
  for (const it of items) { const grp = mk("g", {}, g); it.sil = mk("path", { class: "sil" }, grp); it.paint = mk("path", { class: "nf" }, grp); it.lines = mk("path", { class: "nf lo" }, grp); it.a = tween(0); it.last = NaN; it.mid = P(it.hx - W / 2, 4, (Z0 + Z1) / 2); }

  function draw(it, deg) {
    if (deg === it.last) return;
    it.last = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const at = (u, z, t = T) => P(it.hx - u * c + t * s, 0.4 + u * s + t * c, z);
    const face = (t) => fillet([at(0, Z0, t), at(W, Z0, t), at(W, Z1, t), at(0, Z1, t)], [3, 3, 3, 3]);
    it.sil.setAttribute("d", poly(hull(face(0).concat(face(T)))));
    // the painted field: a straight top, a foot left uneven by the roller
    const a = 3.5, b = W - 3.5, m = (b - a) / 3, top = Z1 - 4, f = [[10, 15, 8], [12, 7, 13], [8, 12, 9]][it.k];
    const foot = [0, 1, 2].flatMap((j) => [at(a + j * m, Z0 + f[j]), at(a + (j + 1) * m, Z0 + f[j])]);
    it.paint.setAttribute("d", poly([at(b, top), at(a, top), ...foot]));
    const n = SHADE[it.k]; let d = "";
    for (let j = 1; j < n; j++) { const u = lerp(a, b, j / n); d += seg(at(u, top - 1), at(u, Z0 + f[Math.min(2, Math.floor((u - a) / m))] + 1)); }
    it.lines.setAttribute("d", d);
  }

  // the tins, open, with the paint standing in them, and a wire handle down the side
  function tin(x, y, r, h) {
    put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 1.2), 0, h));
    mk("path", { d: poly(ringAt(P, disc(x, y, r - 1.2), h)), class: "nf lo" }, g);
    mk("path", { d: poly(ringAt(P, disc(x, y, r - 2.6), h - 1.5)), class: "nf" }, g);
    const e0 = P(x - r * 0.707, y + r * 0.707, h - 4), e1 = P(x + r * 0.707, y - r * 0.707, h - 4), sag = h * 1.1;
    mk("path", { d: open(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [lerp(e0[0], e1[0], t), e0[1] + Math.sin(Math.PI * t) * sag]; })), class: "nf" }, g);
  }
  tin(58, 48, 9, 17); tin(86, 46, 11, 21); tin(64, 68, 7.5, 12);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The panel whose resting middle is nearest the pointer's x. */
  function hit([sx, sy]) {
    let best = -1, bd = 34;
    for (const it of items) { const d = Math.abs(it.mid[0] - sx); if (d < bd && Math.abs(it.mid[1] - sy) < 75) { bd = d; best = it.k; } }
    return best;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : FAV;
    act = a;
    for (const it of items) {
      const d = Math.abs(it.k - a);
      tset(it.a, a < 0 ? REST[it.k] : d === 0 ? amt : d === 1 ? amt * 0.32 : amt * 0.12, now, Math.abs(it.k - from) * 60);
      it.sil.classList.toggle("hi", it.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(amt) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "colourscheme",
  means: "Three painted test panels in the corner of a room: the one under the pointer swings out like a page, and the others follow a little.",
  rules: [2, 3, 5, 6],
  range: [50, 84, 105],
  tour: [[205, 150], [250, 160], [296, 163], null],
  mount,
});
