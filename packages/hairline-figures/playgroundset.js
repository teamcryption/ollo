/**
 * Playground: a roofed climbing tower with a slide down its front and a
 * ladder up its side, a frame with a pair of swings, and a sandpit with a
 * sandcastle and a ball. The pointer pushes the swings: how far forward it is
 * sets the angle, the swing nearer to it goes all the way and is bright, the
 * other swings against it, and the child on the slide slips down as they fly.
 * At rest the two hang in mid swing. The slider is how hard they are pushed.
 *
 * The pattern: one number on a spring drives the whole scene; the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.98, W = 108, D = 100, BAR = 47, BY = 29, XA = 48, XB = 103, SX = [62, 88], LEN = 35, REST = [34, -24], FAV = 0, MAX = 56;
/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 28), x, y), z0).concat(ringAt(P, sh(circ(b, 28), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 28), x, y), front), z1)) : "",
  });
  /** A ball: its outline, and an arc of it (a0 to a1, degrees) drawn at k of its radius. */
  const ball = (x, y, z, r, k = 1, a0 = 0, a1 = 360) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i <= 28; i++) { const a = rad(a0 + (a1 - a0) * i / 28); pts.push([c[0] + r * S * k * Math.cos(a), c[1] + r * S * k * Math.sin(a)]); }
    return a1 - a0 === 360 ? poly(pts) : open(pts);
  };
  return { line, shape, path, box, cone, ball };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let push = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [W, D, -5], [W, 0, -5], [0, D, -5], [20, 20, 70]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, ball } = kit(P, front, S);
  box(g, 0, 0, W, D, -5, 0, 4, 1.2);

  // the tower: four posts, a deck, a ladder on the right and a pitched roof
  const post = (x, y, z0, z1) => box(g, x - 1.3, y - 1.3, x + 1.3, y + 1.3, z0, z1, 0.9, 0.5);
  post(8, 8, 0, 50); post(32, 8, 0, 50); post(8, 32, 0, 26);
  box(g, 6, 6, 34, 34, 25, 28.5, 1.5, 0.8);
  path(g, "nf lo", line([9, 8, 37], [31, 8, 37]) + line([8, 9, 37], [8, 31, 37]));
  post(8, 32, 28.5, 50); post(32, 32, 0, 50);
  path(g, "sil", shape([34, 13, 0], [34, 15, 0], [34, 15, 40], [34, 13, 40]) + shape([34, 25, 0], [34, 27, 0], [34, 27, 40], [34, 25, 40]));
  path(g, "nf", [5, 10.5, 16, 21.5].map((z) => line([34, 15, z], [34, 25, z])).join(""));
  const roof = [[4, 4], [36, 4], [36, 36], [4, 36]];
  path(g, "sil", poly(hull([...ringAt(P, rrect4(roof), 49), ...ringAt(P, rrect4(roof), 51), P(20, 20, 70)])));
  path(g, "nf lo", line([35.4, 35.4, 51], [20, 20, 70]) + line([4.8, 35.6, 51], [35.4, 35.4, 51], [35.6, 4.8, 51]));

  // the slide: a curve from the deck to the ground, a side wall either side of it
  const chute = (f) => [34 + 50 * f, 2.5 + 26 * (f < 0.06 ? 1 : (1 + Math.cos(Math.PI * clamp((f - 0.06) / 0.82, 0, 1))) / 2)];
  const fs = Array.from({ length: 25 }, (_, i) => i / 24);
  const edge = (x, h) => fs.map((f) => { const [y, z] = chute(f); return [x, y, z + h]; });
  box(g, 18.6, 56, 21.4, 58.5, 0, 15, 0.8, 0.5);
  path(g, "sil", shape(...edge(11, 4.5), ...edge(11, 0).reverse()));
  path(g, "sil", shape(...edge(11, 0), ...edge(28, 0).reverse()));
  const rider = { body: path(g, "sil"), head: path(g, "sil") };
  path(g, "sil", shape(...edge(28, 4.5), ...edge(28, -1.2).reverse()));

  // the swings: an A-frame, two seats with a child on each, the bar and the near A-frame over them
  const leg = (x, y) => path(g, "sil", poly(hull([P(x - 1, y - 1, 0), P(x + 1, y + 1, 0), P(x + 1, y - 1, 0), P(x - 1, y + 1, 0), P(x - 1, BY - 1, BAR), P(x + 1, BY + 1, BAR), P(x + 1, BY - 1, BAR), P(x - 1, BY + 1, BAR)])));
  const frame = (x) => { leg(x, BY - 17); leg(x, BY + 17); path(g, "nf", line([x, BY - 10, 18], [x, BY + 10, 18])); };
  frame(XA);
  const swings = SX.map((x, k) => {
    const grp = mk("g", {}, g), p = (cls) => path(grp, cls);
    return { k, x, far: p("nf sil"), seat: p("sil"), legs: p("sil"), body: p("sil"), head: p("sil"), near: p("nf sil"), a: spring(REST[k]), last: NaN };
  });
  box(g, XA - 2, BY - 1.4, XB + 2, BY + 1.4, BAR - 1.4, BAR + 1.4, 1, 0.5);
  frame(XB);

  // the sandpit: a raised curb, the sand inside it, a castle and a ball
  box(g, 50, 62, 102, 95, 0, 4.5, 6, 1.2);
  path(g, "", poly(ringAt(P, rings(53.5, 65.5, 98.5, 91.5, 4, 1)[0], 4.5)));
  for (const [x, y, a, b, z] of [[66, 75, 7.5, 5.5, 8], [80, 72, 5, 3.6, 13]]) put(solid(g), cone(x, y, a, b, 3.5, 3.5 + z));
  path(g, "sil", ball(86, 85, 7.5, 4)); path(g, "nf lo", ball(86, 85, 7.5, 4, 0.6, 200, 300));

  function drawSwing(s, deg) {
    if (Math.abs(deg - s.last) < 0.02) return;
    s.last = deg;
    const c = Math.cos(rad(deg)), n = Math.sin(rad(deg));
    const q = (u, t, l) => P(s.x + u, BY + l * n + t * c, BAR - l * c + t * n); // t forward, l down the chains
    s.far.setAttribute("d", open([q(-6.5, 0, 1), q(-6.5, 0, LEN)]));
    s.near.setAttribute("d", open([q(6.5, 0, 1), q(6.5, 0, LEN)]));
    const slab = (u0, u1, t0, t1, l0, l1) => poly(hull([u0, u1].flatMap((u) => [t0, t1].flatMap((t) => [q(u, t, l0), q(u, t, l1)]))));
    s.seat.setAttribute("d", slab(-7.5, 7.5, -3.6, 3.6, LEN, LEN + 1.6));
    s.legs.setAttribute("d", slab(-3.2, 3.2, -1, 11, LEN - 3.6, LEN));
    s.body.setAttribute("d", slab(-3.6, 3.6, -3.2, 2.4, LEN - 15, LEN - 0.5));
    const h = [BY + (LEN - 19) * n, BAR - (LEN - 19) * c];
    s.head.setAttribute("d", ball(s.x, ...h, 4.5));
  }
  const slip = spring(0.16);
  let slipLast = NaN;
  function drawRider(f) {
    if (Math.abs(f - slipLast) < 0.001) return;
    slipLast = f;
    const [y, z] = chute(f), b = cone(19.5, y, 4.4, 3.4, z, z + 11);
    rider.body.setAttribute("d", b.sil); rider.head.setAttribute("d", ball(19.5, y, z + 14.5, 4.4));
  }
  const B = register(stage, (dt) => {
    let m = stepS(slip, dt);
    drawRider(clamp(slip.x, 0, 1));
    for (const s of swings) { if (stepS(s.a, dt)) m = true; drawSwing(s, clamp(s.a.x, -70, 70)); }
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    const near = over ? (Math.abs(over[0] - SX[0]) <= Math.abs(over[0] - SX[1]) ? 0 : 1) : FAV;
    const a = over ? clamp((over[1] - BY) * 1.5 * push, -MAX, MAX) : 0;
    for (const s of swings) {
      s.a.t = over ? (s.k === near ? a : -a * 0.75) : REST[s.k];
      for (const e of [s.seat, s.legs, s.body, s.head, s.near, s.far]) e.classList.toggle("hi", s.k === near);
    }
    slip.t = over ? lerp(0.16, 0.9, Math.abs(a) / MAX) : 0.16;
    read.textContent = over ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -40 || y < -40 || x > W + 14 || y > D + 14 ? null : [x, y]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { push = v; aim(); }, destroy: bag.dispose };
}
/** Four corners as a ring of samples, for the roof's eaves. */
function rrect4(c) { return c.map(([u, v]) => ({ u, v, nu: 0, nv: 0 })); }

hairline({
  name: "playgroundset",
  means: "A playground with a slide tower, a sandpit and a pair of swings: the pointer pushes the swing nearest it, the other swings back.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[290, 130], [215, 255], [245, 200], null],
  mount,
});
