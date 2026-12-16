/**
 * Insurance cover: one big umbrella planted between a gabled house and a
 * parked car. The canopy's rim reaches for the pointer: near the pole it folds
 * to a steep hood, farther out it opens until both are covered. At rest it is
 * half open, its scalloped rim bright. The slider is how wide it opens.
 *
 * The pattern: a continuous reach (a spring on one number); the hit is on one
 * fixed plane at the height of the open rim.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 8, TOP = 89, R0 = 25, R1 = 57, D0 = 43, D1 = 21, HIT = 64, REST = 0.5, PX = 1, PY = -3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.48);
  fit(C, [[-40, 40, TOP - D1], [40, -40, TOP - D1], [37, 37, -5], [0, 0, TOP + 8]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2) => { const s = solid(g), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.2, (Math.min(x1 - x0, y1 - y0)) * 0.3)); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const pane = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r))) }, g);
  const slab = (pts, cls = "sil") => { const h = hull(pts.map((q) => P(...q))); return mk("path", { class: cls, d: poly(fillet(h, h.map(() => 1.5))) }, g); };
  const line = (...pts) => mk("path", { class: "nf lo", d: open(pts.map((q) => P(...q))) }, g);

  box(-37, -37, 37, 37, -5, 0, 8);
  // the driveway, then the pole in its socket
  line([7, 36, 0], [7, 3, 0], [4, -2, 0], [4, -33, 0]); line([27, 36, 0], [27, -33, 0]);
  const drum = (R, z0, z1) => { const at = (q) => ({ ...q, u: q.u + PX, v: q.v + PY }); put(solid(g), prism(P, front, circ(R, 28).map(at), R > 2 ? circ(R - 1, 28).map(at) : null, z0, z1)); };
  drum(4, 0, 3); drum(1.3, 3, TOP - 4);

  // the house: walls, gable, roof, door and windows
  box(-30, 2, -5, 28, 0, 18, 0.8);
  pane([[-5, 2, 17], [-5, 28, 17], [-5, 15, 31]], "", 0.5);
  mk("path", { class: "fo", d: poly([[-5, 3, 14], [-5, 27, 14], [-5, 27, 18.5], [-5, 3, 18.5]].map((q) => P(...q))) }, g);
  pane([[-5, 10.5, 0], [-5, 18.5, 0], [-5, 18.5, 14], [-5, 10.5, 14]]);
  place(flatDot(g, C, 0.6, "dot m"), P(-5, 12.2, 7));
  mk("path", { class: "nf lo", d: poly(circ(2.6, 24).map((q) => P(-5, 14.6 + q.u, 22 + q.v))) }, g);
  for (const x of [-26, -14.5]) { pane([[x, 28, 5], [x + 7, 28, 5], [x + 7, 28, 13], [x, 28, 13]]); line([x + 3.5, 28, 5], [x + 3.5, 28, 13]); line([x, 28, 9], [x + 7, 28, 9]); }
  slab([[-3, 15, 30], [-3, 15, 33], [-3, -1.5, 13.5], [-3, -1.5, 17], [-8, 15, 33], [-8, -1.5, 17]]);
  slab([[-32, 15, 33], [-3, 15, 33], [-32, 31, 14.5], [-3, 31, 14.5], [-32, 31, 17], [-3, 31, 17]]);
  line([-31, 30.4, 17], [-4, 30.4, 17], [-4, 15.4, 32.6]);

  // the car, nose to the viewer: body, tapered cabin, glass, wheels, lamps
  box(9, -31, 25, 5, 2.5, 10, 4);
  const foot = rrect(10, -27, 24, -4, 3), top = rrect(12, -23, 22, -10, 3), inner = rrect(13, -22, 21, -11, 2.2);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 10).concat(ringAt(P, top, 17)))), crease: open(ringAt(P, run(inner, front), 17)) });
  pane([[23.6, -24.5, 10.8], [23.6, -7.5, 10.8], [22.4, -11, 15.8], [22.4, -21, 15.8]], "nf lo", 1.5);
  line([23.6, -15.5, 10.8], [22.4, -15.5, 15.8]);
  pane([[12.5, -4.8, 10.8], [21.5, -4.8, 10.8], [20.5, -9.2, 16], [13.5, -9.2, 16]], "nf lo", 1.5);
  for (const y of [-23, -3]) for (const [r, c] of [[4, "sil"], [1.7, "nf lo"]]) mk("path", { class: c, d: poly(circ(r, 28).map((q) => P(25, y + q.u, 4 + q.v))) }, g);
  for (const x of [13, 21]) place(mk("circle", { class: "dot m", r: 2 }, g), P(x, 5, 7));

  // the canopy: panels from the far one to the near one, each a fill and its rim
  const can = mk("g", {}, g), panels = [];
  for (let i = 0; i < N; i++) panels.push({ a0: ((i + 0.5) / N) * Math.PI * 2, a1: ((i + 1.5) / N) * Math.PI * 2 });
  const depth = (q) => Math.cos((q.a0 + q.a1) / 2 - Math.PI / 4);
  panels.sort((p, q) => depth(p) - depth(q));
  for (const q of panels) { q.face = mk("path", { class: "" }, can); q.rim = mk("path", { class: "nf sil hi" }, can); }
  const at = (q) => ({ ...q, u: q.u + PX, v: q.v + PY });
  put(solid(can), prism(P, front, circ(1.7, 20).map(at), circ(1, 20).map(at), TOP - 0.6, TOP + 7));

  const sp = spring(REST);
  let drawn = NaN, over = false, last = 0;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const R = lerp(R0, R1, t), D = lerp(D0, D1, t), bend = lerp(1.35, 1.9, t);
    const rib = (a) => Array.from({ length: 13 }, (_, j) => { const s = j / 12; return P(PX + R * s * Math.cos(a), PY + R * s * Math.sin(a), TOP - D * s ** bend); });
    for (const q of panels) {
      const rim = Array.from({ length: 13 }, (_, j) => {
        const s = j / 12, b = Math.sin(s * Math.PI), a = lerp(q.a0, q.a1, s), r = R * (1 - 0.07 * b);
        return P(PX + r * Math.cos(a), PY + r * Math.sin(a), TOP - D + 4.5 * b);
      });
      q.face.setAttribute("d", poly([...rib(q.a0), ...rim.slice(1), ...rib(q.a1).reverse().slice(1)]));
      q.rim.setAttribute("d", open(rim));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ? clamp((last - 12) / 30, 0, 1) * clamp(value, 0, 1) : REST;
    read.textContent = over ? Math.round(lerp(30, 70, sp.t)) * 2 + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], HIT); last = Math.hypot(x - PX, y - PY); over = true; retarget(); },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "insuranceclaim",
  means: "Insurance cover: one big umbrella opens toward the pointer until the house and the car are both under it.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.92, 1],
  tour: [[319, 91], [200, 120], [80, 100], null],
  mount,
});
