/**
 * Birthing chair: a pedestal chair with a U-cut seat, a padded backrest with
 * its head pillow, armrests ending in upright grips, and a footrest out front.
 * The backrest reclines toward the pointer: the further behind the chair the
 * pointer is, the further back it lies. At rest it stands slightly reclined,
 * bright. The slider is the furthest it reclines.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on a fixed plane through the seat, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SZ = 30, HX = -14, HZ = 34, REST = 16, LO = 8;
const D = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-60, -17, 30], [-60, 17, 30], [-22, -17, 88], [-22, 17, 88], [36, -24, 0], [36, 24, 0], [12, 24, 56], [12, -24, 56], [-20, -24, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // a slab on a tilted plane: ring (u along the back, v across) lifted by t along its normal
  function slab(s, ring, inner, ang, t0, t1) {
    const sa = Math.sin(ang), ca = Math.cos(ang);
    const at = (q, t) => P(HX - q.u * sa + t * ca, q.v, HZ + q.u * ca + t * sa);
    s.sil.setAttribute("d", poly(hull(ring.map((q) => at(q, t0)).concat(ring.map((q) => at(q, t1))))));
    s.cr.setAttribute("d", poly(inner.map((q) => at(q, t1))));
  }

  put(solid(g), prism(P, front, ...rings(-20, -15, 20, 15, 7, 1.4), 0, 3));
  const back = solid(g), pillow = solid(g);
  put(solid(g), prism(P, front, circ(5.5, 24), null, 3, SZ));
  const arm = (y) => {
    put(solid(g), prism(P, front, disc(-2, y, 1.8, 12), null, SZ, 42));
    put(solid(g), prism(P, front, ...rings(-12, y - 2.6, 14, y + 2.6, 2.4, 0.8), 42, 45));
    put(solid(g), prism(P, front, disc(12, y, 1.9, 12), disc(12, y, 1.2, 12), 45, 55));
  };
  arm(-20);
  put(solid(g), prism(P, front, ...rings(-15, -17, 15, 17, 6, 1.4), SZ, HZ));
  mk("path", { class: "nf lo", d: open([P(15, -7, HZ), P(4, -7, HZ), P(1, -4, HZ), P(0, 0, HZ), P(1, 4, HZ), P(4, 7, HZ), P(15, 7, HZ)]) }, g);
  arm(20);
  mk("path", { class: "nf sil", d: seg(P(12, -6, SZ + 1), P(25, -6, 10)) + seg(P(12, 6, SZ + 1), P(25, 6, 10)) }, g);
  put(solid(g), prism(P, front, ...rings(22, -15, 36, 15, 4, 1.2), 8, 11));

  const sp = spring(REST);
  const bRing = rrect(0, -16, 42, 16, 7, 6), bIn = rrect(1.4, -14.6, 40.6, 14.6, 5.6, 6);
  const pRing = rrect(30, -9, 41, 9, 4.5, 6), pIn = rrect(31.2, -7.8, 39.8, 7.8, 3.3, 6);
  let last = NaN;
  // the backrest stands behind the seat, so it is painted before the column and seat
  function draw() {
    if (Math.abs(sp.x - last) < 1e-3) return;
    last = sp.x;
    slab(back, bRing, bIn, sp.x * D, 0, 4);
    slab(pillow, pRing, pIn, sp.x * D, 4, 8);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  back.sil.classList.add("hi");

  function aim(p) {
    let a = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], HZ);
      if (Math.abs(y) < 60 && x > -110 && x < 70) a = LO + (most - LO) * clamp((20 - x) / 80, 0, 1);
      else p = null;
    }
    sp.t = a;
    read.textContent = p ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "birthingchair",
  means: "A birthing chair: the backrest reclines toward the pointer, lying further back the further behind the chair it is.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 80],
  tour: [[250, 200], [142, 144], [90, 118], null],
  mount,
});
