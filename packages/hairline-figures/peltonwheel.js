/**
 * Pelton wheel: a bucketed runner on a horizontal shaft between two bearing
 * pedestals on a base, with a spear nozzle aimed at its lowest bucket. The
 * pointer opens the needle valve: the further along the base, the longer the
 * jet and the further the runner turns on a spring. At rest the nozzle is
 * shut and the runner bright. The slider is the top speed.
 *
 * The pattern: a continuous press read along one axis of a fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WZ = 44, R = 28, NB = 14, NX0 = 34, NX1 = 62, JZ = WZ - R - 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-40, -20, 0], [64, 20, 0], [-40, 20, 0], [64, -20, 0], [0, 0, WZ + R + 5], [-R - 5, 0, WZ], [R + 5, 0, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundY = (x, y, z, r, n = 48) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t));
  });
  const roundX = (x, y, z, r, n = 20) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t));
  });
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  box(-40, -20, 40, 20, 0, 6, 3, 1.2);
  box(-5, -18, 5, -12, 6, WZ + 3);
  mk("path", { d: seg(P(0, -15, WZ), P(0, -4, WZ)), class: "nf sil" }, g);
  // the runner: disc, hub, and buckets round the rim that turn with it
  const disc = mk("path", { d: poly(hull(roundY(0, -4, WZ, R, 64).concat(roundY(0, 4, WZ, R, 64)))), class: "sil" }, g);
  mk("path", { d: poly(roundY(0, 4, WZ, R - 7, 48)) + poly(roundY(0, 4, WZ, 4, 16)), class: "nf lo" }, g);
  const buckets = mk("path", { class: "lo" }, g);
  box(-5, 12, 5, 18, 6, WZ + 3);
  mk("path", { d: seg(P(0, 4, WZ), P(0, 15, WZ)), class: "nf sil" }, g);
  // the nozzle: a tapered spear pipe along x, and its jet
  const jet = mk("path", { class: "nf sil" }, g);
  mk("path", { d: poly(hull(roundX(NX0, 0, JZ, 2.5).concat(roundX(NX0 + 8, 0, JZ, 5), roundX(NX1, 0, JZ, 5)))), class: "sil" }, g);
  mk("path", { d: poly(roundX(NX1, 0, JZ, 3.5)), class: "nf lo" }, g);
  box(NX1 - 10, -4, NX1 - 4, 4, 0, JZ - 4);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const a0 = 0.3 + r * 9, d = [];
    for (let k = 0; k < NB; k++) {
      const a = a0 + (k / NB) * Math.PI * 2, w = 0.16;
      const pt = (rr, da) => P(rr * Math.cos(a + da), 4.5, WZ + rr * Math.sin(a + da));
      d.push(poly([pt(R - 3, -w), pt(R + 4, -w * 0.8), pt(R + 5, w * 0.6), pt(R - 3, w)]));
    }
    buckets.setAttribute("d", d.join(""));
    const L = r * (NX0 - 4);
    jet.setAttribute("d", r < 0.02 ? "" : seg(P(NX0, 0, JZ + 1), P(NX0 - L, 0, JZ + 1)) + seg(P(NX0, 0, JZ - 1), P(NX0 - L, 0, JZ - 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -60 || x > 80 || y < -45 || y > 45) return -1;
    return clamp((x + 40) / 100, 0.05, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    disc.classList.toggle("hi", p < 0);
    jet.classList.toggle("hi", p >= 0);
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "peltonwheel",
  means: "A Pelton wheel: the pointer opens the nozzle, the jet strikes the buckets and the runner spins up.",
  rules: [1, 3, 5, 8],
  range: [300, 600, 900],
  tour: [[150, 200], [220, 220], [260, 250], null],
  mount,
});
