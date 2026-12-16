/**
 * Lamp clock: a pewter oil lamp clock, a glass reservoir marked with hour
 * rings standing on a stem and a round foot, with a burner spout and its
 * flame at the side. The pointer is a time: the oil level in the reservoir
 * drops or rises toward the pointer's height on a spring, and the read-out
 * gives the hours of oil left. At rest the reservoir is a little over half
 * full, its oil surface bright. The slider is how quickly the oil follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's height against the reservoir's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RR = 19, Z0 = 28, Z1 = 88, LO = 31, HI = 84, REST = 50, A = Math.PI / 4;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [0, 0, 100], [0, 34, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (r, b, z0, z1, n = 40) => put(solid(g), prism(P, front, circ(r, n), circ(r - b, n), z0, z1));
  cyl(24, 2, 0, 4, 48);
  cyl(14, 1.5, 4, 8);
  cyl(4, 1, 8, 22, 20);
  cyl(11, 1.5, 22, Z0);
  cyl(RR, 1.4, Z0, Z1, 48);
  // hour rings on the glass, on the side facing the viewer; every third is long
  const ticks = [];
  for (let i = 0; i <= 12; i++) {
    const z = LO + ((HI - LO) * i) / 12, w = i % 3 === 0 ? 0.42 : 0.22;
    const pt = (a) => P(RR * Math.cos(a), RR * Math.sin(a), z);
    const pts = []; for (let s = 0; s <= 4; s++) pts.push(pt(A - w + (2 * w * s) / 4));
    ticks.push("M" + pts.map((p) => p.join(",")).join("L"));
  }
  mk("path", { d: ticks.join(""), class: "nf lo" }, g);
  const body = mk("path", { class: "nf lo" }, g), oil = mk("path", { class: "nf hi" }, g);
  // the lid and its finial
  cyl(RR + 1.5, 1.5, Z1, Z1 + 4, 48);
  cyl(3, 0.8, Z1 + 4, Z1 + 10, 16);
  // the burner spout toward the viewer, the wick holder and the flame
  const tube = [];
  for (const y of [3, 26]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; tube.push(P(3 * Math.cos(t), y, 17 + 3 * Math.sin(t))); }
  mk("path", { d: poly(hull(tube)) }, g);
  put(solid(g), prism(P, front, disc(0, 28, 4.5, 20), disc(0, 28, 3, 20), 14, 22));
  const fl = [];
  for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; fl.push(P(0, 28 + 2.8 * Math.cos(t), 26 + 2.8 * Math.sin(t))); }
  fl.push(P(0, 28, 36));
  mk("path", { d: poly(hull(fl)), class: "nf sil" }, g);
  mk("path", { d: seg(P(0, 28, 22), P(0, 28, 24.5)), class: "nf lo" }, g);

  const L = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(L.x * 20) / 20;
    if (z === last) return;
    last = z;
    const ring = circ(RR - 1.2, 48), at = (h) => ring.map((q) => P(q.u, q.v, h));
    oil.setAttribute("d", poly(at(z)));
    body.setAttribute("d", poly(hull(at(z).concat(at(Z0 + 1.5)))));
  }
  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height against the reservoir's axis at rest
  const top = P(0, 0, Z1), bot = P(0, 0, Z0);
  function set(z) {
    L.t = z ?? REST;
    read.textContent = z == null ? "rest" : Math.round(((z - LO) / (HI - LO)) * 12) + " h";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - top[0]) > 70 || sy < top[1] - 30 || sy > bot[1] + 30) return set(null);
      set(clamp(Z0 + ((bot[1] - sy) / (bot[1] - top[1])) * (Z1 - Z0), LO, HI));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { L.k = 100 * v; L.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lampclock",
  means: "An oil lamp clock: the oil in its marked glass reservoir drops or rises to the pointer's height, read as hours of oil left.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 81], [200, 166], [200, 120], null],
  mount,
});
