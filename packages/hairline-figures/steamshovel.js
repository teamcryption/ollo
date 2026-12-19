/**
 * Steam shovel: a crawler-tracked house with its boiler stack, a raking boom
 * and the dipper stick hung from the boom's middle, the toothed bucket on its
 * end and the hoist rope from the boom head. The pointer's height swings the
 * dipper up on its boom, on a spring. At rest the bucket hangs half raised,
 * bright. The slider is how far up the dipper can swing.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's screen height, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FOOT = [12, 0, 20], HEAD = [64, 0, 80], PIV = [36, 0, 48], STICK = 44, REST = 38;
const add = (a, b, s = 1) => a.map((x, i) => x + b[i] * s);
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A rounded beam from a to b: w across (horizontal), h deep. */
function beam(P, a, b, w, h, off = [0, 0]) {
  const d = nrm(add(b, a, -1)), u = nrm(cross(d, [0, 0, 1])), v = cross(u, d), pts = [];
  for (const e of [a, b]) for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(P(...add(add(e, u, su * w / 2), v, sv * h / 2 + off[1])));
  const hl = hull(pts);
  return poly(fillet(hl, hl.map(() => 1.6)));
}
const stickEnd = (deg) => { const t = (deg * Math.PI) / 180; return [PIV[0] + STICK * Math.sin(t), 0, PIV[2] - STICK * Math.cos(t)]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  const ex = [stickEnd(4), stickEnd(140)].flatMap((e) => [add(e, [12, 8, -14]), add(e, [14, -8, 14])]);
  fit(C, [[-34, -26, 0], [34, 26, 0], [34, -26, 0], [-34, 26, 0], [-20, -6, 56], HEAD, ...ex], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // the crawler: two tracks, the far one first, with their rollers
  box(-34, -26, 34, -12, 6, 1.4, 0, 10);
  box(-34, 12, 34, 26, 6, 1.4, 0, 10);
  const rollers = [];
  for (let k = 0; k < 5; k++) { const x = -22 + k * 11, c = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.push(P(x + 3 * Math.cos(a), 26, 5 + 3 * Math.sin(a))); } rollers.push(poly(c)); }
  mk("path", { class: "nf lo", d: rollers.join("") }, g);
  // the house, its roof and the boiler stack
  box(-28, -17, 14, 17, 4, 1.6, 10, 36);
  mk("path", { class: "nf lo", d: poly([P(-4, 17, 16), P(8, 17, 16), P(8, 17, 30), P(-4, 17, 30)]) }, g);
  box(-31, -20, 17, 20, 4, 1.6, 36, 39);
  box(-24, -10, -16, -2, 4, 1, 39, 58);
  box(-25.5, -11.5, -14.5, -0.5, 5.5, 1, 58, 61);
  // the boom and its head sheave
  mk("path", { class: "sil", d: beam(P, FOOT, HEAD, 7, 6) }, g);
  const sheave = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; sheave.push(P(HEAD[0] + 5 * Math.cos(a), 0, HEAD[2] + 5 * Math.sin(a))); }
  mk("path", { d: poly(sheave) }, g);
  const rope = mk("path", { class: "nf lo" }, g);
  const stickEl = mk("path", { class: "sil" }, g);
  const bucket = mk("path", { class: "sil hi" }, g), teeth = mk("path", { class: "nf sil hi" }, g);
  const th = spring(REST);
  let last = null;

  function draw() {
    const deg = Math.round(th.x * 10) / 10;
    if (deg === last) return;
    last = deg;
    const t = (deg * Math.PI) / 180, d = [Math.sin(t), 0, -Math.cos(t)], v = [Math.cos(t), 0, Math.sin(t)];
    const E = stickEnd(deg);
    stickEl.setAttribute("d", beam(P, add(PIV, d, -8), E, 4.5, 4.5));
    // the bucket: a box on the stick's end, open forward, its teeth on the lip
    const a = add(E, d, -4), b = add(E, d, 12), pts = [];
    for (const e of [a, b]) for (const [su, sv] of [[-7, -2], [7, -2], [7, 12], [-7, 12]]) pts.push(P(...add(add(e, [0, 1, 0], su), v, sv)));
    const hl = hull(pts);
    bucket.setAttribute("d", poly(fillet(hl, hl.map(() => 2))));
    let tt = "";
    for (let k = 0; k < 4; k++) { const y = -5.4 + k * 3.6, p0 = add(add(b, [0, 1, 0], y), v, 12); tt += seg(P(...p0), P(...add(add(p0, d, 3), v, 2))); }
    teeth.setAttribute("d", tt);
    rope.setAttribute("d", seg(P(HEAD[0] + 4, 0, HEAD[2]), P(...add(add(E, v, 6), d, -2))));
    read.textContent = over ? `${Math.round(th.t)}°` : "rest";
  }

  let over = false;
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => { over = true; th.t = clamp(10 + ((250 - p[1]) / 170) * 130 * reach, 6, 140); last = null; B.wake(); },
    leave: () => { over = false; th.t = REST; last = null; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "steamshovel",
  means: "A crawler steam shovel: the pointer's height swings the toothed dipper bucket up on its boom.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[275, 200], [275, 150], [275, 100], null],
  mount,
});
