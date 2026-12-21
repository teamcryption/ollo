/**
 * Building site: an apartment block going up. Two finished storeys with
 * windows and balconies, a bare concrete frame over them, and a tower crane
 * beside it whose jib holds the next floor deck on four slings. The pointer's
 * height lowers the deck: down the block it lands on the waiting columns, up
 * it stays on the hook. At rest it hangs a little over the columns, bright.
 * The slider is how high it hangs.
 *
 * The pattern: one continuous height (a spring), read from the screen.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = [22, 82], Y = [8, 66], TOPZ = 52, CX = 52, CY = 37, JZ = 106, MX = 8, MY = 88;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let hang = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, -4], [96, 98, -4], [96, 0, -4], [0, 98, -4], [CX, CY, JZ + 12]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par), [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const ln = (par, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, par);
  const face = (par, pts, cls = "nf lo") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3)), class: cls }, par);
  box(g, 0, 0, 96, 98, -4, 0, 5, 1.2);

  // two finished storeys: windows on both faces, a door, balconies on the left face
  const base = box(g, X[0], Y[0], X[1], Y[1], 0, 28, 1.5, 1);
  for (const z of [4, 17]) for (const y of [13, 32, 51]) if (z > 10 || y !== 32) face(base.g, [[X[1], y, z], [X[1], y + 10, z], [X[1], y + 10, z + 8], [X[1], y, z + 8]]);
  face(base.g, [[X[1], 32, 0], [X[1], 42, 0], [X[1], 42, 11], [X[1], 32, 11]]);
  ln(base.g, [[X[0], Y[1], 14], [X[1], Y[1], 14], [X[1], Y[0], 14]]);
  for (const x of [29, 57]) {
    for (const z of [3, 16]) face(base.g, [[x, Y[1], z], [x + 18, Y[1], z], [x + 18, Y[1], z + 9], [x, Y[1], z + 9]]);
    box(g, x - 2, Y[1], x + 20, Y[1] + 7, 14, 20, 0.8, 0.6);
  }
  // the bare frame: columns, a deck, columns waiting with their rebar
  const cols = (z0, z1, bars) => { for (const [x, y] of [[25, 11], [50, 11], [25, 35], [75, 11], [50, 35], [25, 59], [75, 35], [50, 59], [75, 59]]) {
    if (bars) ln(g, [[x + 2, y + 2, z1], [x + 2, y + 2, z1 + 4]]);
    box(g, x, y, x + 4, y + 4, z0, z1, 0.6, 0.5);
  } };
  cols(28, 39, false);
  box(g, X[0] - 1, Y[0] - 1, X[1] + 1, Y[1] + 1, 39, 42, 1.5, 1);
  cols(42, TOPZ, true);

  // the hung deck with its stairwell and joints, and its four slings
  const deck = solid(g), marks = mk("path", { class: "nf lo" }, deck.g), well = mk("path", { class: "nf" }, deck.g);
  const sling = mk("path", { class: "nf" }, g), hook = solid(g);
  const zs = spring(TOPZ + hang);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const [R, I] = rings(X[0] - 1, Y[0] - 1, X[1] + 1, Y[1] + 1, 1.5, 1), t = z + 4;
    put(deck, prism(P, front, R, I, z, t));
    marks.setAttribute("d", [42, 62].map((x) => seg(P(x, Y[0], t), P(x, Y[1], t))).join("") + seg(P(X[0], 37, t), P(X[1], 37, t)));
    well.setAttribute("d", poly(ringAt(P, rrect(66, 14, 78, 30, 1, 3), t)) + [18, 22, 26].map((y) => seg(P(66, y, t), P(78, y, t))).join(""));
    const top = P(CX, CY, t + 11);
    sling.setAttribute("d", [[28, 13], [76, 13], [28, 61], [76, 61]].map(([x, y]) => seg(P(x, y, t), top)).join("") + seg(top, P(CX, CY, JZ)));
    const [hr, hi] = rings(CX - 2.5, CY - 2.5, CX + 2.5, CY + 2.5, 1.2, 0.6);
    put(hook, prism(P, front, hr, hi, t + 10, t + 14));
  }

  // the crane: mast, counterweight, jib across the block, cab and peak
  box(g, MX - 8, MY - 8, MX + 9, MY + 8, 0, 4, 1.5, 0.8);
  const mast = box(g, MX - 3.5, MY - 3.5, MX + 3.5, MY + 3.5, 4, JZ, 0.6, 0.6);
  let lat = "";
  for (let z = 6, k = 0; z < JZ - 8; z += 8, k++) lat += seg(P(MX + 3.5, k % 2 ? MY + 3.5 : MY - 3.5, z), P(MX + 3.5, k % 2 ? MY - 3.5 : MY + 3.5, z + 8)) + seg(P(k % 2 ? MX + 3.5 : MX - 3.5, MY + 3.5, z), P(k % 2 ? MX - 3.5 : MX + 3.5, MY + 3.5, z + 8));
  mk("path", { class: "nf lo", d: lat }, mast.g);
  const dl = Math.hypot(CX - MX, CY - MY), ux = (CX - MX) / dl, uy = (CY - MY) / dl;
  const at = (s, o, z) => P(MX + ux * s - uy * o, MY + uy * s + ux * o, z);
  const beam = (s0, s1, w, z0, z1) => mk("path", { class: "sil", d: poly(fillet(hull([s0, s1].flatMap((s) => [-w, w].flatMap((o) => [at(s, o, z0), at(s, o, z1)]))), Array(6).fill(1), 3)) }, g);
  const jib = (s0, s1) => { beam(s0, s1, 2, JZ, JZ + 5); let d = ""; for (let s = s0, k = 0; s < s1 - 3; s += 6, k++) d += seg(at(s, 2, k % 2 ? JZ : JZ + 5), at(Math.min(s + 6, s1), 2, k % 2 ? JZ + 5 : JZ)); mk("path", { class: "nf lo", d }, g); };
  jib(-20, 96);
  beam(-21, -11, 3.4, JZ - 8, JZ + 3);
  beam(-3.5, 3.5, 3.5, JZ - 2, JZ + 12);
  mk("path", { class: "nf", d: seg(at(0, 0, JZ + 12), at(72, 0, JZ + 5)) + seg(at(0, 0, JZ + 12), at(-16, 0, JZ + 4)) }, g);
  beam(dl - 3, dl + 3, 2.6, JZ - 2.5, JZ);

  const B = register(stage, (dt) => { const m = stepS(zs, dt); draw(zs.x); return m; });
  bag.add(B.unregister);
  const top = P(CX, CY, TOPZ + 30)[1], foot = P(CX, CY, 34)[1];
  let h = -1;
  function aim(f) {
    h = f;
    zs.t = TOPZ + (f < 0 ? hang : hang * (1 - f));
    deck.sil.classList.add("hi");
    const up = Math.round((zs.t - TOPZ) / 2);
    read.textContent = f < 0 ? "rest" : up ? "floor 5 · +" + up + " m" : "floor 5";
    B.wake();
  }
  draw(zs.x); aim(-1);
  bag.add(pointer(stage, { move: ([sx, sy]) => aim(sx < 70 || sx > 340 ? -1 : clamp((sy - top) / (foot - top), 0, 1)), leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hang = v; aim(h); }, destroy: bag.dispose };
}

hairline({
  name: "buildingsite",
  means: "An apartment block going up: the pointer lowers the crane's floor deck on its slings until it lands on the waiting columns.",
  rules: [1, 3, 5, 6],
  range: [16, 29, 32],
  tour: [[222, 110], [222, 140], [222, 170], null],
  mount,
});
