/**
 * Rail drill: a drill on a carriage beside a rail, its bit level with the
 * web, a feed handle standing on its back. The pointer's place across the
 * figure is the feed: the drill slides along the carriage and the bit goes
 * into the rail's web. At rest the bit stands just off the web and the feed
 * handle is bright. The slider is how quickly the drill follows.
 *
 * The pattern: one continuous value on a spring; the hit is a static band.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], FEED = 12, REST = 0.25, ZA = 10;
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
  const pts = [[-9, -40, 0], [9, 40, 0], [9, -40, 0], [-9, 40, 0], [-4.5, -40, 19], [60, 12, 0], [60, -12, 0], [52, 0, 31], [40, 0, 31]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  rail(P, front, g, -40, 40).set(0);
  const [cr, ci] = rings(12, -12, 60, 12, 3, 1.5);
  put(solid(g), prism(P, front, cr, ci, 0, 3));
  const bit = solid(g), chuck = solid(g), body = solid(g), handle = solid(g);
  const restEl = handle.sil, actEl = bit.sil;
  const label = (t) => Math.round(t * FEED) + " mm";
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  function draw(t) {
    const xf = 26 - FEED * t, b0 = Math.max(2, xf - 20), b1 = xf - 6;
    put(bit, bar(P, [(b0 + b1) / 2, 0, ZA], [1, 0, 0], [0, 1, 0], b1 - b0, circ(1.4, 12), null));
    put(chuck, bar(P, [xf - 3, 0, ZA], [1, 0, 0], [0, 1, 0], 6, circ(4.5, 28), null));
    put(body, bar(P, [xf + 13, 0, ZA], [1, 0, 0], [0, 1, 0], 26, rrect(-8, -7, 8, 7, 3, 4), rrect(-6.5, -5.5, 6.5, 5.5, 2, 4)));
    put(handle, bar(P, [xf + 18, 0, ZA + 7 + 7], [0, 0, 1], [1, 0, 0], 14, circ(1.8, 16), null));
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
  name: "raildrill",
  means: "A rail drill on its carriage: across the figure the drill feeds along and its bit goes into the rail's web.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[94, 204], [238, 169], [275, 250], null],
  mount,
});
