/**
 * Pascal's barrel: a hooped wooden barrel with a long thin tube rising from
 * its lid to a small funnel. The pointer's height along the tube is where the
 * water should stand: the column climbs on a spring, and once it is high the
 * staves bulge out between the hoops. At rest the tube is a third full, the
 * water bright. The slider is how far the staves give.
 *
 * The pattern: a continuous level (a spring on one value); the hit reads the
 * pointer's height against the tube, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, r2, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.9, R0 = 26, H = 50, Z0 = H + 3, TOP = 150, RT = 2.2, REST = 0.35;
const HOOPS = [4, 13, H - 13, H - 4], STAVES = [-2, -1, 0, 1, 2].map((k) => Math.PI / 4 + k * 0.36);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value;
  const C = Cam(45, 0.5, S);
  const RM = R0 + 4 + 6 * 2;
  fit(C, [[-RM, -RM, 0], [RM, RM, 0], [RM, -RM, 0], [-RM, RM, 0], [0, 0, TOP + 4]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const barrel = solid(g), hoops = mk("path", { class: "nf lo" }, g), staves = mk("path", { class: "nf lo" }, g);
  barrel.sil.classList.add("sil");
  const lid = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(5, 24), circ(4, 24), H, Z0));
  put(solid(g), prism(P, front, circ(RT, 16), circ(RT - 0.8, 16), Z0, TOP - 6));
  const fun = solid(g);
  fun.sil.setAttribute("d", poly(hull(ringAt(P, circ(RT, 16), TOP - 6).concat(ringAt(P, circ(7, 28), TOP)))));
  fun.cr.setAttribute("d", poly(ringAt(P, circ(6, 28), TOP)));
  const water = solid(g);
  water.sil.classList.add("hi");

  const lv = spring(REST);
  let last = NaN, over = null;
  function draw() {
    if (lv.x === last) return;
    last = lv.x;
    const b = clamp((lv.x - 0.55) / 0.45, 0, 1) * give, rm = R0 + 4 + 6 * b;
    const rAt = (z) => R0 + (rm - R0) * Math.sin((Math.PI * z) / H);
    const pts = [];
    for (let i = 0; i <= 10; i++) { const z = (H * i) / 10; pts.push(...ringAt(P, circ(rAt(z), 48), z)); }
    barrel.sil.setAttribute("d", poly(hull(pts)));
    hoops.setAttribute("d", HOOPS.map((z) => open(ringAt(P, run(circ(rAt(z) + 0.3, 48), front), z))).join(""));
    staves.setAttribute("d", STAVES.map((a) => "M" + Array.from({ length: 11 }, (_, i) => { const z = (H * i) / 10, r = rAt(z), p = P(r * Math.cos(a), r * Math.sin(a), z); return r2(p[0]) + " " + r2(p[1]); }).join("L")).join(""));
    lid.setAttribute("d", poly(ringAt(P, circ(R0 - 1.6, 48), H)));
    const top = Z0 + (TOP - 8 - Z0) * clamp(lv.x, 0, 1);
    put(water, prism(P, front, circ(1.3, 12), circ(0.6, 12), Z0, Math.max(Z0 + 0.5, top)));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = P(0, 0, Z0)[1], yt = P(0, 0, TOP - 8)[1], xt = P(0, 0, Z0)[0], yfoot = P(R0, R0, 0)[1];
  function retarget() {
    lv.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : (lv.t * 10).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = Math.abs(sx - xt) < 70 && sy > yt - 25 && sy < yfoot + 10 ? clamp((yb - sy) / (yb - yt), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { give = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "pascalbarrel",
  means: "Pascal's barrel: water climbs the tall tube to the pointer's height, and once it is high the barrel's staves bulge.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 2],
  tour: [[200, 140], [200, 85], [200, 45], null],
  mount,
});
