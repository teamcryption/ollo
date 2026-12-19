/**
 * Micrometer: an outside micrometer lying on the bench, a C-frame with the
 * anvil on one arm and the sleeve on the other, the spindle, the thimble with
 * its index line, and the ratchet. The pointer is where the jaws should
 * close: the spindle and thimble screw along on a spring toward the anvil,
 * the thimble's line turning as they go, and the spindle is bright. At rest
 * the jaws stand half open and the thimble is bright.
 * The slider is how quickly the screw follows (a stiffer or softer spring).
 *
 * The pattern: a continuous slide (a spring on the gap); the hit is on the
 * spindle's plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, facing, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZA = 6, AX = -24, GMAX = 26, REST = 15, PITCH = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-44, -28, 0], [92, 8, 0], [-44, 8, 0], [92, -28, 0], [-44, -28, 12], [92, 8, 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, 1.2), 0, 11));
  const ring = (x, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), ZA + r * Math.sin(t)); });
  const cyl = (el, x0, x1, r) => el.setAttribute("d", poly(hull(ring(x0, r).concat(ring(x1, r)))));
  block(-44, -28, 24, -17, 6);
  block(-44, -28, -32, 6, 5);
  const anvil = mk("path", { class: "sil" }, g);
  cyl(anvil, -32, AX, 3.2);
  const spindle = mk("path", { class: "sil" }, g), tip = mk("path", { class: "nf lo" }, g);
  block(12, -28, 24, 6, 5);
  const sleeve = mk("path", { class: "sil" }, g);
  cyl(sleeve, 24, 48 + GMAX, 4.6);
  mk("path", { class: "nf lo", d: seg(P(26, 0.6, ZA + 4.6), P(46 + GMAX, 0.6, ZA + 4.6)) }, g);
  const thimble = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g), line = mk("path", { class: "nf lo" }, g);
  const ratchet = mk("path", { class: "sil" }, g), rcap = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const gap = sp.x;
    if (Math.abs(gap - drawn) < 0.005) return;
    drawn = gap;
    const x0 = AX + gap, t0 = 34 + gap, t1 = t0 + 22;
    cyl(spindle, x0, 24, 3.2);
    tip.setAttribute("d", poly(ring(x0, 2.2)));
    cyl(thimble, t0, t1, 7);
    cap.setAttribute("d", poly(ring(t1, 5.4)));
    cyl(ratchet, t1, t1 + 8, 4.2);
    rcap.setAttribute("d", poly(ring(t1 + 8, 3)));
    // the index line turns with the screw; it shows only on the near half
    const a = (gap / PITCH) * Math.PI * 2, cy = Math.cos(a), cz = Math.sin(a);
    line.setAttribute("d", cy + cz > -0.2 ? seg(P(t0 + 1, 7 * cy, ZA + 7 * cz), P(t1 - 3, 7 * cy, ZA + 7 * cz)) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? REST : over;
    spindle.classList.toggle("hi", over != null);
    thimble.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : (sp.t / 2).toFixed(2) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZA);
      over = Math.abs(y + 8) > 40 || x < -60 || x > 110 ? null : clamp((x + 30) * (GMAX / 80), 0, GMAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "micrometer",
  means: "An outside micrometer on the bench: the spindle and thimble screw toward the anvil as the pointer moves along it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 140], [240, 200], [170, 170], null],
  mount,
});
