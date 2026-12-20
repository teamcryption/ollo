/**
 * Page not found: a browser window standing as a slab, its bottom corner
 * broken off along a jagged line, and a little rover on the far side of the
 * lost piece. Moving the pointer towards the window drives the rover up to
 * the piece, then the two of them home until the page is whole. At rest the
 * piece stands apart, bright. The slider is how far the piece has strayed.
 *
 * The pattern: one continuous travel along x, read on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 88, H = 66, Y0 = 0, Y1 = 11, ROLL = 19, RX = 91, FAR = 28;
const CRACK = [[46, 0], [51, 11], [58, 12], [61, 25], [70, 26], [75, 38], [88, 42]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-7, -7, -5], [RX + FAR + ROLL + 34, 24, -5], [-7, 24, -5], [RX + FAR + ROLL + 34, -7, -5], [0, Y0, H]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, z0, z1, b = 1) => {
    const [a, c] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  // a plate cut to any outline in x and z (anticlockwise), as thick as the slab.
  // The sides along the crack go to `far`, the rest to `near`: home, each hides the other's
  function cut(far, near, pts) {
    const n = pts.length, seen = pts.map((a, i) => { const b = pts[(i + 1) % n]; return 0.612 * (b[1] - a[1]) - 0.5 * (b[0] - a[0]) > 1e-6; });
    const N = (q) => P(q[0], Y1, q[1]), F = (q) => P(q[0], Y0, q[1]), next = (i) => pts[(i + 1) % n];
    const q = ["", ""], back = ["", ""];
    let inner = "", outer = "";
    pts.forEach((a, i) => {
      const b = next(i), was = seen[(i + n - 1) % n], k = (a[0] > W - 0.9 && b[0] > W - 0.9) || a[1] > 50 ? 1 : 0;
      if (seen[i]) { q[k] += poly([N(a), N(b), F(b), F(a)]); back[k] += seg(F(a), F(b)); inner += seg(N(a), N(b)); } else outer += seg(N(a), N(b));
      if (seen[i] !== was) back[k] += seg(N(a), F(a));
    });
    const e = [far, near].map((par, k) => { mk("path", { class: "fo", d: q[k] }, par); return mk("path", { class: "nf sil", d: back[k] }, par); });
    mk("path", { class: "fo", d: poly(pts.map(N)) }, near);
    mk("path", { class: "nf lo", d: inner }, near);
    e.push(mk("path", { class: "nf sil", d: outer }, near));
    return e;
  }
  const face = (x, z) => P(x, Y1, z);
  const frame = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 4).map((q) => face(...q)));
  const disc = (x, y, z, r, n = 24) => Array.from({ length: n }, (_, i) => P(x + r * Math.cos((i / n) * 6.2832), y, z + r * Math.sin((i / n) * 6.2832)));

  box(g, -7, -7, RX + FAR + ROLL + 34, 24, 8, -5, 0, 1.6);
  // where the corner belongs, marked on the board
  mk("path", { class: "nf dash", d: seg(P(W, Y1 + 5, 0), P(RX + FAR + ROLL + 26, Y1 + 5, 0)) }, g);
  const winFar = mk("g", {}, g), bitFar = mk("g", {}, g), win = mk("g", {}, g), bit = mk("g", {}, g);
  const tl = fillet([[0, 0], ...CRACK, [W, H], [0, H]], [1, ...CRACK.map(() => 0.8), 5, 5], 4);
  cut(winFar, win, tl);
  const bar = H - 13;
  mk("path", { class: "nf lo", d: seg(face(0, bar), face(W, bar)) + frame(30, bar + 3.2, 80, bar + 9.8, 3) + frame(8, 22, 38, 45, 2.5) + open([[8, 27], [18, 37], [25, 30], [30, 35], [38, 27]].map((q) => face(...q))) + seg(face(47, 43), face(78, 43)) + seg(face(47, 36), face(66, 36)) + seg(face(8, 14), face(40, 14)) + seg(face(8, 8), face(30, 8)) }, win);
  for (let i = 0; i < 3; i++) mk("path", { class: "dot m", d: poly(disc(8 + i * 7, Y1, bar + 6.5, 1.9)) }, win);

  const edge = cut(bitFar, bit, fillet([[46, 0], [W, 0], ...CRACK.slice(1).reverse()], [0.8, 1, ...CRACK.slice(1).map(() => 0.8)], 4));
  mk("path", { class: "nf lo", d: seg(face(64, 14), face(81, 14)) + seg(face(60, 7), face(81, 7)) }, bit);

  // the rover, built at the place where it has just pushed the piece home
  const rov = mk("g", {}, g), wheel = (x, y, r) => {
    mk("path", { d: poly(hull(disc(x, y, r, r).concat(disc(x, y + 4, r, r)))) }, rov);
    mk("path", { class: "nf lo", d: poly(disc(x, y + 4, r, r * 0.45)) }, rov);
  };
  for (const x of [6, 15, 24]) wheel(RX + x, -4, 5);
  box(rov, RX, 0, RX + 30, 14, 3, 6, 14, 1.2);
  box(rov, RX - 2.6, 1, RX, 13, 1, 2, 12, 0.5);
  for (const x of [6, 15, 24]) wheel(RX + x, 14, 5);
  box(rov, RX + 12, 1, RX + 29, 13, 1.5, 16, 17.5, 0.8);
  mk("path", { class: "nf lo", d: seg(P(RX + 17.6, 2, 17.5), P(RX + 17.6, 12, 17.5)) + seg(P(RX + 23.3, 2, 17.5), P(RX + 23.3, 12, 17.5)) + seg(P(RX + 13, 7, 17.5), P(RX + 28, 7, 17.5)) }, rov);
  box(rov, RX + 4.5, 5.5, RX + 7.5, 8.5, 1.5, 14, 27, 0.5);
  box(rov, RX + 1, 1, RX + 10, 13, 2.5, 27, 34, 0.8);
  for (const x of [3.6, 7.6]) mk("path", { class: "dot m", d: poly(disc(RX + x, 13, 30.5, 1.2)) }, rov);

  const t = spring(0);
  let last = NaN;
  const shift = (el, dx) => { const a = P(0, 0, 0), b = P(dx, 0, 0); el.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`); };
  const left = (v) => clamp(1 - v, 0, 1) * (gap + ROLL);
  function draw(v) {
    if (v === last) return;
    last = v;
    const d = left(v);
    shift(rov, d);
    shift(bit, Math.min(d, gap));
    shift(bitFar, Math.min(d, gap));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 12), on = q && q[0] > -50 && q[0] < RX + FAR + ROLL + 40 && q[1] > -60 && q[1] < 45;
    t.t = on ? clamp((RX + gap + ROLL + 10 - q[0]) / (gap + ROLL + 14), 0, 1) : 0;
    read.textContent = on ? Math.round(Math.min(left(t.t), gap)) + " cm" : "rest";
    edge.forEach((e) => e.classList.add("hi"));
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pagenotfound",
  means: "A browser window with a corner broken off: a small rover drives to the lost piece and pushes it home.",
  rules: [3, 5, 6, 8],
  range: [14, 23, 28],
  tour: [[262, 231], [221, 210], [193, 196], null],
  mount,
});
