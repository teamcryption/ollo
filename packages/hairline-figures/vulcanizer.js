/**
 * Vulcanizer: a mould press on a base, a back column and a top arm, with a
 * screw and a handwheel on top. The nearer the pointer comes, the further the
 * handwheel turns and the heated upper platen closes down on the lower one.
 * At rest the press stands half open, the upper platen bright.
 * The slider is how quickly the press follows (a stiffer or softer spring).
 *
 * The pattern: a continuous closing on a spring; the hit is on the ground.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LZ = 28, PT = 8, GAP0 = 26, GAP1 = 2, AZ = 74, REST = 0.35, WR = 22;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-40, -44, 0], [40, 30, 0], [40, -44, 0], [-40, 30, 0], [-WR, WR, AZ + 22], [WR, -WR, AZ + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-40, -44, 40, 30, 0, 8, 5, 2);
  box(-34, -44, 34, -30, 8, AZ, 4, 1.5);
  box(-30, -24, 30, 24, 8, LZ, 4, 1.5);
  const [po, pi] = rings(-30, -24, 30, 24, 4, 1.5);
  const plat = solid(g), screw = solid(g);
  box(-34, -44, 34, 8, AZ, AZ + 9, 4, 1.5);
  put(solid(g), prism(P, front, disc(0, 0, 5), disc(0, 0, 3.6), AZ + 9, AZ + 15));
  const rimO = mk("path", { class: "nf sil" }, g), rimI = mk("path", { class: "nf lo" }, g);
  const spokes = mk("path", { class: "nf" }, g), knob = solid(g);
  plat.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const c = sp.x;
    if (Math.abs(c - last) < 1e-4) return;
    last = c;
    const z0 = LZ + lerp(GAP0, GAP1, c), z1 = z0 + PT;
    put(plat, prism(P, front, po, pi, z0, z1));
    put(screw, prism(P, front, disc(0, 0, 3.2), disc(0, 0, 2.2), z1, AZ));
    const wz = AZ + 13, a = c * Math.PI * 3;
    rimO.setAttribute("d", poly(ringAt(P, disc(0, 0, WR, 48), wz)));
    rimI.setAttribute("d", poly(ringAt(P, disc(0, 0, WR - 3, 48), wz)));
    let d = "";
    for (let k = 0; k < 3; k++) { const t = a + (k * 2 * Math.PI) / 3; d += seg(P(5 * Math.cos(t), 5 * Math.sin(t), wz), P((WR - 3) * Math.cos(t), (WR - 3) * Math.sin(t), wz)); }
    spokes.setAttribute("d", d);
    const kx = (WR - 1.5) * Math.cos(a), ky = (WR - 1.5) * Math.sin(a);
    put(knob, prism(P, front, disc(kx, ky, 2.4, 16), disc(kx, ky, 1.4, 16), wz, wz + 8));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(c) {
    sp.t = c;
    read.textContent = c == null ? "rest" : Math.round(140 + 60 * c) + "°C";
    if (c == null) sp.t = REST;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y + 8);
      aim(d > 110 ? null : clamp(1 - (d - 12) / 80, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "vulcanizer",
  means: "A mould press: as the pointer nears, the handwheel turns and the heated upper platen closes on the lower one.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[204, 271], [177, 230], [190, 223], null],
  mount,
});
