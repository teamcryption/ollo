/**
 * Exploded house: a two-storey house taken apart along the vertical: the
 * foundation slab with its step, the ground-floor walls with door and
 * windows, the upper floor, and the gabled roof with its chimney. The
 * pointer picks a part and the gaps on either side of it open wide, the
 * others a little, staggered from it. At rest the roof floats, bright. The
 * slider is the opening.
 *
 * The pattern: a stack that opens at the pointer; the hit is on the parts'
 * resting heights, which never move.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 62, D = 46, T = 2.6, Z = [0, 4, 20, 34], HI = [4, 20, 34, 59];
const GAPS = [3, 5, 12], NAMES = ["0.3 m", "2.8 m", "5.4 m", "8.6 m"], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.28);
  fit(C, [[-5, D + 5, 0], [W + 5, -5, 0], [W + 5, D + 5, 0], [0, D / 2, 101]], 200, 163);
  const P = proj(C), front = facing(C), up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const g = mk("g", {}, svg);
  const faceY = (x0, x1, z0, z1, y = D) => poly(fillet([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], [1, 1, 1, 1], 3));
  const faceX = (y0, y1, z0, z1, x = W) => poly(fillet([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)], [1, 1, 1, 1], 3));

  /** One storey: open-top walls with real thickness; `inside` draws what stands in it, the near walls cover it. */
  function storey(z0, z1, inside, marks) {
    const grp = mk("g", {}, g), [ro] = rings(0, 0, W, D, 1.4, 0.7), [ri] = rings(T, T, W - T, D - T, 0.8, 0.3);
    const outer = poly(hull(ringAt(P, ro, z0).concat(ringAt(P, ro, z1))));
    mk("path", { class: "fo", d: outer }, grp);
    const far = (z1 - z0) * 1.2247, f = z0 + 0.5;
    mk("path", { class: "nf lo", d: open([P(W - T - far, T, f), P(T, T, f), P(T, D - T - far, f)]) + seg(P(T, T, f), P(T, T, z1)) }, grp);
    inside(grp);
    const a = T, b = W - T, c = D - T;
    mk("path", { class: "fo", d: poly([P(a, c, z1), P(b, c, z1), P(b, a, z1), P(W, 0, z1), P(W, 0, z0), P(W, D, z0), P(0, D, z0), P(0, D, z1)]) }, grp);
    mk("path", { class: "nf lo", d: poly(ringAt(P, ri, z1)) + marks }, grp);
    return { g: grp, sil: mk("path", { class: "nf sil", d: outer }, grp) };
  }
  const wall = (grp, x0, y0, x1, y1, z0, z1) => { const [r, i] = rings(x0, y0, x1, y1, 0.3, 0.2); put(solid(grp), prism(P, front, r, i, z0, z1)); };

  // the slab, with its step at the door
  const slab = solid(g), [sr, si] = rings(-5, -5, W + 5, D + 5, 3, 1.4);
  put(slab, prism(P, front, sr, si, 0, 4));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(0, 0, W, D, 1, 0.5)[0], 4)) + poly(ringAt(P, rings(T, T, W - T, D - T, 1, 0.5)[0], 4)) }, slab.g);
  { const s = solid(slab.g), [r, i] = rings(23, D + 5, 39, D + 9, 0.8, 0.7); put(s, prism(P, front, r, i, 0, 2)); }
  const win = (x0, x1, z0, z1) => faceY(x0, x1, z0, z1) + seg(P((x0 + x1) / 2, D, z0), P((x0 + x1) / 2, D, z1));
  const winX = (y0, y1, z0, z1) => faceX(y0, y1, z0, z1) + seg(P(W, (y0 + y1) / 2, z0), P(W, (y0 + y1) / 2, z1));
  const ground = storey(Z[1], HI[1], (h) => { wall(h, 24, T, 26, D - T, Z[1], HI[1]); wall(h, 26, 22, W - T, 24, Z[1], HI[1]); },
    faceY(26, 36, Z[1] + 0.3, Z[1] + 12) + win(6, 18, 9, 16) + win(44, 56, 9, 16) + winX(8, 20, 9, 16) + winX(27, 39, 9, 16));
  const upper = storey(Z[2], HI[2], (h) => { wall(h, T, 20, 36, 22, Z[2], HI[2]); wall(h, 36, T, 38, D - T, Z[2], HI[2]); },
    win(6, 18, 24, 31) + win(26, 36, 24, 31) + win(44, 56, 24, 31) + winX(17, 30, 24, 31));

  // the roof: a gable along x, its near end to the right, a chimney on the near slope
  const rf = mk("g", {}, g), e = 4, zr = HI[3], zb = Z[3], m = D / 2, th = 2.4;
  const at = (x, t, z = 0) => P(x, m + t * (m + e), zr - t * (zr - zb - th) + z);
  const chim = solid(rf);
  const pts = [-e, W + e].flatMap((x) => [P(x, -e, zb), P(x, -e, zb + th), P(x, m, zr), P(x, D + e, zb + th), P(x, D + e, zb)]);
  const roofSil = mk("path", { class: "sil", d: poly(fillet(hull(pts), hull(pts).map(() => 2), 4)) }, rf);
  const x1 = W + e, rows = [0.25, 0.5, 0.75].map((t) => seg(at(-e + 1, t), at(x1 - 1, t))).join("");
  mk("path", { class: "nf lo", d: rows + open([at(x1, 0.02), at(x1, 0.98)]) + seg(at(-e + 1, 1), at(x1, 1))
    + open([P(x1, D + e - 2.5, zb), P(x1, m, zr - 3), P(x1, -e + 4, zb + 1.5)]) + poly(fillet([P(x1, m - 5, zb + 4), P(x1, m + 5, zb + 4), P(x1, m + 5, zb + 11), P(x1, m - 5, zb + 11)], [1, 1, 1, 1], 3)) }, rf);
  { const [r, i] = rings(12, m + 5, 20, m + 12, 0.8, 0.8); put(chim, prism(P, front, r, i, zr - 12, zr + 3)); rf.appendChild(chim.g); }

  const parts = [{ g: slab.g, sil: slab.sil }, ground, upper, { g: rf, sil: roofSil }];
  const rest = [0, 1, 2, 3].map((k) => GAPS.slice(0, k).reduce((s, v) => s + v, 0));
  parts.forEach((p, k) => { p.z = tween(rest[k]); p.last = NaN; });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of parts) {
      const z = tval(p.z, now);
      if (z !== p.last) { p.last = z; p.g.setAttribute("transform", "translate(0 " + (-z * up).toFixed(2) + ")"); }
      if (!tdone(p.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the resting height on the house's near corner line, never the height on screen
  const cuts = [1, 2, 3].map((k) => P(W, D, Z[k] + rest[k] - GAPS[k - 1] / 2)[1]);
  const L = P(-5, D + 5, 0)[0], R = P(W + 5, -5, 0)[0], top = P(0, m, zr + rest[3])[1], bot = P(W + 5, D + 5, 0)[1];
  function hit([sx, sy]) {
    if (sx < L - 6 || sx > R + 6 || sy < top - 12 || sy > bot + 8) return -1;
    const y = sy + Math.abs(sx - P(W, D, 0)[0]) * 0.5;
    return clamp(cuts.filter((c) => y < c).length, 0, 3);
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let z = 0;
    parts.forEach((p, k) => {
      if (k) z += a < 0 ? GAPS[k - 1] : k === a || k - 1 === a ? amt : amt * 0.4;
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * 40);
      p.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "explodedhouse",
  means: "A house in four parts, slab, ground floor, upper floor and roof: the gaps open around the one under the pointer.",
  rules: [1, 2, 3, 5],
  range: [10, 15, 18],
  tour: [[212, 260], [250, 200], [190, 120], null],
  mount,
});
