/**
 * Veena: a Saraswati veena lying on its back, the big round bowl at one end,
 * a long fretted neck, a smaller gourd hung under the far end of the neck and
 * the carved head curling up past the pegs. Four strings run from the bridge
 * on the bowl to the nut. The pointer over the neck plucks: the string
 * nearest it lifts and bows at the pointer's place, its neighbours less, each
 * on its own spring. At rest the second string is bright. The slider is the
 * reach of the pluck, in strings.
 *
 * The pattern: picked on the strings' own plane, which never moves; one
 * spring per string.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 26, XB = -6, XN = 118, NS = 4, FAV = 1, ZS = ZT + 3;
const SY = [-5.4, -1.8, 1.8, 5.4], HZ = [131, 196, 262, 349];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.29 : 0.09);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * 1.6, over = null;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-28, -28, 0], [28, 28, 0], [-28, 28, ZT], [28, -28, ZT], [140, 0, ZT + 22], [104, 12, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sphere = (x, z, R, z0, z1) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const z2 = z0 + ((z1 - z0) * i) / 10, r = Math.sqrt(Math.max(1, R * R - (z2 - z) ** 2)); pts.push(...ringAt(P, disc(x, 0, r, 32), z2)); }
    return poly(hull(pts));
  };
  // far to near along x + y: the bowl, the neck, then the gourd and the head at the near end
  const bowl = solid(g);
  bowl.sil.setAttribute("d", sphere(0, ZT - 4, 28, 0, ZT));
  bowl.cr.setAttribute("d", poly(ringAt(P, disc(0, 0, 24.5, 48), ZT)));
  const [br, bi] = rings(XB - 2, -9, XB + 2, 9, 1.2, 0.6);
  put(solid(g), prism(P, front, br, bi, ZT, ZT + 3));
  mk("path", { class: "sil", d: sphere(104, 12, 12, 0, 24) }, g);
  const [nr, ni] = rings(22, -8, XN + 4, 8, 3, 1);
  put(solid(g), prism(P, front, nr, ni, ZT - 6, ZT));
  let frets = "";
  for (let x = 34; x < XN - 4; x += 6.5 - (x - 34) * 0.03) frets += seg(P(x, -7, ZT + 1.6), P(x, 7, ZT + 1.6));
  mk("path", { class: "nf lo", d: frets }, g);
  // the head: a tube curling up and back past the nut, with two pegs either side
  mk("path", { class: "nf", d: [XN - 2, XN + 6].map((x) => seg(P(x, -11, ZT - 2), P(x, 11, ZT - 2))).join("") }, g);
  const tube = [[XN + 4, ZT - 3, 5], [XN + 12, ZT - 2, 4.6], [XN + 19, ZT + 3, 4.2], [XN + 22, ZT + 11, 3.8], [XN + 19, ZT + 18, 3.4], [XN + 13, ZT + 20, 3]];
  const ball = ([x, z, r]) => ringAt(P, disc(x, 0, r, 20), z - r * 0.5).concat(ringAt(P, disc(x, 0, r, 20), z + r * 0.5));
  for (let i = 0; i < tube.length - 1; i++) mk("path", { class: "sil", d: poly(hull(ball(tube[i]).concat(ball(tube[i + 1])))) }, g);
  const [ur, ui] = rings(XN - 1, -6, XN + 1, 6, 0.8, 0.4);
  put(solid(g), prism(P, front, ur, ui, ZT, ZS));

  const strings = SY.map((y, i) => ({ i, y, el: mk("path", { class: "nf lo" }, g), sp: spring(0, { eps: 0.01 }), at: 50, drawn: "" }));
  function draw(s) {
    const d = clamp(s.sp.x, -2, 8), key = d.toFixed(3) + s.at;
    if (key === s.drawn) return;
    s.drawn = key;
    s.el.setAttribute("d", open([P(XB, s.y, ZS), P(s.at, s.y, ZS + d), P(XN, s.y * 0.6, ZS)]));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of strings) { if (stepS(s.sp, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  function retarget() {
    let hit = null, bd = Infinity;
    if (over) for (const s of strings) { const d = Math.abs(s.y - over[1]); if (d < bd) { bd = d; hit = s; } }
    for (const s of strings) {
      if (over) s.at = clamp(over[0], XB + 12, XN - 12);

      s.sp.t = hit ? 7 * falloff(Math.abs(s.i - hit.i) / RAD) : 0;
      const on = hit ? s === hit : s.i === FAV;
      s.el.classList.toggle("hi", on); s.el.classList.toggle("lo", !on);
    }
    read.textContent = hit ? HZ[hit.i] + "Hz" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZS); over = x > XB && x < XN && Math.abs(y) < 14 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * 1.6; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "veena",
  means: "A veena on its back, bowl, fretted neck and curled head: the string nearest the pointer lifts and bows, its neighbours less.",
  rules: [1, 2, 3, 5],
  range: [0.4, 1, 1.6],
  tour: [[225, 139], [170, 110], [270, 165], null],
  mount,
});
