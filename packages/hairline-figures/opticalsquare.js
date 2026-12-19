/**
 * Optical square: a surveyor's prism head, a round drum with sighting windows
 * a quarter turn apart, on a short handle, with a plumb line and bob hanging
 * over a station peg. Dashed sight lines on the ground show the right angle it
 * sets out. The pointer is where to sight: the prism head turns its main
 * window toward it on a spring, and the right angle turns with it. At rest it
 * sights a little left, the main window bright. The read-out is the bearing.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, open, prism, proj, seg, unproj, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RD = 19, Z0 = 40, Z1 = 62, HB = 18, REACH = 44, REST = rad(78), VIEW = rad(45);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-REACH, 0, 0], [REACH, 0, 0], [0, -REACH, 0], [0, REACH, 0], [-RD, -RD, Z1 + 3], [RD, RD, Z1 + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const guides = [mk("path", { class: "nf dash" }, g), mk("path", { class: "nf dash" }, g)];
  put(solid(g), prism(P, front, circ(5, 24), circ(3.8, 24), 0, 2));
  // the plumb bob, its line, the handle with a hook
  const bob = circ(3.4, 20).map((q) => P(q.u, q.v, 11));
  mk("path", { class: "sil", d: poly(HL.hull(bob.concat([P(0, 0, 4.5)]))) }, g);
  put(solid(g), prism(P, front, circ(3.4, 20), circ(2.4, 20), 11, 13));
  mk("path", { class: "nf sil", d: seg(P(0, 0, 13), P(0, 0, HB - 2)) }, g);
  mk("path", { class: "nf sil", d: poly(circ(1.8, 14).map((q) => P(0, q.v, HB - 1.6 + q.u))) }, g);
  put(solid(g), prism(P, front, circ(3.2, 24), circ(2.2, 24), HB, Z0 - 4));
  put(solid(g), prism(P, front, circ(5.5, 28), circ(4.3, 28), Z0 - 4, Z0));
  // the drum, its cap, then the windows on its face
  put(solid(g), prism(P, front, circ(RD, 56), circ(RD - 1.8, 56), Z0, Z1));
  put(solid(g), prism(P, front, circ(RD - 4, 48), circ(RD - 5.4, 48), Z1, Z1 + 2.5));
  const rib = mk("path", { class: "nf sil" }, g);
  const wins = [0, 1, 2, 3].map((k) => mk("path", { class: k === 0 ? "nf hi" : "nf sil" }, g));
  const head = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (Math.abs(head.x - last) < 1e-4) return;
    last = head.x;
    const a = head.x;
    guides[0].setAttribute("d", seg(P(0, 0, 0), P(REACH * Math.cos(a), REACH * Math.sin(a), 0)));
    guides[1].setAttribute("d", seg(P(0, 0, 0), P(REACH * Math.cos(a + Math.PI / 2), REACH * Math.sin(a + Math.PI / 2), 0)));
    rib.setAttribute("d", seg(P(4 * Math.cos(a), 4 * Math.sin(a), Z1 + 2.5), P((RD - 5) * Math.cos(a), (RD - 5) * Math.sin(a), Z1 + 2.5)));
    // main window, the right-angle window, and the two back ones
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((off, k) => {
      const f = a + off, w = k === 0 ? rad(17) : rad(12);
      if (Math.cos(f - VIEW) < 0.25) { wins[k].setAttribute("d", ""); return; }
      const arc = (z) => Array.from({ length: 9 }, (_, i) => { const t = f - w + (2 * w * i) / 8; return P(RD * Math.cos(t), RD * Math.sin(t), z); });
      const zz = k === 0 ? [Z0 + 5, Z1 - 5] : [Z0 + 7, Z1 - 7];
      wins[k].setAttribute("d", poly(arc(zz[0]).concat(arc(zz[1]).reverse())));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(head, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over ?? REST;
    head.t = head.t + wrap(t - head.t);
    read.textContent = over === null ? "rest" : String(Math.round(((over * 180) / Math.PI + 360) % 360)).padStart(3, "0") + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      over = r > 120 ? null : r < 3 ? head.t : Math.atan2(y, x);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { head.k = 100 * v; head.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "opticalsquare",
  means: "A surveyor's optical square on a plumb line: the prism head turns its window toward the pointer, setting out a right angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[285, 268], [110, 210], [200, 290], null],
  mount,
});
