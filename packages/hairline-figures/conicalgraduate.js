/**
 * Conical graduate: a measuring glass that widens from a short stem to a
 * flared rim with a pour lip, graduation marks on its front, standing on a
 * round foot. The pointer is a tap: the nearer it comes, the higher the
 * liquid rises, its surface bright. At rest the glass is a little under half
 * full. The slider is the reach of the pointer.
 *
 * The pattern: a continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 12, Z1 = 92, R0 = 6, R1 = 34, REST = 0.42, FULL = 250;
const LIP = [-Math.SQRT1_2, Math.SQRT1_2];
const rAt = (z) => lerp(R0, R1, (z - Z0) / (Z1 - Z0));
const vol = (z) => { const r = rAt(z); return (Math.PI / 3) * (z - Z0) * (R0 * R0 + R0 * r + r * r); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-R1 - 6, -R1 - 6, 0], [R1 + 6, R1 + 6, 0], [R1 + 6, -R1 - 6, Z1 + 3], [-R1 - 6, R1 + 6, Z1 + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ringPts = (r, z, n = 48, lip = 0) => circ(r, n).map((q) => {
    const a = Math.max(0, q.nu * LIP[0] + q.nv * LIP[1]), e = lip * Math.pow(a, 12);
    return P(q.u + q.nu * e, q.v + q.nv * e, z + e * 0.4);
  });
  // the foot, the stem, then the cone
  put(solid(g), prism(P, front, circ(24, 48), circ(22, 48), 0, 3));
  mk("path", { d: poly(hull(ringPts(3.5, 3, 20).concat(ringPts(3.5, Z0, 20)))), class: "sil" }, g);
  const rim = ringPts(R1, Z1, 72, 7);
  mk("path", { d: poly(hull(ringPts(R0, Z0, 24).concat(rim))), class: "sil" }, g);
  mk("path", { d: poly(rim), class: "nf lo" }, g);
  // graduation marks on the face toward the viewer
  for (let i = 1; i <= 7; i++) {
    const z = Z0 + i * 10, r = rAt(z) + 0.1, w = i % 2 ? 0.14 : 0.3, pts = [];
    for (let t = -w; t <= w + 1e-6; t += w / 4) pts.push(P(r * Math.cos(Math.PI / 4 + t), r * Math.sin(Math.PI / 4 + t), z));
    mk("path", { d: open(pts), class: "nf lo" }, g);
  }
  const surf = mk("path", { class: "nf hi" }, g);
  const lv = spring(REST);
  let last = NaN, over = false;

  function draw() {
    const v = Math.round(lv.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const z = lerp(Z0 + 2, Z1 - 3, v);
    surf.setAttribute("d", poly(ringPts(rAt(z) - 0.6, z, 56)));
    if (over) read.textContent = Math.round((FULL * vol(z)) / vol(Z1) / 5) * 5 + " ml";
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; lv.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
    over = true;
    lv.t = lerp(0.96, 0.08, clamp((d - 10) / reach, 0, 1));
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "conicalgraduate",
  means: "A conical measuring glass: the liquid rises toward the rim as the pointer comes near, and sinks as it moves away.",
  rules: [1, 3, 5, 8],
  range: [80, 140, 220],
  tour: [[200, 221], [150, 250], [320, 130], null],
  mount,
});
