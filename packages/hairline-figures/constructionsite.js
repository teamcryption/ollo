/**
 * Construction site: a half-built concrete frame, a tower crane over it, an
 * excavator beside a spoil heap and a site hut. The crane's jib slews on its
 * mast to point at the pointer, carrying its load; the trolley runs out as far
 * as the pointer is away. At rest the load hangs over the unfinished floor,
 * bright. The slider is how quickly the crane follows.
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the ground's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = 22, MY = -40, JZ = 98, REST = 2.75, FAR = 46;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-62, -60, -5], [62, -60, -5], [-62, 60, -5], [62, 60, -5], [MX, MY, 118]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, b ? i : null, z0, z1)); return s; };
  const ln = (cls, d, par = g) => mk("path", { class: cls, d }, par);
  const quad = (pts, r) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  box(g, -62, -60, 62, 60, -5, 0, 5, 1.5);

  // the frame: three floors of columns and slabs, the top one only half poured
  const BX = [-54, -32, -10], BY = [-50, -30, -10];
  for (let f = 0; f < 3; f++) {
    const z = f * 19;
    for (const x of BX) for (const y of BY) if (f < 2 || x < -20) box(g, x - 2, y - 2, x + 2, y + 2, z, z + 16, 0.6, 0);
    if (f < 2) box(g, BX[0] - 4, BY[0] - 4, BX[2] + 4, BY[2] + 4, z + 16, z + 19, 1, 0.9);
    else box(g, BX[0] - 4, BY[0] - 4, BX[1] + 4, BY[2] + 4, z + 16, z + 19, 1, 0.9);
    if (f === 1) for (const y of BY) { let d = ""; for (const q of [-1.6, 1.6]) d += seg(P(BX[2] + q, y, 38), P(BX[2] + q, y, 45)); ln("nf", d); }
  }
  for (const x of [BX[0], BX[1]]) for (const y of BY) { let d = ""; for (const q of [-1.6, 1.6]) d += seg(P(x + q, y, 57), P(x + q, y, 63)); ln("nf", d); }

  // the crane's foot and lattice mast
  box(g, MX - 8, MY - 8, MX + 8, MY + 8, 0, 4, 1.2, 1);
  const behind = mk("g", {}, g);
  box(g, MX - 3.5, MY - 3.5, MX + 3.5, MY + 3.5, 4, JZ - 8, 0.6, 0);
  { const a = [], b = []; for (let k = 0; k <= 12; k++) { const z = 5 + k * 7, e = k % 2 ? 3.2 : -3.2; a.push(P(MX + 3.5, MY + e, z)); b.push(P(MX + e, MY + 3.5, z)); } ln("nf lo", open(a) + open(b)); }
  box(g, MX - 5, MY - 5, MX + 5, MY + 5, JZ - 9, JZ - 3, 1.5, 0.8);

  // the hut, the spoil heap and the excavator
  const HX = 30, HY = -8;
  box(g, HX, HY, HX + 26, HY + 34, 0, 17, 1.2, 0);
  box(g, HX - 1.5, HY - 1.5, HX + 27.5, HY + 35.5, 17, 19.5, 1.5, 1.2);
  for (const y of [3, 22]) ln("", quad([[HX + 26, HY + y, 7], [HX + 26, HY + y + 9, 7], [HX + 26, HY + y + 9, 14], [HX + 26, HY + y, 14]], 1));
  ln("", quad([[HX + 8, HY + 34, 0], [HX + 18, HY + 34, 0], [HX + 18, HY + 34, 13.5], [HX + 8, HY + 34, 13.5]], 1));
  box(g, HX + 6, HY + 34.2, HX + 20, HY + 39, 0, 2, 0.8, 0.6);
  const at = (x, y, r) => circ(r, 48).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  ln("sil", poly(hull(ringAt(P, at(14, 42, 14), 0).concat(ringAt(P, at(13, 41, 3), 13)))));
  const EX = -36, EY = 34;
  box(g, EX - 14, EY - 11, EX + 14, EY - 4, 0, 6, 3, 1); box(g, EX - 14, EY + 4, EX + 14, EY + 11, 0, 6, 3, 1);
  box(g, EX - 14, EY - 9, EX + 11, EY + 9, 7, 14, 2.5, 1);
  const arm = (pts, rs) => { const a = pts.map(([x, z]) => P(EX + x, EY - 3, z)); ln("sil", poly(fillet(a, a.map(() => rs)))); };
  arm([[2, 11], [20, 34], [25, 34], [25, 30], [10, 11]], 2.4);
  arm([[20, 35], [26, 35], [41, 15], [37, 13]], 1.8);
  arm([[34, 17], [42, 17], [44, 8], [36, 4], [31, 10]], 2.2);
  box(g, EX - 4, EY - 1, EX + 9, EY + 9, 14, 27, 2, 1);
  ln("", quad([[EX - 2, EY + 9, 17], [EX + 7, EY + 9, 17], [EX + 7, EY + 9, 25], [EX - 2, EY + 9, 25]], 1.6));
  ln("", quad([[EX + 9, EY + 1, 17], [EX + 9, EY + 7, 17], [EX + 9, EY + 7, 25], [EX + 9, EY + 1, 25]], 1.6));

  // all that slews: the counter-jib and its weight, the jib, the peak, the load
  const top = mk("g", {}, g), ctr = mk("g", {}, top), jib = mk("g", {}, top), hang = mk("g", {}, g);
  const cb = solid(ctr), cw = solid(ctr), jb = solid(jib), web = ln("nf lo", "", jib), peak = solid(top), tie = ln("nf sil", "", top), trol = solid(jib);
  const rope = ln("nf", "", hang), load = solid(hang), sling = ln("nf", "", hang);
  const CB = rings(-26, -2.4, -2, 2.4, 0.6, 0.5), CW = rings(-27, -4, -18, 4, 1, 0.8), JB = rings(2, -2.4, 60, 2.4, 0.6, 0.5), PK = rings(-2.6, -2.6, 2.6, 2.6, 0.8, 0.5), LD = rings(-12, -5, 12, 5, 0.8, 0.9);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value), eps: 0.001 }), out = spring(FAR, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw(a, r) {
    const key = a.toFixed(4) + r.toFixed(2);
    if (key === last) return;
    last = key;
    const c = Math.cos(a), s = Math.sin(a), T = (q) => turn(q, a, MX, MY), at3 = (u, v, z) => P(MX + u * c - v * s, MY + u * s + v * c, z);
    const pr = (el, q, z0, z1) => put(el, prism(P, front, T(q[0]), T(q[1]), z0, z1));
    pr(cb, CB, JZ, JZ + 3); pr(cw, CW, JZ - 8, JZ + 5); pr(jb, JB, JZ - 3, JZ + 3); pr(peak, PK, JZ - 3, JZ + 18);
    const side = c - s > 0 ? 2.4 : -2.4, v = Math.abs(c) > 0 && P(MX - side * s, MY + side * c, 0)[1] > P(MX, MY, 0)[1] ? side : -side, z = [];
    for (let k = 0; k <= 14; k++) z.push(at3(3 + k * 4, v, k % 2 ? JZ + 2.6 : JZ - 2.6));
    web.setAttribute("d", open(z));
    tie.setAttribute("d", seg(at3(0, 0, JZ + 17), at3(44, 0, JZ + 3)) + seg(at3(0, 0, JZ + 17), at3(-22, 0, JZ + 5)));
    put(trol, prism(P, front, T(rings(r - 3, -2.8, r + 3, 2.8, 0.6, 0.4)[0]), null, JZ - 5.5, JZ - 3));
    const L = LD.map((q) => q.map((e) => ({ ...e, u: e.u + r }))), zl = 70;
    pr(load, L, zl, zl + 6);
    rope.setAttribute("d", seg(at3(r, 0, JZ - 5.5), at3(r, 0, zl + 14)));
    sling.setAttribute("d", [[-10, -4], [10, -4], [10, 4], [-10, 4]].map(([x, y]) => seg(at3(r, 0, zl + 14), at3(r + x, y, zl + 6))).join(""));
    // whichever arm reaches toward the reader is painted over the other
    const fwd = c + s > 0;
    if (fwd) { ctr.after(jib); jib.after(peak.g); if (hang.parentNode !== top) top.appendChild(hang); } else { jib.after(ctr); ctr.after(peak.g); if (hang.parentNode !== behind) behind.appendChild(hang); }
    peak.g.after(tie);
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt), n = stepS(out, dt); draw(ang.x, out.x); return m || n; });
  bag.add(B.unregister);
  load.sil.classList.add("hi");

  function aim(p) {
    let a = REST, r = FAR;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - MX, y - MY);
      if (d < 6) return;
      a = Math.atan2(y - MY, x - MX); r = clamp(d, 22, 52);
    }
    ang.t += a - ang.t - Math.PI * 2 * Math.round((a - ang.t) / (Math.PI * 2)); out.t = r;
    read.textContent = p ? Math.round((((a * 180) / Math.PI) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const q of [ang, out]) { q.k = 100 * v; q.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "constructionsite",
  means: "A construction site: the tower crane slews its jib to the pointer and carries its load there, over frame, digger and hut.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 2.5],
  tour: [[281, 212], [200, 242], [128, 182], null],
  mount,
});
