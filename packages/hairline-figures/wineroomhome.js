/**
 * Hidden bookcase room: an open-top cutaway, a living corner in front with
 * an armchair and side table, and a partition of shelves in five pivoting
 * sections; behind it a small study with a desk, chair and window. The
 * pointer turns the section nearest it on its centre pin, its neighbours a
 * little less, opening glimpses of the study. At rest the middle section
 * stands ajar, bright. The slider is how far the turn spreads.
 *
 * The pattern: a row answering distance (terrain), one spring a section,
 * picked on a fixed plane at shelf height, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, seg, spring, stepS, unproj, poly,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 110, Y = 86, WH = 20, PY = 46, PT = 6, BH = 25, N = 5, CELL = 21, X0 = 2.5, FAV = 2, REST = 22, MAX = 88;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, -4], [X, Y, -4], [X, 0, -4], [0, Y, -4], [0, 0, WH + 6], [X, PY, BH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const rect = (pts) => poly(pts.map((q) => P(...q)));

  // slab, the two back walls with the study window, the study: desk, lamp, chair
  box(0, 0, X, Y, -4, 0, 3, 1.4);
  box(0, 0, X, 4, 0, WH, 1, 0.8);
  box(0, 4, 4, Y, 0, WH, 1, 0.8);
  line(rect([[40, 4, 8], [72, 4, 8], [72, 4, 17], [40, 4, 17]]) + seg(P(56, 4, 8), P(56, 4, 17)), "nf");
  box(38, 8, 74, 22, 11, 13, 1, 0.6);
  box(39, 9, 42, 21, 0, 11, 0.6, 0.4); box(70, 9, 73, 21, 0, 11, 0.6, 0.4);
  box(64, 11, 68, 15, 13, 14, 1.5, 0.5); box(65.5, 12.5, 66.5, 13.5, 14, 22, 0.4, 0.2); box(62, 10, 70, 16, 22, 25, 2, 0.6);
  box(50, 26, 62, 36, 0, 8, 1.5, 0.7); box(50, 26, 62, 29, 8, 20, 1, 0.6);

  // the partition: fixed posts and five turning sections of shelves
  const secs = [];
  for (let k = 0; k <= N; k++) {
    const x = X0 + k * CELL;
    box(x - 1.5, PY, x + 1.5, PY + PT, 0, BH + 2, 0.6, 0.5);
    if (k === N) break;
    const el = solid(g), shelves = mk("path", { class: "nf lo" }, el.g);
    secs.push({ k, el, shelves, cx: x + CELL / 2, s: spring(k === FAV ? REST : 0), last: -1 });
  }
  const ring = rrect(-8.5, -PT / 2, 8.5, PT / 2, 1, 4), inner = rrect(-7.8, -PT / 2 + 0.7, 7.8, PT / 2 - 0.7, 0.3, 4);
  const turn = (r, cx, a) => { const c = Math.cos(a), s = Math.sin(a); return r.map((q) => ({ u: cx + q.u * c - q.v * s, v: PY + PT / 2 + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  function draw(b) {
    const deg = b.s.x;
    if (Math.abs(deg - b.last) < 0.02) return; b.last = deg;
    const a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    put(b.el, prism(P, front, turn(ring, b.cx, a), turn(inner, b.cx, a), 0.5, BH - 0.5));
    const at = (u, z) => P(b.cx + u * c - (PT / 2) * s, PY + PT / 2 + u * s + (PT / 2) * c, z);
    let d = "";
    for (const z of [7, 13.5, 20]) d += seg(at(-7.6, z), at(7.6, z));
    for (const [u, z, h] of [[-5, 1, 5], [-2, 1, 4.5], [3, 7.5, 5], [5.5, 7.5, 4], [-4, 14, 5]]) d += seg(at(u, z), at(u, z + h));
    b.shelves.setAttribute("d", d);
  }

  // the living corner in front: armchair and side table
  box(84, 62, 104, 80, 0, 7, 3, 1); box(84, 76, 104, 80, 7, 18, 1.5, 0.8); box(84, 62, 88, 80, 7, 12, 1.5, 0.8); box(100, 62, 104, 80, 7, 12, 1.5, 0.8);
  box(66, 66, 76, 76, 0, 1.5, 4, 0.8); box(69.5, 69.5, 72.5, 72.5, 1.5, 12, 1, 0.4); box(66, 66, 76, 76, 12, 13.5, 4, 0.8);

  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of secs) { if (stepS(b.s, dt)) moving = true; draw(b); }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function aim(p) {
    let x = null;
    if (p) { const [wx, wy] = unproj(C, p[0], p[1], BH / 2); if (wx > -4 && wx < X + 4 && wy > 20 && wy < Y) x = wx; }
    const a = x === null ? -1 : clamp(Math.floor((x - X0) / CELL), 0, N - 1);
    for (const b of secs) {
      const d = x === null ? 0 : Math.abs(b.cx - x) / (CELL * (1 + reach));
      b.s.t = x === null ? (b.k === FAV ? REST : 0) : MAX * Math.max(0.06, Math.exp(-d * d));
      b.el.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    if (a !== act) { act = a; read.textContent = a < 0 ? "rest" : Math.round(secs[a].s.t) + "°"; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "wineroomhome",
  means: "A shelf partition hiding a small study: the section nearest the pointer turns on its pin, its neighbours a little less.",
  rules: [1, 2, 3, 5, 8],
  range: [0, 0.6, 1.4],
  tour: [[133, 116], [192, 146], [251, 176], null],
  mount,
});
