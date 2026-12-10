/**
 * Fanlight opener: a top window in its frame, hinged at the bottom, with an
 * opener rod running down the side to a pull knob and a stay arm from the
 * rod's bracket to the sash. The pointer, moving down the rod, tilts the
 * sash open on a spring; the read-out gives the angle. At rest the sash is
 * just open and the pull knob is bright. The slider is the widest opening.
 *
 * The pattern: a continuous tilt read from the pointer's y (spotlights).
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 50, RY = 3, REST = 12;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-42, -6, 0], [RX + 4, 6, 0], [-42, -6, 52], [RX + 4, 6, -54], [-36, 24, 40], [36, 24, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...map(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  slab(solid(g), (u, v, w) => [u, -w, v], rrect(-42, 0, 42, 52, 5, 5), rrect(-36, 6, 36, 46, 2, 4), 0, 6);
  put(solid(g), prism(P, front, disc(RX, RY, 1.8), disc(RX, RY, 0.9), -46, 30));
  const [br, bi] = rings(RX - 4, RY - 3, RX + 4, RY + 3, 2, 1);
  put(solid(g), prism(P, front, br, bi, 27, 34));
  const knob = solid(g);
  put(knob, prism(P, front, disc(RX, RY, 4.5), disc(RX, RY, 3), -54, -46));
  const sash = solid(g), arm = mk("path", { class: "nf" }, g);
  const al = spring(REST);
  let last = NaN, tgt = null;

  function draw() {
    const a = Math.round(al.x * 10) / 10;
    if (a === last) return;
    last = a;
    const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180);
    const map = (u, v, w) => [u, 1 + v * s - w * c, 6 + v * c + w * s];
    slab(sash, map, rrect(-35, 0, 35, 39, 2, 4), rrect(-31, 4, 31, 35, 1, 4), -1.5, 1.5);
    arm.setAttribute("d", seg(P(RX, RY, 31), P(...map(35, 30, 1.5))));
  }

  const B = register(stage, (dt) => { const m = stepS(al, dt); draw(); return m; });
  bag.add(B.unregister);

  const T = P(RX, RY, 52), K = P(RX, RY, -50);
  function retarget() {
    al.t = tgt ?? REST;
    knob.sil.classList.toggle("hi", tgt === null);
    sash.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = Math.abs(sx - 200) > 160 || sy < T[1] - 90 || sy > K[1] + 30 ? null : clamp((sy - T[1]) / (K[1] - T[1]), 0, 1) * max;
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (tgt !== null) { tgt = clamp(tgt, 0, max); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "fanlightopener",
  means: "A fanlight and its opener rod: moving the pointer down the rod tilts the sash open on its bottom hinge, read out in degrees.",
  rules: [1, 3, 5, 8],
  range: [15, 30, 35],
  tour: [[281, 110], [281, 200], [281, 290], null],
  mount,
});
