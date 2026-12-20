/**
 * Stone circle: seven trilithons and one fallen pair round a tall stone on a
 * mound. The sun goes round with the pointer: the tall stone's long shadow
 * points at it, every trilithon throws its own shadow the same way, and the
 * trilithon the long shadow reaches is bright. At rest it is about four. The
 * slider is how long the shadows are.
 *
 * The pattern: a continuous aim (a spring on an unwrapped angle); the hit is
 * on the mound's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.86, R = 47, N = 8, Z = 9, HT = 24, REST = 165;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let long = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-52, -52, 0], [52, 52, 0], [52, -52, 0], [-52, 52, 0], [-33, -33, Z + 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const turned = (ring, x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  /** A stone w × d, standing on (x, y), its top shrunk by k. */
  function stone(to, x, y, a, w, d, z0, z1, k = 0.86) {
    const r = (s, b = 0) => turned(rrect(-w / 2 * s + b, -d / 2 * s + b, w / 2 * s - b, d / 2 * s - b, 1.6, 4), x, y, a), s = solid(to);
    put(s, { sil: poly(hull(ringAt(P, r(1), z0).concat(ringAt(P, r(k), z1)))), crease: open(ringAt(P, run(r(k, 1), front), z1)) });
    return s.sil;
  }
  // the mound: a low domed hill with a ditch line round it
  put(solid(g), prism(P, front, circ(73, 80), circ(71, 80), 0, 3));
  mk("path", { d: poly(hull(ringAt(P, circ(69, 80), 3).concat(ringAt(P, circ(61, 80), Z)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, circ(59.5, 80), Z)), class: "nf lo" }, g);
  const shade = mk("g", {}, g);

  const tris = Array.from({ length: N }, (_, k) => {
    const a = rad(45 + k * 45), x = R * Math.cos(a), y = R * Math.sin(a), t = a + Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    return { k, a, t, x, y, feet: [-9, 9].map((o) => [x + o * c, y + o * s]), sils: [], shadow: mk("path", { class: "nf" }, shade) };
  });
  const ray = mk("path", { class: "nf" }, shade);
  const things = tris.map((q) => ({ d: q.x + q.y, build: () => {
    const el = mk("g", {}, g);
    if (q.k === 0) { // fallen: a stump and a lintel on the grass
      q.sils.push(stone(el, q.feet[1][0], q.feet[1][1], q.t, 8, 7, Z, Z + 8, 0.8), stone(el, q.x + 3.5, q.y - 4, q.t + 0.35, 22, 7, Z, Z + 5, 0.92));
      return;
    }
    for (const f of [...q.feet].sort((m, n) => m[0] + m[1] - n[0] - n[1])) q.sils.push(stone(el, f[0], f[1], q.t, 8, 7, Z, Z + HT));
    q.sils.push(stone(el, q.x, q.y, q.t, 28, 8, Z + HT, Z + HT + 6, 0.95));
  } }));
  things.push({ d: 0, build: () => stone(g, 0, 0, 0.5, 9, 7, Z, Z + 37, 0.6) });
  things.sort((a, b) => a.d - b.d).forEach((t) => t.build());

  const ang = spring(REST), len = spring(long);
  let key = "";
  /** The shadow of a post of half width w from (x, y), l long, along a. */
  const cast = (x, y, w, l, a) => { const c = Math.cos(a), s = Math.sin(a); return hull([...circ(w, 14).map((q) => P(x + q.u, y + q.v, Z)), ...circ(w * 0.7, 14).map((q) => P(x + c * l + q.u, y + s * l + q.v, Z))]); };
  function draw() {
    const k = ang.x.toFixed(2) + "," + len.x.toFixed(2);
    if (k === key) return;
    key = k;
    const a = rad(ang.x), c = Math.cos(a), s = Math.sin(a);
    ray.setAttribute("d", poly(cast(0, 0, 4.6, 39, a)) + [9, 14, 19, 24, 29, 34, 39].map((m) => open([1, -1].map((e) => P(c * m - s * e * (4.5 - m * 0.034), s * m + c * e * (4.5 - m * 0.034), Z)))).join(""));
    for (const q of tris) {
      const l = q.k ? len.x : len.x * 0.4, p = q.feet.map(([x, y]) => [x + c * l, y + s * l]);
      // kept on the mound: a shadow stops at the hill's edge
      const on = ([x, y]) => { const r = Math.hypot(x, y), m = Math.min(1, 59.5 / r); return P(x * m, y * m, Z); };
      const step = (f) => Array.from({ length: 7 }, (_, i) => on([f[0] + c * l * i / 6, f[1] + s * l * i / 6]));
      q.shadow.setAttribute("d", open(step(q.feet[0]).concat(step(q.feet[1]).reverse())) + [0.2, 0.4, 0.6, 0.8].map((m) => open([0, 1].map((i) => on([q.feet[i][0] + c * l * m, q.feet[i][1] + s * l * m])))).join(""));
    }
  }
  const B = register(stage, (dt) => { const a = stepS(ang, dt), b = stepS(len, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    let deg = REST;
    if (p) { const [x, y] = unproj(C, p[0], p[1], Z); deg = Math.atan2(y, x) * 180 / Math.PI; }
    ang.t += ((deg - ang.t) % 360 + 540) % 360 - 180;
    const near = ((Math.round((ang.t - 45) / 45) % N) + N) % N;
    for (const q of tris) for (const s of q.sils) s.classList.toggle("hi", q.k === near);
    const h = ((Math.round((ang.t + 135) / 30) % 12) + 12) % 12 || 12;
    read.textContent = p ? h + " h" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { long = v; len.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "stonecircle",
  means: "A ring of trilithons on a mound: the shadows sweep round with the pointer, and the stones they reach are bright.",
  rules: [1, 4, 5, 8],
  range: [10, 22, 32],
  tour: [[310, 180], [200, 100], [100, 190], null],
  mount,
});
