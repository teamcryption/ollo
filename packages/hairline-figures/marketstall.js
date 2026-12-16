/**
 * Farmers market stall: a planked wooden counter under a striped canopy with
 * a scalloped valance. Four crates of produce lie on a sloped display, each
 * with its own size of fruit. The pointer draws the crates: the one under it
 * slides forward down the slope, further the lower the pointer stands, and
 * the crates beside it follow a little. At rest one crate stands part out,
 * bright. The slider is the reach.
 *
 * The pattern: a continuous field along one row (pianokeys); the hit is on
 * the plane of the crates' resting middles, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, CW = 29, W = N * CW, D = 46, CH = 24, OUT = 36, FAV = 1, REST = [2, 15, 5, 0];
const T = 0.36, c = Math.cos(T), s = Math.sin(T), U = 34, Y0 = 9, Z0 = CH + 14, DEP = 8;
const FRUIT = [[6, 2, 2], [4, 3, 4], [5.1, 2, 3], [3.4, 4, 5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = value, over = null;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-8, 0, -5], [W + 8, D + 12, -5], [W + 8, 0, -5], [-8, D + 12, -5], [-6, -4, 94], [W + 6, -4, 94], [-6, D + 10, 60]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const e = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);

  block(-8, -6, W + 8, D + 12, -5, 0, 4, 1.6);
  for (const x of [-4, W + 1]) block(x, -3, x + 3, 0, 0, 90, 1, 0.6);
  // the counter, its planks, and the sloped display on it
  block(0, 6, W, D, 0, CH, 2, 1.2);
  let d = "";
  for (const z of [8, 16]) d += seg(P(2, D, z), P(W - 2, D, z)) + seg(P(W, 8, z), P(W, D - 2, z));
  for (const x of [CW, 2 * CW, 3 * CW]) d += seg(P(x, D, 1), P(x, D, CH - 1));
  path(d, "nf lo");
  const ye = Y0 + U * c, ze = Z0 - U * s;
  path(poly([P(1, Y0, Z0), P(W - 1, Y0, Z0), P(W - 1, ye, ze), P(1, ye, ze)]), "");
  path(poly([P(1, ye, ze), P(W - 1, ye, ze), P(W - 1, ye, CH), P(1, ye, CH)]), "");
  path(poly([P(W - 1, Y0, Z0), P(W - 1, ye, ze), P(W - 1, ye, CH), P(W - 1, Y0, CH)]), "");
  block(-4, D, -1, D + 3, 0, 72, 1, 0.6);

  // the crates, drawn once and slid by a move along the slope
  const a = P(0, 0, 0), b = P(0, c, -s), step = [b[0] - a[0], b[1] - a[1]];
  const crates = FRUIT.map(([r, nx, nu], k) => {
    const x0 = k * CW + 1.6, x1 = (k + 1) * CW - 1.6, grp = mk("g", {}, g);
    const Q = (x, u, w) => P(x, Y0 + u * c + w * s, Z0 - u * s + w * c);
    const top = rrect(x0, 0, x1, U, 1.2, 3).map((q) => Q(q.u, q.v, DEP));
    const sil = path(poly(HL.hull(top.concat(rrect(x0, 0, x1, U, 1.2, 3).map((q) => Q(q.u, q.v, 0))))), "sil", grp);
    path(poly(rrect(x0 + 1.6, 1.6, x1 - 1.6, U - 1.6, 0.8, 3).map((q) => Q(q.u, q.v, DEP))), "nf lo", grp);
    path(seg(Q(x0 + 1, U, DEP / 2), Q(x1 - 1, U, DEP / 2)) + seg(Q(x1, 1, DEP / 2), Q(x1, U - 1, DEP / 2)), "nf lo", grp);
    for (let j = 0; j < nu; j++) for (let i = 0; i < nx; i++) {
      const gx = (x1 - x0 - 3) / nx, gu = (U - 3) / nu;
      const [cx, cy] = Q(x0 + 1.5 + gx * (i + 0.5), 1.5 + gu * (j + 0.5), DEP + r * 0.35);
      mk("ellipse", { cx, cy, rx: r * 1.75, ry: r * 1.75 }, grp);
      path(`M${cx - r * 0.5} ${cy - r * 0.75}Q${cx} ${cy - r * 0.25} ${cx + r * 0.5} ${cy - r * 0.75}`, "nf lo", grp);
    }
    return { grp, sil, cx: (x0 + x1) / 2, sp: spring(REST[k], { eps: 0.02 }), last: NaN };
  });

  // the near post, then the canopy over everything
  block(W + 1, D, W + 4, D + 3, 0, 72, 1, 0.6);
  const cx0 = -6, cx1 = W + 6, yb = -5, yf = D + 10, zb = 92, zf = 72, NS = 8, sw = (cx1 - cx0) / NS, drop = 8;
  const scal = (p0, p1, down) => { const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + down * 1.5]; return `L${p1[0]} ${p1[1]}L${p1[0]} ${p1[1] + down * 0.65}Q${m[0]} ${m[1] + down * 0.25} ${p0[0]} ${p0[1] + down * 0.65}Z`; };
  const dn = drop * 1.56, M = (p) => `M${p[0]} ${p[1]}`;
  const NR = 4, side = (t) => P(cx1, yb + (yf - yb) * t, zb + (zf - zb) * t);
  for (let i = 0; i < NR; i++) path(M(side(i / NR)) + scal(side(i / NR), side((i + 1) / NR), dn), "");
  for (let i = 0; i < NS; i++) { const p0 = P(cx0 + i * sw, yf, zf), p1 = P(cx0 + (i + 1) * sw, yf, zf); path(M(p0) + scal(p0, p1, dn), ""); }
  path(poly([P(cx0, yb, zb), P(cx1, yb, zb), P(cx1, yf, zf), P(cx0, yf, zf)]), "sil");
  let l1 = "", l2 = "";
  for (let i = 0; i < NS; i++) {
    const x = cx0 + i * sw;
    if (i) l1 += seg(P(x, yb, zb), P(x, yf, zf));
    if (i % 2) for (const f of [0.2, 0.4, 0.6, 0.8]) l2 += seg(P(x + sw * f, yb, zb), P(x + sw * f, yf, zf)) + seg(P(x + sw * f, yf, zf), P(x + sw * f, yf, zf - drop * 0.8));
  }
  path(l2, "nf lo");
  path(l1, "nf");

  const B = register(stage, (dt) => {
    let m = false;
    for (const k of crates) {
      if (stepS(k.sp, dt)) m = true;
      const v = clamp(k.sp.x, 0, OUT);
      if (v !== k.last) { k.last = v; k.grp.setAttribute("transform", `translate(${step[0] * v} ${step[1] * v})`); }
    }
    return m;
  });
  bag.add(B.unregister);

  const ZM = Z0 - (U / 2) * s + DEP;
  function retarget() {
    const amp = over ? clamp(24 + (over[1] - 14) * 0.5, 18, OUT) : 0, hit = over ? clamp(Math.floor(over[0] / CW), 0, N - 1) : FAV;
    crates.forEach((k, i) => {
      const f = Math.abs(over ? k.cx - over[0] : 0) / (R * CW);
      k.sp.t = !over ? REST[i] : i === hit ? amp : amp * clamp(0.75 - 0.5 * f, 0, 0.5);
      k.sil.classList.toggle("hi", i === hit);
    });
    read.textContent = over ? Math.round(amp) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZM); over = x > -6 && x < W + 6 && y > -12 && y < 84 ? [clamp(x, 0, W - 0.01), y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { R = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "marketstall",
  means: "A farmers market stall under a striped canopy: the crate under the pointer slides forward, its neighbours follow a little.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1.2, 2.4],
  tour: [[130, 160], [190, 190], [260, 225], null],
  mount,
});
