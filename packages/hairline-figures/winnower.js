/**
 * Winnowing fan: a wooden fan drum on four legs, a hopper on its crown, a
 * chute running out to one side and a crank on the near hub. The pointer
 * sets the crank: further along the machine it turns faster, the fan's vanes
 * and the crank swing round on a spring, and the chaff at the chute's mouth
 * blows further out while the grain lies in its heap below. At rest the crank
 * handle is bright. The slider is the top speed.
 *
 * The pattern: one continuous value read along one axis of a fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DX = -14, DZ = 46, R = 22, CR = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-38, -16, 0], [30, 18, 0], [DX, 0, DZ + R + 16], [96, 0, 38], [DX, 32, DZ - CR], [-38, 16, 0], [40, -14, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundY = (x, y, z, r, n = 40) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t));
  });
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // legs (far first), the chute, the drum over its join, the hopper on its crown
  box(-34, -14, -30, -10, 0, DZ - 8);
  box(22, -14, 26, -10, 0, 36);
  box(-34, 10, -30, 14, 0, DZ - 8);
  box(22, 10, 26, 14, 0, 36);
  box(0, -11, 40, 11, 34, 46, 2, 0.8);
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(roundY(DX, -12, DZ, R).concat(roundY(DX, 12, DZ, R)))));
  drum.cr.setAttribute("d", poly(roundY(DX, 12, DZ, R - 2.5)));
  const vanes = mk("path", { class: "nf lo" }, g);
  const [fr, fi] = [rings(DX - 9, -9, DX + 9, 9, 2, 0.8), rings(DX - 13, -13, DX + 13, 13, 3, 1)];
  const hop = solid(g);
  hop.sil.setAttribute("d", poly(hull(fr[0].map((q) => P(q.u, q.v, DZ + R - 4)).concat(fi[0].map((q) => P(q.u, q.v, DZ + R + 14))))));
  hop.cr.setAttribute("d", poly(fi[1].map((q) => P(q.u, q.v, DZ + R + 14))));
  // the grain heap under the drum, the chaff at the chute's mouth
  for (let i = 0; i < 7; i++) place(flatDot(g, C, 1.3, "dot m"), P(DX + 14 + (i % 4) * 4, 20 + Math.floor(i / 4) * 4 - (i % 2) * 2, 0));
  const chaff = Array.from({ length: 6 }, () => flatDot(g, C, 1.1, "dot off"));
  mk("path", { d: seg(P(DX, 12, DZ), P(DX, 18, DZ)), class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g), handle = mk("path", { class: "nf sil hi" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 400) / 400;
    if (r === last) return;
    last = r;
    const a = 0.7 + r * Math.PI * 3, ca = Math.cos(a), sa = Math.sin(a);
    let d = "";
    for (let k = 0; k < 4; k++) {
      const b = a * 1.6 + (k * Math.PI) / 2;
      d += seg(P(DX + 3 * Math.cos(b), 12, DZ + 3 * Math.sin(b)), P(DX + (R - 5) * Math.cos(b), 12, DZ + (R - 5) * Math.sin(b)));
    }
    vanes.setAttribute("d", d);
    const px = DX + CR * ca, pz = DZ + CR * sa;
    crank.setAttribute("d", seg(P(DX, 18, DZ), P(px, 18, pz)));
    handle.setAttribute("d", seg(P(px, 18, pz), P(px, 30, pz)));
    chaff.forEach((c, i) => place(c, P(42 + i * 2 + r * (12 + i * 8), (i % 3 - 1) * 5, 38 + (i % 2) * 4 - r * i * 1.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 30);
    if (x < -60 || x > 90 || Math.abs(y) > 45) return -1;
    return clamp((x + 40) / 100, 0.1, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    handle.classList.toggle("hi", p < 0);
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
  name: "winnower",
  means: "A winnowing fan: the pointer turns the crank faster along the machine, and the chaff blows further from the chute.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 180],
  tour: [[170, 140], [198, 160], [250, 168], null],
  mount,
});
