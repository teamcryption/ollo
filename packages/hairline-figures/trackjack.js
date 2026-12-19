/**
 * Track jack: a tall jack standing beside a rail, its toe under the rail's
 * foot and a ratchet lever on its side. The pointer's place across the figure
 * is how far the jack has been pumped: the lever rocks up and down as the toe
 * climbs, lifting the rail with it. At rest the rail sits a little raised and
 * the lever is bright. The slider is how quickly the jack follows.
 *
 * The pattern: one continuous value on a spring; the hit is a static band.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], LIFT = 12, REST = 0.3, LL = 44, PV = [22, 7, 40];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A bar centred on c along unit d; its section in (u, d×u); the crease on the end that faces us. */
function bar(P, c, d, u, len, sec, inner) {
  const v = cross(d, u);
  const at = (ring, s) => ring.map((q) => P(...[0, 1, 2].map((j) => c[j] + d[j] * s + u[j] * q.u + v[j] * q.v)));
  const e = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] >= 0 ? len / 2 : -len / 2;
  return { sil: poly(hull(at(sec, -len / 2).concat(at(sec, len / 2)))), crease: inner ? poly(at(inner, e)) : "" };
}
/** The rail along y from y0 to y1, raised by z: foot, web, head, painted bottom up. */
function rail(P, front, g, y0, y1) {
  const parts = [[-9, 9, 0, 3, 1.2, 0.6], [-2, 2, 3, 14, 0.8, 0.5], [-4.5, 4.5, 14, 19, 1.5, 0.8]].map(([a, b, z0, z1, r, i]) => {
    const [o, n] = rings(a, y0, b, y1, r, i);
    return { s: solid(g), o, n, z0, z1 };
  });
  return { head: parts[2].s, set: (z) => parts.forEach((q) => put(q.s, prism(P, front, q.o, q.n, q.z0 + z, q.z1 + z))) };
}
const ang = (t) => rad(20 + 35 * (0.5 - 0.5 * Math.cos(t * LIFT * 0.9)));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const pts = [[-9, -45, 0], [9, 45, 0], [9, -45, 0], [-9, 45, 0], [-9, -45, 23 + LIFT], [9, 45, 23 + LIFT], [28, 0, 46], [16, -7, 46]];
  for (const a of [20, 55]) pts.push([22, PV[1] + LL * Math.cos(rad(a)), PV[2] + LL * Math.sin(rad(a))]);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const toe = solid(g), [tr, ti] = rings(4, -5, 18, 5, 1.5, 1);
  const r = rail(P, front, g, -45, 45);
  const [br, bi] = rings(16, -7, 28, 7, 3, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 46));
  const lever = solid(g);
  const restEl = lever.sil, actEl = r.head.sil;
  const label = (t) => Math.round(t * LIFT) + " mm";
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  function draw(t) {
    const z = t * LIFT, a = ang(t), d = [0, Math.cos(a), Math.sin(a)];
    put(toe, prism(P, front, tr, ti, z, z + 4));
    r.set(z + 4);
    put(lever, bar(P, PV.map((p, j) => p + d[j] * LL / 2), d, [1, 0, 0], LL, circ(1.9, 16), null));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (sp.x !== last) { last = sp.x; draw(sp.x); } return m; });
  bag.add(B.unregister);
  const sc = pts.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  function aim(p) {
    on = !!p && p[0] > x0 - 16 && p[0] < x1 + 16 && p[1] > y0 - 16 && p[1] < y1 + 16;
    sp.t = on ? clamp((p[0] - x0 - 20) / (x1 - x0 - 40), 0, 1) : REST;
    restEl.classList.toggle("hi", !on);
    actEl.classList.toggle("hi", on);
    read.textContent = on ? label(sp.t) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "trackjack",
  means: "A track jack beside a rail: across the figure its ratchet lever pumps and the toe lifts the rail, in millimetres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[118, 201], [200, 147], [282, 144], null],
  mount,
});
