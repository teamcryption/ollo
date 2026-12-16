/**
 * Nuclear power station: two waisted cooling towers behind, a domed reactor
 * building in front and a long turbine hall beside it. The nearer the pointer
 * comes to the reactor, the wider its dome parts: two quarter shells swing down
 * either side and the core rises between them. At rest the dome is shut, and
 * bright. The slider is how wide the dome may open.
 *
 * The pattern: one opening answering the pointer's distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: rounded, opaque solids and panels, projected by one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, Math.min(r, m / 2), Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...v) => { const s = solid(to); put(s, boxD(...v)); return s; };
  const taper = (to, foot, top, inner, z0, z1) => { const s = solid(to); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  const cone = (to, x, y, R0, R1, z0, z1) => taper(to, at(circ(R0, 48), x, y), at(circ(R1, 48), x, y), at(circ(Math.max(R1 - 1.2, R1 * 0.6), 48), x, y), z0, z1);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  return { P, at, box, cone, onY, line, bar };
}

const S = 1.62, RX = -22, RY = 34, R = 24, RZ = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-76, 64, -5], [82, -58, -5], [82, 64, -5], [-76, -58, -5], [-44, -30, 80]], 200, 166);
  const { P, at, box, cone, onY, line, bar } = kit(C, S);
  const g = mk("g", {}, svg), soft = (pts, r) => poly(fillet(pts, pts.map(() => r)));
  box(g, -76, -58, 82, 64, -5, 0, 6);
  // a cooling tower: a waisted shell on a ring of raking legs
  const tower = (x, y) => {
    const H = 78, r = (z) => 15 * Math.sqrt(1 + ((z - 58) / 46) ** 2), cx = P(x, y, 0)[0], n = 24;
    const half = (z, q, f) => Array.from({ length: n + 1 }, (_, i) => { const a = f + Math.PI * i / n; return [cx + q * C.S * Math.cos(a), P(x, y, z)[1] + q * C.S * 0.5 * Math.sin(a)]; });
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 4 + Math.PI * i / 12, b = a + 0.13; mk("path", { class: "nf", d: seg(P(x + 25 * Math.cos(a), y + 25 * Math.sin(a), 0), P(x + r(7) * Math.cos(b), y + r(7) * Math.sin(b), 7)) }, g); }
    const zs = Array.from({ length: 25 }, (_, i) => 7 + (H - 7) * i / 24), side = (k) => zs.map((z) => [cx + k * r(z) * C.S, P(x, y, z)[1]]);
    mk("path", { class: "sil", d: poly([...half(7, r(7), 0), ...side(-1), ...half(H, r(H), Math.PI), ...side(1).reverse()]) }, g);
    mk("path", { d: poly([...half(H, r(H) - 1.6, 0), ...half(H, r(H) - 1.6, Math.PI)]) }, g);
    for (const z of [14, 70]) mk("path", { class: "nf lo", d: open(half(z, r(z) - 0.8, 0)) }, g);
  };
  tower(-44, -28); tower(16, -28);
  // the turbine hall: a long barrel roof, strip windows and a loading door
  const arch = (x, k = 1) => [[12, 0], [12, 22], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [32 + 20 * Math.cos(a), 22 + 10 * Math.sin(a)]; }), [52, 22], [52, 0]].map(([y, z]) => P(x, 32 + (y - 32) * k, z * k));
  mk("path", { class: "sil", d: soft(hull(arch(16).concat(arch(74))), 2.5) }, g);
  mk("path", { class: "nf lo", d: open(arch(73.9, 0.94)) }, g);
  for (const x of [22, 35, 48, 61]) onY(g, 52, x, 9, x + 9, 18, 0.8);
  mk("path", { d: poly(rrect(24, 0, 40, 15, 0.8, 6).map((q) => P(74, q.u, q.v))) }, g);
  for (const z of [5, 10]) line(g, [[74, 25, z], [74, 39, z]]);
  // steam lines from the reactor to the hall
  for (const y of [24, 34]) mk("path", { class: "sil", d: bar([[-2, y, 11], [16, y, 11]], 2.2) }, g);
  // the reactor building, with its buttresses
  cone(g, RX, RY, R + 3, R + 3, 0, 5);
  cone(g, RX, RY, R - 1, R - 1, 5, RZ);
  for (const a of [5, 45, 85]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); line(g, [[RX + (R - 1) * c, RY + (R - 1) * s, 6], [RX + (R - 1) * c, RY + (R - 1) * s, RZ - 2]], "nf"); }
  const leaves = [1, -1].map((k) => ({ k, out: mk("path", { class: "sil" }, g), cut: mk("path", {}, g), lip: mk("path", { class: "nf lo" }, g) }));
  const core = solid(g), rods = mk("path", { class: "nf" }, g), cap = mk("path", { class: "sil" }, g);

  // a point on a quarter shell: e along the hinge, f from upright to the side, the hinge running to the viewer
  const h = Math.SQRT1_2, on = (r, e, f) => { const n = r * Math.cos(e), a = r * Math.sin(e), b = n * Math.sin(f); return P(RX + (a + b) * h, RY + (a - b) * h, RZ + n * Math.cos(f)); };
  const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const sp = spring(0);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const t = rad(deg);
    for (const { k, out, cut, lip } of leaves) {
      const rim = (r) => steps(28, (i) => on(r, (i - 0.5) * Math.PI, k * t));
      out.setAttribute("d", poly(hull(steps(8, (j) => steps(20, (i) => on(R, (i - 0.5) * Math.PI, k * (t + j * Math.PI / 2)))).flat())));
      cut.setAttribute("d", poly(rim(R)));
      lip.setAttribute("d", deg > 3 ? poly(rim(R - 2.6)) : "");
    }
    const u = clamp((deg - 14) / 50, 0, 1), top = RZ + 4 + 20 * u, w = 9 * Math.min(1, u * 1.6), show = u > 0.03;
    const ring = (r, z) => ringAt(P, at(circ(r, 36), RX, RY), z);
    core.sil.setAttribute("d", show ? poly(hull(ring(w, RZ).concat(ring(w, top)))) : "");
    core.cr.setAttribute("d", show ? open(ring(Math.max(w - 1.2, 0.2), top)) : "");
    const q = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]];
    rods.setAttribute("d", show ? q.map(([a, b]) => seg(P(RX + a * u, RY + b * u, top), P(RX + a * u, RY + b * u, top + 12 * u))).join("") : "");
    cap.setAttribute("d", show ? poly(hull(ring(7.5 * u, top + 12 * u).concat(ring(7.5 * u, top + 12 * u + 4)))) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(deg, txt) {
    sp.t = deg;
    const lit = deg > 24;
    for (const e of [core.sil, cap]) e.classList.toggle("hi", lit);
    for (const l of leaves) l.out.classList.toggle("hi", !lit);
    read.textContent = txt;
    B.wake();
  }
  const leave = () => aim(0, "rest");
  const mid = P(RX, RY, RZ + 8);
  function move([px, py]) {
    const d = Math.hypot(px - mid[0], (py - mid[1]) * 1.3), a = max * clamp(1.15 - d / 190, 0.08, 1);
    aim(a, Math.round(a) + "°");
  }
  draw(0); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "nuclearstation",
  means: "A nuclear power station: the reactor's dome parts as the pointer nears it, and the core rises between the shells.",
  rules: [1, 3, 5, 8],
  range: [45, 72, 84],
  tour: [[150, 190], [250, 170], [130, 230], null],
  mount,
});
