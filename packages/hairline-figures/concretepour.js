/**
 * Concrete pour: a mixer truck backed up to a timber formwork slab, its drum
 * tilted on the chassis and its chute reaching over the form, where a mesh of
 * rebar sits on chairs. The pointer's distance from the chute's mouth is how
 * far the pour has spread: the grey puddle grows across the mesh, wobbling at
 * its edge, until the form is full. At rest a small heap lies under the
 * chute, bright. The slider is how fast the pour follows.
 *
 * The pattern: one continuous radius (a spring), read on the ground plane.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = [4, 108], FY = [50, 110], FZ = 7, MX = 30, MY = 58, R0 = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -4, -4], [116, 116, -4], [116, -4, -4], [-4, 116, -4], [40, 18, 58]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par), [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const ln = (par, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, par);
  const face = (par, pts, cls = "nf lo") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3)), class: cls }, par);
  box(g, -4, -4, 116, 116, -4, 0, 5, 1.2);

  // the truck, tail toward the form: wheels, chassis, drum, cab
  const wheel = (x, y) => { const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(x + 7 * Math.cos(a), y, 7 + 7 * Math.sin(a))); } mk("path", { d: poly(pts) }, g); };
  for (const x of [20, 36, 92]) wheel(x, 6);
  box(g, 8, 8, 112, 34, 6, 12, 2, 0.8);
  const ax = (s) => [lerp(16, 76, s), 21, lerp(44, 22, s)], rr = (s) => 13 * Math.sin(Math.PI * (0.18 + 0.64 * s)) + 2;
  const dp = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j < 24; j++) { const c = ax(i / 10), a = (j / 24) * Math.PI * 2; dp.push(P(c[0], c[1] + rr(i / 10) * Math.cos(a), c[2] + rr(i / 10) * Math.sin(a))); }
  mk("path", { class: "sil", d: poly(hull(dp)) }, g);
  const finEl = mk("path", { class: "nf" }, g);
  const fins = (ph) => { let d = ""; for (const o of [0, Math.PI]) for (let i = 0; i < 40; i++) { const s0 = 0.1 + i * 0.02, f = (s) => { const c = ax(s), a = s * 12 + ph + o; return P(c[0], c[1] + rr(s) * Math.cos(a), c[2] + rr(s) * Math.sin(a)); }; if (Math.cos(s0 * 12 + ph + o) > 0.05) d += seg(f(s0), f(s0 + 0.02)); } finEl.setAttribute("d", d); };
  box(g, 70, 12, 76, 30, 12, 30, 1, 0.6);
  const cab = solid(g), cf = rrect(84, 8, 112, 34, 4, 5), ct = rrect(88, 10, 104, 32, 3, 5);
  cab.sil.setAttribute("d", poly(hull(ringAt(P, cf, 12).concat(ringAt(P, cf, 26), ringAt(P, ct, 40)))));
  face(cab.g, [[104, 34, 27], [111, 34, 27], [106, 34, 38], [100, 34, 38]]);
  for (const x of [20, 36, 92]) wheel(x, 36);

  // the formwork: boards round a slab, stakes, the mesh on its chairs
  box(g, FX[0], FY[0], FX[1], FY[1], 0, FZ, 1.5, 2.2);
  let mesh = "";
  for (let x = FX[0] + 10; x < FX[1] - 4; x += 10) mesh += seg(P(x, FY[0] + 3, FZ - 2), P(x, FY[1] - 3, FZ - 2));
  for (let y = FY[0] + 10; y < FY[1] - 4; y += 10) mesh += seg(P(FX[0] + 3, y, FZ - 2), P(FX[1] - 3, y, FZ - 2));
  mk("path", { class: "nf lo", d: mesh }, g);
  for (const [x, y] of [[FX[1] + 2, 62], [FX[1] + 2, 94], [24, FY[1] + 2], [86, FY[1] + 2]]) box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, 10, 0.4, 0.3);

  // the concrete: a wobbling puddle round the chute's mouth, held in the form
  const pour = mk("path", { class: "sil" }, g), rip = mk("path", { class: "nf lo" }, g);
  const blob = (R, z) => { const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = R * (1 + 0.09 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a)); pts.push(P(clamp(MX + r * Math.cos(a), FX[0] + 2.2, FX[1] - 2.2), clamp(MY + r * Math.sin(a), FY[0] + 2.2, FY[1] - 2.2), z)); } return pts; };
  // the chute: from the tail down to the mouth
  const chute = mk("path", { d: poly(hull([P(14, 18, 30), P(14, 25, 30), P(MX - 3, MY, 14), P(MX + 3, MY, 14), P(14, 21, 27), P(MX, MY, 11)])) }, g);
  mk("path", { class: "nf lo", d: seg(P(14.5, 21.5, 29), P(MX, MY, 13)) }, g);
  const R = spring(R0);
  let last = NaN;
  function draw(r) {
    if (r === last) return;
    last = r;
    pour.setAttribute("d", poly(blob(r, FZ - 0.5 + Math.min(4, r / 6) * 0)));
    const hp = r < R0 + 6 ? poly(hull(blob(r * 0.55, FZ + 2).concat(blob(r * 0.25, FZ + 4)))) : "";
    rip.setAttribute("d", [0.8, 0.62, 0.45, 0.3].map((f) => open(blob(r * f, FZ - 0.5))).join("") + hp);
    fins(r * 0.06);
    chute.parentNode.appendChild(chute);
  }
  const B = register(stage, (dt) => { const m = stepS(R, dt); draw(R.x); return m; });
  bag.add(B.unregister);
  const vol = (r) => (Math.min(r * r * Math.PI, (FX[1] - FX[0]) * (FY[1] - FY[0])) * 0.0012).toFixed(1);
  function aim(r, rest) { R.t = r; pour.classList.toggle("hi", true); read.textContent = rest ? "rest" : vol(r) + " m³"; B.wake(); }
  aim(R0, true);
  bag.add(pointer(stage, { move: ([sx, sy]) => {
    const [x, y] = unproj(C, sx, sy, FZ);
    if (x < FX[0] - 6 || x > FX[1] + 6 || y < FY[0] - 6 || y > FY[1] + 6) return aim(R0, true);
    aim(clamp(R0 + Math.hypot(x - MX, y - MY) * (k / 100), R0, 120), false);
  }, leave: () => aim(R0, true) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { k = v; }, destroy: bag.dispose };
}

hairline({
  name: "concretepour",
  means: "A concrete pour: the farther the pointer from the mixer truck's chute, the wider the grey puddle spreads over the rebar in the form.",
  rules: [1, 3, 5, 6],
  range: [60, 130, 160],
  tour: [[150, 200], [176, 205], [200, 234], null],
  mount,
});
