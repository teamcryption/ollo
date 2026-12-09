/**
 * Phenakistoscope: a slotted disc standing on its turned handle over a round
 * foot. Twelve slots ring the rim and twelve frames of a little animation sit
 * inside them. The pointer turns the disc: its place across the figure is the
 * disc's angle, on a spring, and the slot at the top, the one you look
 * through, is bright. At rest the disc is left a little turned. The slider is
 * how far one sweep across turns the disc.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 42, CZ = 60, TH = 1.4, NS = 12, REST = 0.22;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let TURN = value * Math.PI * 2, over = null;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-R, 0, CZ + R], [R, 0, CZ - R], [-20, -20, 0], [20, 20, 0], [R, 0, CZ + R], [-R, 0, CZ - R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const D = (r, t, y) => P(r * Math.cos(t), y, CZ + r * Math.sin(t));
  const ring = (r, y, n = 72) => Array.from({ length: n }, (_, i) => D(r, (i / n) * Math.PI * 2, y));

  // the foot, the handle behind the disc's centre, its collar
  put(solid(g), prism(P, front, disc(0, -4, 18, 48), disc(0, -4, 16.6, 48), 0, 4));
  put(solid(g), prism(P, front, disc(0, -4, 4.4, 24), disc(0, -4, 3.4, 24), 4, 9));
  put(solid(g), prism(P, front, disc(0, -4, 2.6, 24), null, 9, CZ));
  // the disc: its edge, one crease inside the front face, the hub
  const body = solid(g);
  body.sil.setAttribute("d", poly(hull(ring(R, -TH).concat(ring(R, TH)))));
  body.cr.setAttribute("d", poly(ring(R - 1.6, TH)));
  mk("path", { class: "nf lo", d: poly(ring(R * 0.34, TH, 40)) }, g);
  const slots = mk("path", { class: "nf lo" }, g), top = mk("path", { class: "nf hi" }, g);
  const frames = Array.from({ length: NS }, () => mk("ellipse", { rx: 1.5, ry: 1.5, class: "dot off" }, g));
  const hub = mk("ellipse", { rx: 2.2, ry: 2.2, class: "dot m" }, g);
  place(hub, D(0, 0, TH));

  const a = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function draw() {
    if (Math.abs(a.x - drawn) < 1e-4) return;
    drawn = a.x;
    let d = "", best = -1, bv = -Infinity;
    for (let k = 0; k < NS; k++) {
      const t = a.x + (k / NS) * Math.PI * 2, w = 0.045;
      const sl = [D(R * 0.72, t - w, TH), D(R * 0.92, t - w, TH), D(R * 0.92, t + w, TH), D(R * 0.72, t + w, TH)];
      if (Math.sin(t) > bv) { bv = Math.sin(t); best = sl; }
      d += poly(sl);
      // each frame a step of the same small leap: its radius rises and falls round the disc
      place(frames[k], D(R * (0.5 + 0.09 * Math.sin((k / NS) * Math.PI * 2)), t + 0.13, TH));
    }
    slots.setAttribute("d", d);
    top.setAttribute("d", poly(best));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const u = over ? clamp((over[0] - over[1] + 60) / 120, 0, 1) : null;
    a.t = over ? REST + (u - 0.5) * TURN : REST;
    read.textContent = over ? Math.round(lerp(6, 24, u)) + " fps" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x - y) < 90 && Math.abs(x + y) < 110 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { TURN = v * Math.PI * 2; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "phenakistoscope",
  means: "A slotted phenakistoscope disc on its handle: the pointer turns the disc, and the slot at the top is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 2],
  tour: [[110, 240], [200, 250], [290, 240], null],
  mount,
});
