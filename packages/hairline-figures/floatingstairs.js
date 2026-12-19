/**
 * Floating stairs: eight cantilevered treads climbing a wall, each carrying
 * its own pane of the glass rail at its outer end, with a window over the
 * foot of the flight. The pointer picks a tread: it slides out of the wall to
 * its full length, and the others draw back into the wall the farther they
 * are from it. At rest the flight stands uneven, one tread bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a row (riffle); the hit is on each tread's rest
 * line, which never moves.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, RUN = 16, RISE = 11, TH = 4, X0 = 10, L = X0 * 2 + N * RUN, H = 116, T = 8, F = 4, GLASS = 22, OUT = 50, FAV = 4;
const PROUD = [24, 27, 31, 36, 40, 36, 32, 29];
const reach = (d) => [OUT, 34, 22, 14, 10][Math.min(d, 4)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, -T, H], [L, -T, H], [0, -T, 0], [L, OUT + 6, -F], [0, OUT + 6, -F], [L, -T, 0]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [fr, fi] = rings(-2, -T - 2, L + 2, OUT + 6, 5, 1.8);
  put(solid(g), prism(P, front, fr, fi, -F, 0));
  const [wr, wi] = rings(0, -T, L, 0, 1.6, 1);
  put(solid(g), prism(P, front, wr, wi, 0, H));
  const onWall = (q) => P(q.u, 0, q.v);
  mk("path", { d: seg(P(1, 0, 5), P(L - 1, 0, 5)), class: "nf lo" }, g);
  // the window over the foot of the flight
  const wx = L - 50, wz = 62;
  mk("path", { d: poly(rrect(wx, wz, wx + 38, wz + 40, 1.4, 3).map(onWall)), class: "nf" }, g);
  mk("path", {
    d: poly(rrect(wx + 3, wz + 3, wx + 35, wz + 37, 1, 3).map(onWall)) + seg(P(wx + 19, 0, wz + 3), P(wx + 19, 0, wz + 37)) + seg(P(wx + 3, 0, wz + 22), P(wx + 35, 0, wz + 22)),
    class: "nf lo",
  }, g);

  // the top step stands farthest from the viewer, so it is painted first
  const steps = [];
  for (let k = N - 1; k >= 0; k--) {
    const x0 = X0 + (N - 1 - k) * RUN + 1, x1 = x0 + RUN - 2, z = 4 + (k + 1) * RISE - 4;
    mk("path", { d: poly(rrect(x0 - 0.8, z - TH - 0.8, x1 + 0.8, z + 0.8, 1, 2).map(onWall)), class: "nf lo" }, g);
    steps[k] = { k, x0, x1, z, s: tween(PROUD[k]), last: NaN };
  }
  for (let k = N - 1; k >= 0; k--) {
    const t = steps[k];
    t.el = solid(g);
    t.pane = mk("path", { class: "nf lo" }, t.el.g);
    t.cap = mk("path", { class: "nf sil" }, t.el.g);
  }
  function draw(t, s) {
    const [r, i] = rings(t.x0, 0, t.x1, s, 1.2, 1), y = s - 2.5;
    put(t.el, prism(P, front, r, i, t.z - TH, t.z));
    const a = t.x0 + 0.5, b = t.x1 - 0.5, top = t.z + GLASS;
    t.pane.setAttribute("d", poly([P(a, y, t.z), P(b, y, t.z), P(b, y, top), P(a, y, top)]) + seg(P(a + 3, y, t.z + 8), P(a + 8, y, t.z + 16)));
    t.cap.setAttribute("d", seg(P(a - 0.8, y, top), P(b + 0.8, y, top)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of steps) {
      const s = tval(t.s, now);
      if (s !== t.last) { draw(t, s); t.last = s; }
      if (!tdone(t.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const lines = steps.map((t) => [P((t.x0 + t.x1) / 2, 4, t.z), P((t.x0 + t.x1) / 2, 40, t.z)]);
  function hit([sx, sy]) {
    let best = -1, bd = 34;
    lines.forEach(([a, b], k) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((sx - a[0]) * dx + (sy - a[1]) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(sx - a[0] - q * dx, sy - a[1] - q * dy);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    steps.forEach((t, k) => {
      tset(t.s, a < 0 ? PROUD[k] : reach(Math.abs(k - a)), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `step ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "floatingstairs",
  means: "Floating stairs on a wall: the tread under the pointer slides out to full length, and the rest draw back into the wall around it.",
  rules: [1, 2, 3, 6],
  range: [0, 45, 90],
  tour: [[140, 140], [200, 190], [245, 230], null],
  mount,
});
