/**
 * Dot matrix printer: a boxy printer with a platen roller across its back, a
 * print head riding the rail in front of it, fanfold paper standing up out of
 * the platen and a folded stack of it waiting in front. The pointer's place
 * along the printer moves the head there on a spring, and its height feeds
 * the paper up toward it. At rest the head sits left, bright. The slider is
 * how quickly the head and paper follow.
 *
 * The pattern: a continuous aim (spring); the hit is a fixed mapping from the
 * pointer to the body's top plane and the paper's root, which never move.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, D = 18, TOP = 16, PY = -9, PZ = 18, REST = [-12, 26], LINE = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-W, -D, 0], [W, D + 18, 0], [W, -D, 0], [-W, D + 18, 0], [-24, PY, PZ + 50], [24, PY, PZ + 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the body, with the paper bail slot and a row of keys on its front
  const body = box(g, -W, -D, W, D, 0, TOP, 6, 1.4);
  mk("path", { class: "nf lo", d: seg(P(-22, 8, TOP), P(22, 8, TOP)) + [0, 1, 2].map((k) => seg(P(W, 6 + k * 4, 9), P(W, 8 + k * 4, 9))).join("") }, body.g);
  // the paper, standing out of the platen: one opaque sheet with fold lines
  const paper = mk("g", {}, g);
  const sheet = mk("path", { class: "sil" }, paper), folds = mk("path", { class: "nf lo" }, paper);
  // the platen: a roller along x, its near end showing
  const ring = (x, y, z, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const plat = solid(g), pa = ring(-W + 2, -5, PZ, 4.5), pb = ring(W - 2, -5, PZ, 4.5);
  put(plat, { sil: poly(hull(pa.concat(pb))), crease: poly(pb) });
  const head = solid(g);
  // the fanfold stack in front, its folds showing on the near sides
  const [so, si] = rings(-22, D + 4, 22, D + 16, 2, 0.8), stack = solid(g);
  put(stack, prism(P, front, so, si, 0, 9));
  mk("path", { class: "nf lo", d: [3, 6].map((z) => open(ringAt(P, run(so, front), z))).join("") }, stack.g);

  const hx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), pf = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", act = null;
  function draw() {
    const key = hx.x.toFixed(2) + "," + pf.x.toFixed(2);
    if (key === last) return;
    last = key;
    const top = PZ + pf.x;
    const pts = fillet([[-24, PZ], [24, PZ], [24, top], [-24, top]], [0, 0, 1.5, 1.5], 3).map(([x, z]) => P(x, PY, z));
    sheet.setAttribute("d", poly(pts));
    let d = "";
    for (let z = PZ + 4 + (pf.x % LINE); z < top - 1; z += LINE) d += seg(P(-20, PY, z), P(20, PY, z));
    folds.setAttribute("d", d);
    const [ho, hi] = rings(hx.x - 4, -2, hx.x + 4, 5, 1.8, 0.8);
    put(head, prism(P, front, ho, hi, TOP, TOP + 6));
  }
  const B = register(stage, (dt) => { const a = stepS(hx, dt), b = stepS(pf, dt); draw(); return a || b; });
  bag.add(B.unregister);

  // fixed screen mapping: x along the rail from the pointer's screen x, paper height over the rest root
  const zs = P(0, 0, 0)[1] - P(0, 0, 1)[1], ox = P(0, 1, TOP)[0], dx = P(1, 1, TOP)[0] - ox;
  function aim(p) {
    if (p) {
      const x = (p[0] - ox) / dx;
      if (Math.abs(x) > W + 8 || p[1] > P(x, D + 16, 0)[1] + 6) p = null;
      else { hx.t = clamp(x, -24, 24); pf.t = clamp((P(x, PY, PZ)[1] - p[1]) / zs, 12, 48); }
    }
    act = p;
    if (!p) { hx.t = REST[0]; pf.t = REST[1]; }
    head.sil.classList.toggle("hi", !p);
    sheet.classList.toggle("hi", !!p);
    read.textContent = p ? Math.round(pf.t / LINE) + " lines" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hx.k = pf.k = 100 * v; hx.c = pf.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dotmatrix",
  means: "A dot matrix printer: the print head shuttles to the pointer along the platen as fanfold paper feeds up toward it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[143, 175], [248, 108], [291, 91], null],
  mount,
});
