/**
 * Chaff cutter: a long straw box on four legs, straw lying in it and poking
 * from its mouth, and a big flywheel standing across the mouth with two
 * knives on its spokes and a handle on its rim. The pointer sets the drive:
 * further along the box the wheel runs faster, and the wheel, its knives and
 * handle turn on a spring. At rest the handle is bright. The slider is the
 * top speed.
 *
 * The pattern: one continuous value read along one axis of a fixed plane.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 16, WZ = 34, R = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-66, -14, 0], [-66, 14, 0], [WX, -R, WZ], [WX, R, WZ], [WX, 0, WZ + R], [WX + 8, 0, WZ - R], [10, 14, 0], [WX + 8, R + 2, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundX = (x, y, z, r, n = 56) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t));
  });
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // legs, the straw box and its straw, then the post and the wheel across the mouth
  box(-62, -12, -58, -8, 0, 34);
  box(0, -12, 4, -8, 0, 34);
  box(-62, 8, -58, 12, 0, 34);
  box(0, 8, 4, 12, 0, 34);
  const [tr, ti] = rings(-66, -13, 8, 13, 2.5, 1.6);
  const trough = solid(g);
  put(trough, prism(P, front, tr, ti, 32, 44));
  let straw = "";
  for (let k = 0; k < 7; k++) { const y = -9 + k * 3, z = 43 + (k % 3) * 0.6; straw += seg(P(-58 + (k % 4) * 3, y, z), P(10 + (k % 3) * 2, y + (k % 2) - 0.5, z - 1)); }
  mk("path", { d: straw, class: "nf lo" }, g);
  box(WX - 10, -3, WX - 4, 3, 0, WZ);
  const wheel = solid(g);
  wheel.sil.setAttribute("d", poly(hull(roundX(WX, 0, WZ, R).concat(roundX(WX + 3, 0, WZ, R)))));
  wheel.cr.setAttribute("d", poly(roundX(WX + 3, 0, WZ, R - 3.5)) + poly(roundX(WX + 3, 0, WZ, 3.5, 20)));
  const knives = mk("path", { class: "nf sil" }, g);
  const handle = mk("path", { class: "nf sil hi" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 400) / 400;
    if (r === last) return;
    last = r;
    const a = 0.9 + r * Math.PI * 3;
    let d = "";
    for (let k = 0; k < 2; k++) {
      const pts = [];
      for (let j = 0; j <= 6; j++) {
        const t = a + k * Math.PI + j * 0.09, rr = 5 + j * ((R - 9) / 6);
        pts.push(P(WX + 3.4, rr * Math.cos(t), WZ + rr * Math.sin(t)));
      }
      d += "M" + pts.map((q) => q.join(",")).join("L");
    }
    knives.setAttribute("d", d);
    const hy = (R - 5) * Math.cos(a + 1.6), hz = WZ + (R - 5) * Math.sin(a + 1.6);
    handle.setAttribute("d", seg(P(WX + 3, hy, hz), P(WX + 10, hy, hz)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 34);
    if (x < -80 || x > 50 || Math.abs(y) > 40) return -1;
    return clamp((x + 70) / 100, 0.1, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    handle.classList.toggle("hi", p < 0);
    wheel.sil.classList.toggle("hi", p >= 0);
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " rpm";
    B.wake();
  }
  set(-1);
  draw(0);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "chaffcutter",
  means: "A chaff cutter: the pointer along the straw box turns the flywheel faster, its knives sweeping across the mouth.",
  rules: [1, 3, 5, 8],
  range: [40, 90, 150],
  tour: [[140, 149], [196, 99], [211, 182], null],
  mount,
});
