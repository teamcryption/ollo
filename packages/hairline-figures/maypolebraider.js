/**
 * Maypole braider: a round deck with two serpentine tracks, eight bobbin
 * carriers riding them and a mast at the centre; a thread runs from every
 * bobbin up to the braiding point on the mast's top, where the braid leaves
 * upward. Half the carriers go one way round, half the other, weaving in and
 * out as they pass. The pointer's distance from the axis sets the speed, and
 * the carriers wind round to it. At rest they stand still, the lead one
 * bright. The slider is how far one speed setting winds them.
 *
 * The pattern: a continuous aim (a spring on the deck's phase); the hit is on
 * the deck's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, R0 = 44, RB = 29, DECK = 6, BOB = 20, BP = 58, TOP = 74, REST = 0.1;
const disc = (x, y, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-R0, 0, 0], [R0, 0, 0], [0, -R0, 0], [0, R0, 0], [0, 0, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R0, 72), circ(R0 - 1.8, 72), 0, DECK));
  const track = (s) => { const pts = []; for (let t = 0; t <= 160; t++) { const a = (t / 160) * Math.PI * 2; const r = RB + s * 6 * Math.sin(4 * a); pts.push(P(r * Math.cos(a), r * Math.sin(a), DECK)); } return open(pts); };
  mk("path", { class: "nf dash", d: track(1) + track(-1) }, g);
  const items = mk("g", {}, g);

  const mast = { key: 0, g: mk("g", {}, items) };
  put(solid(mast.g), prism(P, front, circ(3, 24), null, DECK, BP));
  put(solid(mast.g), prism(P, front, circ(1.6, 16), null, BP, TOP));
  { const pts = []; for (let z = BP + 1; z <= TOP - 1; z += 0.5) { const a = z * 2.2; pts.push(P(1.6 * Math.cos(a), 1.6 * Math.sin(a), z)); } mk("path", { class: "nf lo", d: open(pts) }, mast.g); }

  const cars = [];
  for (let k = 0; k < N; k++) {
    const gk = mk("g", {}, items), th = mk("path", { class: "nf lo" }, gk), el = solid(gk);
    cars.push({ k, dir: k % 2 ? -1 : 1, base: (k / N) * Math.PI * 2, g: gk, th, el, key: 0 });
  }
  cars[0].el.sil.classList.add("hi");

  const sp = spring(REST);
  let drawn = NaN, order = "";
  function draw(ph) {
    if (Math.abs(ph - drawn) < 1e-4) return;
    drawn = ph;
    for (const c of cars) {
      const a = c.base + c.dir * ph, r = RB + c.dir * 6 * Math.sin(4 * a), x = r * Math.cos(a), y = r * Math.sin(a);
      put(c.el, prism(P, front, disc(x, y, 2.9, 20), disc(x, y, 2, 20), DECK, BOB));
      c.th.setAttribute("d", seg(P(x, y, BOB), P(0, 0, BP)));
      c.key = x + y;
    }
    const all = [...cars, mast].sort((p, q) => p.key - q.key), key = all.map((it) => (it === mast ? "m" : it.k)).join();
    if (key !== order) { order = key; for (const it of all) items.appendChild(it.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let rpm = 0;
    if (p) { const [x, y] = unproj(C, p[0], p[1], DECK), r = Math.hypot(x, y); if (r < R0 + 14) rpm = 20 + Math.round(clamp(r / R0, 0, 1) * 10) * 10; }
    sp.t = rpm ? (rpm / 120) * 1.6 * gain : REST;
    read.textContent = rpm ? rpm + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "maypolebraider",
  means: "A maypole braider: eight bobbin carriers wind round the mast, half each way, faster the further out the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[218, 192], [253, 210], [122, 175], null],
  mount,
});
