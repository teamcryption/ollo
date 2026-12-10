/**
 * Bevel gauge: a sliding bevel lying on the bench, a wooden stock with a
 * slotted steel blade pivoting at its end under a wing nut. The pointer is
 * where the blade should point: it swings out from the stock on a spring,
 * and a dashed arc on the bench shows the angle it opens. At rest the blade
 * stands open a little past sixty degrees and the wing nut is bright.
 * The slider is how wide the blade may open.
 *
 * The pattern: a continuous aim on one angle; the hit is on the bench plane.
 */
const {
  Cam, clamp, fit, facing, open, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const BL = 74, REST = 62, SH = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = 170 * value;
  const C = Cam(45, 0.5, 2.75);
  const pts = [[-84, -12, 0], [-84, 12, 0], [12, 12, 0], [12, -12, 0]];
  for (let a = 0; a <= 180; a += 15) pts.push([-Math.cos(rad(a)) * (BL + 6), -Math.sin(rad(a)) * (BL + 6), SH + 2]);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const arc = mk("path", { class: "dash nf" }, g);
  const [sr, si] = rings(-84, -10, 8, 10, 5, 1.8);
  put(solid(g), prism(P, front, sr, si, 0, SH));
  // the slot the blade folds into, a dim line along the stock's top
  mk("path", { class: "nf lo", d: open([P(-70, 0, SH), P(-4, 0, SH)]) }, g);
  const blade = solid(g);
  const slot = mk("path", { class: "nf lo" }, g);
  const nut = flatDot(g, C, 3.4, "dot");
  const base = rrect(-6, -5.5, BL, 5.5, 5, 4), inner = rrect(-4.6, -4.1, BL - 1.4, 4.1, 3.6, 4);
  const ang = spring(REST);
  let over = null, last = NaN;

  const turn = (ring, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  function draw() {
    const a = Math.round(ang.x * 100) / 100;
    if (a === last) return;
    last = a;
    const phi = -rad(180 - a);
    put(blade, prism(P, front, turn(base, phi), turn(inner, phi), SH, SH + 1.6));
    const d = [Math.cos(phi), Math.sin(phi)];
    slot.setAttribute("d", open([P(d[0] * 14, d[1] * 14, SH + 1.6), P(d[0] * 56, d[1] * 56, SH + 1.6)]));
    const ap = [];
    for (let i = 0; i <= 24; i++) { const t = -Math.PI + (phi + Math.PI) * (i / 24); ap.push(P(Math.cos(t) * 34, Math.sin(t) * 34, 0)); }
    arc.setAttribute("d", open(ap));
    place(nut, P(0, 0, SH + 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    ang.t = over == null ? REST : clamp(over, 12, maxA);
    blade.sil.classList.toggle("hi", over != null);
    nut.setAttribute("class", over == null ? "dot" : "dot m");
    read.textContent = over == null ? "rest" : `${Math.round(ang.t)}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 14 || r > BL + 30) { over = null; retarget(); return; }
      over = 180 - (Math.atan2(Math.abs(y), x) * 180) / Math.PI;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { maxA = 170 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bevelgauge",
  means: "A sliding bevel on the bench: its blade swings out from the stock towards the pointer, and the arc shows the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[203, 97], [110, 140], [300, 205], null],
  mount,
});
