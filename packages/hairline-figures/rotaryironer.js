/**
 * Rotary ironer: a home mangle, a cabinet with a motor housing at one end, a
 * long padded roller over it, and a curved heated shoe hinged on a rod behind
 * the roller. The pointer's height over the machine sets the shoe: bring it
 * down to the roller and the shoe lowers onto it, on a spring; lift it and
 * the shoe swings up and back. At rest the shoe is raised, bright.
 * The slider is how far the shoe can swing open.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen height against the machine's fixed rest outline.
 */
const { Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, rad, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const AY = 0, AZ = 41, RR = 8, XL = -46, XR = 46, HY = -14, HZ = 50, REST = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-62, -18, 0], [50, 18, 0], [50, -18, 0], [-62, 18, 0], [-62, -18, 56], [46, -30, 70], [46, 0, 62]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  /** Screen ring round an axis along x, at x, centre (y, z), radius r. */
  const ring = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const rod = (x0, x1, y, z, r) => { const s = solid(g); put(s, { sil: poly(hull(ring(x0, y, z, r).concat(ring(x1, y, z, r)))), crease: poly(ring(x1 - 0.3, y, z, Math.max(r - 1, 0.6))) }); return s; };

  // motor housing, cabinet with a door seam and knee lever, then the hinge rod and the roller
  const hs = box(-62, -18, XL, 18, 4, 1.4, 0, 56);
  mk("path", { class: "nf lo", d: [10, 18, 26].map((z) => open([P(-56, 18, z + 20), P(-52, 18, z + 20)])).join("") }, hs.g);
  const cab = box(XL, -16, 50, 16, 3, 1.2, 0, 32);
  mk("path", { class: "nf lo", d: open([P(2, 16, 4), P(2, 16, 28)]) + open([P(-8, 16, 8), P(-8, 16, 22)]) + open([P(12, 16, 8), P(12, 16, 22)]) }, cab.g);
  mk("path", { class: "nf", d: open([P(30, 16, 10), P(30, 22, 6), P(30, 26, 6)]) }, g);
  rod(XL, XR - 2, HY, HZ, 1.6);
  const roller = rod(XL, XR, AY, AZ, RR);
  mk("path", { class: "nf lo", d: open([P(XR - 0.3, AY - 1.4, AZ), P(XR - 0.3, AY + 1.4, AZ)]) + open([P(XR - 0.3, AY, AZ - 1.4), P(XR - 0.3, AY, AZ + 1.4)]) }, roller.g);

  // the shoe: a crescent round the roller, extruded along x, turned about the hinge rod
  const prof = [];
  for (let i = 0; i <= 8; i++) { const f = rad(80 + i * 12.5); prof.push([AY + 11.6 * Math.cos(f), AZ + 11.6 * Math.sin(f)]); }
  for (let i = 8; i >= 0; i--) { const f = rad(80 + i * 12.5); prof.push([AY + 9 * Math.cos(f), AZ + 9 * Math.sin(f)]); }
  const shoe = solid(g);
  shoe.sil.classList.add("hi");
  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const a = Math.round(ang.x * 20) / 20;
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const yz = prof.map(([y, z]) => { const dy = y - HY, dz = z - HZ; return [HY + dy * c - dz * s, HZ + dy * s + dz * c]; });
    const near = yz.map(([y, z]) => P(XR - 3, y, z)), far = yz.map(([y, z]) => P(XL + 3, y, z));
    put(shoe, { sil: poly(hull(near.concat(far))), crease: poly(near) });
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = P(0, 0, AZ)[1], yt = P(0, 0, AZ + 44)[1], xl = P(-62, 18, 0)[0] - 10, xr = P(50, -18, 0)[0] + 10;
  function aim(p) {
    let t = null;
    if (p && p[0] > xl && p[0] < xr && p[1] > yt - 40 && p[1] < P(50, 16, 0)[1]) t = lerp(0, maxA, clamp((yb - p[1]) / (yb - yt), 0, 1));
    ang.t = t ?? REST;
    read.textContent = t === null ? "rest" : Math.round(t) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "rotaryironer",
  means: "A rotary ironer: bring the pointer down to the roller and the curved shoe lowers onto it; lift it and the shoe swings open.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 80],
  tour: [[200, 80], [203, 115], [203, 140], null],
  mount,
});
