/**
 * Team chat: a tall rack of four ledges with a small aerial on top, and on
 * each ledge a thick speech bubble standing with its tail down, left and
 * right in turn as a conversation goes. The pointer picks a message: every
 * one up to it slides across its ledge, staggered from the pointer, and the
 * picked one comes forward. At rest the newest stands forward, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single column (bookshelf, on end); the pick
 * is the ledge whose resting bubble is nearest the pointer on screen.
 */
const {
  Cam, facing, fillet, fit, mk, open, place, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, pointer, put, register, solid,
} = HL;

const N = 4, W = 112, RISE = 26, BH = 15.5, TH = 8, D = 17, TOP = N * RISE - 1;
const BW = [62, 50, 68, 46], SIDE = [0, 1, 0, 1], FAV = 3;

/** An extruded outline: front points F, the same points at the back B. Its silhouette and the visible front edges. */
function slab(F, B) {
  const n = F.length, e = [B[0][0] - F[0][0], B[0][1] - F[0][1]];
  let area = 0;
  F.forEach((p, i) => { const q = F[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const back = F.map((p, i) => { const q = F[(i + 1) % n]; return ((q[1] - p[1]) * e[0] - (q[0] - p[0]) * e[1]) * Math.sign(area) > 1e-6; });
  const out = [], cr = [];
  F.forEach((p, i) => {
    const a = back[(i + n - 1) % n], b = back[i];
    out.push(a ? B[i] : p);
    if (a !== b) out.push(b ? B[i] : p);
    if (b) cr.push(seg(p, F[(i + 1) % n]));
  });
  return { sil: poly(out), crease: cr.join("") };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -3, -5], [W + 4, D + 14, -5], [W + 4, -3, -5], [-4, D + 14, -5], [0, 0, TOP], [16, 2, TOP + 24]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(-4, -3, W + 4, D + 12, -5, 0, 5, 1.4);
  // the aerial: a mast on the rack's top with a ball and two short arms
  box(0, 0, W, 5, 0, TOP, 2, 0.9);
  box(14, 1, 24, 4.4, TOP, TOP + 4, 1.4, 0.6);
  mk("path", { class: "nf sil", d: seg(P(19, 2.5, TOP + 4), P(19, 2.5, TOP + 22)) + seg(P(13, 2.5, TOP + 14), P(25, 2.5, TOP + 14)) + seg(P(15, 2.5, TOP + 18), P(23, 2.5, TOP + 18)) }, g);
  place(mk("circle", { class: "dot m", r: 3.4 }, g), P(19, 2.5, TOP + 23));

  const rows = [];
  for (let k = 0; k < N; k++) {
    const z = 3 + k * RISE;
    if (k) box(0, 5, W, D, z - 3, z, 1.6, 0.8);
    else box(0, 5, W, D, 0, z, 1.6, 0.8);
    const el = solid(g), marks = mk("path", { class: "nf lo" }, el.g);
    rows.push({ k, z, w: BW[k], el, marks, x: tween(SIDE[k]), y: tween(k === FAV ? 1 : 0), last: "" });
  }
  function draw(r, sx, fy) {
    const key = sx.toFixed(3) + "," + fy.toFixed(3);
    if (key === r.last) return;
    r.last = key;
    const x0 = 3 + sx * (W - 6 - r.w), x1 = x0 + r.w, y = 7.5 + fy * 7, z0 = r.z + 4.5, z1 = r.z + 4.5 + BH;
    // the tail stands under the end the message came from
    const tail = SIDE[r.k] ? [[x1 - 20, z0], [x1 - 19, r.z], [x1 - 9, z0]] : [[x0 + 8, z0], [x0 + 9, r.z], [x0 + 19, z0]];
    const pts = [[x0, z1], [x0, z0], ...tail, [x1, z0], [x1, z1]], rad = [5, 5, 1, 1, 1, 5, 5];
    const at = (yy) => fillet(pts.map(([x, z]) => P(x, yy, z)), rad, 5);
    put(r.el, slab(at(y + TH), at(y)));
    const ln = (a, b, z) => seg(P(a, y + TH, z), P(b, y + TH, z));
    r.marks.setAttribute("d", ln(x0 + 8, x1 - 9, z0 + 11) + ln(x0 + 8, x0 + r.w * 0.55, z0 + 6));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of rows) { draw(r, tval(r.x, now), tval(r.y, now)); if (!tdone(r.x, now) || !tdone(r.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the ledge, at its resting height, under the pointer on the rack's front plane
  const O = P(0, D, 0), X = P(1, D, 0), Z = P(0, D, 1);
  function hit([sx, sy]) {
    const x = (sx - O[0]) / (X[0] - O[0]), z = (sy - O[1] - x * (X[1] - O[1])) / (Z[1] - O[1]);
    return x < -8 || x > W + 8 || z < -8 || z > TOP + 10 ? -1 : Math.min(N - 1, Math.max(0, Math.floor((z - 2) / RISE)));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rows.forEach((r, k) => {
      const delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(r.x, a >= 0 && k <= a ? 1 - SIDE[k] : SIDE[k], now, delay);
      tset(r.y, k === (a < 0 ? FAV : a) ? 1 : 0, now, delay);
      r.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " messages" : " message");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "teamchat",
  means: "A rack of speech bubbles under a small aerial: messages up to the pointer slide across, the picked one comes forward.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[177, 107], [190, 160], [190, 240], null],
  mount,
});
