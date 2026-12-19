/**
 * Frame saw: an upright sash saw, two posts on a sill and a beam across the
 * top, a sash of two stiles and two rails carrying three blades, and a log
 * lying through the sash on two blocks. The pointer, up and down the figure,
 * drives the sash: it rises and falls on a spring, its blades cutting through
 * the log. At rest the sash stands part way up, its middle blade the bright
 * mark. The slider is how quickly the sash follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on fixed
 * screen bands and the sill's plane, which never move.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XP = 40, ZP = 84, R = 12, ZL = 28, YL = 34, STROKE = 18, REST = 0.1, BL = [-12, 0, 12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-XP - 4, -YL, 0], [XP + 4, YL, 0], [XP + 4, -8, 0], [-XP - 4, 8, 0], [0, -YL, ZL + R], [0, YL, ZL + R], [-XP - 4, 0, ZP + 6], [XP + 4, 0, ZP + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (y, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, ZL + r * Math.sin(t)); });
  const logPart = (y0, y1, endFace) => {
    mk("path", { class: "sil", d: poly(hull(ring(y0, R).concat(ring(y1, R)))) }, g);
    if (endFace) { mk("path", { class: "sil", d: poly(ring(y1, R)) }, g); mk("path", { class: "nf lo", d: poly(ring(y1, 7)) + poly(ring(y1, 3)) }, g); }
  };
  // back to front: sill, back block, back half of the log, left post
  box(-XP - 4, -8, XP + 4, 8, 3, 1.2, 0, 4);
  box(-10, -YL + 4, 10, -YL + 12, 2.5, 1, 0, ZL - R + 1);
  logPart(-YL, 0, false);
  box(-XP - 4, -4, -XP + 3, 4, 2, 0.8, 4, ZP);
  // the sash and its blades
  const sg = mk("g", {}, g), parts = [solid(sg), solid(sg), solid(sg), solid(sg)];
  const blades = BL.map((x) => mk("path", { class: x === 0 ? "nf sil hi" : "nf sil" }, sg));
  box(XP - 3, -4, XP + 4, 4, 2, 0.8, 4, ZP);
  box(-XP - 6, -5, XP + 6, 5, 2.5, 1, ZP, ZP + 6);
  // the front half of the log, its sawn end, and the front block under it
  box(-10, YL - 12, 10, YL - 4, 2.5, 1, 0, ZL - R + 1);
  logPart(0, YL, true);

  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(t.x - drawn) < 0.002) return;
    drawn = t.x;
    const o = t.x * STROKE, z0 = 6 + o, z1 = ZP - 22 + o;
    box(-28, -2, -24, 2, 1.4, 0.6, z0, z1 + 4, parts[0]);
    box(-28, -2.5, 28, 2.5, 1.6, 0.7, z0, z0 + 4, parts[1]);
    box(-28, -2.5, 28, 2.5, 1.6, 0.7, z1, z1 + 4, parts[2]);
    box(24, -2, 28, 2, 1.4, 0.6, z0, z1 + 4, parts[3]);
    blades.forEach((b, k) => b.setAttribute("d", seg(P(BL[k], 0, z0 + 4), P(BL[k], 0, z1))));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, ZP)[1], bot = P(0, 0, 0)[1];
  function set(v) {
    t.t = v == null ? REST : v;
    read.textContent = v == null ? "rest" : Math.round(lerp(60, 240, v)) + "/min";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), dx = sx - P(0, 0, 0)[0];
      set(Math.abs(dx) > 120 || sy < top - 30 || (sy > bot && Math.hypot(x, y) > 70) ? null : clamp((bot - 10 - sy) / (bot - top - 30), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(null);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "framesaw",
  means: "An upright frame saw: the pointer drives the sash of blades up and down through the log lying across it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 200], [200, 124], [200, 75], null],
  mount,
});
