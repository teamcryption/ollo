/**
 * Terrarium: a glass case on a low tray, a bed of soil with two mossy mounds,
 * a stone and a fern, and a glass lid on top. The nearer the pointer, the
 * higher the lid lifts and the higher three wisps of mist rise inside. At
 * rest the lid sits just ajar, bright. The slider is the reach.
 *
 * The pattern: one spring on a falloff from the pointer (terrain), hit on the
 * floor's plane.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 50, LIFT = 20, REST = 0.12;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const WISPS = [[-14, 4], [2, -6], [15, 6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-32, -22, 0], [32, 22, 0], [32, -22, 0], [-32, 22, 0], [-30, -20, H + LIFT + 6], [30, 20, H + LIFT + 6], [30, -20, H + LIFT + 6], [-30, 20, H + LIFT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-32, -22, 32, 22, 5, 1.8);
  put(solid(g), prism(P, front, tr, ti, 0, 6));
  const [sr, si] = rings(-29, -19, 29, 19, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 6, 13));
  // the bed: two mounds, a stone, a fern
  const mound = (x, y, r, h) => { const pts = []; for (const [f, z] of [[1, 0], [0.8, 0.45], [0.5, 0.8], [0.2, 1]]) pts.push(...ringAt(P, disc(x, y, r * f), 13 + h * z)); mk("path", { d: poly(hull(pts)), class: "nf" }, g); };
  mound(-14, -8, 10, 7);
  const [kr, ki] = rings(10, -12, 20, -4, 3.5, 1.2);
  put(solid(g), prism(P, front, kr, ki, 13, 18));
  const fern = [];
  for (const [a, l] of [[-0.9, 22], [-0.3, 26], [0.3, 24], [0.9, 20]]) {
    const b = P(-4 + Math.cos(a + 0.8) * 2, 6 + Math.sin(a + 0.8) * 2, 13), tip = P(-4 + Math.cos(a + 0.8) * 10, 6 + Math.sin(a + 0.8) * 10, 13 + l);
    fern.push(seg(b, tip));
  }
  mk("path", { d: fern.join(""), class: "nf" }, g);
  mound(14, 10, 8, 5);
  const mist = mk("path", { class: "nf dash" }, g);
  // the glass, painted over its contents with no fill
  const [gr] = rings(-30, -20, 30, 20, 3, 1);
  const glass = prism(P, front, gr, null, 13, H);
  mk("path", { d: glass.sil, class: "nf sil" }, g);
  const lid = solid(g), knob = solid(g);
  lid.sil.classList.add("hi");
  const [lr, li] = rings(-31, -21, 31, 21, 3.5, 1.2);

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const z = H + LIFT * t;
    put(lid, prism(P, front, lr, li, z, z + 2.5));
    put(knob, prism(P, front, disc(0, 0, 3), null, z + 2.5, z + 5.5));
    const top = 16 + (H - 20) * t, d = [];
    for (const [x, y] of WISPS) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const f = i / 10; pts.push(P(x + 2.5 * Math.sin(f * 7 + x), y, 16 + (top - 16) * f)); }
      d.push(open(pts));
    }
    mist.setAttribute("d", t > 0.02 ? d.join("") : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function near(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y), R = 80 * reach;
      if (d < R) {
        const t = clamp(1.15 - d / R, 0.15, 1);
        sp.t = t;
        read.textContent = Math.round(40 + 55 * t) + "%";
        B.wake();
        return;
      }
    }
    sp.t = REST;
    read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: near, leave: () => near(null) }));
  bag.add(() => svg.replaceChildren());
  near(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "terrarium",
  means: "A glass terrarium: as the pointer nears, the lid lifts and mist rises inside over the moss and fern.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1, 1.4],
  tour: [[200, 266], [102, 239], [298, 257], null],
  mount,
});
