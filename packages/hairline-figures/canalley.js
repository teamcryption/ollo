/**
 * Can alley: six tin cans stacked three, two, one on a fairground plank. The
 * pointer is where the ball comes from: the top can leans toward it, the
 * middle cans less, each on its own spring, and the bottom row holds. The lean
 * is clamped, so the stack tips but never falls. At rest the top can leans a
 * little back, bright. The slider is how far the top can may lean.
 *
 * The pattern: a continuous lean (officechairs' spring per part), picked by
 * screen x against a fixed point.
 */
const {
  Cam, circ, clamp, fit, hull, poly, prism, proj, facing, rings, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CR = 9, CH = 20, GAP = 20, Y = 0, PZ = 4;
const CANS = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]]; // [slot, row]
const REST = [0, 0, 0, -2, 3, -6], ROWF = [0, 0.4, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-16, -16, 0], [GAP * 2 + 16, 16, 0], [-16, 16, 0], [GAP * 2 + 16, -16, 0], [-6, 0, PZ + CH * 3 + 2], [GAP * 2 + 6, 0, PZ + CH * 3 + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-16, -15, GAP * 2 + 16, 15, 4, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, PZ));
  const cans = CANS.map(([s, row], k) => ({
    k, row, x: s * GAP, body: mk("path", { class: "sil" }, g), lid: mk("path", { class: "nf lo" }, g),
    th: spring(REST[k]), last: NaN, top: null,
  }));

  /** One can from its base centre b, leaning th degrees about the y axis. */
  function can(c, b) {
    const t = rad(c.th.x), d = [Math.sin(t), 0, Math.cos(t)], u = [Math.cos(t), 0, -Math.sin(t)];
    const ring = (o, r) => circ(r, 28).map((q) => P(o[0] + q.u * u[0], o[1] + q.v, o[2] + q.u * u[2]));
    const top = [b[0] + d[0] * CH, b[1], b[2] + d[2] * CH];
    c.body.setAttribute("d", poly(hull(ring(b, CR).concat(ring(top, CR)))));
    c.lid.setAttribute("d", poly(ring(top, CR - 1.4)));
    c.top = top;
  }
  function draw() {
    const key = cans.map((c) => c.th.x.toFixed(2)).join();
    if (key === draw.last) return;
    draw.last = key;
    for (const c of cans) {
      if (c.row === 0) can(c, [c.x, Y, PZ]);
      else {
        const [a, b] = cans.filter((o) => o.row === c.row - 1 && Math.abs(o.x - c.x) === GAP / 2);
        can(c, [(a.top[0] + b.top[0]) / 2, Y, (a.top[2] + b.top[2]) / 2]);
      }
    }
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const c of cans) if (stepS(c.th, dt)) moving = true;
    draw();
    return moving;
  });
  bag.add(B.unregister);

  const mid = P(GAP, Y, PZ + CH * 2);
  function aim(s) {
    let tips = 0;
    cans.forEach((c, k) => {
      c.th.t = s === null ? REST[k] : clamp(s * 34 * reach * ROWF[c.row], -34, 34);
      if (Math.abs(c.th.t) > 8) tips++;
    });
    read.textContent = s === null ? "rest" : `${tips} tip`;
    B.wake();
  }
  cans[5].body.classList.add("hi");
  bag.add(pointer(stage, {
    move: (p) => aim(clamp((p[0] - mid[0]) / 90, -1, 1)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "canalley",
  means: "A can alley: six cans stacked on a plank, and the top cans lean over toward the pointer, the top one most.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[236, 192], [150, 190], [260, 230], null],
  mount,
});
