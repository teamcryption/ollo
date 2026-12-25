/**
 * Science centre: a cutaway museum hall. Two giant gears mesh on one wall, a
 * plasma ball stands on its plinth, and a heavy pendulum hangs from a beam
 * over a ring of pegs. The bob swings to the pointer, the gears turn with it
 * and the plasma's arcs reach for it. At rest the bob hangs mid-swing,
 * bright. The slider is how far it may swing.
 *
 * The pattern: a continuous aim (a spring on each coordinate of the bob); the
 * hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 116, H = 80, CX = 64, CY = 64, TOP = 80, WIRE = 60, BR = 8.5, PIT = 34, S = 1.62;
const REST = [17, -13], GEARS = [[45, 47, 25, 16, 1, 0], [85.5, 31, 15.5, 10, -1.6, 0.1]], BALL = [21, 97, 41, 14];
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, H], [L, 0, -6], [0, L, -6], [L, L, -6], [0, L, H], [L, 0, H], [CX, CY, TOP + 6]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, b = 1.2) => { const s = solid(g); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const path = (cls, d = "") => mk("path", { class: cls, d }, g);

  box(0, 0, L, L, -6, 0, 4, 1.6);
  box(0, 0, L, 4, 0, H);
  box(0, 0, 4, L, 0, H);
  // a tall arched window with glazing bars on the far-left wall
  for (const y0 of [74]) {
    const pts = [P(4, y0, 24), P(4, y0 + 20, 24), P(4, y0 + 20, 56)];
    for (let k = 1; k < 10; k++) { const a = (k / 10) * Math.PI; pts.push(P(4, y0 + 10 + 10 * Math.cos(a), 56 + 10 * Math.sin(a))); }
    pts.push(P(4, y0, 56));
    path("", poly(pts));
    path("nf lo", seg(P(4, y0 + 10, 24), P(4, y0 + 10, 66)) + seg(P(4, y0, 44), P(4, y0 + 20, 44)));
  }
  const gears = GEARS.map((G) => ({ G, back: path("sil"), face: path("sil"), hub: path("nf lo") }));
  drum(CX, CY, PIT, 0, 4, 2);
  path("nf lo", poly(disc(CX, CY, PIT - 9).map((q) => P(q.u, q.v, 4))));
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; place(flatDot(g, C, 1.3, "dot off"), P(CX + (PIT - 5) * Math.cos(a), CY + (PIT - 5) * Math.sin(a), 4)); }

  // the plasma ball
  const [bx, by, bz, br] = BALL, ball = P(bx, by, bz), R = br * S;
  drum(bx, by, 12, 0, 4); drum(bx, by, 7.5, 4, 25); drum(bx, by, 9.5, 25, 29);
  const round = (c, r) => poly(Array.from({ length: 40 }, (_, k) => [c[0] + r * Math.cos(k * Math.PI / 20), c[1] + r * Math.sin(k * Math.PI / 20)]));
  path("sil", round(ball, R));
  const arcs = path("nf");
  path("", round(ball, R * 0.2));

  // the beam, then the wire and the bob
  const wire = path("nf");
  box(0, CY - 4, CX + 6, CY + 4, TOP, TOP + 6, 1.5, 1);
  const bob = path("sil hi"), shine = path("nf lo");

  const sx = spring(REST[0]), sy = spring(REST[1]);
  let last = "";
  function draw() {
    const x = sx.x, y = sy.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === last) return;
    last = key;
    const z = TOP - Math.sqrt(WIRE * WIRE - x * x - y * y), c = P(CX + x, CY + y, z), r = BR * S;
    wire.setAttribute("d", seg(P(CX, CY, TOP), [c[0], c[1] - r]));
    bob.setAttribute("d", round(c, r));
    shine.setAttribute("d", open(Array.from({ length: 13 }, (_, k) => [c[0] + r * Math.cos(Math.PI * k / 12), c[1] + r * 0.35 * Math.sin(Math.PI * k / 12)])));
    const turn = (x - y) * 0.035;
    for (const { G: [gx, gz, gr, n, dir, off], back, face, hub } of gears) {
      const ring = (yy) => {
        const pts = [], a0 = off + turn * dir, st = (Math.PI * 2) / n;
        for (let i = 0; i < n; i++) for (const [f, rr] of [[-0.3, gr - 2.4], [-0.17, gr + 2.4], [0.17, gr + 2.4], [0.3, gr - 2.4]]) pts.push(P(gx + rr * Math.cos(a0 + (i + f) * st), yy, gz + rr * Math.sin(a0 + (i + f) * st)));
        return poly(fillet(pts, pts.map(() => 0.8), 2));
      };
      const hole = (rr, ox = 0, oz = 0) => poly(circ(rr, 28).map((q) => P(gx + ox + q.u, 10, gz + oz + q.v)));
      back.setAttribute("d", ring(5)); face.setAttribute("d", ring(10));
      let d = hole(gr * 0.17);
      for (let i = 0; i < 5; i++) { const a = off + turn * dir + i * Math.PI * 0.4; d += hole(gr * 0.17, gr * 0.55 * Math.cos(a), gr * 0.55 * Math.sin(a)); }
      hub.setAttribute("d", d);
    }
    const aim = Math.atan2(c[1] - ball[1], c[0] - ball[0]);
    arcs.setAttribute("d", [-2.3, -0.75, 0, 0.75, 2.3].map((o, i) => {
      const a = aim + o, n = [-Math.sin(a), Math.cos(a)];
      return open([0.2, 0.42, 0.62, 0.8, 0.97].map((f, k) => { const w = (k % 2 ? 1 : -1) * (k && k < 4 ? 0.1 : 0) * (i % 2 ? 1 : -1); return [ball[0] + R * (f * Math.cos(a) + w * n[0]), ball[1] + R * (f * Math.sin(a) + w * n[1])]; }));
    }).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim() {
    if (over) {
      const d = Math.hypot(...over), k = Math.min(1, reach / (d || 1));
      sx.t = over[0] * k; sy.t = over[1] * k;
    } else [sx.t, sy.t] = REST;
    read.textContent = over ? Math.round(Math.asin(Math.hypot(sx.t, sy.t) / WIRE) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 14); over = [x - CX, y - CY]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { reach = v; if (over) aim(); }, destroy: bag.dispose };
}

hairline({
  name: "sciencecentre",
  means: "A science museum hall: the big pendulum swings to the pointer, the wall gears turn with it and the plasma arcs follow.",
  rules: [1, 3, 5, 8],
  range: [22, 32, 36],
  tour: [[150, 210], [250, 228], [150, 178], null],
  mount,
});
