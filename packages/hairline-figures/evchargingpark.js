/**
 * EV charging park: a round plaza with one mast in the middle, a flower of
 * solar petals on top of it, and four bays round it, each with its own charger
 * and a car parked nose-in. The pointer is the sun: the flower tips over to
 * face it, the car nearest it is bright, and that bay's cable runs out from
 * the charger to the car while the others hang back. At rest the flower leans
 * a little and the near right car is on its cable. The slider is how far the
 * flower tips.
 *
 * The pattern: a continuous aim with a clamped reach (terrain's spring, on a
 * lean), and one of four; the hit is on the ground, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 86, PARK = 58, POST = 30, SIDE = 17, MAST = 62, TAU = Math.PI * 2, FAV = 0, LEAN = [0.35, 0.2];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tip = value;
  const C = Cam(45, 0.5, 1.72), D = BASE * Math.SQRT1_2;
  fit(C, [[D, -D, -6], [-D, D, -6], [D, D, -6], [0, 0, MAST + 34]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  put(solid(g), prism(P, front, circ(BASE, 80), circ(BASE - 1.8, 80), -6, 0));

  const bays = [0, 1, 2, 3].map((k) => {
    const a = (k * TAU) / 4, c = Math.cos(a), s = Math.sin(a), grp = mk("g", {}, g);
    const at = (r, w, z) => P(r * c - w * s, r * s + w * c, z);
    return { k, a, c, s, grp, at, near: c + s > 0, t: tween(k === FAV ? 1 : 0), drawn: NaN };
  });
  // paint order: the far bays, the mast, the near bays, the flower over all
  const mid = mk("g", {}, g), top = mk("g", {}, g);
  mid.after(bays[0].grp, bays[1].grp);

  for (const b of bays) {
    const { at, grp, a } = b, off = b.c > b.s ? 1 : -1;
    b.off = off;
    line(grp, [-15, 15].map((w) => seg(at(38, w, 0), at(BASE - 6, w, 0))).join(""));
    const post = () => {
      const [o, i] = rings(-5.5, -3.5, 5.5, 3.5, 2, 0.9), s = solid(grp), [px, py] = [POST * b.c - off * SIDE * b.s, POST * b.s + off * SIDE * b.c];
      put(s, prism(P, front, turn(o, a, px, py), turn(i, a, px, py), 0, 25));
      line(grp, poly(rrect(-3.4, 14, 3.4, 22, 1).map((q) => at(POST + q.u, off * (SIDE + 3.5), q.v))));
    };
    const cable = () => { b.cable = line(grp, "", "nf sil"); };
    // the car, nose to the mast: wheels, a rounded body, a tapering cabin with its panes
    const car = () => {
      const T = (r) => turn(r, a + Math.PI, PARK * b.c, PARK * b.s), L = (u, v, z) => at(PARK - u, -v, z);
      const taper = (foot, up, inr, z0, z1) => { const s = solid(grp); put(s, { sil: poly(hull([...ringAt(P, T(foot), z0), ...ringAt(P, T(up), z1)])), crease: open(ringAt(P, run(T(inr), front), z1)) }); return s; };
      const side = -off, wheel = (u, r) => poly(circ(r, 22).map((q) => L(u + q.u, side * 10.6, 4.8 + q.v)));
      line(grp, [-14, 14].map((u) => poly(circ(4.8, 22).map((q) => L(u + q.u, -side * 8, 4.8 + q.v)))).join(""), "sil");
      b.body = taper(rrect(-23, -10.6, 23, 10.6, 5), rrect(-22.4, -10, 21.4, 10, 5), rrect(-21, -8.8, 20, 8.8, 4), 3.4, 12);
      line(grp, wheel(-14, 4.8) + wheel(14, 4.8), "sil");
      line(grp, wheel(-14, 2.2) + wheel(14, 2.2));
      b.cabin = taper(rrect(-19, -9, 10, 9, 3), rrect(-13, -7, 2, 7, 3), rrect(-12, -6, 1, 6, 2.2), 12, 20);
      const pane = (u, t) => L(lerp(u, u * 0.6 - 3, t), side * lerp(9, 7, t), 12 + 8 * t), n = b.near ? -1 : 1;
      const end = (v, t) => L(n > 0 ? lerp(10, 2, t) : lerp(-19, -13, t), v * lerp(1, 0.8, t), 12 + 8 * t);
      line(grp, poly([pane(-14, 0.15), pane(-4.5, 0.15), pane(-4.5, 0.85), pane(-12, 0.85)]) + poly([pane(-2.5, 0.15), pane(7, 0.15), pane(4.6, 0.85), pane(-2.5, 0.85)]) + poly([end(-7, 0.15), end(7, 0.15), end(6.4, 0.85), end(-6.4, 0.85)]));
    };
    car(); post(); cable();
  }
  put(solid(mid), prism(P, front, circ(8, 40), circ(6.8, 40), 0, 4));
  line(mid, poly(hull([...ringAt(P, circ(3.4, 24), 4), ...ringAt(P, circ(2.2, 24), MAST)])), "sil");

  // the flower: eight petals in one plane round a hub, each a panel with its cells
  const PETAL = fillet([[8.5, -2.6], [38, -14], [42, 0], [38, 14], [8.5, 2.6]], [1, 5, 8, 5, 1], 5);
  const under = line(top, "", "sil"), petals = Array.from({ length: 8 }, () => line(top, "", "sil")), cells = line(top, ""), hub = line(top, "", "sil"), cap = line(top, "");
  const opts = { eps: 0.0005 }, nx = spring(LEAN[0], opts), ny = spring(LEAN[1], opts);
  let last = "";
  function flower() {
    const key = nx.x.toFixed(3) + ny.x.toFixed(3) + tip;
    if (key === last) return;
    last = key;
    const vx = nx.x * tip, vy = ny.x * tip, n = Math.hypot(vx, vy, 1), N = [vx / n, vy / n, 1 / n];
    const e = Math.hypot(N[0], N[2]), U = [N[2] / e, 0, -N[0] / e], V = [N[1] * U[2], N[2] * U[0] - N[0] * U[2], -N[1] * U[0]];
    const Q = (r, w, i, h = 0) => {
      const t = ((i + 0.5) * TAU) / 8, u = r * Math.cos(t) - w * Math.sin(t), v = r * Math.sin(t) + w * Math.cos(t), o = h + 5;
      return P(u * U[0] + v * V[0] + o * N[0], u * U[1] + v * V[1] + o * N[1], MAST + u * U[2] + v * V[2] + o * N[2]);
    };
    const round = (r, h) => circ(r, 32).map((q) => Q(q.u, q.v, 0, h));
    under.setAttribute("d", poly(hull([...round(4, -6), ...round(8, -1)])));
    petals.forEach((el, i) => el.setAttribute("d", poly(PETAL.map(([r, w]) => Q(r, w, i)))));
    let d = "";
    for (let i = 0; i < 8; i++) {
      d += seg(Q(9, 0, i), Q(41.4, 0, i));
      for (const r of [18, 27, 36]) { const w = 2.6 + ((r - 8.5) * 11.4) / 29.5 - 0.6; d += seg(Q(r, -w, i), Q(r, w, i)); }
    }
    cells.setAttribute("d", d);
    hub.setAttribute("d", poly(hull([...round(8, 0), ...round(6.4, 3)])));
    cap.setAttribute("d", poly(round(5.2, 3)));
  }
  function lead(b, v) {
    if (v === b.drawn) return;
    b.drawn = v;
    // from the charger's side: a loop hung back on its holster, or a run to the car's flank
    const o = b.off, s = b.at(POST + 5.2, o * (SIDE + 3), 19), e = b.at(lerp(POST + 5.2, 52, v), o * lerp(SIDE + 3, 10.4, v), lerp(5, 10, v)), m = b.at(lerp(POST + 17, 47, v), o * (SIDE + 3), lerp(1, -6, v));
    b.cable.setAttribute("d", `M${s[0]} ${s[1]}Q${m[0]} ${m[1]} ${e[0]} ${e[1]}`);
  }
  const B = register(stage, (dt, now) => {
    let m = stepS(nx, dt);
    if (stepS(ny, dt)) m = true;
    flower();
    for (const b of bays) { lead(b, tval(b.t, now)); if (!tdone(b.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let k = FAV, r = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      r = Math.hypot(x, y);
      const f = clamp(r / 60, 0, 1) / (r || 1);
      nx.t = x * f; ny.t = y * f;
      k = bays.reduce((a, b) => (b.c * x + b.s * y > a.c * x + a.s * y ? b : a)).k;
    } else [nx.t, ny.t] = LEAN;
    const now = performance.now();
    for (const b of bays) {
      tset(b.t, b.k === k ? 1 : 0, now, b.k === k ? 45 : 0);
      for (const s of [b.body, b.cabin]) s.sil.classList.toggle("hi", b.k === k);
    }
    read.textContent = p ? Math.round(18 + 34 * clamp(r / 60, 0, 1)) + " kWh" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { tip = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "evchargingpark",
  means: "An EV charging park: a flower of solar petals tips to face the pointer, and the cable of the nearest bay reaches its car.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.5, 0.65],
  tour: [[133, 214], [103, 149], [297, 247], null],
  mount,
});
