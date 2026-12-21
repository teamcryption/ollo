/**
 * Dustbin wash: a wheelie bin standing on a slatted wash rack, its wheels
 * and handle at the back, and a spray wand on a post beside it jetting water
 * into the open bin. The pointer is how far the lid swings: higher lifts it
 * further back on its hinge, on a spring. At rest the lid stands half open,
 * bright. The slider is how far back the lid may swing.
 *
 * The pattern: a continuous angle (terrain's spring, on a hinge); the hit is
 * the pointer's height, which never moves with the lid.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 4, TOP = 58, L = 38, REST = 72, NOZ = [46, 40, 46];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-12, -12, 0], [54, -12, 0], [-12, 46, 0], [54, 46, 0], [14, -14, TOP + L + 2], [14, 30, TOP + 30]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [rr, ri] = rings(-12, -12, 54, 46, 5, 2);
  const rack = solid(g);
  put(rack, prism(P, front, rr, ri, 0, Z0));
  let d = "";
  for (let x = -6; x < 52; x += 6) d += seg(P(x, -8, Z0), P(x, 42, Z0));
  mk("path", { class: "nf lo", d }, rack.g);
  const wheel = (x) => poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x, 1 + 6 * Math.cos(a), Z0 + 6 + 6 * Math.sin(a)); }));
  mk("path", { class: "nf", d: wheel(-4) }, g);
  // the bin: a foot smaller than its top, a rim crease, ribs on the near faces
  const foot = rrect(0, 0, 28, 30, 4, 10), top = rrect(-3, -3, 31, 33, 5, 10), inner = rrect(-1.5, -1.5, 29.5, 31.5, 3.5, 10);
  const bin = solid(g);
  put(bin, { sil: poly(hull(ringAt(P, foot, Z0).concat(ringAt(P, top, TOP)))), crease: open(ringAt(P, run(inner, front), TOP)) });
  mk("path", { class: "nf lo", d: open(ringAt(P, run(rrect(-2.4, -2.4, 30.4, 32.4, 4.4, 10), front), TOP - 6)) }, bin.g);
  mk("path", { class: "nf", d: wheel(32) }, g);
  mk("path", { class: "nf", d: seg(P(2, -6, TOP - 2), P(26, -6, TOP - 2)) + seg(P(2, -6, TOP - 2), P(2, -3, TOP - 4)) + seg(P(26, -6, TOP - 2), P(26, -3, TOP - 4)) }, g);
  // the wand post
  const [pr, pi] = rings(44, 36, 48, 40, 1.5, 0.5);
  put(solid(g), prism(P, front, pr, pi, Z0, NOZ[2]));
  const lid = solid(g), spray = mk("path", { class: "nf lo" }, g);
  lid.sil.classList.add("hi");
  const sa = spring(REST);
  let last = NaN, over = null;
  const lidRing = rrect(-4, 0, 32, L, 4, 6), lidIn = rrect(-2, 2, 30, L - 2, 2.5, 6);
  function lp(q, a, off) { const c = Math.cos(a), s = Math.sin(a); return P(q.u, -4 + q.v * c - off * s, TOP + 1 + q.v * s + off * c); }

  function draw() {
    const A = Math.round(sa.x * 2) / 2;
    if (A === last) return;
    last = A;
    const a = (A * Math.PI) / 180;
    const pts = lidRing.map((q) => lp(q, a, 0)).concat(lidRing.map((q) => lp(q, a, 2)));
    put(lid, { sil: poly(hull(pts)), crease: poly(lidIn.map((q) => lp(q, a, 2))) });
    let s = "";
    const t0 = 14, tz = TOP + 2;
    for (const off of [-4, 0, 4]) {
      for (let i = 1; i < 9; i += 2) {
        const u = i / 9, v = (i + 1) / 9, at = (w) => P(NOZ[0] + (t0 + off - NOZ[0]) * w, NOZ[1] + (15 - NOZ[1]) * w, NOZ[2] + (tz - NOZ[2]) * w + 14 * w * (1 - w));
        s += seg(at(u), at(v));
      }
    }
    spray.setAttribute("d", A > 30 ? s : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sa, dt); draw(); return m; });
  bag.add(B.unregister);
  const ref = P(14, 15, TOP)[1];
  function retarget() {
    sa.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = clamp(40 + (ref - p[1]) * 0.9, 8, maxA); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; if (over !== null) { over = Math.min(over, v); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "dustbinwash",
  means: "A wheelie bin on a wash rack with a spray jetting in: the lid swings open on its hinge as the pointer rises.",
  rules: [1, 3, 5, 8],
  range: [60, 105, 115],
  tour: [[193, 170], [193, 140], [193, 95], null],
  mount,
});
