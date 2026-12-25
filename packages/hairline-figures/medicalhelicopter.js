/**
 * Air ambulance: a helicopter standing on its round pad, a rounded cabin with
 * cockpit glazing and a sliding side door open, a tail boom with its fin and
 * tail rotor, skids, and a two-blade rotor overhead. Beside the door stands a
 * trolley with a stretcher on it. The pointer is how far the stretcher has
 * slid in: it follows along its track, the part inside hidden by the cabin.
 * At rest it waits mostly outside, bright. The slider turns the rotor.
 *
 * The pattern: a continuous position (a spring); the hit is the stretcher's
 * own resting track, read along the screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.5, SEC = [[-24, 4, 5, 24], [-18, 9, 10, 21], [-8, 11, 12, 20], [8, 11, 12, 20], [18, 10, 11, 19], [26, 7, 8, 17], [31, 3, 4, 16]];
const SX = -5, L = 34, ZB = 11, OUT = 16, IN = -16, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rot = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-80, 4, 0], [44, 4, 0], [-18, 66, 0], [-18, -58, 0], [-70, 0, 44], [2, -46, 38], [2, 46, 38]], 200, 168);
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const drum = (to, x, y, R, z0, z1, n = 24) => put(solid(to), prism(P, front, at(circ(R, n), x, y), R > 6 ? at(circ(R - 2, n), x, y) : null, z0, z1));
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const ell = (secs) => secs.flatMap(([x, hw, hh, zc]) => Array.from({ length: 24 }, (_, i) => P(x, hw * Math.cos(i * Math.PI / 12), zc + hh * Math.sin(i * Math.PI / 12))));
  const sec = (x) => { let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < x) i++; const [a, b] = [SEC[i], SEC[i + 1]], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((j) => lerp(a[j], b[j], t)); };
  const surf = ([x, z]) => { const [hw, hh, zc] = sec(x); return P(x, hw * Math.sqrt(Math.max(0, 1 - ((z - zc) / hh) ** 2)), z); };
  const g = mk("g", {}, svg);
  // the pad, with its marking ring
  drum(g, -18, 4, 62, 0, 3, 64);
  mk("path", { class: "nf lo", d: poly(circ(48, 64).map((q) => P(-18 + q.u, 4 + q.v, 3))) }, g);
  const skid = (y) => {
    mk("path", { class: "sil", d: bar([[-18, y, 4.5], [22, y, 4.5]], 1.2) + bar([[22, y, 4.5], [27, y, 7]], 1.2) }, g);
    for (const x of [-10, 14]) mk("path", { class: "sil", d: bar([[x, y, 4.5], [x, y * 0.7, 9]], 1) }, g);
  };
  skid(-11);
  // the tail: stabiliser, boom, fin and tail rotor
  mk("path", { class: "sil", d: bar([[-54, -9, 26], [-54, 9, 26]], 1) }, g);
  mk("path", { class: "sil", d: poly(hull(ell([[-22, 4, 4.5, 24], [-64, 1.6, 1.8, 27]]))) }, g);
  mk("path", { class: "sil", d: poly(fillet([[-60, 26], [-66, 43], [-71, 43], [-69, 25]], [2, 2, 2, 2], 3).map(([x, z]) => P(x, 0, z))) }, g);
  mk("path", { class: "nf lo", d: poly(circ(6.5, 32).map((q) => P(-67 + q.u, 2.5, 36 + q.v))) }, g);
  // the cabin: one rounded hull, a cowling on top, glazing and the open door
  mk("path", { class: "sil", d: poly(hull(ell(SEC))) }, g);
  mk("path", { class: "sil", d: poly(hull(ell([[-12, 5, 3.5, 30.5], [-6, 6, 4.5, 30.5], [8, 6, 4.5, 30.5], [13, 4, 3, 30]]))) }, g);
  const onSide = (pts, r) => poly(fillet(pts, pts.map(() => r), 3).map(surf));
  mk("path", { class: "nf", d: onSide([[12, 22], [13, 29], [22, 27], [29, 20], [24, 19]], 1.5) }, g);
  mk("path", { class: "nf lo", d: onSide([[-21, 20], [-21, 26], [-15, 27], [-15, 20]], 1.5) }, g);
  mk("path", { class: "nf", d: onSide([[-12, ZB], [-12, 27], [2, 27], [2, ZB]], 1.5) }, g);
  mk("path", { class: "nf lo", d: open([[-24, 28.5], [-12, 28.5]].map(surf)) }, g);
  // the mast and rotor
  drum(g, 2, 0, 2.2, 34, 38);
  const blades = mk("path", { class: "sil" }, g);
  skid(11);
  // the trolley by the door
  for (const [x, y] of [[-10, 22], [0, 22], [-10, 46], [0, 46]]) mk("path", { class: "sil", d: bar([[x, y, 3.8], [x, y, 9]], 0.9) }, g);
  box(g, -11, 18, 1, 50, 8.5, 10.5, 1);
  const str = solid(g), straps = mk("path", { class: "nf lo" }, g);
  str.sil.classList.add("hi");

  const YD = sec(SX)[0] * Math.sqrt(1 - ((ZB + 2 - sec(SX)[2]) / sec(SX)[1]) ** 2);
  const pos = spring(REST);
  let last = "", lastRot = NaN;
  function draw() {
    if (rot !== lastRot) {
      lastRot = rot;
      const t = rad(rot), c = Math.cos(t) * 40, s = Math.sin(t) * 40;
      blades.setAttribute("d", bar([[2 - c, -s, 38], [2 + c, s, 38]], 1.1) + bar([[2 + s, -c, 38], [2 - s, c, 38]], 1.1));
    }
    const key = pos.x.toFixed(4);
    if (key === last) return;
    last = key;
    const ys = lerp(OUT, IN, pos.x), y0 = Math.max(ys, YD), y1 = ys + L;
    const [r, i] = rings(SX - 5, y0, SX + 5, y1, 1.5, 1);
    put(str, prism(P, front, r, i, ZB, ZB + 3.5));
    const marks = [];
    for (const yy of [ys + 12, ys + 24]) if (yy > y0 + 1) marks.push(open([P(SX - 5, yy, ZB + 3.5), P(SX + 5, yy, ZB + 3.5), P(SX + 5, yy, ZB + 1)]));
    straps.setAttribute("d", marks.join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);
  const a = P(SX, OUT + L, ZB + 2), b = P(SX, YD, ZB + 2), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  let over = null;
  function retarget() {
    pos.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(clamp((YD - lerp(OUT, IN, over)) / L, 0, 1) * 190) + "cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = ((sx - a[0]) * dx + (sy - a[1]) * dy) / L2, ex = a[0] + dx * t, ey = a[1] + dy * t;
      over = t < -0.3 || t > 1.3 || Math.hypot(sx - ex, sy - ey) > 40 ? null : clamp(t, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { rot = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "medicalhelicopter",
  means: "An air ambulance on its pad: the stretcher slides in through the open side door as far as the pointer pushes it.",
  rules: [1, 3, 5, 8],
  range: [0, 30, 90],
  tour: [[152, 226], [180, 212], [205, 199], null],
  mount,
});
