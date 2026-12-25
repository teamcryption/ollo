/**
 * GPU cluster: three racks on one board, each holding four accelerator cards
 * in slots, a fan on every card's front and two on its back. The pointer
 * picks a card by its slot: it slides out on its rails, and the cards near it
 * come out less, staggered from it, the lower ones further so each shows its
 * fans. At rest one card stands half out, bright. The slider is the stagger.
 *
 * The pattern: a grid on a face plane; the hit is on the racks' front plane,
 * which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 3, ROWS = 4, RW = 28, GAP = 5, D = 30, RH = 14, FOOT = 4, TOP = FOOT + ROWS * RH + 3, OUT = 28;
const REST = [[0, 4, 0, 0], [0, 0, 20, 5], [3, 0, 0, 8]], FAV = [1, 2];
const pull = (r) => OUT - r * 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1), W = COLS * RW + (COLS - 1) * GAP;
  fit(C, [[-6, -6, -4], [W + 6, 68, -4], [-6, 68, -4], [W + 6, -6, -4], [0, 0, TOP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(solid(g), -6, -6, W + 6, 68, -4, 0, 6, 2);
  // the board's traces, from each rack to its edge
  const tr = [];
  for (let c = 0; c < COLS; c++) for (const u of [6, 10, 18, 22]) { const x = c * (RW + GAP) + u, y = 48 + (u === 6 || u === 22 ? 6 : 12); tr.push(seg(P(x, D, 0), P(x, y, 0)) + poly(Array.from({ length: 10 }, (_, i) => P(x + 1.1 * Math.cos(i * 0.6283), y + 1.1 + 1.1 * Math.sin(i * 0.6283), 0)))); }
  mk("path", { class: "nf lo", d: tr.join("") }, g);
  const wheel = (f, R, a0) => {
    // a fan: its ring, its hub, and five swept blades
    const c = (r) => poly(Array.from({ length: 28 }, (_, i) => f(r * Math.cos((i / 28) * 2 * Math.PI), r * Math.sin((i / 28) * 2 * Math.PI))));
    let d = c(R) + c(R * 0.28);
    for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; d += seg(f(R * 0.28 * Math.cos(a), R * 0.28 * Math.sin(a)), f(R * 0.88 * Math.cos(a + 0.5), R * 0.88 * Math.sin(a + 0.5))); }
    return d;
  };

  const cards = [];
  for (let c = 0; c < COLS; c++) {
    const x0 = c * (RW + GAP), s = box(solid(g), x0, 0, x0 + RW, D, 0, TOP, 2, 1.4);
    const d = [];
    for (let i = 0; i < 5; i++) d.push(seg(P(x0 + RW, 8, 14 + i * 9), P(x0 + RW, 22, 14 + i * 9)));
    mk("path", { class: "nf lo", d: d.join("") }, s.g);
    for (let row = 0; row < ROWS; row++) {
      const grp = mk("g", {}, g), sl = solid(grp);
      cards.push({ c, r: row, x0: x0 + 2.4, x1: x0 + RW - 2.4, z0: FOOT + row * RH, s: sl, fans: mk("path", { class: "nf lo" }, sl.g), face: mk("path", { class: "nf" }, sl.g), z: tween(REST[c][row]), last: NaN });
    }
  }
  function draw(k, o) {
    if (o === k.last) return;
    k.last = o;
    const y = D + 1 + o, zt = k.z0 + RH - 3, cx = (k.x0 + k.x1) / 2, zc = k.z0 + (RH - 3) / 2;
    const [ring, inner] = rings(k.x0, D, k.x1, y, Math.min(1.4, (1 + o) / 2 - 0.05), Math.min(0.9, (1 + o) / 3));
    put(k.s, prism(P, front, ring, inner, k.z0, zt));
    k.face.setAttribute("d", wheel((u, v) => P(cx - 4 + u, y, zc + v), 4.2, 0.3));
    let d = seg(P(cx + 4, y, zc + 2), P(cx + 8.6, y, zc + 2)) + seg(P(cx + 4, y, zc - 2), P(cx + 8.6, y, zc - 2));
    // the big fan on its back comes into the open with the card
    const R = Math.min(9, (o - 4) / 2);
    if (R > 3) d += wheel((u, v) => P(cx + u, D + o / 2 + 0.5 + v, zt), R, o * 0.12);
    k.fans.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const k of cards) { draw(k, tval(k.z, now)); if (!tdone(k.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the pointer on the racks' front plane, y = D
  function hit([sx, sy]) {
    const p = unproj(C, sx, sy, 0), q = unproj(C, sx, sy, 10), t = (D - p[1]) / (q[1] - p[1]);
    const x = p[0] + (q[0] - p[0]) * t, z = t * 10;
    if (x < -8 || x > W + 8 || z < -24 || z > TOP + 22) return null;
    return [clamp(Math.floor((x + GAP / 2) / (RW + GAP)), 0, COLS - 1), clamp(Math.floor((z - FOOT) / RH), 0, ROWS - 1)];
  }
  let act = undefined;
  function setActive(a) {
    if (act !== undefined && String(a) === String(act)) return;
    const now = performance.now(), from = a || act;
    act = a;
    for (const k of cards) {
      const dist = a ? Math.abs(k.c - a[0]) * 1.5 + Math.abs(k.r - a[1]) : 0;
      const z = !a ? REST[k.c][k.r] : dist === 0 ? pull(k.r) : dist <= 1 ? (k.r < a[1] ? pull(k.r) * 0.55 : 9) : dist <= 2 ? 6 : 0;
      tset(k.z, z, now, from ? (Math.abs(k.c - from[0]) + Math.abs(k.r - from[1])) * stag : 0);
      const hi = a || FAV;
      k.s.sil.classList.toggle("hi", k.c === hi[0] && k.r === hi[1]);
    }
    read.textContent = a ? pull(a[1]) + " cm" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gpucluster",
  means: "A GPU cluster: the card under the pointer slides out of its rack to show its fan, and the cards near it follow part way.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[152, 172], [201, 145], [250, 221], null],
  mount,
});
