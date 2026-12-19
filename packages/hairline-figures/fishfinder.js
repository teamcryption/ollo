/**
 * Fish finder: a sonar display unit on a tilt bracket, its screen on the
 * front face showing the seabed and a few echoes. The pointer is where the
 * sonar looks: the beam on the screen sweeps toward it on a spring, and the
 * echo the beam crosses comes up. At rest the beam leans left, bright. The
 * slider is how quickly the beam follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * the pointer's screen x against the fixed screen, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const REST = -24, MAX = 60, LEN = 16, YF = 8.05;
const O = [-1.5, YF, 35];
const ECHO = [[-38, 11], [-8, 8], [18, 12], [44, 9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-28, -12, 0], [28, 12, 0], [28, -12, 0], [-28, 12, 0], [-22, 0, 42], [22, 0, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-28, -12, 28, 12, 5, 1.6, 0, 2.5);
  box(-26, -2.5, -23, 2.5, 1.2, 0.5, 2.5, 30);
  box(-21, -8, 21, 8, 4, 1.4, 12, 41);
  box(23, -2.5, 26, 2.5, 1.2, 0.5, 2.5, 30);
  // the screen, flush on the front face; three buttons beside it
  const sc = (x, z) => P(x, YF, z);
  const scr = [[-17, 15], [14, 15], [14, 37], [-17, 37]].map(([x, z]) => sc(x, z));
  mk("path", { class: "nf lo", d: "M" + scr.map((q) => q.join(",")).join("L") + "Z" }, g);
  for (const z of [20, 26, 32]) place(mk("ellipse", { class: "dot off", rx: 1.3, ry: 1.3 }, g), sc(17.5, z));
  const bed = [];
  for (let i = 0; i <= 12; i++) { const x = -16 + (i / 12) * 29; bed.push(sc(x, 18.5 + 1.6 * Math.sin(i * 0.9) + (i > 7 ? 1.5 : 0))); }
  mk("path", { class: "nf lo", d: open(bed) }, g);
  const arc = [];
  for (let i = 0; i <= 16; i++) { const a = rad(-MAX + (i / 16) * 2 * MAX); arc.push(sc(O[0] + LEN * Math.sin(a), O[2] - LEN * Math.cos(a))); }
  mk("path", { class: "nf dash", d: open(arc) }, g);
  const echoes = ECHO.map(([a, r]) => {
    const el = mk("ellipse", { class: "dot off", rx: 1.4, ry: 1.4 }, g);
    place(el, sc(O[0] + r * Math.sin(rad(a)), O[2] - r * Math.cos(rad(a))));
    return { a, r, el };
  });
  const beam = mk("path", { class: "nf hi" }, g);
  place(mk("ellipse", { class: "dot", rx: 1.6, ry: 1.6 }, g), sc(O[0], O[2]));

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    if (Math.abs(th.x - last) < 0.01) return;
    last = th.x;
    const a = rad(th.x);
    beam.setAttribute("d", seg(sc(O[0], O[2]), sc(O[0] + LEN * Math.sin(a), O[2] - LEN * Math.cos(a))));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const ox = sc(O[0], O[2])[0];
  function retarget(sx) {
    th.t = over ? clamp((sx - ox) / 70, -1, 1) * MAX : REST;
    let hit = null;
    for (const e of echoes) { const on = Math.abs(e.a - th.t) < 10; e.el.setAttribute("class", on ? "dot m" : "dot off"); if (on) hit = e; }
    read.textContent = over ? Math.round(hit ? hit.r * 1.5 : 26 * Math.cos(rad(th.t))) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[1] > 20 && p[1] < 300 && Math.abs(p[0] - 200) < 180; retarget(p[0]); },
    leave: () => { over = false; retarget(0); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(0);
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fishfinder",
  means: "A fish finder on its bracket: the sonar beam on its screen sweeps toward the pointer, and the echo it crosses comes up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 150], [260, 160], [215, 140], null],
  mount,
});
