/**
 * Yoga retreat: a wooden deck with planks and a front step, two palms at its
 * back corners, and four mats in a row, each with a figure on it. The pointer
 * picks a mat by where it is along the row: that figure rises from a seated
 * cross-legged pose to standing with its arms raised, and the figures beside
 * it rise a little, staggered from it. At rest one figure stands in its pose,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest centre.
 */
const {
  Cam, circ, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 27, X0 = 14, MW = 18, MY0 = 34, MY1 = 62, DZ = 4, FAV = 2;
const POSE = [150, 125, 170, 140], REST = [0.12, 0.3, 1, 0.08];
const CAM = [0.6124, 0.6124, 0.5];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a rounded plate in any orientation: face at o spanning U·w and W·h, thickness t back along N
function plate(P, o, U, W, w, h, r, t, Nv, b = 0.5) {
  const at = (q) => add(add(o, U, q.u), W, q.v);
  const top = rrect(0, 0, w, h, r, 3).map(at), bot = top.map((p) => add(p, Nv, -t));
  let ins = rrect(b, b, w - b, h - b, Math.max(0.2, r - b), 3).map(at);
  if (Nv[0] * CAM[0] + Nv[1] * CAM[1] + Nv[2] * CAM[2] < 0) ins = ins.map((p) => add(p, Nv, -t));
  return { sil: poly(hull(top.concat(bot).map((p) => P(...p)))), crease: poly(ins.map((p) => P(...p))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [124, 0, 0], [0, 88, 0], [124, 88, 0], [6, 14, 60], [112, 6, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the deck: one slab with plank seams and a step on its near edge
  const [dr, di] = rings(0, 0, 124, 80, 5, 1.6);
  const deck = solid(g);
  put(deck, prism(P, front, dr, di, 0, DZ));
  let planks = "";
  for (let y = 10; y < 80; y += 10) planks += seg(P(3, y, DZ), P(121, y, DZ));
  mk("path", { class: "nf lo", d: planks }, deck.g);
  const [sr, si] = rings(48, 79, 76, 88, 2.5, 1);
  put(solid(g), prism(P, front, sr, si, 0, DZ - 1.6));

  // a palm: a curved, ringed trunk and a crown of drooping fronds
  function palm(px, py, H, lx, ly) {
    for (let i = 0; i < 7; i++) {
      const t = i / 7, x = px + lx * t * t, y = py + ly * t * t, r = lerp(2.8, 1.8, t);
      put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 0.6), DZ + (i * H) / 7, DZ + ((i + 1) * H) / 7 + 0.4));
    }
    const ct = [px + lx, py + ly, DZ + H + 0.4], leaves = [];
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2 + 0.4, d = [Math.cos(a), Math.sin(a), 0], pr = [-d[1], d[0], 0];
      const L = [], R = [], sp = [];
      for (let s = 0; s <= 1.001; s += 1 / 6) {
        const c = add(add(ct, d, s * 20), [0, 0, 1], 8 * s - 15 * s * s), w = 3.6 * Math.sin(Math.PI * s);
        sp.push(P(...c)); L.push(P(...add(c, pr, w))); R.unshift(P(...add(c, pr, -w)));
      }
      leaves.push({ k: d[0] + d[1], d: poly(L.concat(R)), rib: open(sp) });
    }
    leaves.sort((a, b) => a.k - b.k).forEach((l) => { mk("path", { d: l.d }, g); mk("path", { class: "nf lo", d: l.rib }, g); });
  }
  palm(8, 12, 44, -4, 4);
  palm(110, 8, 40, 4, -3);

  // the mats and their figures, far to near
  const figs = [];
  for (let k = 0; k < N; k++) {
    const x0 = X0 + k * STEP, grp = mk("g", {}, g);
    const [mr, mi] = rings(x0, MY0, x0 + MW, MY1, 2.5, 0.8);
    put(solid(grp), prism(P, front, mr, mi, DZ, DZ + 0.9));
    const parts = ["armA", "legs", "torso", "head", "armB"].reduce((o, n) => ((o[n] = solid(grp)), o), {});
    figs.push({ k, cx: x0 + MW / 2, cy: (MY0 + MY1) / 2, parts, p: tween(REST[k]), last: NaN });
  }

  function draw(f, p) {
    if (p === f.last) return;
    f.last = p;
    const { cx, cy, parts } = f, z0 = DZ + 0.9, hw = lerp(7.5, 3.2, p), lh = lerp(3.2, 15, p);
    const [lr, li] = rings(cx - hw, cy - lerp(3.8, 2.2, p), cx + hw, cy + lerp(3.8, 2.2, p), 2.2, 0.7);
    put(parts.legs, prism(P, front, lr, li, z0, z0 + lh));
    const zt = z0 + lh, [tr, ti] = rings(cx - 4.4, cy - 2.8, cx + 4.4, cy + 2.8, 2.6, 0.8);
    put(parts.torso, prism(P, front, tr, ti, zt, zt + 12));
    const hz = zt + 16.2, pts = [];
    for (let i = -3; i <= 3; i++) { const t = (i / 3) * (Math.PI / 2); pts.push(...ringAt(P, disc(cx, cy, 3.8 * Math.cos(t), 16), hz + 3.8 * Math.sin(t))); }
    parts.head.sil.setAttribute("d", poly(hull(pts)));
    parts.head.cr.setAttribute("d", "");
    const a = (lerp(30, POSE[f.k], p) * Math.PI) / 180;
    [["armA", -1], ["armB", 1]].forEach(([n, sd]) => {
      const U = [sd * Math.sin(a), 0, -Math.cos(a)], W = [0, 1, 0], Nv = [Math.cos(a), 0, sd * Math.sin(a)];
      const o = add(add([cx + sd * 4.6, cy, zt + 11], W, -1.1), Nv, 1.1);
      put(parts[n], plate(P, o, U, W, 12, 2.2, 1, 2.2, Nv, 0.5));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of figs) { draw(f, tval(f.p, now)); if (!tdone(f.p, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = figs.map((f) => P(f.cx, f.cy, DZ + 10));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 32 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    figs.forEach((f, k) => {
      const d = Math.abs(k - a), p = a < 0 ? REST[k] : [1, 0.38, 0.12, 0.04][d];
      tset(f.p, p, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      Object.values(f.parts).forEach((s) => s.sil.classList.toggle("hi", on));
    });
    read.textContent = a < 0 ? "rest" : POSE[a] + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "yogaretreat",
  means: "A yoga deck under two palms: the figure on the mat under the pointer rises into its pose, its neighbours rise a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 145], [252, 201], [178, 164], null],
  mount,
});
