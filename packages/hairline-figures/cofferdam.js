/**
 * Cofferdam: a round ring of interlocking steel sheet piles standing in a
 * slab of water, their corrugated rim above the waterline, a pit inside.
 * The pointer's place across the water pumps the pit out: the water inside
 * the ring drops toward the dry floor while the water outside stays put.
 * At rest the pit is half pumped, the inner water's edge bright. The slider
 * is how deep the pumps may draw it down.
 *
 * The pattern: one continuous value; the hit is on the fixed plane of the
 * outer water, never on the moving level.
 */
const { Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, run, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const S = 58, WL = 12, R = 40, TH = 2.4, TOP = 22, NP = 40, A = 1.1, REST = WL * 0.55;
const D2 = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value / 100;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-S, -S, 0], [S, S, 0], [S, -S, 0], [-S, S, 0], [-S, -S, WL], [-R, -R, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the piles: a corrugated ring, its radius stepping in and out pan by pan
  const rr = (t) => clamp(2.2 * Math.sin(NP * t), -1, 1) * A;
  const ring = (r, z, a0 = 0, a1 = 360, n = 240, w = 1) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = (a0 + ((a1 - a0) * i) / n) * D2, q = r + w * rr(t); pts.push(P(q * Math.cos(t), q * Math.sin(t), z)); }
    return pts;
  };
  const NEAR = [-45, 135], RI = R - TH;

  // the water slab, the pile ring's outside, then the pit
  const [sr, si] = rings(-S, -S, S, S, 16, 1.6);
  const slab = prism(P, front, sr, si, 0, WL);
  put(solid(g), slab);
  mk("path", { class: "sil", d: poly(hull(ring(R, WL).concat(ring(R, TOP)))) }, g);
  const cavity = mk("path", { class: "lo" }, g);
  mk("path", { class: "nf lo", d: open(ring(RI, TOP, 135, 315, 120)) }, g);
  mk("path", { class: "nf dash", d: open(ring(RI - 1.5, WL, 135, 315, 90, 0)) }, g);
  const water = mk("path", { class: "hi" }, g);

  // the outside water in front of the ring covers the pit below the waterline
  const out = ring(R, WL, NEAR[0], NEAR[1], 120);
  let fr = run(sr, front).map((q) => P(q.u, q.v, WL));
  if (fr[0][0] > fr[fr.length - 1][0]) fr = fr.reverse();
  mk("path", { class: "fo", d: poly(out.concat(fr)) }, g);
  mk("path", { class: "nf lo", d: slab.crease }, g);

  // the near face of the piles: waterline, rim, and an interlock every second pan
  mk("path", { class: "sil", d: poly(out.concat(ring(RI, TOP, NEAR[1], NEAR[0], 120))) }, g);
  let seams = open(ring(R, TOP, NEAR[0], NEAR[1], 120));
  for (let k = 0; k < NP; k++) {
    const t = (k * 2 * Math.PI) / NP, deg = ((t / D2 + 180) % 360) - 180;
    if (deg < NEAR[0] + 8 || deg > NEAR[1] - 8) continue;
    seams += open([P(R * Math.cos(t), R * Math.sin(t), WL), P(R * Math.cos(t), R * Math.sin(t), TOP)]);
  }
  mk("path", { class: "nf lo", d: seams }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const z = clamp(sp.x, 0, WL);
    if (z === last) return;
    last = z;
    cavity.setAttribute("d", poly(hull(ring(RI, TOP, 0, 360, 120).concat(ring(RI, z, 0, 360, 120)))));
    water.setAttribute("d", poly(ring(RI - 1.5, z, 0, 360, 90, 0)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, WL);
    if (Math.abs(x) > S + 6 || Math.abs(y) > S + 6) return leave();
    const u = clamp((x - y) / (2 * S) + 0.5, 0, 1);
    sp.t = WL * (1 - u * amp);
    read.textContent = ((WL - sp.t) * 0.25).toFixed(1) + " m";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "cofferdam",
  means: "A ring of sheet piles standing in water: moving the pointer pumps the pit inside dry, and its water level drops.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 100],
  tour: [[130, 160], [200, 166], [280, 160], null],
  mount,
});
