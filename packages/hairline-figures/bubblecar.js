/**
 * Bubble car: a tiny egg-shaped car whose whole front is the door, hinged on
 * one side, with the steering column fixed to its inside. The pointer near
 * the nose swings the door open, the nearer the wider, column and all. At
 * rest the door stands a little ajar, bright. The slider is how far it opens.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, clamp, lerp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 34, W = 30, HY = 3.5, AJAR = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 4.3);
  fit(C, [[0, 0, 0], [L, W, 0], [L + 26, 0, 0], [0, W, 0], [8, 5, 36], [L + 24, HY, 32], [L, W, 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(cx + 5 * Math.cos(t), y, 5 + 5 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [7, 27]) mk("path", { d: wheel(cx, 2), class: "lo" }, g);
  const [bR, bI] = rings(0, 0, L, W, 11, 1.6);
  put(solid(g), prism(P, front, bR, bI, 5, 17));
  // the bubble: a cabin tapering to a smaller roof
  const foot = rrect(2, 2, L - 2, W - 2, 11, 6), top = rrect(8, 5, L - 8, W - 5, 8, 6), inner = rrect(9.5, 6.5, L - 9.5, W - 6.5, 6.5, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 17).concat(ringAt(P, top, 36)))), crease: open(ringAt(P, run(inner, front), 36)) });
  // the doorway and the bench behind the door
  mk("path", { d: poly(fillet([[L, 5, 8], [L, 25, 8], [L, 23, 30], [L, 7, 30]].map((q) => P(...q)), [2, 2, 3, 3])), class: "lo" }, g);
  mk("path", { d: seg(P(L - 1, 7, 16), P(L - 1, 23, 16)) + seg(P(L - 6, 7, 26), P(L - 6, 23, 26)), class: "nf lo" }, g);
  for (const cx of [7, 27]) mk("path", { d: wheel(cx, W - 2), class: "sil" }, g);
  // the door and its column
  const col = mk("path", { class: "nf sil" }, g);
  const door = mk("path", { class: "sil" }, g);
  const win = mk("path", { class: "nf lo" }, g);
  const at = (a, y, z, out = 0) => {
    const d = y - HY, c = Math.cos(a), s = Math.sin(a);
    return P(L + 0.5 + d * s + out * c, HY + d * c - out * s, z);
  };
  const a = spring(AJAR);
  let last = NaN, colFirst = null;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const r = rad(deg);
    door.setAttribute("d", poly(fillet([[5, 7], [25, 7], [23, 32], [7, 32]].map(([y, z]) => at(r, y, z)), [2, 2, 4, 4])));
    win.setAttribute("d", poly(fillet([[8, 21], [22, 21], [21, 29], [9, 29]].map(([y, z]) => at(r, y, z)), [1.5, 1.5, 2, 2])));
    const hub = at(r, 15, 22, -7), ring = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; ring.push(at(r, 15 + 4 * Math.cos(t), 22 + 4 * Math.sin(t), -7)); }
    col.setAttribute("d", seg(at(r, 15, 14, -1), hub) + poly(ring));
    const cf = deg < 30;
    if (cf !== colFirst) { colFirst = cf; if (cf) door.before(col); else win.after(col); }
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);
  draw(AJAR);
  door.classList.add("hi");

  function setOpen(t) {
    a.t = t === null ? AJAR : lerp(AJAR, maxA, t);
    read.textContent = t === null ? "rest" : Math.round(a.t) + "°";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -20 || x > L + 40 || y < -25 || y > W + 25) return setOpen(null);
    setOpen(clamp((x + 10) / (L + 20), 0, 1));
  }
  setOpen(null);
  bag.add(pointer(stage, { move, leave: () => setOpen(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bubblecar",
  means: "A bubble car whose whole front is the door: it swings open with the steering column as the pointer nears the nose.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 95],
  tour: [[150, 225], [205, 250], [230, 262], null],
  mount,
});
