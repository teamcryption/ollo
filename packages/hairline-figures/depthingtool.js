/**
 * Depthing tool: a base plate with a slot, two upright arbors in runner
 * blocks, a toothed wheel on the fixed arbor and a pinion on the one that
 * slides along the slot. The pointer's place along the slot closes the
 * arbors together on a spring until the wheel and pinion mesh. At rest the
 * pinion stands back, apart, and the dot on the wheel's arbor is bright. The
 * slider is how quickly the sliding arbor follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (a spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, flatDot, open, place, poly, prism, proj, rings, unproj, spring, stepS,
  circ, disposer, mk, pointer, put, register, solid,
} = HL;

const WX = -18, RW = 20, RP = 6.5, ZG = 30, TH = 3, DMIN = 26.5, DMAX = 44, REST = 38;
const tooth = (r, n, ph) => Array.from({ length: n * 4 }, (_, i) => {
  const a = (i / (n * 4)) * Math.PI * 2 + ph, k = i % 4, rr = k === 1 || k === 2 ? r + 1.6 : r - 1.2;
  return [rr * Math.cos(a), rr * Math.sin(a)];
});
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-42, -22, 0], [34, 22, 0], [34, -22, 0], [-42, 22, 0], [WX, 0, ZG + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base plate and its slot
  const [br, bi] = rings(-42, -16, 34, 16, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  mk("path", { class: "nf lo", d: poly([P(WX + DMIN - 2, -1.5, 5), P(WX + DMAX + 2, -1.5, 5), P(WX + DMAX + 2, 1.5, 5), P(WX + DMIN - 2, 1.5, 5)]) }, g);
  // a runner block, its arbor, its gear in two layers, and the arbor above
  const gear = (parent, outline) => {
    const grp = mk("g", {}, parent);
    const block = solid(grp), arbor = solid(grp);
    const lo = mk("path", { class: "sil" }, grp), top = mk("path", { class: "sil" }, grp);
    const up = solid(grp);
    return {
      grp, top,
      at(x) {
        const [r0, r1] = rings(x - 6, -6, x + 6, 6, 2.4, 1);
        put(block, prism(P, front, r0, r1, 5, 12));
        put(arbor, prism(P, front, disc(x, 0, 1.3), null, 12, ZG));
        lo.setAttribute("d", poly(outline.map(([u, v]) => P(x + u, v, ZG))));
        top.setAttribute("d", poly(outline.map(([u, v]) => P(x + u, v, ZG + TH))));
        put(up, prism(P, front, disc(x, 0, 1.3), null, ZG + TH, ZG + 16));
      },
    };
  };
  const wheel = gear(g, tooth(RW, 30, Math.PI / 60 - Math.PI / 120 * 3));
  wheel.at(WX);
  const top = flatDot(g, C, 1.8, "dot");
  place(top, P(WX, 0, ZG + 16));
  const pin = gear(g, tooth(RP, 8, Math.PI / 4 - Math.PI / 16 * 3 + Math.PI));

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    const d = Math.round(s.x * 50) / 50;
    if (d === last) return;
    last = d;
    pin.at(WX + d);
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function setOver(x) {
    over = x;
    s.t = x === null ? REST : clamp(x - WX, DMIN, DMAX);
    pin.top.classList.toggle("hi", x !== null);
    top.setAttribute("class", x === null ? "dot" : "dot off");
    read.textContent = x === null ? "rest" : (s.t * 0.05).toFixed(2) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      setOver(x < WX + RW - 4 || x > 60 || Math.abs(y) > 30 ? null : x);
    },
    leave: () => setOver(null),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(null);
  draw();
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "depthingtool",
  means: "A depthing tool: the pointer's place along the slot closes the two arbors together until the wheel meshes with the pinion.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[277, 245], [240, 232], [218, 225], null],
  mount,
});
