/**
 * Olive press: a frame of two columns and a crossbeam over a base with a
 * drip channel, a hydraulic ram rising from the base, and on its platen a
 * stack of round mats with olive paste between them, held under a fixed head.
 * The pointer's height along the press is where the platen should rise to:
 * the ram follows on a spring and the paste layers squeeze thin. At rest the
 * stack is loose and the platen is bright. The slider is the ram's stiffness.
 *
 * The pattern: a continuous value (terrain's spring) read from the pointer's
 * screen height over the press's fixed column, never from a moving part.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, T = 2, RM = 24, RP = 18, HZ = 76, ZP0 = 14, ZP1 = 36, XC = 40, REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-48, -30, 0], [48, 30, 0], [48, -30, 0], [-48, 30, 0], [-46, 0, HZ + 14], [46, 0, HZ + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (s, r, z0, z1) => put(s, prism(P, front, circ(r, 48), circ(r - 1.4, 48), z0, z1));

  const [bo, bi] = rings(-48, -30, 48, 30, 10, 2);
  const base = solid(g);
  put(base, prism(P, front, bo, bi, 0, 8));
  mk("path", { class: "nf lo", d: poly(circ(31, 48).map((q) => P(q.u, q.v, 8))) }, base.g);
  const column = (x) => put(solid(g), prism(P, front, circ(3.6, 20).map((q) => ({ ...q, u: q.u + x })), circ(2.6, 20).map((q) => ({ ...q, u: q.u + x })), 8, HZ + 6));
  column(-XC);
  const ram = solid(g), platen = solid(g), layers = [];
  for (let k = 0; k < N; k++) layers.push({ paste: solid(g), mat: solid(g) });
  disc(solid(g), RM + 3, HZ, HZ + 5);
  column(XC);
  const [co, ci] = rings(-46, -6, 46, 6, 4, 1.2);
  put(solid(g), prism(P, front, co, ci, HZ + 5, HZ + 13));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const s = r2(sp.x);
    if (s === last) return;
    last = s;
    const zp = ZP0 + (ZP1 - ZP0) * s, top = zp + 4, gap = (HZ - top - N * T) / N;
    disc(ram, 9, 8, zp);
    disc(platen, RM + 3, zp, top);
    layers.forEach((l, k) => {
      const z = top + k * (gap + T);
      disc(l.paste, RP, z, z + gap);
      disc(l.mat, RM, z + gap, z + gap + T);
    });
  }
  const r2 = (n) => Math.round(n * 1000) / 1000;
  platen.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx, y0] = P(0, 0, 0), y1 = P(0, 0, 1)[1], unit = y0 - y1, half = P(RM + 12, -RM - 12, 0)[0] - cx;
  function update() {
    read.textContent = over ? Math.round(30 + sp.t * 370) + " bar" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (y0 - sy) / unit;
      over = Math.abs(sx - cx) < half && z > -4 && z < HZ + 16;
      sp.t = over ? clamp((z - ZP0 - 4) / (HZ - ZP0 - 30), 0, 1) : REST;
      update();
    },
    leave: () => { over = false; sp.t = REST; update(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  update();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "olivepress",
  means: "An olive press: the ram rises toward the pointer's height and squeezes the stack of round mats under the head.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 180], [200, 147], [200, 113], null],
  mount,
});
