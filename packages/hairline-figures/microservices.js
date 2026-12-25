/**
 * Microservices: a hexagonal platform with a gateway in the middle and six
 * small services round it, databases, servers and caches, each linked to the
 * gateway and to its neighbours. The pointer picks a service: it rides up out
 * of its socket on its own lift to be swapped, and the ones it is linked to
 * stir after it, by distance. At rest one database stands proud, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many (riffle) on a ring; each service is tested on the
 * plane of its own resting top.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, ringAt, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 68, DIST = 42, HB = 15.5, UP = 34;
/** A rounded hexagon as a ring of samples with outward normals. */
function hex(cx, cy, rad, r) {
  const v = Array.from({ length: 6 }, (_, i) => { const a = ((i * 60 + 15) * Math.PI) / 180; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; });
  const p = fillet(v, v.map(() => r), 5), n = p.length;
  return p.map(([u, w], i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return { u, v: w, nu: ty / l, nv: -tx / l }; });
}
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const H = (r, h) => ({ o: hex(0, 0, r, r * 0.22), i: hex(0, 0, r - 1.2, r * 0.2), h });
const O = (r, h) => ({ o: circ(r, 40), i: circ(r - 1.2, 40), h });
const Q = (r, h) => ({ o: rrect(-r, -r, r, r, 2.4, 4), i: rrect(-r + 1.1, -r + 1.1, r - 1.1, r - 1.1, 1.6, 4), h });
// the stacks: gateway, then the six services round it
const KIND = [
  [H(HB, 14), H(9.5, 7)], [O(11.5, 7), O(11.5, 7), O(11.5, 7)], [H(13.5, 11), O(5, 4)], [Q(10.5, 8), Q(10.5, 8), Q(10.5, 8)],
  [O(12, 9), O(7, 4)], [H(13.5, 6), H(13.5, 6)], [Q(11, 11), Q(6, 5)],
];
const REST = [4, 7, 0, 3, 5, 2, 0], FAV = 1, NAME = ["gateway", "data", "auth", "server", "cache", "queue", "api"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.08);
  fit(C, [[-48, 48, 0], [48, -48, 0], [48, 48, -7], [-20, -20, 66]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, hex(0, 0, R, 12), hex(0, 0, R - 2, 11), -7, 0));

  const pos = [[0, 0]];
  for (let k = 0; k < 6; k++) { const a = ((k * 60 + 15) * Math.PI) / 180; pos.push([DIST * Math.cos(a), DIST * Math.sin(a)]); }
  // the links: low ribs on the platform, hub to service and service to service
  const rib = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 1.6, ny = ((b[0] - a[0]) / l) * 1.6;
    const c = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
    mk("path", { class: "", d: poly(hull(c.flatMap(([x, y]) => [P(x, y, 0), P(x, y, 1.8)]))) }, g);
  };
  for (let k = 1; k < 7; k++) { rib(pos[k], pos[(k % 6) + 1]); rib(pos[0], pos[k]); }

  const parts = pos.map(([x, y], k) => ({ k, x, y, z: tween(REST[k]), last: NaN })).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const s of parts) {
    const pad = solid(g), [x, y] = [s.x, s.y];
    put(pad, prism(P, front, hex(x, y, HB + 2, 4), hex(x, y, HB + 0.6, 4), 0, 2));
    s.g = mk("g", {}, g);
    s.lift = mk("path", {}, s.g);
    s.els = KIND[s.k].map((t) => ({ o: at(t.o, x, y), i: at(t.i, x, y), h: t.h, el: solid(s.g) }));
    s.stem = at(circ(8.5, 32), x, y);
    s.top = 2 + REST[s.k] + KIND[s.k].reduce((q, t) => q + t.h, 0);
  }
  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    let z = 2 + lift;
    s.lift.setAttribute("d", poly(hull(ringAt(P, s.stem, 2).concat(ringAt(P, s.stem, z)))));
    for (const e of s.els) { put(e.el, prism(P, front, e.o, e.i, z, z + e.h)); z += e.h; }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const s of parts) { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 22;
    for (const s of parts) for (const f of [0.5, 1]) { const [x, y] = unproj(C, sx, sy, s.top * f), d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = s.k; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of parts) {
      const d = from < 0 ? 0 : Math.hypot(s.x - pos[from][0], s.y - pos[from][1]) / DIST;
      tset(s.z, a < 0 ? REST[s.k] : s.k === a ? UP : d < 1.2 ? 9 : 0, now, d * stag);
      for (const e of s.els) e.el.sil.classList.toggle("hi", s.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : NAME[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "microservices",
  means: "Small services linked round a gateway: the one under the pointer rises from its socket to be swapped, its neighbours stir.",
  rules: [1, 2, 5, 9],
  range: [0, 60, 120],
  tour: [[243, 205], [159, 128], [200, 160], null],
  mount,
});
