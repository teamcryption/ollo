/**
 * Conical fermenter: a steel tank, a domed top with a manway, a straight
 * body and a cone tapering to a dump valve, standing on four legs with feet.
 * The pointer's height is the fill: the beer line, a ring round the tank,
 * rises and falls on a spring, narrowing as it drops into the cone. At rest
 * the tank is a little under half full, the line bright. The slider is how
 * quickly the line follows.
 *
 * The pattern: a continuous input (terrain's spring) read from fixed screen
 * bands, never from the moving line.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, ZC = 34, ZJ = 72, ZD = 140, LO = 38, HI = 136, REST = 0.42, LR = 27;
const rAt = (z) => (z >= ZJ ? R : 4 + ((z - ZC) / (ZJ - ZC)) * (R - 4));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, ZD + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const leg = (a) => {
    const x = LR * Math.cos(a), y = LR * Math.sin(a);
    const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1.5, 0.6);
    put(solid(g), prism(P, front, r, i, 2, ZJ + 2));
    const [fr, fi] = rings(x - 4, y - 4, x + 4, y + 4, 2, 0.8);
    put(solid(g), prism(P, front, fr, fi, 0, 2));
  };
  // the two far legs stand behind the tank, the two near ones in front
  for (const a of [180, 270]) leg((a * Math.PI) / 180);
  const [vr, vi] = rings(-2.5, -2.5, 2.5, 2.5, 1.2, 0.5);
  put(solid(g), prism(P, front, vr, vi, ZC - 12, ZC + 1));
  mk("path", { class: "sil", d: poly(hull([P(-2, 0, ZC - 7), P(2, 0, ZC - 7), P(-2, 12, ZC - 7), P(2, 12, ZC - 7), P(-2, 12, ZC - 5), P(2, 12, ZC - 5)])) }, g);
  const tank = [];
  for (const [r, z] of [[4, ZC], [R, ZJ], [R, ZD], [R * 0.85, ZD + 6], [R * 0.5, ZD + 10.5], [R * 0.2, ZD + 12]]) tank.push(...ringAt(P, circ(r, 48), z));
  mk("path", { class: "sil", d: poly(hull(tank)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R - 0.3, 48), front), ZJ)) + open(ringAt(P, run(circ(R - 0.3, 48), front), ZD)) }, g);
  const [mr, mi] = rings(-7, -7, 7, 7, 7, 1.5);
  put(solid(g), prism(P, front, mr, mi, ZD + 9, ZD + 15));
  const line = mk("path", { class: "nf hi" }, g);
  leg(0); leg(Math.PI / 2);
  const lv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const f = lv.x;
    if (f === last) return;
    last = f;
    const z = LO + f * (HI - LO), r = rAt(z) - 0.2;
    line.setAttribute("d", open(ringAt(P, run(circ(r, 48), front), z)));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const yLo = P(R * 0.7, R * 0.7, LO)[1], yHi = P(R * 0.7, R * 0.7, HI)[1];
  const xl = P(-R, R, 0)[0] - 30, xr = P(R, -R, 0)[0] + 30;
  function set(f) {
    lv.t = f ?? REST;
    read.textContent = f == null ? "rest" : Math.round(f * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xl || sx > xr || sy < yHi - 30 || sy > yLo + 40) return set(null);
      set(clamp((yLo - sy) / (yLo - yHi), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  set(null);
  return { set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "conicalfermenter",
  means: "A conical fermenter: the beer line rises and falls round the tank with the pointer, narrowing into the cone.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 100], [210, 170], [200, 230], null],
  mount,
});
