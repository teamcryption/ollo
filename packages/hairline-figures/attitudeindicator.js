/**
 * Attitude indicator: a round instrument case on a cradle, its face a horizon
 * card with a pitch ladder and a bank pointer, behind a fixed miniature
 * aircraft. The pointer is the bank you ask for: the card rolls on a spring
 * until its horizon lines up with the pointer's angle round the dial. At rest
 * the card sits in a gentle left bank and the little aircraft is bright. The
 * slider is how quickly the card follows (a stiffer or softer spring).
 *
 * The pattern: a spring on one angle (aeolipile); the hit is the pointer's
 * angle round the dial's fixed centre, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 30, R = 26, D = 22, REST = rad(-14), MAX = rad(60);
const S2 = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.7);
  // the face's frame: f out of the face (toward the viewer), u across to the right, w up
  const W = (f, u, w) => [f * S2 + u * S2, f * S2 - u * S2, H + w];
  fit(C, [W(-D, -R, -R), W(-D, R, R), W(2, R, -R), W(2, -R, R), W(-D, -R, -H), W(0, R, -H)], 200, 166);
  const P = proj(C), front = facing(C);
  const at = (f, u, w) => P(...W(f, u, w));
  const ring = (f, r, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return at(f, r * Math.cos(t), r * Math.sin(t)); });
  const g = mk("g", {}, svg);

  const [cr, ci] = rings(-24, -14, 0, 14, 4, 1.4);
  const cr2 = cr.map((q) => ({ ...q, u: (q.u + q.v) * S2 - 2, v: (q.u - q.v) * S2 - 2, nu: (q.nu + q.nv) * S2, nv: (q.nu - q.nv) * S2 }));
  const ci2 = ci.map((q) => ({ ...q, u: (q.u + q.v) * S2 - 2, v: (q.u - q.v) * S2 - 2, nu: (q.nu + q.nv) * S2, nv: (q.nu - q.nv) * S2 }));
  put(solid(g), prism(P, front, cr2, ci2, 0, 4));
  put(solid(g), prism(P, front, rings(-12, -5, -4, 5, 2, 0.8)[0], null, 4, H - R + 4));

  const kase = solid(g);
  kase.sil.setAttribute("d", poly(hull(ring(-D, R - 1).concat(ring(0, R)))));
  kase.cr.setAttribute("d", poly(ring(0, R - 2.4)));
  const screws = [45, 135, 225, 315].map((a) => { const d = flatDot(g, C, 0.9, "dot off"); place(d, at(0.2, (R - 1.2) * Math.cos(rad(a)), (R - 1.2) * Math.sin(rad(a)))); return d; });
  // bank scale: ticks on the upper arc, fixed to the case
  let ticks = "";
  for (const a of [-60, -30, -20, -10, 10, 20, 30, 60]) {
    const t = rad(90 + a), l = Math.abs(a) % 30 === 0 ? 4 : 2.4;
    ticks += seg(at(-0.5, (R - 3) * Math.cos(t), (R - 3) * Math.sin(t)), at(-0.5, (R - 3 - l) * Math.cos(t), (R - 3 - l) * Math.sin(t)));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  const card = mk("path", { class: "nf sil" }, g), ladder = mk("path", { class: "nf lo" }, g);
  const plane = mk("path", { class: "nf sil hi" }, g);
  plane.setAttribute("d", open([at(1, -13, 0), at(1, -5, 0), at(1, -2, -3), at(1, 0, 0), at(1, 2, -3), at(1, 5, 0), at(1, 13, 0)]) + seg(at(1, -0.4, 0), at(1, 0.4, 0)));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), RR = R - 4;
    const pt = (x, y) => at(-1, x * c - y * s, x * s + y * c);
    // the horizon chord, and the sky's pointer at the top of the card
    card.setAttribute("d", seg(pt(-RR, -2), pt(RR, -2)) + poly([pt(0, RR - 7), pt(-2, RR - 3.5), pt(2, RR - 3.5)]));
    let d = "";
    for (const y of [-12, -7, 4, 9]) { const w = Math.abs(y + 2) > 8 ? 4 : 7; d += seg(pt(-w, y), pt(w, y)); }
    ladder.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const c0 = at(0, 0, 0);
  function retarget(on, ang) {
    sp.t = on ? ang : REST;
    card.classList.toggle("hi", on);
    plane.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(Math.abs(ang) * 180 / Math.PI) + "°" + (ang > 0.01 ? " L" : ang < -0.01 ? " R" : "") : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - c0[0], dy = c0[1] - sy, r = Math.hypot(dx, dy);
      if (r < 6 || r > 150) return retarget(false, 0);
      let a = Math.atan2(dy, dx);
      if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI;
      retarget(true, clamp(a, -MAX, MAX));
    },
    leave: () => retarget(false, 0),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(false, 0);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "attitudeindicator",
  means: "An attitude indicator: the horizon card rolls to line up with the pointer's angle round the dial, behind a fixed little aircraft.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[255, 154], [296, 244], [104, 116], null],
  mount,
});
