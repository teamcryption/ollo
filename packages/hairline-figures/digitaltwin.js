/**
 * Digital twin: a solid factory on a slab and, on a thin plate held above it,
 * the same factory again as bare wire, every edge showing. The pointer raises
 * the twin clear of the original and its bays, tank and chimneys come apart,
 * the one under the pointer highest. At rest the twin hovers just above the
 * chimneys, one wire bay bright. The slider is how far it rises.
 *
 * The pattern: a lift with a falloff over the parts, picked by resting screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The builders: boxes, rounds, extrusions, marks on a face. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const shell = (pts, r = 1.2) => { const h = hull(pts); return poly(fillet(h, Array(h.length).fill(r), 3)); };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { P, front, line, boxD, box, cyl, shell, fy, fx, top };
}

const W = 112, D = 78, GAP = 49, K = 0.866;
const BAYS = [0, 1, 2].map((k) => 8 + k * 24);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, D, -5], [W, 0, -5], [W, D, -5], [0, 0, 92], [16, 14, 118]], 200, 166);
  const { P, line, box, cyl, shell, fy } = kit(C), g = mk("g", {}, svg);
  const tooth = (x) => [[x, 0], [x, 30], [x + 24, 18], [x + 24, 0]];

  // the real one: chimneys, saw-tooth bays, the tank, the gate
  box(g, 0, 0, W, D, -5, 0, 6, 1.6);
  for (const [x, z] of [[18, 43], [36, 37]]) { cyl(g, x, 14, 4.4, 0, z, 1); line(g, open(disc(x, 14, 4.4).slice(0, 13).map((q) => P(q.u, q.v, z - 5)))); }
  for (const x of BAYS) {
    line(g, shell(tooth(x).flatMap(([u, z]) => [P(u, 24, z), P(u, 64, z)]), 1.2), "sil");
    line(g, open([P(x + 0.8, 64, 28.6), P(x + 24, 64, 17.6), P(x + 24, 25, 17.6)]));
    line(g, poly([[5, 30], [18, 30], [18, 58], [5, 58]].map(([u, y]) => P(x + u, y, 30 - u / 2))), "");
    line(g, fy(64, x + 5, x === 32 ? 0.6 : 6, x + 19, 15), "");
    if (x === 32) line(g, seg(P(x + 5, 64, 5.4), P(x + 19, 64, 5.4)) + seg(P(x + 5, 64, 10.2), P(x + 19, 64, 10.2)));
  }
  cyl(g, 94, 46, 9.5, 0, 22, 1.2);
  line(g, open(disc(94, 46, 9.5).slice(0, 13).map((q) => P(q.u, q.v, 14))));

  // the twin: a thin plate, then the same parts as wire
  const drops = line(svg, "", "nf dash"), twin = mk("g", {}, svg);
  box(twin, 0, 0, W, D, 0, 1.6, 6, 1.6);
  for (const x of [28, 56, 84]) line(twin, seg(P(x, 3, 1.6), P(x, D - 3, 1.6)));
  line(twin, seg(P(3, 39, 1.6), P(W - 3, 39, 1.6)));
  const Z = 1.6, parts = [];
  const add = (x, y, z, far, near) => { const p = mk("g", {}, twin); line(p, far); parts.push({ g: p, el: line(p, near, "nf sil"), sx: P(x, y, z + GAP)[0], h: spring(0), last: NaN }); };
  const can = (x, y, r, h) => {
    const b = ringAt(P, disc(x, y, r), Z), t = ringAt(P, disc(x, y, r), Z + h), m = r * Math.SQRT1_2;
    add(x, y, h, poly(b) + poly(ringAt(P, disc(x, y, r), Z + h * 0.5)), poly(t) + seg(P(x + m, y - m, Z), P(x + m, y - m, Z + h)) + seg(P(x - m, y + m, Z), P(x - m, y + m, Z + h)));
  };
  can(18, 14, 4.4, 43);
  can(36, 14, 4.4, 37);
  for (const x of BAYS) {
    const f = (y) => tooth(x).map(([u, z]) => P(u + (u > x ? -1 : 1), y, z + Z)), a = f(24), b = f(64);
    add(x + 12, 44, 14, poly(a) + seg(a[0], b[0]), poly(b) + seg(a[1], b[1]) + seg(a[2], b[2]) + seg(a[3], b[3]) + seg(a[1], a[2]) + seg(a[2], a[3]));
  }
  can(94, 46, 9.5, 22);

  const lift = spring(0);
  let last = NaN;
  function draw() {
    if (lift.x !== last) {
      const z = GAP + (last = lift.x);
      twin.setAttribute("transform", `translate(0 ${(-z * C.S * K).toFixed(2)})`);
      drops.setAttribute("d", [[2, D - 3], [W - 3, 2]].map(([x, y]) => seg(P(x, y, 0), P(x, y, z))).join(""));
    }
    for (const p of parts) if (p.h.x !== p.last) p.g.setAttribute("transform", `translate(0 ${(-(p.last = p.h.x) * C.S * K).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { let m = stepS(lift, dt); for (const p of parts) if (stepS(p.h, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let k = 3;
    if (p) parts.forEach((q, i) => { if (Math.abs(p[0] - q.sx) < Math.abs(p[0] - parts[k].sx)) k = i; });
    lift.t = p ? reach : 0;
    parts.forEach((q, i) => {
      q.h.t = p ? reach * 0.8 * clamp(1 - Math.abs(q.sx - parts[k].sx) / 90, 0.1, 1) : 0;
      q.el.classList.toggle("hi", i === k);
    });
    read.textContent = p ? Math.round(GAP + lift.t + parts[k].h.t) + " cm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "digitaltwin",
  means: "A factory and its digital twin: the wire copy rises off the real one and the part under the pointer lifts out of it.",
  rules: [1, 3, 4, 8],
  range: [6, 16, 18],
  tour: [[182, 137], [225, 140], [188, 82], null],
  mount,
});
