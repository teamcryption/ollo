/**
 * Stroopwafel iron: a round cast iron on a square pedestal, its heavy lid
 * hinged at the back on two knuckles, a long handle out front, a diamond
 * grid cast into both plates. As the pointer rises over the iron, the lid
 * lifts on its hinge, on a spring, and the grid shows on its underside. At
 * rest the lid sits just lifted, bright. The slider is how far it may lift.
 *
 * The pattern: one part following the pointer (aim).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 28, T = 8, Z1 = 12, HD = 24, REST = 7, RR = R - 4;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The diamond grid on a plate face, through F(u, v) centred on the plate. */
function grid(F) {
  let d = "";
  for (let k = -21; k <= 21; k += 7) {
    const dd = Math.abs(k) / Math.SQRT2;
    if (dd >= RR) continue;
    const h = Math.sqrt(RR * RR - dd * dd) / Math.SQRT2;
    d += seg(F(k / 2 + h, k / 2 - h), F(k / 2 - h, k / 2 + h));
    d += seg(F(k / 2 + h, -k / 2 + h), F(k / 2 - h, -k / 2 - h));
  }
  return d;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.55);
  const a1 = rad(85), far = 2 * R + HD;
  fit(C, [[-34, -38, 0], [34, 34, 0], [34, -38, 0], [-34, 34, 0],
    [0, -R + far * Math.cos(a1), Z1 + far * Math.sin(a1) + 6], [-R, -R, Z1 + 2 * R], [R, -R, Z1 + 2 * R]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the pedestal, the back knuckles, the lower plate and its grid
  const [br, bi] = rings(-34, -34, 34, 34, 12, 2);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  for (const x of [-12, 12]) {
    const [kr, ki] = rings(x - 5, -R - 8, x + 5, -R + 1, 3, 1);
    put(solid(g), prism(P, front, kr, ki, Z1 - 3, Z1 + 5));
  }
  put(solid(g), prism(P, front, disc(0, 0, R), disc(0, 0, R - 2), 8, Z1));
  mk("path", { d: grid((u, v) => P(u, v, Z1)), class: "nf lo" }, g);

  // the lid: a heavy disc turning on the hinge line y = -R, z = Z1, its handle out front
  const lid = mk("g", {}, g);
  const lsil = mk("path", { class: "sil hi" }, lid), lcr = mk("path", { class: "nf lo" }, lid), lgrid = mk("path", { class: "nf lo" }, lid);
  const hsil = mk("path", { class: "sil" }, lid), ksil = mk("path", { class: "sil" }, lid), kcr = mk("path", { class: "nf lo" }, lid);
  const outer = disc(0, R, R), inner = disc(0, R, R - 3);
  const handle = rrect(-3.5, 2 * R - 2, 3.5, 2 * R + HD, 3, 3);
  const knob = rrect(-6, 2 * R + HD - 10, 6, 2 * R + HD, 5, 3), knobIn = rrect(-5, 2 * R + HD - 9, 5, 2 * R + HD - 1, 4, 3);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const L = (u, v, w) => P(u, -R + v * c - w * s, Z1 + v * s + w * c);
    const at = (ring, w) => ring.map((q) => L(q.u, q.v, w));
    const face = a < 39 ? T : 0;
    lsil.setAttribute("d", poly(hull(at(outer, 0).concat(at(outer, T)))));
    lcr.setAttribute("d", poly(at(inner, face)));
    lgrid.setAttribute("d", grid((u, v) => L(u, v + R, face)));
    hsil.setAttribute("d", poly(hull(at(handle, 2).concat(at(handle, 6)))));
    ksil.setAttribute("d", poly(hull(at(knob, 1).concat(at(knob, 7)))));
    kcr.setAttribute("d", poly(at(knobIn, a < 39 ? 7 : 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, Z1)[1];
  function move([, sy]) {
    const t = clamp((top - sy + 20) / 150, 0, 1);
    ang.t = lerp(REST + 3, maxA, t);
    read.textContent = Math.round(ang.t) + "°";
    B.wake();
  }
  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "stroopwafeliron",
  means: "A round stroopwafel iron: as the pointer rises, the heavy grid lid lifts on its back hinge and shows its cast grid.",
  rules: [3, 5, 6, 8],
  range: [50, 75, 85],
  tour: [[200, 240], [200, 150], [200, 60], null],
  mount,
});
