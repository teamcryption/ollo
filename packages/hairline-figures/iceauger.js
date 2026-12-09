/**
 * Ice auger: a powered auger standing on a slab of lake ice, its engine
 * block and wide handlebar on top, the spiral-flighted drill running down
 * into its hole. The pointer's height in the frame drives it down: the
 * engine sinks as the drill bores deeper and the ice chips heap up round
 * the hole. At rest it has started a short way in, engine bright. The
 * slider is how deep it can go.
 *
 * The pattern: one sinking part (lift), the hit the pointer's screen height.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const T = 10, SH = 46, DMAX = 30, AR = 5.5, REST = 0.35;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PILES = [[-13, -10, 1], [15, 3, 0.8], [3, 15, 1.1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-46, -38, 0], [46, 38, 0], [46, -38, 0], [-46, 38, 0], [0, -28, T + SH + 18], [0, 28, T + SH + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the ice: a broad rounded slab, a crack or two across its top
  const [ir, ii] = rings(-46, -38, 46, 38, 12, 2);
  const ice = solid(g);
  put(ice, prism(P, front, ir, ii, 0, T));
  mk("path", { class: "nf lo", d: open([P(-36, 14, T), P(-22, 22, T), P(-14, 32, T)]) + open([P(20, -30, T), P(26, -18, T), P(38, -12, T)]) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, AR + 1.2, 32), T)) }, g);

  const pile = (p) => ({ p, el: mk("path", {}, g) });
  const back = pile(PILES[0]);
  const shaft = solid(g);
  const flights = mk("path", { class: "nf lo" }, g);
  const fronts = PILES.slice(1).map(pile);
  const head = solid(g), bar = solid(g), cap = mk("path", { class: "nf lo" }, g);
  head.sil.classList.add("hi");
  const [hr, hi] = rings(-11, -9, 11, 9, 5, 1.5), [br, bi] = rings(-2.2, -28, 2.2, 28, 2, 0.7);

  let last = NaN;
  function draw(d) {
    if (Math.abs(d - last) < 0.02) return;
    last = d;
    const zb = T + SH - d, u = d / DMAX;
    for (const q of [back, ...fronts]) {
      const [x, y, k] = q.p, r = (3 + 5 * u) * k, h = (1.5 + 6 * u) * k, pts = [];
      for (const [f, z] of [[1, 0], [0.8, 0.45], [0.5, 0.8], [0.2, 1]]) pts.push(...ringAt(P, disc(x, y, r * f, 16), T + h * z));
      q.el.setAttribute("d", poly(hull(pts)));
    }
    shaft.sil.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, AR, 32), T).concat(ringAt(P, disc(0, 0, AR, 32), zb - 6), ringAt(P, disc(0, 0, 1.8, 16), zb)))));
    // the flight: a helix round the drill, drawn where it faces us
    let dpath = "", runPts = [];
    for (let z = T + 0.5; z <= zb - 6; z += 0.4) {
      const a = (z / 7) * Math.PI * 2 + 0.6, s = { u: AR * Math.cos(a), v: AR * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) };
      if (front(s)) runPts.push(P(s.u, s.v, z));
      else if (runPts.length) { if (runPts.length > 1) dpath += open(runPts); runPts = []; }
    }
    if (runPts.length > 1) dpath += open(runPts);
    flights.setAttribute("d", dpath);
    put(head, prism(P, front, hr, hi, zb, zb + 15));
    put(bar, prism(P, front, br, bi, zb + 15, zb + 18));
    cap.setAttribute("d", poly(ringAt(P, disc(6.5, 0, 2.2, 16), zb + 15)));
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x * reach * DMAX); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const t = p ? clamp((p[1] - 70) / 170, 0, 1) : REST;
    sp.t = t;
    read.textContent = p ? Math.round(t * reach * 60) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "iceauger",
  means: "An ice fishing auger on a slab of ice: the lower the pointer, the deeper it bores, and the ice chips heap up round the hole.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.9, 1],
  tour: [[200, 80], [200, 160], [200, 235], null],
  mount,
});
