/**
 * Pedal thresher: a long drum studded with rows of wire loops, its axle in
 * two end boards, a crank on the right end and a rod down to a treadle board
 * on the floor in front. The pointer works the treadle: further along the
 * drum it runs faster, and the drum's wire rows, the crank and the rod turn
 * round on a spring. At rest the treadle is bright. The slider is the top
 * speed.
 *
 * The pattern: one continuous value read along one axis of a fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -40, X1 = 40, DZ = 38, R = 15, CR = 8, V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-47, -17, 0], [-47, 17, 0], [-47, -17, 48], [52, -17, 0], [54, 34, 0], [-34, 34, 0], [54, 0, DZ + CR + 2], [X1, 0, DZ + R + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundX = (x, y, z, r, n = 40) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t));
  });
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // left end board, the drum and its wire rows, the right board, the crank, the treadle and rod
  box(-47, -17, -42, 17, 0, 48, 2, 0.8);
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(roundX(X0, 0, DZ, R).concat(roundX(X1, 0, DZ, R)))));
  drum.cr.setAttribute("d", poly(roundX(X1, 0, DZ, R - 2)));
  const teeth = mk("path", { class: "nf lo" }, g);
  box(42, -17, 47, 17, 0, 48, 2, 0.8);
  mk("path", { d: seg(P(47, 0, DZ), P(52, 0, DZ)), class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g);
  const [tr, ti] = rings(-34, 22, 54, 34, 2, 1);
  const tread = solid(g);
  put(tread, prism(P, front, tr, ti, 0, 3));
  tread.sil.classList.add("hi");
  const rod = mk("path", { class: "nf sil" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 400) / 400;
    if (r === last) return;
    last = r;
    const a0 = 0.4 + r * Math.PI * 4;
    let d = "";
    for (let k = 0; k < 8; k++) {
      const a = a0 + (k * Math.PI) / 4, cy = Math.cos(a), cz = Math.sin(a);
      if (cy * V[1] + cz * V[2] < 0.15) continue;
      for (let x = X0 + 5 + (k % 2) * 4; x < X1 - 3; x += 8) d += seg(P(x, R * cy, DZ + R * cz), P(x + 1.5, (R + 3) * cy, DZ + (R + 3) * cz));
    }
    teeth.setAttribute("d", d);
    const py = CR * Math.cos(a0), pz = DZ + CR * Math.sin(a0);
    crank.setAttribute("d", seg(P(52, 0, DZ), P(52, py, pz)) + seg(P(52, py, pz), P(55, py, pz)));
    rod.setAttribute("d", seg(P(55, py, pz), P(50, 28, 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 30);
    if (x < -70 || x > 80 || Math.abs(y) > 50) return -1;
    return clamp((x + 50) / 100, 0.1, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    tread.sil.classList.toggle("hi", p < 0);
    drum.sil.classList.toggle("hi", p >= 0);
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
  name: "pedalthresher",
  means: "A pedal thresher: the pointer along the drum works the treadle faster, and the wire-toothed drum spins round.",
  rules: [1, 3, 5, 8],
  range: [150, 300, 450],
  tour: [[147, 60], [216, 103], [250, 150], null],
  mount,
});
