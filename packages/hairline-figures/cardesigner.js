/**
 * Car design studio: a clay model of a car on a low turntable, a tape line
 * along its flank, in front of a wall pinned with three side-view sketches, a
 * tool trolley at its side. The pointer's place across the frame scrubs the
 * turntable round, so the model shows its nose, flank or tail. At rest it
 * stands three quarters on, bright. The slider is how far one sweep turns it.
 *
 * The pattern: a continuous input (a spring on an angle); the hit is the
 * pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 110, D = 92, H = 54, CX = 56, CY = 54, R = 38, K = 1.4, REST = 0.1;
const disc = (x, y, r, n = 64) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
// the clay model at (cx, cy), its nose along angle a: body, cabin, painted glass, wheels, tape line
function model(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), cabin = solid(p), marks = mk("path", { class: "nf lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-12, -7.2, 4, 7.2, 3.4), C2 = rrect(-11, -6.2, 3, 6.2, 2.6);
  return (cx, cy, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), T = (r) => turn(r.map((q) => ({ ...q, u: q.u * K, v: q.v * K })), a, cx, cy), L = (u, v, h) => P(cx + (u * c - v * s) * K, cy + (u * s + v * c) * K, z + h * K);
    const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z + z0 * K), ...ringAt(P, T(top), z + z1 * K)])), crease: open(ringAt(P, run(T(inner), front), z + z1 * K)) });
    const wheel = (u, v, r) => poly(circ(r, 24).map((q) => L(u + q.u, v, 4.8 + q.v)));
    const side = c - s > 0 ? 1 : -1, nose = c + s > 0 ? 1 : -1, sideOn = Math.abs(c - s), noseOn = Math.abs(c + s);
    far.setAttribute("d", [-15, 15].map((u) => wheel(u, -side * 8, 4.8)).join(""));
    taper(body, FOOT, SILL, IN, 3.4, 12);
    near.setAttribute("d", sideOn > 0.1 ? [-15, 15].map((u) => wheel(u, side * 11, 4.8)).join("") : "");
    taper(cabin, C0, C1, C2, 12, 20);
    const onSide = (u, t) => L(lerp(u, u * 0.62 - 2.4, t), side * lerp(9.4, 7.2, t), 12 + 8 * t);
    let d = "";
    if (sideOn > 0.25) d += poly([onSide(-14, 0.16), onSide(7.6, 0.16), onSide(5.4, 0.82), onSide(-12, 0.82)]) + open([L(-24, side * 11.1, 9), L(-8, side * 11.2, 10.4), L(23, side * 10.6, 8.6)]);
    if (noseOn > 0.25) d += seg(L(nose * 24.6, -6, 8.6), L(nose * 24.6, 6, 8.6));
    marks.setAttribute("d", d);
    return body;
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let sweep = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, -4, H], [W, -4, 0], [-4, D, 0], [W, D, -4], [W, -4, H], [-4, D, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(-4, -4, W, D, -4, 0, 3, 1.2);
  // the sketch wall: three sheets, each a side view of a car
  box(0, -4, W, 0, 0, H, 1.5, 0.8);
  const Q = (x, z) => P(x, 0.2, z);
  const prof = [[0, 3], [0, 7], [4, 9], [10, 10], [15, 15.5], [23, 16], [28, 10.5], [34, 9.5], [35, 5], [34, 3]];
  [[10, 2], [42, 4], [76, 1]].forEach(([x0, k], i) => {
    line(poly([Q(x0, 18), Q(x0 + 26, 18), Q(x0 + 26, 44), Q(x0, 44)]), "nf sil");
    const sk = (u, h) => Q(x0 + 3 + u * 0.58, 25 + h * (0.8 + k * 0.06));
    let d = open(prof.map(([u, h]) => sk(u + (i === 1 && h > 12 ? 2 : 0), h)));
    for (const u of [8, 27]) d += poly(circ(2.8, 16).map((q) => sk(u + q.u, 3 + q.v)));
    line(d);
  });
  // the tool trolley with a rake on it
  box(6, 70, 22, 86, 2, 18, 2, 0.9);
  line(seg(P(8, 72, 2), P(8, 72, 0)) + seg(P(20, 84, 2), P(20, 84, 0)), "nf sil");
  line(seg(P(9, 74, 18), P(19, 82, 21)) + seg(P(17, 84, 21), P(21, 80, 21)), "nf sil");

  // the turntable and its model
  put(solid(g), prism(P, front, disc(CX, CY, R), disc(CX, CY, R - 2), 0, 3));
  const ticks = line(""), pose = model(mk("g", {}, g), P, front);
  const sp = spring(REST);
  let drawn = NaN, body = null;
  function draw(a) {
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let d = "";
    for (let k = 0; k < 16; k++) { const t = a + (k / 16) * Math.PI * 2, r = k % 4 ? R - 5 : R - 8; d += seg(P(CX + r * Math.cos(t), CY + r * Math.sin(t), 3), P(CX + (R - 3) * Math.cos(t), CY + (R - 3) * Math.sin(t), 3)); }
    ticks.setAttribute("d", d);
    body = pose(CX, CY, 3, a);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? REST + clamp((p[0] - 200) / 140, -1, 1) * Math.PI * clamp(sweep, 0.4, 1.2) : REST;
    const deg = Math.round(((sp.t - REST) * 180) / Math.PI);
    read.textContent = p ? (((deg % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  body.sil.classList.add("hi");
  aim(null);
  return { set: (v) => { sweep = v; }, destroy: bag.dispose };
}

hairline({
  name: "cardesigner",
  means: "A car design studio: the clay model on its turntable turns with the pointer's place across the frame, before a wall of sketches.",
  rules: [1, 4, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[169, 172], [290, 180], [120, 200], null],
  mount,
});
