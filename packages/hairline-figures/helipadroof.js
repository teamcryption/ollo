/**
 * Rooftop helipad: the top storeys of a glazed tower, a round deck standing
 * out over its roof with a double touchdown ring and edge lights, and a
 * helicopter on the pad. The nearer the pointer
 * comes to the pad's centre, the higher the helicopter climbs, its rotor
 * turning. At rest it stands on its skids, the ring bright. The slider is the
 * ceiling.
 *
 * The pattern: one part answering where the pointer is (lift).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 31, TH = 62, DZ = TH + 8, R = 46;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let ceil = value;
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[W, W, 0], [R * 0.7, -R * 0.7, DZ], [-R * 0.7, R * 0.7, DZ], [0, -48, DZ + 40 + 30]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-W, -W, W, W, 0, TH, 4, 1.6);
  // curtain wall: tall panes, floor by floor, on the two faces we see
  for (let f = 0; f < 3; f++) for (let c = 0; c < 3; c++) {
    const a = -W + 5 + c * 18, b = a + 15.6, z0 = 5 + f * 17, z1 = z0 + 13;
    for (const q of [(u, z) => P(u, W, z), (u, z) => P(W, u, z)]) mk("path", { d: poly([q(a, z0), q(b, z0), q(b, z1), q(a, z1)]), class: (c + f * 2) % 5 === 1 ? "" : "lo" }, g);
  }
  put(solid(g), prism(P, front, disc(0, 0, R - 6, 64), disc(0, 0, R - 8, 64), TH, TH + 4));
  put(solid(g), prism(P, front, disc(0, 0, R, 72), disc(0, 0, R - 2, 72), TH + 4, DZ));
  const ring = mk("path", { d: poly(ringAt(P, disc(0, 0, 32, 56), DZ)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, disc(0, 0, 28, 56), DZ)), class: "nf lo" }, g);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI + 0.26, q = P(41 * Math.cos(a), 41 * Math.sin(a), DZ);
    mk("circle", { r: 1.5, cx: q[0], cy: q[1], class: "dot m" }, g);
  }
  const shadow = mk("path", { class: "nf dash" }, g), heli = mk("g", {}, g);
  const path = (cls) => mk("path", { class: cls }, heli);
  const skidF = path("nf"), boom = path("sil"), fin = path("sil"), body = path("sil"), glass = path("nf"), door = path("nf lo"), skidN = path("nf"), mast = path(""), blades = [path(""), path("")], hub = path("");

  const ball = (x, y, z, rx, ry, rz) => {
    const out = [];
    for (let i = 0; i <= 12; i++) {
      const t = -Math.PI / 2 + (i / 12) * Math.PI;
      for (let j = 0; j < 36; j++) { const f = (j / 36) * 2 * Math.PI; out.push(P(x + rx * Math.cos(t) * Math.cos(f), y + ry * Math.cos(t) * Math.sin(f), z + rz * Math.sin(t))); }
    }
    return out;
  };
  const lift = spring(0);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const z = DZ + h, c = z + 13;
    const skid = (x) => open([P(x, -13, z), P(x, 17, z), P(x, 20, z + 2.5)]) + seg(P(x, -6, z), P(x * 0.6, -5, c - 6)) + seg(P(x, 9, z), P(x * 0.6, 8, c - 6));
    skidF.setAttribute("d", skid(-9)); skidN.setAttribute("d", skid(9));
    boom.setAttribute("d", poly(hull(ball(0, -8, c + 2, 4, 4, 4.5).concat(ball(0, -44, c + 5, 1.3, 1.5, 1.5)))));
    fin.setAttribute("d", poly(hull(ball(0, -42, c + 5, 0.8, 2.5, 1.5).concat(ball(0, -48, c + 16, 0.7, 2, 1)))));
    body.setAttribute("d", poly(hull(ball(0, 5, c, 10, 17, 9.5).concat(ball(0, -4, c + 5, 6, 8, 7)))));
    glass.setAttribute("d", open([P(9.2, 8, c - 1), P(8.4, 7, c + 5), P(4, 8, c + 9.5), P(-5, 9, c + 8)]) + open([P(9.2, 8, c - 1), P(6.5, 17, c - 1.5), P(0, 21.6, c - 2)]));
    door.setAttribute("d", poly([P(9.8, -3, c - 5), P(9.8, 5, c - 5), P(9, 5, c + 4), P(9, -3, c + 4)]));
    const post = (r, a, b) => poly(hull(ringAt(P, disc(0, -2, r, 14), a).concat(ringAt(P, disc(0, -2, r, 14), b))));
    const top = c + 16;
    mast.setAttribute("d", post(1.8, c + 11, top)); hub.setAttribute("d", post(3, top - 0.6, top + 1.6));
    blades.forEach((el, i) => {
      const a = 0.35 + h * 0.045 + i * Math.PI / 2, u = [Math.cos(a), Math.sin(a)], L = 35, w = 1.7;
      el.setAttribute("d", poly([[L, w], [L, -w], [-L, -w], [-L, w]].map(([s, t]) => P(s * u[0] - t * u[1], -2 + s * u[1] + t * u[0], top))));
    });
    shadow.setAttribute("d", h > 1 ? poly(ringAt(P, disc(0, 0, 12 + h * 0.16, 32), DZ)) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);
  function lit(on) { ring.classList.toggle("hi", !on); body.classList.toggle("hi", on); }
  function leave() { lift.t = 0; lit(false); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, DZ), r = Math.hypot(wx, wy);
    if (r > R * 2.2) return leave();
    lift.t = ceil * clamp(1.15 - r / (R * 1.9), 0.2, 1);
    lit(true);
    read.textContent = Math.round(lift.t) + " m";
    B.wake();
  }
  draw(0); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ceil = v; }, destroy: bag.dispose };
}

hairline({
  name: "helipadroof",
  means: "A helicopter on a round deck over a glazed tower: the nearer the pointer to the pad's centre, the higher it climbs.",
  rules: [3, 4, 5, 8],
  range: [20, 34, 40],
  tour: [[200, 158], [130, 170], [257, 186], null],
  mount,
});
