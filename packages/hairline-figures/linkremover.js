/**
 * Link remover: a watch-bracelet link tool, a base with a slotted holder and
 * a strip of links lying across it, and a C-frame whose screw, turned by a
 * round knob, drives a pusher pin down into the middle link. The pointer's
 * place across the tool sets how far the pin has gone in. At rest the pin
 * hangs just above the link, bright. The slider is the spring's stiffness.
 *
 * The pattern: one continuous value (spotlights' spring), hit on fixed screen bands.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const LZ = 19, ARM = 54, TRAVEL = 19, REST = 0.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const pts = [[-34, -22, 0], [34, 16, 0], [34, -22, 0], [-34, 16, 0], [-6, -22, 66], [0, 0, 26 + ARM - LZ + 14]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(g, -34, -22, 34, 16, 0, 8, 6, 2);
  box(g, -30, -10, 30, -3, 8, 14, 1.5, 0.7);
  box(g, -30, 3, 30, 10, 8, 14, 1.5, 0.7);
  box(g, -6, -22, 6, -14, 8, ARM + 8, 3, 1);
  for (let k = 0; k < 7; k++) {
    const x0 = -31 + 9 * k;
    box(g, x0, -8, x0 + 8, 8, 14, LZ, 2, 0.8);
  }
  const hole = flatDot(g, C, 1.6, "dot off");
  place(hole, P(0, 0, LZ));
  const pin = solid(g);
  pin.sil.classList.add("hi");
  box(g, -6, -22, 6, 5, ARM, ARM + 8, 4, 1.4);
  const screw = solid(g), knob = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = sp.x;
    if (v === last) return;
    last = v;
    const tip = LZ + 9 - v * TRAVEL, kb = ARM + 8 + 2 + (1 - v) * TRAVEL;
    put(pin, prism(P, front, circ(1.3, 16), circ(0.6, 16), Math.max(tip, LZ + 0.1), ARM));
    put(screw, prism(P, front, circ(2.4, 20), circ(1.6, 20), ARM + 8, kb));
    put(knob, prism(P, front, circ(9, 40), circ(7.6, 40), kb, kb + 5));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = pts.map((p) => P(...p)), X0 = Math.min(...sc.map((q) => q[0])), X1 = Math.max(...sc.map((q) => q[0]));
  const Y0 = Math.min(...sc.map((q) => q[1])), Y1 = Math.max(...sc.map((q) => q[1]));
  function aim(p) {
    const on = p && p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
    const t = on ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : REST;
    sp.t = t;
    read.textContent = on ? (t * 10).toFixed(1) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "linkremover",
  means: "A bracelet link tool: the knob turns the screw down and the pusher pin drives into the link as the pointer moves across.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[106, 212], [195, 72], [294, 238], null],
  mount,
});
