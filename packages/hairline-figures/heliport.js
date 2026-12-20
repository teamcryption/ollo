/**
 * Heliport: a long round-ended apron with a raised round pad in its middle, a
 * hut with a glazed lookout at one end and a windsock on its pole at the
 * other, and a helicopter with a four-blade rotor on the pad. The nearer the
 * pointer comes to the pad, the higher the helicopter lifts, its rotor
 * turning and its nose coming round to the pointer, while the windsock fills.
 * At rest it stands on its skids, the pad's ring bright. The slider is the
 * ceiling.
 *
 * The pattern: continuous values on springs; the hit is on the pad's plane.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 42, OFF = 30, PR = 36, Z0 = 4, PZ = 8, Q = Math.SQRT1_2, YAW = -0.42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let ceil = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-OFF * Q - R, OFF * Q, 0], [OFF * Q + R, -OFF * Q, 0], [R, R, 0], [0, 0, 78]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const sol = (pts, r = 1.4) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); };
  const block = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  // the apron: a capsule lying across the view
  const capsule = (r) => Array.from({ length: 96 }, (_, i) => {
    const t = -Math.PI / 4 - Math.PI / 2 + (i / 96) * 2 * Math.PI, s = i < 48 ? 1 : -1;
    return { u: s * OFF * Q + r * Math.cos(t), v: -s * OFF * Q + r * Math.sin(t), nu: Math.cos(t), nv: Math.sin(t) };
  });
  put(solid(g), prism(P, front, capsule(R), capsule(R - 2), 0, Z0));

  // the windsock on its pole, at the right-hand end
  const wx = 46, wy = -38;
  put(solid(g), prism(P, front, disc(wx, wy, 3, 20), null, Z0, Z0 + 2));
  put(solid(g), prism(P, front, disc(wx, wy, 0.8, 12), null, Z0 + 2, 50));
  const sock = mk("path", { class: "sil" }, g), bands = mk("path", { class: "nf lo" }, g);

  // the pad, its ring and edge lights
  put(solid(g), prism(P, front, disc(0, 0, PR, 72), disc(0, 0, PR - 1.8, 72), Z0, PZ));
  const ring = mk("path", { class: "nf", d: poly(ringAt(P, disc(0, 0, 25, 64), PZ)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 22.4, 64), PZ)) }, g);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * 2 * Math.PI, q = P(30 * Math.cos(t), 30 * Math.sin(t), PZ); mk("circle", { r: 1.4, class: "dot off", cx: q[0], cy: q[1] }, g); }
  const shadow = mk("path", { class: "nf dash" }, g);

  // the hut at the left-hand end: a low room and a glazed lookout on its roof
  const hx = -46, hy = 30;
  block(hx, hy, hx + 18, hy + 22, Z0, Z0 + 13);
  mk("path", { class: "nf", d: poly([P(hx + 4, hy + 22, Z0), P(hx + 4, hy + 22, Z0 + 9.5), P(hx + 9, hy + 22, Z0 + 9.5), P(hx + 9, hy + 22, Z0)]) + poly([P(hx + 18, hy + 4, Z0 + 4.5), P(hx + 18, hy + 4, Z0 + 10), P(hx + 18, hy + 18, Z0 + 10), P(hx + 18, hy + 18, Z0 + 4.5)]) }, g);
  block(hx + 3, hy + 4, hx + 15, hy + 18, Z0 + 13, Z0 + 22);
  mk("path", { class: "nf lo", d: open([P(hx + 4, hy + 18, Z0 + 15), P(hx + 15, hy + 18, Z0 + 15), P(hx + 15, hy + 5, Z0 + 15)]) + seg(P(hx + 9, hy + 18, Z0 + 15), P(hx + 9, hy + 18, Z0 + 22)) + seg(P(hx + 15, hy + 11, Z0 + 15), P(hx + 15, hy + 11, Z0 + 22)) }, g);
  block(hx + 1, hy + 2, hx + 17, hy + 20, Z0 + 22, Z0 + 24.4);

  const el = (cls) => mk("path", { class: cls }, g);
  const skids = el("nf sil"), boom = el("sil"), fin = el("sil"), tail = el("nf"), body = el("sil"), glass = el("nf"), mast = el("sil"), rotor = el("");
  const lift = spring(0), yaw = spring(YAW);
  let last = "";

  function draw() {
    const h = lift.x, a = yaw.x, key = h.toFixed(2) + a.toFixed(3);
    if (key === last) return;
    last = key;
    const c = Math.cos(a), s = Math.sin(a), z = PZ + h, at = (u, v, w) => [u * c - v * s, u * s + v * c, z + w], S = (...p) => P(...at(...p));
    const ball = (u, w, ru, rv, rw) => {
      const out = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j < 18; j++) { const t = (i / 8 - 0.5) * Math.PI, f = (j / 18) * 2 * Math.PI; out.push(S(u + ru * Math.cos(t) * Math.cos(f), rv * Math.cos(t) * Math.sin(f), w + rw * Math.sin(t))); }
      return out;
    };
    let d = "";
    for (const v of [-8, 8]) d += open([S(-13, v, 0.6), S(13, v, 0.6), S(16, v, 2.6)]) + seg(S(-7, v, 0.6), S(-5, v * 0.5, 7)) + seg(S(7, v, 0.6), S(5, v * 0.5, 7));
    skids.setAttribute("d", d);
    boom.setAttribute("d", poly(hull(ball(-6, 14, 4, 3.4, 3.4).concat(ball(-37, 17, 1.6, 1.2, 1.4)))));
    fin.setAttribute("d", sol([-0.6, 0.6].flatMap((v) => [at(-40, v, 26), at(-36.5, v, 26), at(-32, v, 16), at(-38, v, 15)])));
    const spin = 0.5 + h * 0.09;
    tail.setAttribute("d", poly(circ(5, 28).map((q) => S(-37.5 + q.u, 1.6, 19 + q.v))) + seg(S(-37.5 - 5 * Math.cos(spin * 2), 1.6, 19 - 5 * Math.sin(spin * 2)), S(-37.5 + 5 * Math.cos(spin * 2), 1.6, 19 + 5 * Math.sin(spin * 2))));
    body.setAttribute("d", poly(hull(ball(1, 13, 14, 8, 8.4).concat(ball(7, 11.4, 10.5, 7, 6)))));
    glass.setAttribute("d", open([S(7, 7.2, 17), S(6.4, 7.8, 12), S(12, 6, 10.6), S(17, 2, 11)]) + open([S(7, 7.2, 17), S(12, 3.6, 17.4), S(14, 0, 16.6)]) + poly([S(-5, 7.4, 16), S(3, 8, 16), S(3, 8, 9.6), S(-5, 7.4, 9.6)]));
    mast.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, 1.7, 14), z + 20.4).concat(ringAt(P, disc(0, 0, 1.4, 14), z + 26)))));
    let blades = "";
    for (let i = 0; i < 4; i++) {
      const t = spin + (i * Math.PI) / 2, e = [Math.cos(t), Math.sin(t)], p = (l, w) => P(l * e[0] - w * e[1], l * e[1] + w * e[0], z + 26.4);
      blades += poly(fillet([p(2, -0.7), p(34, -1.6), p(34, 1.6), p(2, 0.7)], [0, 1.4, 1.4, 0], 3));
    }
    rotor.setAttribute("d", blades + poly(ringAt(P, disc(0, 0, 2.4, 18), z + 26.6)));
    shadow.setAttribute("d", h > 2 ? poly(ringAt(P, disc(0, 0, 9 + h * 0.16, 36), PZ)) : "");
    // the sock: drooping at rest, filling as the air moves
    const f = clamp(h / 34, 0, 1), tilt = -0.95 + f * 0.95, tip = [], mouth = [], mid = [];
    const sec = (l, r, out) => { for (let i = 0; i < 16; i++) { const t = (i / 16) * 2 * Math.PI, n = r * Math.sin(t); out.push(P(wx + 1 + (l * Math.cos(tilt) - n * Math.sin(tilt)) * Q + r * Math.cos(t) * Q, wy - (l * Math.cos(tilt) - n * Math.sin(tilt)) * Q + r * Math.cos(t) * Q, 46 + l * Math.sin(tilt) + n * Math.cos(tilt))); } };
    sec(0, 4.4, mouth); sec(22, 2.2, tip); sec(8, 3.6, mid);
    const mid2 = []; sec(15, 2.9, mid2);
    sock.setAttribute("d", poly(hull(mouth.concat(tip))));
    bands.setAttribute("d", open(mid.slice(4, 13)) + open(mid2.slice(4, 13)));
  }

  const B = register(stage, (dt) => { const a = stepS(lift, dt), b = stepS(yaw, dt); draw(); return a || b; });
  bag.add(B.unregister);
  const lit = (on) => { ring.classList.toggle("hi", !on); for (const e of [body, boom, fin]) e.classList.toggle("hi", on); };
  function leave() { lift.t = 0; yaw.t = YAW; lit(false); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ), r = Math.hypot(x, y);
    if (r > 92) return leave();
    lift.t = ceil * clamp(1.12 - r / 90, 0.2, 1);
    yaw.t = clamp(r < 6 ? YAW : Math.atan2(y, x), -0.75, 0.45);
    lit(true);
    read.textContent = Math.round(lift.t) + " m";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ceil = v; }, destroy: bag.dispose };
}

hairline({
  name: "heliport",
  means: "A heliport with a hut and windsock: the nearer the pointer to the round pad, the higher the helicopter lifts, and the sock fills.",
  rules: [1, 3, 5, 8],
  range: [22, 36, 42],
  tour: [[200, 200], [130, 190], [270, 200], null],
  mount,
});
