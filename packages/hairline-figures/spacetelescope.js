/**
 * Space telescope: a long tube, a wider aft equipment section with a solar
 * wing either side, and a round aperture door hinged at the top of the open
 * end. The pointer, moving along the telescope towards its open end, swings
 * the door open on a spring, up to 105°. At rest the door stands ajar,
 * bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle (spotlights' spring on an angle); the hit
 * reads the pointer against a fixed screen band along the tube.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XA = -52, XM = -12, XF = 40, RA = 17, RF = 14, RD = 15.8, AMAX = 105, REST = 30;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[XA, -52, 0], [XA, 52, 0], [-20, 52, 0], [-20, -52, 0], [XA, 0, RA], [XA, 0, -RA], [XF, 0, -RF], [72, 0, 25], [72, 16, 15], [72, -16, 15]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const xring = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), r * Math.sin(t)); });
  function wing(y0, y1) {
    const w = solid(g), [a, i] = rings(-44, y0, -20, y1, 1.5, 0.8);
    put(w, prism(P, front, a, i, -0.6, 0.6));
    let d = "";
    for (const x of [-38, -32, -26]) d += seg(P(x, y0 + 1, 0.6), P(x, y1 - 1, 0.6));
    d += seg(P(-43, (y0 + y1) / 2, 0.6), P(-21, (y0 + y1) / 2, 0.6));
    mk("path", { d, class: "nf lo" }, g);
  }
  wing(-52, -18);
  put(solid(g), { sil: poly(hull(xring(XA, RA).concat(xring(XM, RA)))), crease: poly(xring(XM, RA - 1.4)) });
  put(solid(g), { sil: poly(hull(xring(XM, RF).concat(xring(XF, RF)))), crease: poly(xring(XF, RF - 1.2)) });
  const door = solid(g);
  door.sil.classList.add("hi");
  wing(18, 52);

  /** A point of the door's disc: angle t round it, dx0 off its inner face, swung by th about the hinge at its top. */
  const dpt = (t, r, dx0, th) => {
    const y = r * Math.cos(t), d = r * Math.sin(t) - RD;
    return P(XF + 0.3 + dx0 * Math.cos(th) - d * Math.sin(th), y, RD + dx0 * Math.sin(th) + d * Math.cos(th));
  };
  const face = (r, dx0, th) => Array.from({ length: 40 }, (_, i) => dpt((i / 40) * Math.PI * 2, r, dx0, th));

  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const th = rad(a);
    put(door, { sil: poly(hull(face(RD, 0, th).concat(face(RD, 1.4, th)))), crease: poly(face(RD - 1.3, 1.4, th)) });
  }

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  const xa = P(-20, 0, 0)[0], xb = P(XF + 10, 0, 0)[0], cy = P(0, 0, 0)[1];
  function hit([sx, sy]) {
    if (Math.abs(sy - cy) > 110 || sx < xa - 60) return null;
    return clamp((sx - xa) / (xb - xa), 0, 1);
  }
  function setT(t) {
    s.t = t == null ? REST : t * AMAX;
    read.textContent = t == null ? "rest" : Math.round(t * AMAX) + "°";
    B.wake();
  }
  setT(null);
  draw(REST);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "spacetelescope",
  means: "A space telescope with solar wings: its aperture door swings open as the pointer moves towards the open end.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 164], [244, 166], [300, 200], null],
  mount,
});
