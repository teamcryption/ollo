/**
 * Telescopic conveyor: a boom housing on its pedestal, the belt along its top,
 * and three nested boom sections, each narrower than the last, sliding out of
 * its open end. The boom reaches toward the pointer: the further along the
 * line the pointer is, the further the sections extend, all three together.
 * At rest the boom is drawn in to a short reach, its nose bright. The slider
 * is the boom's reach.
 *
 * The pattern: one continuous reach on a spring; the hit is on a fixed plane
 * at the boom's height.
 */
const {
  Cam, clamp, fit, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XH = 12, L = 30, N = 3, EREST = 0.45, BZ = 22;
const SEC = [[13, 13, 29], [10, 15, 27], [7, 17, 25]];
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  const XM = XH + N * L;
  fit(C, [[-40, -16, 0], [-40, 16, 0], [XM, -13, 0], [XM, 13, 0], [-40, -16, 32], [XM, 0, 29]], 200, 166);
  const P = proj(C), front = HL.facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), box(P, front, -34, -11, 4, 11, 0, 10, 2, 1));
  const hb = box(P, front, -40, -16, XH, 16, 10, 32, 2.5, 1.2);
  let belt = seg(P(-37, -12, 32), P(XH - 2, -12, 32)) + seg(P(-37, 12, 32), P(XH - 2, 12, 32));
  for (let x = -32; x < XH; x += 9) belt += seg(P(x, -12, 32), P(x, 12, 32));
  put(solid(g), { sil: hb.sil, crease: hb.crease + belt });
  const secs = SEC.map(() => solid(g));
  secs[N - 1].sil.classList.add("hi");

  const ext = spring(EREST);
  let drawn = NaN;
  function draw() {
    const e = ext.x;
    if (Math.abs(e - drawn) < 1e-4) return;
    drawn = e;
    let x0 = XH;
    SEC.forEach(([w, z0, z1], k) => {
      const x1 = XH + (k + 1) * L * e;
      if (x1 - x0 < 2) { put(secs[k], { sil: "", crease: "" }); x0 = Math.max(x0, x1); return; }
      const s = box(P, front, x0 - 0.5, -w, x1, w, z0, z1, 1.2, 0.7);
      put(secs[k], { sil: s.sil, crease: s.crease + seg(P(x1 - 2.5, -w + 1.5, z1), P(x1 - 2.5, w - 1.5, z1)) });
      x0 = x1;
    });
  }
  const B = register(stage, (dt) => { const m = stepS(ext, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(e) {
    ext.t = e == null ? EREST : clamp(EREST + (e - EREST) * reach, EREST, 1);
    read.textContent = e == null ? "rest" : ((52 + N * L * ext.t) / 10).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, BZ);
      if (x < -44 || x > XM + 16 || Math.abs(y) > 34) return aim(null);
      aim(clamp((x - XH) / (N * L), EREST, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "telescopicconveyor",
  means: "A telescopic conveyor: its three boom sections slide out of the housing, reaching toward the pointer along the line.",
  rules: [1, 3, 5],
  range: [0.6, 1, 1],
  tour: [[240, 180], [293, 199], [325, 205], null],
  mount,
});
