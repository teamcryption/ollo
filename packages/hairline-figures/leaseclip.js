/**
 * Lease: a clipboard holding a lease of five pages under its spring clip, a
 * pen lying beside them. The pages carry a house, lines of writing, a room
 * plan and a signature line. The pointer reads up the board: the farther up it
 * goes, the more pages turn over at the clip, one after another, the last one
 * turned bright. At rest the top page is lifting off the rest, its house
 * bright. The slider is the stagger.
 *
 * The pattern: a threshold along one axis (riffle); the hit is on the board's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BL = 116, BW = 84, HX = 15, LEN = 94, PA = 7, PB = 69, N = 4, SEE = 37, Z = 4;
const REST = [28, 13, 0, 0], STEPS = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, 0, 0], [BL, BW, 0], [BL, 0, 0], [0, BW, 0], [HX, PA, 86], [HX, PB, 86]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  box(g, 0, 0, BL, BW, 0, 3, 7, 1.6);

  // a page's shape: low, only its free end curls; turned, it bends up at the clip; at(s, y) is a point on it
  function shape(k, th) {
    const xs = [HX], zs = [Z + (N - k) * 0.7], ds = LEN / STEPS;
    for (let i = 0; i < STEPS; i++) {
      const t = (i + 0.5) / STEPS, stiff = Math.min(1, 0.25 + t * 2.6) * (1 + 0.22 * t);
      const a = rad(th * (t * t + (stiff - t * t) * clamp((th - 28) / 40, 0, 1)));
      xs.push(xs[i] + ds * Math.cos(a)); zs.push(zs[i] + ds * Math.sin(a));
    }
    return (s, y) => {
      const u = clamp(s / ds, 0, STEPS), i = Math.min(STEPS - 1, Math.floor(u)), f = u - i;
      return P(xs[i] + (xs[i + 1] - xs[i]) * f, y, zs[i] + (zs[i + 1] - zs[i]) * f);
    };
  }
  // what each page shows, as lists of [s, y] points; y runs from the page's right edge to its left
  const line = (s, a = 14, b = 62) => [[s, a], [s, b]];
  const house = (s, y, m) => [
    [[s + 8 * m, y - 11 * m], [s - 4 * m, y], [s + 8 * m, y + 11 * m]],
    [[s + 6 * m, y - 8 * m], [s + 20 * m, y - 8 * m], [s + 20 * m, y + 8 * m], [s + 6 * m, y + 8 * m]],
    [[s + 20 * m, y - 3 * m], [s + 11 * m, y - 3 * m], [s + 11 * m, y + 3 * m], [s + 20 * m, y + 3 * m]],
  ];
  const sign = () => { const w = []; for (let i = 0; i <= 90; i++) w.push([75 - 4.5 * Math.sin(i * 0.4) * (1 - i / 120), 60 - i * 0.26 - 1.6 * Math.sin(i * 0.8)]); return [w, line(83, 32, 63)]; };
  const plan = [[[14, 14], [14, 62], [50, 62], [50, 14], [14, 14]], [[14, 40], [28, 40]], [[36, 40], [50, 40]], [[34, 62], [34, 48]]];
  const MARKS = [
    [house(15, 38, 1.45), [line(50), line(57), line(64, 26, 62), ...sign()]],
    [[], [...plan, line(60), line(67), line(74, 30, 62)]],
    [[], [14, 22, 30, 38, 46, 54, 62, 70, 78].map((s, i) => line(s, i % 4 === 3 ? 34 : 14))],
    [[], [...plan.map((q) => q.map(([s, y]) => [s + 26, y])), line(14), line(22), line(30, 30, 62)]],
    [house(12, 52, 0.8), [line(38), line(46), line(54), line(62, 30, 62), ...sign()]],
  ];
  const pages = [];
  for (let k = N; k >= 0; k--) {
    const grp = mk("g", {}, g);
    pages[k] = { k, grp, sil: mk("path", { class: "sil" }, grp), lo: mk("path", { class: "nf lo" }, grp), mark: mk("path", { class: "nf" }, grp), th: tween(REST[k] || 0), last: NaN, up: false };
  }
  const clip = mk("g", {}, g);
  box(clip, 4, 20, HX + 1, 56, 3, 9, 2.5, 1.2);
  box(clip, 1, 27, 9, 49, 9, 14, 3, 1.2);
  const flips = mk("g", {}, g);
  // the pen: a rod lying along the board's edge, its tip toward us
  const rod = (xa, xb, r, q = r) => {
    const c = (x, m) => circ(m, 20).map((p) => P(x, 77 + p.u, 3 + 2.6 + p.v));
    mk("path", { class: "sil", d: poly(hull([...c(xa, r), ...c(xb, q)])) }, g);
  };
  rod(36, 88, 2.6); rod(88, 97, 2.6, 0.5); rod(33, 37, 2);

  function draw(p, th) {
    if (th === p.last) return;
    p.last = th;
    const at = shape(p.k, th), a = [], b = [], up = th > SEE;
    for (let i = 0; i <= STEPS; i++) { const s = (i / STEPS) * LEN; a.push(at(s, PA)); b.push(at(s, PB)); }
    p.sil.setAttribute("d", poly(fillet([...a, ...b.reverse()], [...a.map(() => 0), ...b.map(() => 0)].map((r, i) => (i === STEPS || i === STEPS + 1 ? 4 : r)), 4)));
    const dr = (l) => l.map((q) => open(q.map(([s, y]) => at(s, y)))).join("");
    p.mark.setAttribute("d", up ? "" : dr(MARKS[p.k][0]));
    p.lo.setAttribute("d", up ? "" : dr(MARKS[p.k][1]));
    // turned pages stand behind the next one, so they stack the other way
    if (up !== p.up) {
      p.up = up;
      for (const q of pages) if (q.up) flips.append(q.grp);
      if (!up) { const below = pages[p.k + 1]; below.grp.after(p.grp); }
    }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (let k = N; k >= 0; k--) { draw(pages[k], tval(pages[k].th, now)); if (!tdone(pages[k].th, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z);
    if (x < -12 || x > BL + 10 || y < -10 || y > BW + 10) return 0;
    return clamp(Math.ceil((HX + LEN - x) / (LEN / N)), 1, N);
  }
  let act = -1;
  function setActive(n) {
    if (n === act) return;
    const now = performance.now(), up = n > act;
    act = n;
    for (const p of pages) {
      const th = !n ? REST[p.k] || 0 : p.k < n ? 96 - 11 * p.k + 4 * (N - n) : p.k === n && n < N ? 12 : 0;
      tset(p.th, th, now, (up ? p.k : Math.abs(N - 1 - p.k)) * stag);
      p.sil.classList.toggle("hi", n > 0 && p.k === n - 1);
    }
    pages[0].mark.classList.toggle("hi", !n);
    read.textContent = n ? n + (n > 1 ? " pages" : " page") : "rest";
    B.wake();
  }
  setActive(0);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "leaseclip",
  means: "A lease on a clipboard: the farther up the board the pointer goes, the more of its pages turn over at the clip.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[271, 254], [218, 228], [153, 195], null],
  mount,
});
