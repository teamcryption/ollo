/**
 * Casino floor: a room with a great roulette table, a half-moon card table and
 * a row of slot machines. The wheel turns to bring its bright pocket, with the
 * ball in it, round to face the pointer; its turret and frets turn with it. At
 * rest the pocket waits at the near left. The slider is how far it follows.
 *
 * The pattern: a continuous aim on one angle; the hit is on the wheel's fixed
 * plane, by bearing from its middle.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt,
  rrect, seg, spring, stepS, unproj, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, box, cyl };
}

/** The springs of one moving thing; goal(p) gives their targets, or the rest with no pointer. */
function drive({ stage, svg, read, value, rest, goal, draw, say }) {
  const bag = disposer();
  let reach = value, last = null, was = "";
  const sp = rest.map((v) => spring(v));
  const paint = () => { const v = sp.map((s) => s.x), k = v.join(); if (k !== was) { was = k; draw(v); } };
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of sp) if (stepS(s, dt)) m = true;
    paint();
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const t = p ? goal(p, reach, sp.map((s) => s.t)) : rest;
    t.forEach((v, i) => { sp[i].t = v; });
    read.textContent = p ? say(t) : "rest";
    B.wake();
  }
  paint();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const CX = 69, CY = 65, TOP = 21, N = 16, REST = 1.95;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const { C, P, front, g, X, line, rect, oval, box, cyl } = kit(svg, 1.76, 112, 108, 64);

  const knob = (p, o, r) => line(p, poly(circ(r, 16).map((q) => [o[0] + q.u, o[1] + q.v])), "");

  // the card table: a half-moon against the wall, with cards and chip stacks
  for (const x of [26, 43, 60, 77, 94]) line(g, poly(rrect(x, 22, x + 12, 54, 6, 8).map((q) => P(q.u, 0, q.v))));
  const half = (r) => { const a = Array.from({ length: 33 }, (_, i) => (Math.PI * i) / 32); return [...a.map((t) => ({ u: 82 + r * Math.cos(t), v: 5 + r * Math.sin(t), nu: Math.cos(t), nv: Math.sin(t) })), { u: 82 - r, v: 4, nu: 0, nv: -1 }, { u: 82 + r, v: 4, nu: 0, nv: -1 }]; };
  cyl(g, 82, 12, 6, 0, 16, 0);
  put(solid(g), prism(P, front, half(24), half(21.8), 16, 20));
  for (let k = 0; k < 4; k++) {
    const t = 0.5 + k * 0.71, x = 82 + 15.6 * Math.cos(t), y = 5 + 15.6 * Math.sin(t);
    line(g, poly(rrect(-2.6, -3.8, 2.6, 3.8, 0.6, 3).map((q) => P(x + q.u * Math.sin(t) + q.v * Math.cos(t), y - q.u * Math.cos(t) + q.v * Math.sin(t), 20))), "");
  }
  [[72, 4], [78.5, 7], [85, 5], [91.5, 8]].forEach(([x, h]) => cyl(g, x, 9, 2.6, 20, 20 + h, 0.8));

  // the slot row: each a base, a leaning hood, a window of three reels, a lever
  [8, 32, 56, 80].forEach((y) => {
    box(g, 2, y, 22, y + 18, 0, 19, 1.6);
    box(g, 2, y, 17, y + 18, 19, 42, 2, 1);
    cyl(g, 9.5, y + 9, 5, 42, 45, 1.2);
    line(g, rect(X(17), y + 2, 24, y + 16, 36, 1), "");
    line(g, seg(P(17, y + 6.7, 24), P(17, y + 6.7, 36)) + seg(P(17, y + 11.3, 24), P(17, y + 11.3, 36)));
    for (const v of [4.4, 9, 13.6]) line(g, oval(X(17), y + v, 30, 1.3));
    line(g, rect(X(22), y + 4, 4, y + 14, 10, 1));
    line(g, seg(P(12, y + 19.5, 23), P(12, y + 19.5, 34)), "nf sil");
    knob(g, P(12, y + 19.5, 35.5), 3.2);
  });

  // the roulette table: a turned foot, the bowl, its sloping track and the rotor
  cyl(g, CX, CY, 19, 0, 3, 1.4);
  cyl(g, CX, CY, 11, 3, 13, 0);
  const at = (r, n = 72) => circ(r, n).map((q) => ({ ...q, u: q.u + CX, v: q.v + CY }));
  put(solid(g), { sil: poly(hull(ringAt(P, at(26), 11).concat(ringAt(P, at(36), 17), ringAt(P, at(36), TOP)))), crease: "" });
  line(g, poly(ringAt(P, at(33.6), TOP)), "");
  line(g, poly(ringAt(P, at(28), TOP - 2)), "nf");
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4;
    line(g, seg(P(CX + 29.6 * Math.cos(a), CY + 29.6 * Math.sin(a), TOP - 1), P(CX + 32 * Math.cos(a), CY + 32 * Math.sin(a), TOP - 1)), "nf");
  }
  const frets = line(g, "", "nf"), inner = line(g, poly(ringAt(P, at(14.5), TOP - 1)), "nf");
  const cells = line(g, "", "nf lo"), pocket = line(g, "", "nf hi"), ball = mk("circle", { r: 3.2, class: "dot" }, g);
  const cone = solid(g), hub = mk("g", {}, g);
  put(cone, { sil: poly(hull(ringAt(P, at(9, 40), TOP - 0.5).concat(ringAt(P, at(3), TOP + 6)))), crease: "" });

  function draw([a]) {
    const q = (t, r, z = TOP - 2) => P(CX + r * Math.cos(t), CY + r * Math.sin(t), z), w = Math.PI / N;
    let f = "", c = "";
    for (let k = 0; k < N; k++) {
      const t = a + (2 * k + 1) * w;
      f += seg(q(t, 14.5), q(t, 28));
      if (k % 2) for (const s of [-0.4, 0.4]) c += seg(q(a + (2 * k + s) * w, 16), q(a + (2 * k + s) * w, 26));
    }
    frets.setAttribute("d", f);
    cells.setAttribute("d", c);
    const arc = [-1, -0.5, 0, 0.5, 1];
    pocket.setAttribute("d", poly([...arc.map((s) => q(a + s * w, 28)), ...arc.map((s) => q(a - s * w, 14.5))]));
    place(ball, q(a, 21.5, TOP - 0.5));
    // the turret's four arms, far ones first, and its finial
    hub.replaceChildren();
    const arms = [0, 1, 2, 3].map((k) => a + Math.PI / 4 + (k * Math.PI) / 2).sort((m, n) => Math.cos(m) + Math.sin(m) - Math.cos(n) - Math.sin(n));
    arms.forEach((t, k) => {
      if (k === 2) cyl(hub, CX, CY, 2.6, TOP + 5, TOP + 16, 0.8);
      line(hub, seg(q(t, 2, TOP + 10), q(t, 12.4, TOP + 10)), "nf sil");
      knob(hub, q(t, 14, TOP + 10), 3.6);
    });
  }

  // a velvet rope on four posts round the near side
  const posts = [[62, 105], [87, 103], [104, 88], [109, 62]];
  for (const [x, y] of posts) {
    cyl(g, x, y, 3, 0, 1.2, 0);
    cyl(g, x, y, 0.8, 1.2, 14, 0);
    knob(g, P(x, y, 15), 2.6);
  }
  const rope = (z) => posts.slice(1).map((q, i) => { const o = posts[i]; return open(Array.from({ length: 9 }, (_, j) => { const t = 0.05 + (j / 8) * 0.9; return P(lerp(o[0], q[0], t), lerp(o[1], q[1], t), z - 16 * t * (1 - t)); })); }).join("");
  line(g, rope(13.5) + rope(12), "nf");

  const deg = (a) => ((Math.round((a * 180) / Math.PI) % 360) + 360) % 360;
  return drive({
    stage, svg, read, value, rest: [REST], draw, say: ([a]) => deg(a) + "°",
    goal: (p, k, [t]) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), d = Math.hypot(x - CX, y - CY);
      return d < 3 ? [t] : [REST + wrap(Math.atan2(y - CY, x - CX) - REST) * k];
    },
  });
}

hairline({
  name: "casinofloor",
  means: "A casino floor: the roulette wheel turns until the bright pocket with the ball in it faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[239, 177], [159, 217], [243, 217], null],
  mount,
});
