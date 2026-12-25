/**
 * Polishing wheel: a bench buffer, a motor on a pedestal with a stitched
 * cloth wheel on each end of its shaft, and a ring on a tapered mandrel held
 * up to the near wheel. The pointer across the buffer is the speed: the
 * wheels turn on, their seams swinging round, and the ring is brought in
 * until it meets the cloth. At rest the ring waits just off the wheel,
 * bright. The slider is how quickly the buffer answers.
 *
 * The pattern: a continuous aim on a spring; the hit is a fixed screen band
 * across the buffer, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 38, R = 20, REST = 0.25, RX = 4.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const ext = [[-20, -36, 0], [20, 36, 0], [20, -36, 0], [-20, 36, 0], [0, -30, AZ + R], [0, 30, AZ + R], [0, 48, 6], [0, 30, AZ - R]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const box = ext.map((p) => P(...p)), bx0 = Math.min(...box.map((q) => q[0])), bx1 = Math.max(...box.map((q) => q[0]));
  const by0 = Math.min(...box.map((q) => q[1])), by1 = Math.max(...box.map((q) => q[1]));
  const g = mk("g", {}, svg);
  const disc = (y, r, cx = 0, cz = AZ, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(a), y, cz + r * Math.sin(a)); });

  // the base and pedestal
  const [br, bi] = rings(-16, -26, 16, 26, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.8, 32), 4, 7));
  put(solid(g), prism(P, front, circ(4.5, 24), null, 7, AZ - 8));
  // a wheel: a cloth disc, its hub, its stitched ring and three seams that turn
  function wheel(y0, y1) {
    const sil = mk("path", { class: "sil", d: poly(hull(disc(y0, R).concat(disc(y1, R)))) }, g);
    const face = mk("path", { class: "nf lo", d: poly(disc(y1, 12)) + poly(disc(y1, 4.5)) }, g);
    return { sil, face, seams: mk("path", { class: "nf lo" }, g), y: y1 };
  }
  const far = wheel(-31, -25);
  mk("path", { class: "nf sil", d: seg(P(0, -25, AZ), P(0, -15, AZ)) }, g);
  mk("path", { class: "sil", d: poly(hull(disc(-16, 10.5).concat(disc(16, 10.5)))) }, g);
  mk("path", { class: "nf lo", d: poly(disc(16, 9.3)) + seg(P(-9, -8, AZ + 4), P(-9, 8, AZ + 4)) }, g);
  mk("path", { class: "nf sil", d: seg(P(0, 16, AZ), P(0, 25, AZ)) }, g);
  const near = wheel(25, 31);
  // the mandrel's far half, the ring, then its near half and handle
  const mandBack = mk("path", { class: "sil" }, g);
  const ring = mk("path", { class: "sil hi" }, g), hole = mk("path", { class: "nf lo" }, g);
  const mandFront = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(f) {
    if (f === last) return;
    last = f;
    const a = f * 5.2;
    for (const w of [far, near]) {
      let d = "";
      for (let k = 0; k < 3; k++) {
        const b = a + (k * Math.PI * 2) / 3, c = Math.cos(b), s = Math.sin(b);
        d += seg(P(4.5 * c, w.y, AZ + 4.5 * s), P((R - 1) * c, w.y, AZ + (R - 1) * s));
      }
      w.seams.setAttribute("d", d);
    }
    const cx = 0, cz = AZ - R - RX - 0.3 - 9 * (1 - f);
    const rod = (ya, yb, ra, rb) => poly(hull(disc(ya, ra, cx, cz + RX - 1.5, 16).concat(disc(yb, rb, cx, cz + RX - 1.5, 16))));
    mandBack.setAttribute("d", rod(22, 27, 1.2, 1.6));
    ring.setAttribute("d", poly(hull(disc(27, RX, cx, cz, 28).concat(disc(30, RX, cx, cz, 28)))));
    hole.setAttribute("d", poly(disc(30, RX - 1.6, cx, cz, 28)));
    mandFront.setAttribute("d", rod(30, 40, 1.9, 2.6) + poly(hull(disc(40, 2.6, cx, cz + RX - 1.5, 16).concat(disc(47, 2.6, cx, cz + RX - 1.5, 16)))));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(f) {
    sp.t = f == null ? REST : f;
    read.textContent = f == null ? "rest" : Math.round(f * 34) * 100 + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < bx0 - 10 || sx > bx1 + 10 || sy < by0 - 10 || sy > by1 + 10) return aim(null);
      aim(clamp((sx - bx0) / (bx1 - bx0), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "polishingwheel",
  means: "A bench polishing buffer: the pointer runs the cloth wheels up to speed and brings the ring in against the near wheel.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 160], [220, 170], [270, 180], null],
  mount,
});
