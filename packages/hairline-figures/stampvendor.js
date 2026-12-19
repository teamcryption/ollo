/**
 * Stamp vendor: a stamp vending machine, a cabinet on a pedestal with a
 * window over the stamp roll, a coin slot, an exit slot on its face and a
 * crank on its side. As the pointer nears, the crank turns, one turn per
 * stamp, and the perforated strip feeds out of the slot and hangs down. At
 * rest one and a half stamps hang out and the crank's knob is bright. The
 * slider is the most stamps one approach feeds.
 *
 * The pattern: a continuous nearness (a spring on a count); the hit is the
 * pointer's distance to the slot's rest point, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 18, D = 12, ZP = 26, ZT = 70, SZ = 44, SH = 7, SW = 6, HZ = 56, REST = 1.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [-W, -D, ZT + 5], [W + 9, 0, HZ + 10], [0, D + 10, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-14, -11, 14, 11, 5, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [pr, pi] = rings(-8, -6, 8, 6, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 3, ZP));
  const body = solid(g);
  const [br, bi] = rings(-W, -D, W, D, 5, 1.6);
  put(body, prism(P, front, br, bi, ZP, ZT));
  const [hr, hi] = rings(-W + 3, -D + 3, W - 3, D - 3, 4, 1.2);
  put(solid(g), prism(P, front, hr, hi, ZT, ZT + 5));
  // the face (y = D): window over the stamp roll, the exit slot, the coin slot
  const onFace = (ring) => poly(ring.map((q) => P(q.u, D, q.v)));
  const roll = circ(5, 24).map((q) => ({ u: q.u - 2, v: q.v + 60 }));
  const hub = circ(1.4, 12).map((q) => ({ u: q.u - 2, v: q.v + 60 }));
  mk("path", { class: "nf lo", d: onFace(rrect(-12, 51, 12, 67, 3, 4)) + onFace(roll) + onFace(hub) }, g);
  mk("path", { class: "nf", d: onFace(rrect(-SW - 1, SZ - 1, SW + 1, SZ + 1, 1, 3)) + onFace(rrect(10, 34, 12, 41, 1, 3)) }, g);
  // the strip: hangs from the slot, tilting out a little as it lengthens
  const strip = mk("path", { class: "sil" }, g), perf = mk("path", { class: "nf lo" }, g);
  // the crank on the side face (x = W)
  const side = (y, z, r, x) => poly(circ(r, 20).map((q) => P(x, y + q.u, z + q.v)));
  mk("path", { d: side(0, HZ, 4, W) }, g);
  const arm = mk("path", { class: "nf sil" }, g), knob = mk("path", { class: "sil" }, g);
  const n = spring(REST);
  let last = NaN, over = false;

  const at = (s, x) => P(x, D + 0.6 + s * 0.22, SZ - s);
  function draw() {
    if (n.x === last) return;
    last = n.x;
    const L = Math.max(0.01, n.x * SH);
    strip.setAttribute("d", poly([at(0, -SW), at(0, SW), at(L, SW), at(L, -SW)]));
    let d = "";
    for (let k = 0; (k + 1) * SH <= L + 1e-6; k++) {
      d += poly([at(k * SH + 1.2, -SW + 1.2), at(k * SH + 1.2, SW - 1.2), at(k * SH + SH - 1.2, SW - 1.2), at(k * SH + SH - 1.2, -SW + 1.2)]);
      if ((k + 1) * SH < L - 0.5) d += seg(at((k + 1) * SH, -SW), at((k + 1) * SH, SW));
    }
    perf.setAttribute("d", d);
    const a = n.x * Math.PI * 2 + 0.6, ty = 9 * Math.cos(a), tz = HZ + 9 * Math.sin(a);
    arm.setAttribute("d", seg(P(W + 1.5, 0, HZ), P(W + 1.5, ty, tz)) + seg(P(W + 1.5, ty, tz), P(W + 6, ty, tz)));
    knob.setAttribute("d", poly(hull(circ(2.2, 16).flatMap((q) => [P(W + 5, ty + q.u, tz + q.v), P(W + 8, ty + q.u, tz + q.v)]))));
  }

  const B = register(stage, (dt) => { const m = stepS(n, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = P(0, D, SZ - 8);
  function aim(p) {
    const dd = p ? Math.hypot(p[0] - O[0], p[1] - O[1]) : Infinity;
    over = dd < 170;
    const t = clamp(1 - (dd - 30) / 140, 0, 1);
    n.t = over ? 0.6 + t * (max - 0.6) : REST;
    strip.classList.toggle("hi", over);
    knob.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(n.t)} pcs` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "stampvendor",
  means: "A stamp vending machine: as the pointer nears, the side crank turns and the perforated stamp strip feeds out of the slot.",
  rules: [1, 3, 5, 8],
  range: [2, 4, 5],
  tour: [[172, 200], [259, 119], [200, 250], null],
  mount,
});
