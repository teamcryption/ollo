/**
 * Dental clinic room: a two-wall surgery with a long padded chair, a lamp on a
 * jointed arm over it, a cabinet run with a basin, an x-ray screen, a slatted
 * window and the dentist's stool. The pointer sets the recline: toward the
 * head of the chair the back goes down, the legs come up and the lamp follows
 * the headrest. At rest the chair is half back, the backrest bright. The
 * slider is how far back it may go.
 *
 * The pattern: a continuous angle (a spring); the hit is a fixed plane at the
 * seat's height.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 78;

/** The room's kit: boxes, drums, wall panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const shell = (to) => {
    box(to, -W - 4, -W - 4, W, W, -5, 0, 2);
    box(to, -W - 4, -W - 4, -W, W, 0, H, 0.8);
    box(to, -W, -W - 4, W, -W, 0, H, 0.8);
  };
  return { P, front, box, drum, onX, onY, line, bar, shell, at };
}
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

const S = 1.8, HIP = [-6, 24], KNEE = [18, 24], Y0 = -2, Y1 = 20, YM = 9, REST = 0.04;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const { P, front, box, drum, onX, onY, line, bar, shell, at } = kit(C, S);
  const g = mk("g", {}, svg);
  let far = value;
  shell(g);
  // a slatted window on the left wall
  box(g, -W, -34, -W + 2, 34, 64, 68, 0.8);
  onX(g, -W, -32, 34, 32, 64, 1);
  for (let z = 39; z < 63; z += 5) line(g, [[-W, -31, z], [-W, 31, z]]);
  // the cabinet run with its basin and tap, and the x-ray screen above
  box(g, -44, -W, 50, -40, 0, 25, 2);
  for (const x of [-25, -6, 13, 32]) line(g, [[x, -40, 2], [x, -40, 21]]);
  for (const x of [-34, -15, 22, 41]) line(g, [[x - 3, -40, 18], [x + 3, -40, 18]], "nf");
  mk("path", { d: poly(at(circ(8, 40), 36, -49).map((q) => P(q.u, q.v, 25))) }, g);
  mk("path", { class: "nf sil", d: open([[36, -56, 25], [36, -56, 34], [36, -54, 36], [36, -50, 36], [36, -49, 33]].map((q) => P(...q))) }, g);
  box(g, -6, -W, 20, -W + 3, 40, 62, 1);
  for (const [z, d] of [[51, 5], [50, -5]]) mk("path", { class: "nf", d: open(Array.from({ length: 13 }, (_, i) => P(-2 + i * 1.5, -W + 3, z + d - d * 0.5 * ((i - 6) / 6) ** 2))) }, g);
  for (let i = 1; i < 6; i++) line(g, [[-2 + i * 3, -W + 3, 46], [-2 + i * 3, -W + 3, 56]]);
  // the lamp's post and the rinsing bowl, on the far side of the chair
  box(g, -4, -26, 14, -14, 0, 20, 4);
  drum(g, 9, -20, 5, 20, 24);
  drum(g, -1, -20, 1.5, 20, 70);
  // the chair: foot, column, then the pads
  box(g, -18, 0, 22, 18, 0, 4, 6);
  const col = solid(g);
  const back = solid(g), head = solid(g), leg = solid(g), seat = solid(g), armF = mk("path", { class: "sil" }, g);
  // the dentist's stool
  drum(g, -32, 44, 9, 0, 2.5); drum(g, -32, 44, 1.6, 2.5, 15); drum(g, -32, 44, 9, 15, 19);
  // the instrument tray on its own stand, beside the chair's foot
  drum(g, 14, 48, 7, 0, 2.5); drum(g, 14, 48, 1.4, 2.5, 17);
  box(g, 2, 39, 26, 56, 17, 20, 3);
  for (const x of [8, 14, 20]) line(g, [[x, 42, 20], [x, 53, 20]], "nf");
  const arm1 = mk("path", { class: "sil" }, g), arm2 = mk("path", { class: "sil" }, g), lamp = mk("path", { class: "sil" }, g), glass = mk("path", {}, g);

  /** A padded slab between two points of the chair's side view, the chair's width across. */
  function pad(s, a, b, r, y0, y1) {
    const n = [-(b[1] - a[1]), b[0] - a[0]], k = r / Math.hypot(...n), up = n[1] < 0 ? -k : k;
    s.sil.setAttribute("d", bar([[a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]], r));
    s.cr.setAttribute("d", open([a, b].map((q) => P(q[0] + n[0] * up, y1, q[1] + n[1] * up))));
  }
  const t = spring(REST);
  let last = "", over = null;
  const COL = rrect(-2, 4, 14, 14, 4, 6);
  const angle = (v) => lerp(78, lerp(26, 0, (far - 0.5) / 1), v);
  function draw() {
    const key = t.x.toFixed(4) + far;
    if (key === last) return;
    last = key;
    const a = angle(t.x) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), up = t.x * 7, hip = [HIP[0], HIP[1] + up], knee = [KNEE[0], KNEE[1] + up], L = 33;
    const top = [hip[0] - 2 - L * c, hip[1] + 1 + L * s], k = (lerp(-66, 4, t.x)) * Math.PI / 180;
    const foot = [knee[0] + 4 + 25 * Math.cos(k), knee[1] + 25 * Math.sin(k)];
    pad(back, top, [hip[0] - 2, hip[1] + 1], 3.6, Y0 + 2, Y1 - 2);
    const h0 = [top[0] - 6 * c, top[1] + 6 * s], h1 = [h0[0] - 6 * c, h0[1] + 6 * s];
    pad(head, h1, h0, 3, YM - 5, YM + 5);
    pad(leg, [knee[0] + 3, knee[1]], foot, 3, Y0 + 3, Y1 - 3);
    put(col, prism(P, front, COL, null, 4, 22 + up));
    pad(seat, hip, knee, 4, Y0 + 1, Y1 - 1);
    armF.setAttribute("d", bar([[2, Y1 + 2, 34 + up], [2, Y1 + 2, 27 + up]], 1.2) + bar([[-6, Y1 + 2, 36 + up], [10, Y1 + 2, 36 + up]], 2));
    // the lamp, above the headrest and a little toward the feet
    const lx = h1[0] + lerp(26, 12, t.x), lz = 74, e = [(lx - 1) / 2 - 10, -2, 76];
    arm1.setAttribute("d", bar([[-1, -20, 70], e], 1.6));
    arm2.setAttribute("d", bar([e, [lx, YM, lz]], 1.4));
    const low = circ(9, 40).map((q) => P(lx + q.u, YM + q.v * 1.2, lz - 7)), cap = circ(5, 24).map((q) => P(lx + q.u, YM + q.v * 1.2, lz));
    lamp.setAttribute("d", poly(hull(low.concat(cap))));
    glass.setAttribute("d", poly(cap));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);
  back.sil.classList.add("hi");
  function retarget() {
    t.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(angle(over)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = clamp((26 - unproj(C, p[0], p[1], HIP[1])[0]) / 62, 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { far = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dentalroom",
  means: "A dental surgery: the chair lies back as the pointer nears its head, and the lamp follows the headrest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[130, 160], [250, 190], [180, 150], null],
  mount,
});
