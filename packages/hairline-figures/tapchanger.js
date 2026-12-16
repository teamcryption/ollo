/**
 * Tap changer: the drive cabinet of a transformer's tap changer, a handwheel
 * on its face toward us and a round tap indicator on its lid, nine positions
 * in an arc with a needle. The pointer picks a tap by where it is across the
 * cabinet: the handwheel turns, the needle steps to that tap, and that tap's
 * dot is bright. At rest the changer sits on tap 6, its dot bright. The
 * slider is how far the wheel turns per tap.
 *
 * The pattern: one of many by screen x against the cabinet's rest centre,
 * which never moves; wheel and needle step on the 700ms tween.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BX = 20, BY = 15, BZ = 46, WZ = 22, WR = 12.5, NT = 9, REST = 6, DR = 10, LIFT = 2;
const tapA = (t) => ((t - 1) / (NT - 1) * 150 - 75) * Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let per = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-BX, -BY, 0], [BX, BY + 10, 0], [BX, -BY, BZ + LIFT], [-BX, BY + 10, WZ + WR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the cabinet, and the indicator's round boss on its lid
  const [cr, ci] = rings(-BX, -BY, BX, BY, 5, 1.5);
  put(solid(g), prism(P, front, cr, ci, 0, BZ));
  put(solid(g), prism(P, front, circ(13, 48), circ(12, 48), BZ, BZ + LIFT));
  const dots = [];
  for (let t = 1; t <= NT; t++) {
    const a = tapA(t), d = flatDot(g, C, 1.05, "dot off");
    place(d, P(DR * Math.sin(a), -DR * Math.cos(a), BZ + LIFT));
    dots.push(d);
  }
  const needle = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf lo", d: poly(circ(1.6, 16).map((q) => P(q.u, q.v, BZ + LIFT))) }, g);

  // the handwheel on a short shaft, in the x–z plane in front of the face
  const xz = (r, y, n = 40) => circ(r, n).map((q) => P(q.u, y, WZ + q.v));
  const shaft = solid(g);
  shaft.sil.setAttribute("d", poly(hull(xz(2.4, BY, 16).concat(xz(2.4, BY + 6, 16)))));
  const rim = solid(g);
  rim.sil.setAttribute("d", poly(hull(xz(WR, BY + 6).concat(xz(WR, BY + 8.5)))));
  rim.cr.setAttribute("d", poly(xz(WR - 2.2, BY + 8.5)));
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { d: poly(xz(2.6, BY + 8.5, 16)) }, g);
  const knob = mk("path", { class: "sil" }, g);

  const tap = tween(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const a = tapA(v), w = (v - REST) * per * Math.PI / 180;
    needle.setAttribute("d", seg(P(0, 0, BZ + LIFT), P(8 * Math.sin(a), -8 * Math.cos(a), BZ + LIFT)));
    let s = "";
    for (let k = 0; k < 3; k++) {
      const b = w + (k * 2 * Math.PI) / 3, c = Math.cos(b), d = Math.sin(b);
      s += seg(P(2.6 * c, BY + 8.5, WZ + 2.6 * d), P((WR - 2.2) * c, BY + 8.5, WZ + (WR - 2.2) * d));
    }
    spokes.setAttribute("d", s);
    const c = Math.cos(w + Math.PI / 3), d = Math.sin(w + Math.PI / 3), r = WR - 1.1;
    const kr = (y) => circ(1.5, 16).map((q) => P(r * c + q.u, y, WZ + r * d + q.v));
    knob.setAttribute("d", poly(hull(kr(BY + 8.5).concat(kr(BY + 13)))));
  }

  const B = register(stage, (_dt, now) => { draw(tval(tap, now)); return !tdone(tap, now); });
  bag.add(B.unregister);

  const mid = P(0, 0, BZ / 2), W = 110;
  function hit([sx, sy]) {
    if (Math.abs(sx - mid[0]) > W + 40 || Math.abs(sy - mid[1]) > 150) return -1;
    return clamp(Math.round(((sx - mid[0] + W) / (2 * W)) * (NT - 1)) + 1, 1, NT);
  }
  let act = -2;
  function setTap(t) {
    if (t === act) return;
    act = t;
    const to = t < 0 ? REST : t;
    tset(tap, to, performance.now(), 0);
    dots.forEach((d, k) => d.setAttribute("class", k + 1 === to ? "dot" : "dot off"));
    read.textContent = t < 0 ? "rest" : "tap " + String(t).padStart(2, "0");
    B.wake();
  }
  setTap(-1);
  bag.add(pointer(stage, { move: (p) => setTap(hit(p)), leave: () => setTap(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { per = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "tapchanger",
  means: "A tap changer's drive cabinet: the pointer picks a tap across it, the handwheel turns and the lid's needle steps to that tap.",
  rules: [1, 4, 5, 8],
  range: [20, 40, 60],
  tour: [[110, 170], [200, 170], [290, 170], null],
  mount,
});
