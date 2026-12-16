/**
 * Bungee platform: a tall tapering lattice mast on a footing, a jump platform
 * on top cantilevered out to one side with a rail at its lip, and a coiled
 * cord hanging from the lip with an ankle harness on its end. The pointer's
 * height below the lip pulls the harness down: the coil stretches toward it
 * and springs back when the pointer lifts or leaves. At rest the cord hangs
 * coiled and short, the harness bright. The slider is the cord's give.
 *
 * The pattern: one part on a track, following the pointer (spring). The
 * spring is softer than the default (c 7) because a bungee's answer is a
 * bounce; the hit is the pointer's screen y against the lip's fixed point.
 */
const {
  Cam, facing, fit, lerp, open, prism, proj, rings, seg, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 112, W0 = 17, W1 = 9, PX = 48, LV = 5, REST = 16, LMAX = 92, TURNS = 11, CR = 3.2;
const hw = (z) => lerp(W0, W1, z / H);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-W0 - 5, -W0 - 5, 0], [W0 + 5, W0 + 5, 0], [-12, -12, H + 9], [PX + 6, 11, H + 9], [PX, 0, H - LMAX - 6], [PX + 6, -12, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [f0, f1] = rings(-W0 - 5, -W0 - 5, W0 + 5, W0 + 5, 5, 1.8);
  put(solid(g), prism(P, front, f0, f1, 0, 3));
  // the lattice: four tapering legs, an X on every face between levels
  const C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let legs = "", braces = "";
  for (const [a, b] of C4) legs += seg(P(a * W0, b * W0, 3), P(a * W1, b * W1, H));
  for (let l = 0; l < LV; l++) {
    const z0 = 3 + ((H - 3) * l) / LV, z1 = 3 + ((H - 3) * (l + 1)) / LV, h0 = hw(z0), h1 = hw(z1);
    for (let i = 0; i < 4; i++) {
      const [a, b] = C4[i], [c, d] = C4[(i + 1) % 4];
      braces += seg(P(a * h0, b * h0, z0), P(c * h1, d * h1, z1)) + seg(P(c * h0, d * h0, z0), P(a * h1, b * h1, z1));
      braces += seg(P(a * h1, b * h1, z1), P(c * h1, d * h1, z1));
    }
  }
  mk("path", { class: "nf lo", d: braces }, g);
  mk("path", { class: "nf sil", d: legs }, g);

  const cord = mk("path", { class: "nf sil" }, g);
  const harn = solid(g);
  harn.sil.classList.add("hi");
  // the platform deck and its rail, over the cord's top
  const [d0, d1] = rings(-12, -12, PX + 6, 11, 4, 1.6);
  put(solid(g), prism(P, front, d0, d1, H, H + 3));
  let rail = "";
  for (const y of [-10]) rail += seg(P(-8, y, H + 3), P(-8, y, H + 9)) + seg(P(PX - 6, y, H + 3), P(PX - 6, y, H + 9)) + seg(P(-8, y, H + 9), P(PX - 6, y, H + 9));
  mk("path", { class: "nf", d: rail }, g);

  const sp = spring(REST, { c: 7 });
  let drawn = NaN;
  function draw() {
    const L = clamp(sp.x, 6, LMAX + 6);
    if (Math.abs(L - drawn) < 0.01) return;
    drawn = L;
    const pts = [P(PX, 0, H)], n = TURNS * 16, top = H - 3, bot = H - L + 4;
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * TURNS * Math.PI * 2;
      pts.push(P(PX + CR * Math.cos(a), CR * Math.sin(a), lerp(top, bot, t)));
    }
    pts.push(P(PX, 0, bot - 1));
    cord.setAttribute("d", open(pts));
    const [r0, r1] = rings(PX - 3.5, -2.5, PX + 3.5, 2.5, 1.6, 0.7);
    put(harn, prism(P, front, r0, r1, H - L - 2, H - L + 3));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const lip = P(PX, 0, H), gnd = P(PX, 0, H - LMAX);
  let last = null;
  function aim(p) {
    if (!p || Math.abs(p[0] - lip[0]) > 70 || p[1] < lip[1] - 30 || p[1] > gnd[1] + 40) { sp.t = REST; read.textContent = "rest"; }
    else {
      const f = clamp((p[1] - lip[1]) / (gnd[1] - lip[1]), 0, 1);
      sp.t = REST + f * give * (LMAX - REST);
      read.textContent = Math.round(sp.t * 0.4) + " m";
    }
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => { last = p; aim(p); }, leave: () => { last = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { give = v; if (last) aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "bungee",
  means: "A bungee platform on a lattice mast: the coiled cord stretches down toward the pointer and bounces back when it lifts.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[223, 170], [223, 254], [223, 130], null],
  mount,
});
