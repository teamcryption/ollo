/**
 * Satellite ground station: three dishes of different size on one site, a
 * large one on a round concrete tower, a middle one on a tripod and a small
 * one on the roof of the control hut. The pointer is the satellite: every
 * dish turns on its own spring to face it, tipping lower the farther away it
 * is, and the dish nearest it is bright. At rest they look three ways, the
 * large one bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous aim (terrain's spring, on two angles per dish);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const SX = 64, SY = 50;
const DISH = [
  { x: -24, y: -20, z: 46, R: 27, yaw: 100, tilt: 36 },
  { x: 40, y: -26, z: 35, R: 12, yaw: -2, tilt: 44 },
  { x: -22, y: 33, z: 29, R: 15, yaw: 18, tilt: 42 },
];
const FAV = 0, VIEW = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-SX, -SY, 0], [SX, SY, -5], [SX, -SY, 0], [-SX, SY, 0], [-24, -20, 46 + 29], [-52, 2, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));

  // the site, with a service road from the hut round to the front edge
  box(g, -SX, -SY, SX, SY, -5, 0, 7, 1.6);
  ln(g, open([P(34, -2, 0), P(34, SY - 4, 0)]) + open([P(46, -2, 0), P(46, SY - 4, 0)]));

  const dishes = DISH.map((o, k) => ({ ...o, k }));
  const [big, small, mid] = dishes;
  const hang = (d, parent) => {
    d.cap = solid(parent);
    d.g = mk("g", {}, parent);
    d.bowl = mk("path", { class: "sil" }, d.g);
    d.rim = mk("path", { class: "nf" }, d.g);
    d.ribs = mk("path", { class: "nf lo" }, d.g);
    d.arm = mk("path", { class: "nf" }, d.g);
    d.feed = mk("circle", { r: d.R * 0.11, class: "dot m" }, d.g);
    d.a = spring(rad(d.yaw), { k: 100 * value, c: 18 * Math.sqrt(value) });
    d.e = spring(rad(d.tilt), { k: 100 * value, c: 18 * Math.sqrt(value) });
    d.key = "";
  };

  // the large dish's tower: a wide round base, a tapered shaft, a door
  cyl(g, big.x, big.y, 17, 0, 5, 1.4);
  const shaft = solid(g);
  put(shaft, { sil: poly(hull([...disc(big.x, big.y, 12.5).map((q) => P(q.u, q.v, 5)), ...disc(big.x, big.y, 7.5).map((q) => P(q.u, q.v, 33))])), crease: "" });
  cyl(g, big.x, big.y, 9.5, 33, 37, 1.2);
  ln(g, poly(rrect(-3, 5, 3, 15, 1.4, 3).map((q) => { const a = rad(52) + q.u / 12, r = 12.5 - (q.v - 5) * 0.18; return P(big.x + r * Math.cos(a), big.y + r * Math.sin(a), q.v); })), "");
  hang(big, g);

  // the control hut: windows, door, a lipped roof with the small dish on it
  box(g, 22, -42, 58, -10, 0, 20, 1.5, 0.9);
  box(g, 20, -44, 60, -8, 20, 23.5, 2, 1.2);
  ln(g, qy(36, 0.4, 44, 14, -10), "");
  ln(g, qy(25, 7, 33, 14, -10) + qy(47, 7, 55, 14, -10) + qx(-38, 7, -28, 14, 58) + qx(-24, 7, -14, 14, 58) + seg(P(42.4, -10, 7), P(42.4, -10, 8.4)));
  cyl(g, small.x, small.y, 1.6, 23.5, 30, 0);
  hang(small, g);

  // the middle dish on its tripod
  box(g, mid.x - 12, mid.y - 12, mid.x + 12, mid.y + 12, 0, 2.5, 3, 1.1);
  ln(g, [100, 220, 340].map((a) => seg(P(mid.x + 9 * Math.cos(rad(a)), mid.y + 9 * Math.sin(rad(a)), 2.5), P(mid.x, mid.y, 18))).join(""), "nf sil");
  cyl(g, mid.x, mid.y, 2, 2.5, 22, 0);
  hang(mid, g);

  // the generator on the near side, its vents and a hatch
  box(g, 4, 22, 24, 36, 0, 10, 1.5, 0.9);
  ln(g, qy(7, 2.5, 13, 8, 36) + [16, 18, 20].map((x) => seg(P(x, 36, 3), P(x, 36, 7.5))).join("") + qx(25, 2.5, 33, 8, 24));

  function draw(d) {
    const yaw = d.a.x, tilt = d.e.x, key = yaw.toFixed(4) + "|" + tilt.toFixed(4);
    if (key === d.key) return;
    d.key = key;
    const ct = Math.cos(tilt), st = Math.sin(tilt), R = d.R, dp = R * 0.42;
    const n = [ct * Math.cos(yaw), ct * Math.sin(yaw), st], u = [-Math.sin(yaw), Math.cos(yaw), 0], v = [-st * Math.cos(yaw), -st * Math.sin(yaw), ct];
    const at = (o, a, b) => { const q = (j) => [d.x, d.y, d.z][j] + n[j] * o + u[j] * a + v[j] * b; return P(q(0), q(1), q(2)); };
    const ring = (t, m = 40) => Array.from({ length: m }, (_, i) => { const a = (i / m) * Math.PI * 2; return at(dp * t * t, R * t * Math.cos(a), R * t * Math.sin(a)); });
    const rim = ring(1);
    d.bowl.setAttribute("d", poly(hull([0.25, 0.5, 0.75, 1].flatMap((t) => ring(t)))));
    // the yoke under the bowl: a short drum from the post to its back
    const hub = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [at(-R * 0.16, R * 0.2 * Math.cos(a), R * 0.2 * Math.sin(a)), at(dp * 0.1, R * 0.2 * Math.cos(a), R * 0.2 * Math.sin(a))]; }).flat();
    put(d.cap, { sil: poly(hull([...hub, ...disc(d.x, d.y, R * 0.16, 16).map((q) => P(q.u, q.v, d.z - R * 0.4))])), crease: "" });
    const toward = n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] > 0.04, f = at(R * 0.95, 0, 0);
    d.rim.setAttribute("d", toward ? poly(rim) : "");
    d.ribs.setAttribute("d", toward ? poly(ring(0.55)) + poly(ring(0.16, 16)) : "");
    d.arm.setAttribute("d", [90, 210, 330].map((a) => seg(at(dp * 0.85, R * 0.92 * Math.cos(rad(a)), R * 0.92 * Math.sin(rad(a))), f)).join(""));
    place(d.feed, f);
    if (toward !== d.toward) { d.toward = toward; if (toward) d.g.append(d.arm, d.feed); else d.g.prepend(d.arm, d.feed); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const d of dishes) { const a = stepS(d.a, dt), e = stepS(d.e, dt); m = a || e || m; draw(d); }
    return m;
  });
  bag.add(B.unregister);

  function aim(over) {
    let near = FAV, bd = Infinity;
    for (const d of dishes) {
      let y = rad(d.yaw), e = rad(d.tilt);
      if (over) {
        const r = Math.hypot(over[0] - d.x, over[1] - d.y);
        if (r < bd) { bd = r; near = d.k; }
        y = r < 5 ? d.a.t : Math.atan2(over[1] - d.y, over[0] - d.x);
        e = rad(clamp(66 - r * 0.5, 22, 66));
      }
      d.a.t += y - d.a.t - Math.PI * 2 * Math.round((y - d.a.t) / (Math.PI * 2));
      d.e.t = e;
    }
    for (const d of dishes) for (const el of [d.bowl, d.rim]) el.classList.toggle("hi", d.k === near);
    read.textContent = over ? ((Math.round((dishes[near].a.t * 180) / Math.PI) % 360) + 360) % 360 + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.abs(x) > SX + 70 || Math.abs(y) > SY + 70 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { for (const d of dishes) for (const s of [d.a, d.e]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "satellitecontrol",
  means: "A ground station with three dishes and a hut: every dish turns and tips to track the pointer, and the nearest one is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[53, 192], [219, 275], [347, 209], null],
  mount,
});
