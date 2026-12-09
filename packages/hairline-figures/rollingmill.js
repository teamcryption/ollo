/**
 * Rolling mill: a jeweller's hand mill, two cast cheeks on a base, a bridge
 * across their tops with the gap screw and its tommy bar, two hardened
 * rollers between them and a crank on the near cheek. A metal strip lies in
 * the bite. The pointer says how hard to close: the further down it is, the
 * tighter the gap, the upper roller drops, the screw winds down, and the
 * strip comes out thinner and longer while the crank turns. At rest the gap
 * is half open and the strip that came through is bright. The slider is how
 * stiffly the mill follows.
 *
 * The pattern: a continuous aim (terrain's spring) on a fixed ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZL = 30, R = 8, T0 = 4.5, GMAX = 4.2, GMIN = 1, GREST = 3.2, CK = 26;
const outLen = (g) => (14 * T0) / g;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-54, -32, 0], [66, 32, 0], [66, -32, 0], [-54, 40, 0], [0, 0, 92], [0, 36, ZL + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(parent), prism(P, front, o, i, z0, z1)); };
  // a round in the x–z plane at y, and a cylinder along y between two of them
  const ringY = (cx, cz, r, y, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });
  const cylY = (cx, cz, r, y0, y1) => poly(hull(ringY(cx, cz, r, y0).concat(ringY(cx, cz, r, y1))));
  const rot = (ring, a) => ring.map((q) => ({ u: q.u * Math.cos(a) - q.v * Math.sin(a), v: q.u * Math.sin(a) + q.v * Math.cos(a), nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a) }));

  block(-26, -32, 26, 32, 5, 1.8, 0, 5);
  block(-15, -26, 15, -19, 3, 1.2, 5, 64);
  mk("path", { class: "sil", d: cylY(0, ZL, R, -19, 19) }, g);
  block(-54, -11, -1, 11, 1.5, 1, ZL + R, ZL + R + T0);
  const strip = solid(g); strip.sil.classList.add("hi");
  const upper = mk("path", { class: "sil" }, g);
  block(-15, 19, 15, 26, 3, 1.2, 5, 64);
  block(-11, -26, 11, 26, 3, 1.4, 64, 70);
  const screw = solid(g), hub = solid(g), bar = solid(g);
  const crankHub = mk("path", { class: "sil", d: cylY(0, ZL, 4.5, CK, CK + 3) }, g);
  crankHub.after(mk("path", { class: "nf lo", d: poly(ringY(0, ZL, 2, CK + 3, 16)) }, g));
  const arm = mk("path", { class: "sil" }, g), handle = mk("path", { class: "sil" }, g);

  const gap = spring(GREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(gap.x * 100) / 100;
    if (v === last) return;
    last = v;
    const L = outLen(v), [so, si] = rings(1, -11, 1 + L, 11, 1.5, 1);
    put(strip, prism(P, front, so, si, ZL + R, ZL + R + v));
    upper.setAttribute("d", cylY(0, ZL + 2 * R + v, R, -19, 19));
    const zt = 74 + v * 2, a = v * 0.9;
    put(screw, prism(P, front, circ(2.6, 20), circ(1.6, 20), 70, zt));
    put(hub, prism(P, front, circ(4.5, 24), circ(3.5, 24), zt, zt + 3));
    put(bar, prism(P, front, rot(rrect(-15, -1.6, 15, 1.6, 1.6, 4), a), rot(rrect(-14, -0.8, 14, 0.8, 0.8, 4), a), zt + 3, zt + 5.4));
    const th = Math.PI * 0.6 + (L - outLen(GREST)) * 0.12, ex = 13 * Math.cos(th), ez = ZL + 13 * Math.sin(th);
    arm.setAttribute("d", poly(hull(ringY(0, ZL, 3.5, CK + 3).concat(ringY(0, ZL, 3.5, CK + 5.5), ringY(ex, ez, 2.6, CK + 3), ringY(ex, ez, 2.6, CK + 5.5)))));
    handle.setAttribute("d", cylY(ex, ez, 2, CK + 5.5, CK + 14));
  }

  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(); return m; });
  bag.add(B.unregister);

  let lastRead = "";
  function aim(g1) {
    gap.t = g1 ?? GREST;
    const r = g1 == null ? "rest" : (g1 * 0.4).toFixed(2) + " mm";
    if (r !== lastRead) read.textContent = lastRead = r;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      if (Math.abs(x - y) > 90 || x + y < -110 || x + y > 120) return aim(null);
      aim(Math.round(lerp(GMAX, GMIN, clamp((x + y + 70) / 150, 0, 1)) * 10) / 10);
    },
    leave: () => aim(null),
  }));
  aim(null);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap.k = 100 * v; gap.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rollingmill",
  means: "A jeweller's rolling mill: the lower the pointer, the tighter the rollers close, and the strip comes out thinner and longer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 205], [247, 244], [260, 275], null],
  mount,
});
