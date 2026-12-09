/**
 * Cloud chamber: a glass tank on a cold plate, a small source on its floor
 * with the tracks it leaves fanning out from it, and a lid with a grip. The
 * pointer near the tank lifts the lid off, the nearer the higher, on a
 * spring; far off it settles back, still a little ajar. The lid is the bright
 * mark. The slider is how quickly the lid follows.
 *
 * The pattern: a falloff with a floor (terrain), the hit on a fixed plane
 * half way up the tank.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZF = 8, ZT = 56, MAXL = 38, REST = 4, SRC = [-10, 6];
const TRACKS = [[20, 26], [70, 20], [140, 24], [200, 16], [255, 22], [320, 18]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-44, -34, 0], [44, 34, 0], [44, -34, 0], [-44, 34, 0], [-39, -29, ZT + MAXL + 7], [39, 29, ZT + MAXL + 7]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-44, -34, 44, 34, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, ZF));

  // the floor: the source and its tracks, seen through the glass
  const src = circ(2.6, 20).map((q) => [SRC[0] + q.u, SRC[1] + q.v]);
  mk("path", { d: poly(src.map(([x, y]) => P(x, y, ZF + 0.3))), class: "nf" }, g);
  const tr = TRACKS.map(([a, l]) => {
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return open([P(SRC[0] + 4 * c, SRC[1] + 4 * s, ZF + 0.3), P(SRC[0] + (4 + l) * c, SRC[1] + (4 + l) * s, ZF + 0.3)]);
  });
  const curl = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * 5.2; curl.push(P(14 + t * 12 + 4 * Math.cos(a) * (1 - t), -12 + t * 22 + 4 * Math.sin(a) * (1 - t), ZF + 0.3)); }
  tr.push(open(curl));
  mk("path", { d: tr.join(" "), class: "nf lo" }, g);
  // the glass: its outline and its rim, nothing filled
  const [tk, ti] = rings(-36, -26, 36, 26, 5, 1.6), glass = prism(P, front, tk, ti, ZF, ZT);
  mk("path", { d: glass.sil, class: "nf sil" }, g);
  mk("path", { d: glass.crease, class: "nf lo" }, g);

  const lidG = mk("g", {}, g), lid = solid(lidG), grip = solid(lidG);
  const [lr, li] = rings(-39, -29, 39, 29, 6, 1.8), [gr, gi] = rings(-8, -2.5, 8, 2.5, 2, 0.8);
  lid.sil.classList.add("hi");
  const lift = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round((ZT + lift.x) * 50) / 50;
    if (z === last) return;
    last = z;
    put(lid, prism(P, front, lr, li, z, z + 3));
    put(grip, prism(P, front, gr, gi, z + 3, z + 6.5));
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZT / 2), r = Math.hypot(x, y);
      on = r < 80;
      lift.t = on ? REST + (MAXL - REST) * clamp(1 - r / 60, 0.14, 1) : REST;
    } else lift.t = REST;
    read.textContent = on ? `${Math.round(lift.t / 2)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { lift.k = 100 * v; lift.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cloudchamber",
  means: "A cloud chamber, tracks fanning from a source on its floor: the pointer near the tank lifts its lid off, the nearer the higher.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[275, 215], [200, 201], [140, 185], null],
  mount,
});
