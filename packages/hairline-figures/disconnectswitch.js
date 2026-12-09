/**
 * Disconnect switch: a vertical-break isolator, a steel channel base with two
 * porcelain insulator stacks, a hinge on the left cap and a jaw on the right,
 * and a long blade between them. The pointer opens it: the further along the
 * base, the higher the blade swings up on its hinge, on a spring. At rest the
 * blade stands cracked open a little, bright. The slider is the widest swing.
 *
 * The pattern: a continuous press read along one axis of a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XL = -32, XR = 32, CAP = 46, HZ = CAP + 6, LEN = XR - XL + 4, REST = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-44, -8, 0], [44, 8, 0], [44, -8, 0], [-44, 8, 0], [XL, 0, HZ + LEN], [XR + 4, 0, HZ], [XL + LEN * 0.7, 0, HZ + LEN * 0.7]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const cyl = (x, R, z0, z1) => { const ring = circ(R, 32).map((q) => ({ ...q, u: q.u + x })), inner = circ(R - 0.8, 32).map((q) => ({ ...q, u: q.u + x })); put(solid(g), prism(P, front, ring, inner, z0, z1)); };

  // the steel channel on two short legs
  box(-42, -5, -36, 5, 0, 12); box(36, -5, 42, 5, 0, 12);
  box(-44, -7, 44, 7, 12, 18, 2, 0.8);
  // an insulator stack: a pedestal, then sheds, then a cap
  function stack(x) {
    box(x - 6, -6, x + 6, 6, 18, 21);
    for (let k = 0; k < 4; k++) { cyl(x, 3.5, 21 + k * 6, 24 + k * 6); cyl(x, 7, 24 + k * 6, 25.5 + k * 6); }
    cyl(x, 3.5, 45, CAP); box(x - 5, -5, x + 5, 5, CAP, CAP + 4);
  }
  stack(XL);
  box(XL - 2, -4, XL + 2, -2, CAP + 4, HZ + 3); box(XL - 2, 2, XL + 2, 4, CAP + 4, HZ + 3);
  stack(XR);
  box(XR - 1, -4, XR + 3, -2, CAP + 4, HZ + 4);
  const blade = mk("path", { class: "sil" }, g), bcr = mk("path", { class: "nf lo" }, g);
  box(XR - 1, 2, XR + 3, 4, CAP + 4, HZ + 4);
  mk("path", { d: seg(P(XL, -5, HZ), P(XL, 5, HZ)), class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 20) / 20;
    if (r === last) return;
    last = r;
    const a = (r * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), pts = [];
    const at = (s, n, y) => P(XL + s * ca - n * sa, y, HZ + s * sa + n * ca);
    for (const s of [-2, LEN]) for (const n of [-1.2, 1.2]) for (const y of [-1.5, 1.5]) pts.push(at(s, n, y));
    blade.setAttribute("d", poly(hull(pts)));
    bcr.setAttribute("d", seg(at(1, 1.2, 1.5), at(LEN - 1, 1.2, 1.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -70 || x > 70 || y < -45 || y > 45) return -1;
    return clamp((x + 44) / 88, 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * (top - REST);
    blade.classList.toggle("hi", true);
    read.textContent = p < 0 ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "disconnectswitch",
  means: "A disconnect switch: the blade swings up open on its hinge, further the further along the base the pointer is.",
  rules: [1, 3, 5, 8],
  range: [40, 65, 85],
  tour: [[150, 200], [220, 220], [260, 250], null],
  mount,
});
