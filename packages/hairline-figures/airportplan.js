/**
 * Airport terminal plan: a Y-shaped pier terminal from above, a control tower
 * at its heart and six parked planes nosed in round it. The plane under the
 * pointer rolls in to its gate and the jet bridge swings across to its door; the
 * planes round it start in by distance. At rest the planes hold back on their
 * stands with the bridges swung clear, one already at its gate,
 * bright. The slider is the reach, in world units.
 *
 * The pattern: a continuous field (terrain) over six stands; the hit is on the
 * apron's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rad, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ARM = 71, HW = 9, ZT = 11, ROLL = 12, ARMS = [165, -75, 45], R = 92, AT = 54, DOCK = 26;
const REST = [0, 0, 0, 0, 0, 1], FAV = 5, OPEN = [84, 96, 78, 90, 100, 88];
/** The apron: a triangle with great round corners, one behind each pair of planes. */
const APRON = [105, 225, 345].flatMap((a) => Array.from({ length: 25 }, (_, i) => {
  const b = ((a - 60 + i * 5) * Math.PI) / 180, c = (a * Math.PI) / 180;
  return [30 * Math.cos(c) + 65 * Math.cos(b), 30 * Math.sin(c) + 65 * Math.sin(b)];
}));
const falloff = (u) => (u >= 1 ? 0 : 0.6 * (1 - u) ** 1.3);
const disc = (r, n = 40) => circ(r, n);
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [...APRON.map((q) => [...q, -5]), [0, 0, 49], [-76, -76, 14]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const lines = (d, o = g, cls = "nf lo") => mk("path", { class: cls, d }, o);
  const drum = (r, z0, z1) => { const s = solid(g); put(s, prism(P, front, disc(r), disc(r - 1), z0, z1)); return s; };

  // the apron
  put(solid(g), extrude(P, APRON, -5, 0));

  // six stands, two to an arm, one each side: n points from the pier to the plane's tail
  const stands = [];
  ARMS.forEach((a, i) => [1, -1].forEach((side) => {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), n = [-s * side, c * side];
    stands.push({ k: stands.length, d: [c, s], n, x: c * AT + n[0] * (HW + 3), y: s * AT + n[1] * (HW + 3) });
  }));
  // each stand's lead-in line on the apron
  lines(stands.map((s) => seg(P(s.x, s.y, 0), P(s.x + s.n[0] * 32, s.y + s.n[1] * 32, 0))).join(""), g, "nf dash");

  // a plane in its own axes: t back from the nose, w across; drawn once, rolled by a transform
  function plane(s, o) {
    const at = (t, w, z) => P(s.x + s.n[0] * t + s.d[0] * w, s.y + s.n[1] * t + s.d[1] * w, z);
    const plate = (pts, z, h) => { const q = fillet(pts, pts.map(() => 1), 3); mk("path", { class: "sil", d: poly(hull(q.flatMap(([t, w]) => [at(t, w, z), at(t, w, z + h)]))) }, o); };
    const wing = (m) => {
      plate([[13, m * 1.5], [23, m * 19], [26, m * 19], [22, m * 1.5]], 4, 0.8);
      plate([[12.5, m * 7], [19, m * 7], [19, m * 9.6], [12.5, m * 9.6]], 2, 2.6);
    };
    const tail = (m) => plate([[34, m * 0.8], [38, m * 7.5], [40, m * 7.5], [39, m * 0.8]], 7, 0.6);
    const near = s.d[0] + s.d[1] > 0 ? 1 : -1;
    const body = () => {
      const ring = [[0, 0.7, 5], [1.2, 1.9, 5], [4, 2.9, 5], [8, 3.1, 5], [28, 3.1, 5.2], [35, 2, 6.4], [41, 0.6, 7.6]], pts = [];
      for (const [t, r, z] of ring) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(at(t, r * Math.cos(a), z + r * Math.sin(a))); }
      s.body = mk("path", { class: "sil", d: poly(hull(pts)) }, o);
      // the row of windows on the side that shows, and the flight deck's
      let w = "";
      for (let t = 7; t < 30; t += 2.6) w += seg(at(t, near * 2.7, 6.4), at(t + 1, near * 2.7, 6.4));
      lines(w + open([at(2.6, -1.9, 6.4), at(1.9, 0, 7), at(2.6, 1.9, 6.4)]), o);
    };
    const fin = () => mk("path", { class: "sil", d: poly(fillet([at(32.5, 0, 8), at(38, 0, 17), at(41.5, 0, 17), at(40.5, 0, 8)], [0.5, 2, 2, 0.5], 3)) }, o);
    wing(-near); tail(-near); body(); fin(); wing(near); tail(near);
  }

  function terminal() {
    // the Y in one solid: three arms with round ends, the corners between them filleted
    const pts = [], rs = [];
    for (const a of [-75, 45, 165]) {
      const c = Math.cos(rad(a)), s = Math.sin(rad(a));
      for (const [t, w, r] of [[ARM, -HW, 6], [ARM, HW, 6]]) { pts.push([c * t - s * w, s * t + c * w]); rs.push(r); }
      const m = rad(a + 60), k = HW / Math.sin(rad(60));
      pts.push([Math.cos(m) * k, Math.sin(m) * k]); rs.push(14);
    }
    const s = solid(g), y = fillet(pts, rs, 6);
    put(s, extrude(P, y, 0, ZT));
    // a rooflight down each arm
    let d = "";
    for (const a of ARMS) {
      const c = Math.cos(rad(a)), v = Math.sin(rad(a)), at = (t, w) => P(c * t - v * w, v * t + c * w, ZT);
      d += poly(rrect(22, -3, ARM - 6, 3, 3, 6).map((q) => at(q.u, q.v)));
      for (let t = 29; t < ARM - 8; t += 7) d += seg(at(t, -3), at(t, 3));
    }
    lines(d, s.g);
    // the control tower: a base, a slim shaft, a cab wider at the top, its glass and its mast
    drum(13, ZT, ZT + 3); drum(4, ZT + 3, 31);
    const flare = (r0, r1, z0, z1) => mk("path", { class: "sil", d: poly(hull(circ(r0, 32).map((q) => P(q.u, q.v, z0)).concat(circ(r1, 32).map((q) => P(q.u, q.v, z1))))) }, g);
    flare(5, 9, 30, 38);
    lines(circ(1, 16).filter((q) => q.u + q.v > -0.2).map((q) => seg(P(q.u * 5.4, q.v * 5.4, 31), P(q.u * 8.6, q.v * 8.6, 37.2))).join(""));
    drum(10, 38, 40);
    lines(seg(P(0, 0, 40), P(0, 0, 49)), g, "nf sil");
  }

  // far stands, the terminal, near stands; within each, by depth
  const order = [...stands].sort((p, q) => p.x + p.y + (p.n[0] + p.n[1]) * 20 - q.x - q.y - (q.n[0] + q.n[1]) * 20);
  const make = (s) => {
    s.bridge = solid(g); s.el = mk("g", {}, g); s.cab = solid(g);
    if (s.n[0] + s.n[1] < 0) s.el.before(s.cab.g);
    plane(s, s.el);
    s.sp = spring(REST[s.k], { eps: 0.002 }); s.drawn = NaN;
  };
  const behind = (s) => s.n[0] + s.n[1] < -0.2;
  order.filter(behind).forEach(make);
  terminal();
  order.filter((s) => !behind(s)).forEach(make);

  const O = P(0, 0, 0);
  function draw(s) {
    const e = clamp(s.sp.x, 0, 1.05);
    if (e === s.drawn) return;
    s.drawn = e;
    const q = P(s.n[0] * (1 - e) * ROLL, s.n[1] * (1 - e) * ROLL, 0);
    s.el.setAttribute("transform", `translate(${r2(q[0] - O[0])} ${r2(q[1] - O[1])})`);
    // the bridge turns about its post on the pier's edge, beside the stand, and draws out as it swings
    const px = s.x - s.d[0] * 17 - s.n[0] * 2, py = s.y - s.d[1] * 17 - s.n[1] * 2;
    const a = rad(OPEN[s.k] + e * (DOCK - OPEN[s.k])), L = 13 + e * 3.2, t = [s.d[0] * Math.cos(a) + s.n[0] * Math.sin(a), s.d[1] * Math.cos(a) + s.n[1] * Math.sin(a)], m = [-t[1], t[0]];
    const box = (u0, u1, w) => [[u0, -w], [u1, -w], [u1, w], [u0, w]].map(([u, v]) => [px + t[0] * u + m[0] * v, py + t[1] * u + m[1] * v]);
    put(s.bridge, extrude(P, round(box(-2, L - 2, 1.9), 0.6), 4, 8.4));
    put(s.cab, extrude(P, round(box(L - 4, L, 2.8), 1), 3, 9.4));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of stands) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  const far = (s) => Math.hypot(over[0] - s.x - s.n[0] * 22, over[1] - s.y - s.n[1] * 22);
  function retarget() {
    const near = over && stands.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const s of stands) {
      s.sp.t = !over ? REST[s.k] : s === near ? 1 : falloff(far(s) / reach);
      const on = over ? s === near : s.k === FAV;
      for (const el of [s.body, s.bridge.sil, s.cab.sil]) el.classList.toggle("hi", on);
    }
    read.textContent = near ? OPEN[near.k] - DOCK + "\u00b0" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 3); over = Math.hypot(...q) < R + 8 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "airportplan",
  means: "A Y-shaped airport pier from above: the plane under the pointer rolls to its gate and the jet bridge swings to it.",
  rules: [1, 3, 5, 6],
  range: [50, 90, 130],
  tour: [[101, 234], [338, 191], [142, 112], null],
  mount,
});
