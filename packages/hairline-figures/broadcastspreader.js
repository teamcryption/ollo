/**
 * Broadcast spreader: a push spreader, a flared hopper over a spinner disc
 * with four vanes, on two wheels with a handle behind. The pointer is where
 * the granules should land: the disc turns its throw toward it and the fan
 * of granules on the ground swings round and reaches out to it, on springs.
 * At rest the fan lies short to the front, the disc bright.
 * The slider is how far a full throw reaches.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle and a
 * reach); the hit is on the ground, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, hull, open, place, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 16, R0 = 26, REST = [1.05, 22], WY = 24, WR = 12, ZD = 18, ZH = 30, HT = 58;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const VIEW = [0.612, 0.612, 0.5];

function cyl(P, c, d, r0, r1, len, n = 28) {
  const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const a = ring(0, r0), b = ring(len, r1);
  return { sil: poly(hull(a.concat(b))), crease: poly(d[0] * VIEW[0] + d[1] * VIEW[1] + d[2] * VIEW[2] > 0 ? b : a) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;
  const C = Cam(45, 0.5, 2.0);
  const RM = R0 + 40;
  fit(C, [[-RM * 0.5, -RM * 0.5, 0], [RM * 0.72, RM * 0.72, 0], [RM, -RM * 0.2, 0], [-RM * 0.2, RM, 0], [-50, 0, 64], [0, 0, HT]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const dots = Array.from({ length: N }, (_, i) => ({ el: flatDot(g, C, 1.9, "dot off"), a: ((i * 0.618) % 1) - 0.5, f: 0.3 + 0.7 * ((i * 0.7548 + 0.31) % 1) }));
  // the handle, behind: two bars up to a grip
  const hd = mk("path", { class: "nf" }, g);
  hd.setAttribute("d", seg(P(-4, -WY + 4, WR), P(-50, -14, 64)) + seg(P(-4, WY - 4, WR), P(-50, 14, 64)));
  put(solid(g), cyl(P, [-50, -18, 64], [0, 1, 0], 2.4, 2.4, 36));
  put(solid(g), cyl(P, [0, -WY - 2, WR], [0, 1, 0], WR, WR, 4));
  mk("path", { d: seg(P(0, -WY + 2, WR), P(0, WY - 2, WR)), class: "nf" }, g);
  const dk = solid(g);
  put(dk, prism(P, front, disc(0, 0, 17, 48), disc(0, 0, 15.5, 48), ZD - 2, ZD));
  const vanes = mk("path", { class: "nf lo" }, g);
  put(solid(g), cyl(P, [0, 0, ZD], [0, 0, 1], 3, 3, ZH - ZD));
  const top = disc(0, 0, 28, 64), inner = disc(0, 0, 26.5, 64);
  put(solid(g), { sil: poly(hull(ringAt(P, disc(0, 0, 8, 32), ZH).concat(ringAt(P, top, HT)))), crease: open(ringAt(P, run(inner, front), HT)) });
  mk("path", { d: poly(ringAt(P, inner, HT)), class: "nf lo" }, g);
  put(solid(g), cyl(P, [0, WY - 2, WR], [0, 1, 0], WR, WR, 4));
  const ang = spring(REST[0]), th = spring(REST[1]);
  let key = "", over = false;

  function draw() {
    const k = ang.x.toFixed(3) + th.x.toFixed(2);
    if (k === key) return;
    key = k;
    for (const d of dots) {
      const a = ang.x + d.a * 1.2, r = R0 + th.x * d.f;
      place(d.el, P(r * Math.cos(a), r * Math.sin(a), 0));
    }
    let v = "";
    for (let i = 0; i < 4; i++) {
      const a = ang.x * 2 + (i * Math.PI) / 2;
      v += seg(P(3 * Math.cos(a), 3 * Math.sin(a), ZD), P(15 * Math.cos(a + 0.4), 15 * Math.sin(a + 0.4), ZD));
    }
    vanes.setAttribute("d", v);
  }

  const B = register(stage, (dt) => { const a = stepS(ang, dt), b = stepS(th, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      let a = Math.atan2(y, x);
      if (r > 14 && r < RM + 30 && a > -0.7 && a < 2.3) { over = true; ang.t = a; th.t = clamp(r - R0, 8, 40) * far; }
    }
    if (!over) { ang.t = REST[0]; th.t = REST[1]; }
    dk.sil.classList.toggle("hi", !over);
    for (const d of dots) d.el.setAttribute("class", over ? "dot" : "dot off");
    read.textContent = over ? Math.round((R0 + th.t) / 6) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; }, destroy: bag.dispose };
}

hairline({
  name: "broadcastspreader",
  means: "A push spreader: its spinner flings a fan of granules toward the pointer, swinging round and reaching out to it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[228, 264], [150, 252], [270, 230], null],
  mount,
});
