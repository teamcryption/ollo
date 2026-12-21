/**
 * Frame wall: an optician's display, a tall panel on a low cabinet, with nine
 * pairs of glasses hanging from pegs in three rows, each pair a different
 * lens shape, round to square, hung a little askew. The pointer picks a pair
 * by where it hangs: it lifts off its peg toward the reader and levels out,
 * and the pairs beside it rock a little, staggered from it. At rest one pair
 * is half off its peg, bright. The slider is the stagger.
 *
 * The pattern: a grid on a face plane (depositboxes); the pick is the pair
 * whose resting middle is nearest the pointer on screen.
 */
const {
  Cam, fit, facing, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = [22, 56, 90], ROWS = [90, 64, 38], YW = 6, FAV = 4;
const RAD = [5.5, 1.5, 3, 4, 2.2, 5.5, 1, 3.5, 2.5], TILT = [-4, 3, -1, 5, 0, -3, 2, -5, 4], WD = [12, 13, 11, 12, 13, 12, 11, 13, 12];

function lens(cx, cz, w, h, r, a) {
  const pts = [], ca = Math.cos(a), sa = Math.sin(a);
  const corner = (ux, uz, a0) => { for (let j = 0; j <= 4; j++) { const t = a0 + (j / 4) * Math.PI / 2; pts.push([ux + r * Math.cos(t), uz + r * Math.sin(t)]); } };
  corner(w / 2 - r, h / 2 - r, 0); corner(-w / 2 + r, h / 2 - r, Math.PI / 2); corner(-w / 2 + r, -h / 2 + r, Math.PI); corner(w / 2 - r, -h / 2 + r, Math.PI * 1.5);
  return pts.map(([u, v]) => [cx + u * ca - v * sa, cz + u * sa + v * ca]);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-2, -2, 0], [114, 24, 0], [114, -2, 0], [-2, 24, 0], [-2, 0, 108], [114, 0, 108]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-2, -2, 114, 24, 0, 16, 3, 1.4);
  const doors = mk("path", { class: "nf lo" }, g);
  doors.setAttribute("d", seg(P(56, 24, 3), P(56, 24, 13)) + seg(P(50, 24, 8), P(53, 24, 8)) + seg(P(59, 24, 8), P(62, 24, 8)));
  box(0, 0, 112, YW, 16, 108, 2, 1);
  const pegs = mk("path", { class: "nf" }, g);
  let pd = "";
  ROWS.forEach((cz) => COLS.forEach((cx) => { pd += seg(P(cx, YW, cz + 7), P(cx, YW + 5, cz + 7)); }));
  pegs.setAttribute("d", pd);

  const frames = [];
  ROWS.forEach((cz, r) => COLS.forEach((cx, c) => {
    const k = r * 3 + c, grp = mk("g", {}, g);
    frames.push({ k, r, c, cx, cz, grp, arms: mk("path", { class: "nf lo" }, grp), sil: mk("path", { class: "sil" }, grp), rim: mk("path", { class: "nf lo" }, grp),
      y: tween(k === FAV ? 6 : 0), t: tween(TILT[k]), last: "" });
  }));
  function draw(f, y, tilt) {
    const key = y.toFixed(2) + "," + tilt.toFixed(2);
    if (key === f.last) return;
    f.last = key;
    const a = rad(tilt), w = WD[f.k], h = 9, yf = YW + 4 + y, zc = f.cz + y * 0.35, d = w / 2 + 2.2;
    const L = [-1, 1].map((s) => [f.cx + s * d * Math.cos(a), zc + s * d * Math.sin(a)]);
    const pr = (pts, yy) => pts.map(([x, z]) => P(x, yy, z));
    f.sil.setAttribute("d", L.map(([x, z]) => poly(pr(lens(x, z, w, h, RAD[f.k], a), yf))).join(""));
    f.rim.setAttribute("d", L.map(([x, z]) => poly(pr(lens(x, z, w - 2.4, h - 2.4, Math.max(RAD[f.k] - 1.2, 0.5), a), yf))).join("") +
      seg(P(L[0][0] + (w / 2) * Math.cos(a), yf, L[0][1] + (w / 2) * Math.sin(a) + 1.5), P(L[1][0] - (w / 2) * Math.cos(a), yf, L[1][1] - (w / 2) * Math.sin(a) + 1.5)));
    const ends = [-1, 1].map((s) => [f.cx + s * (d + w / 2) * Math.cos(a), zc + s * (d + w / 2) * Math.sin(a) + 2]);
    f.arms.setAttribute("d", ends.map(([x, z]) => seg(P(x, yf, z), P(x, YW + 0.5, z - 1.5))).join(""));
  }

  let top = -1;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of frames) { draw(f, tval(f.y, now), tval(f.t, now)); if (!tdone(f.y, now) || !tdone(f.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = frames.map((f) => P(f.cx, YW + 4, f.cz));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, sel = a < 0 ? FAV : a;
    act = a;
    const A = frames[from < 0 ? FAV : from];
    frames.forEach((f, k) => {
      const d = a < 0 ? 9 : Math.max(Math.abs(f.r - frames[a].r), Math.abs(f.c - frames[a].c));
      const delay = (Math.abs(f.r - A.r) + Math.abs(f.c - A.c)) * stag;
      tset(f.y, a < 0 ? (k === FAV ? 6 : 0) : d === 0 ? 16 : d === 1 ? 2 : 0, now, delay);
      tset(f.t, a === k ? 0 : d === 1 ? TILT[k] * 1.6 : TILT[k], now, delay);
      f.sil.classList.toggle("hi", k === sel);
    });
    if (sel !== top) { top = sel; g.appendChild(frames[sel].grp); }
    read.textContent = a < 0 ? "rest" : "frame " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "framewall",
  means: "An optician's wall of glasses on pegs: the pair under the pointer lifts off toward you, its neighbours rock after it.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[152, 122], [201, 101], [250, 218], null],
  mount,
});
