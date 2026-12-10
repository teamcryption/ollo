/**
 * Rail saw: a cutting disc on a motor, with a carry handle, over a rail cut
 * across by a narrow kerf. The pointer's place across the figure is how far
 * the disc has come down: it lowers into the rail, the near half of the rail
 * standing in front of it, and the speed sags under load. At rest the disc
 * hangs above the rail and the handle is bright. The slider is how quickly
 * the saw follows.
 *
 * The pattern: one continuous value on a spring; the hit is a static band.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], R = 16, ZT = 44, ZB = 26, REST = 0.15;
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

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const pts = [[-9, -40, 0], [9, 40, 0], [9, -40, 0], [-9, 40, 0], [-R, 0, ZT + R], [R, 0, ZT + R], [-36, 8, ZT + 5], [-36, 8, ZB], [0, 14, ZB - 7]];
  fit(C, pts, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  rail(P, front, g, -40, -1.5).set(0);
  const disc = solid(g);
  rail(P, front, g, 1.5, 40).set(0);
  const handle = solid(g), motor = solid(g);
  const restEl = handle.sil, actEl = disc.sil;
  const label = (t) => Math.round((5200 - 1400 * t) / 100) * 100 + " rpm";
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  function draw(t) {
    const z = ZT + (ZB - ZT) * t;
    put(disc, bar(P, [0, 0, z], [0, 1, 0], [1, 0, 0], 2.2, circ(R, 56), circ(4.5, 20)));
    put(handle, bar(P, [-20, 8, z + 2.5], [1, 0, 0], [0, 1, 0], 30, rrect(-2.2, -2.2, 2.2, 2.2, 1, 4), null));
    put(motor, bar(P, [0, 8, z], [0, 1, 0], [1, 0, 0], 12, circ(6.5, 32), circ(5, 28)));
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
  name: "railsaw",
  means: "A rail saw over a rail: across the figure its cutting disc lowers into the rail and the speed sags under the cut.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[122, 121], [200, 118], [262, 163], null],
  mount,
});
