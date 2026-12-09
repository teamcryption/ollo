/**
 * Hollander beater: an oval racetrack tub with a midfeather down its middle
 * and a covered beater roll across the near channel. The pointer is where the
 * hand is: the nearer it comes to the roll, the lower the roll drops toward
 * the bedplate, on a spring; its bearing rides down the lifting post beside
 * the tub. At rest the roll hangs part way, its hood bright. The slider is
 * how far the roll may drop.
 *
 * The pattern: a continuous press (spring), hit on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 140, W = 60, H = 22, B = 3, WL = 15, RX = 70, Y0 = 35, Y1 = 56, RH = 15, RR = 12, PY = 65;
const UP = 40, DN = 23, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [RX, Y0, UP + RH], [RX, PY + 4, 0], [0, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const outer = rrect(0, 0, L, W, W / 2, 14), inner = rrect(B, B, L - B, W - B, W / 2 - B, 14);
  const oNear = run(outer, front), iNear = run(inner, front);
  // the tub: body, its open top, the waterline on the far inner wall
  mk("path", { d: poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, H)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inner, H)), class: "lo" }, g);
  mk("path", { d: open(ringAt(P, run(inner, (q) => !front(q)), WL)), class: "nf lo" }, g);
  // the midfeather down the middle
  const [mr, mi] = rings(36, 28.5, 104, 31.5, 1.5, 0.6);
  put(solid(g), prism(P, front, mr, mi, WL, H));
  // the roll (its lower half dips behind the near wall)
  const roll = mk("path", {}, g), rollEnd = mk("path", { class: "nf lo" }, g);
  // the near wall, painted over whatever sinks below the rim
  mk("path", { d: poly(ringAt(P, iNear, H).concat(ringAt(P, oNear, 0).reverse())), class: "fo" }, g);
  mk("path", { d: open(ringAt(P, iNear, H)), class: "nf lo" }, g);
  mk("path", { d: open(ringAt(P, oNear, H)), class: "nf lo" }, g);
  const e0 = oNear[0], e1 = oNear[oNear.length - 1];
  mk("path", { d: open([P(e0.u, e0.v, H), ...ringAt(P, oNear, 0), P(e1.u, e1.v, H)]), class: "nf sil" }, g);
  // the hood over the roll, its axle, the lifting post and the bearing on it
  const hood = mk("path", { class: "sil" }, g), hoodEnd = mk("path", { class: "nf lo" }, g);
  const axle = mk("path", { class: "nf" }, g);
  const [pr, pi] = rings(RX - 2.5, PY - 2.5, RX + 2.5, PY + 2.5, 1.5, 0.6);
  put(solid(g), prism(P, front, pr, pi, 0, UP + 6));
  const bear = solid(g), [br, bi] = rings(RX - 4.5, PY - 4.5, RX + 4.5, PY + 4.5, 2, 0.8);

  const zc = spring(lerp(UP, DN, REST));
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const half = [], full = [], arc = [], end = [];
    for (let i = 0; i <= 12; i++) {
      const t = (Math.PI * i) / 12, x = RX + RH * Math.cos(t), zz = z + RH * Math.sin(t);
      half.push(P(x, Y0, zz), P(x, Y1, zz)); arc.push(P(x, Y1, zz));
    }
    for (let i = 0; i < 24; i++) {
      const t = (2 * Math.PI * i) / 24, x = RX + RR * Math.cos(t), zz = z + RR * Math.sin(t);
      full.push(P(x, Y0 + 1, zz), P(x, Y1 - 1, zz)); end.push(P(x, Y1 - 1, zz));
    }
    roll.setAttribute("d", poly(hull(full)));
    rollEnd.setAttribute("d", poly(end));
    hood.setAttribute("d", poly(hull(half)));
    hoodEnd.setAttribute("d", open(arc));
    axle.setAttribute("d", seg(P(RX, Y1, z), P(RX, PY, z)));
    put(bear, prism(P, front, br, bi, z - 3, z + 3));
  }

  const Bk = register(stage, (dt) => { const m = stepS(zc, dt); draw(zc.x); return m; });
  bag.add(Bk.unregister);

  let over = null;
  function retarget() {
    const d = over === null ? REST : over * reach;
    zc.t = lerp(UP, DN, d);
    hood.classList.add("hi");
    read.textContent = over === null ? "rest" : (lerp(6, 0.2, d)).toFixed(1) + "mm";
    Bk.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      const inside = x > -20 && x < L + 20 && y > -20 && y < PY + 20;
      over = inside ? clamp(1 - Math.hypot(x - RX, y - (Y0 + Y1) / 2) / 60, 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hollanderbeater",
  means: "A Hollander beater tub: the nearer the pointer comes to the covered roll, the lower it drops toward the bedplate.",
  rules: [1, 3, 5, 6, 8],
  range: [0.4, 0.9, 1],
  tour: [[122, 122], [175, 157], [278, 184], null],
  mount,
});
