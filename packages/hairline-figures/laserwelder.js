/**
 * Laser welder: a bench chamber with a lid hinged at its back, a work plate
 * inside and a weld spot on it. The nearer the pointer comes, the higher the
 * lid lifts and the wider the weld spot grows. At rest the lid stands ajar
 * and the spot is bright. The slider is how quickly the lid follows.
 *
 * The pattern: a continuous lift on a spring; the hit is on the ground. The
 * lid moves behind the plate once it stands steeper than the line of sight.
 */
const {
  Cam, clamp, circ, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 36, D = 30, H = 34, T = 3, REST = 0.3, A0 = 0.12, A1 = 1.2, FLIP = 0.68;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const lidAt = (u, v, phi, off = 0) => [u, -D + (v + D) * Math.cos(phi) - off * Math.sin(phi), H + (v + D) * Math.sin(phi) + off * Math.cos(phi)];
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], lidAt(-W, D, A1, T), lidAt(W, D, A1, T)], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-W, -D, W, D, 5, 2);
  put(solid(g), prism(P, front, bo, bi, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-W + 6, -D + 6, W - 6, D - 6, 4, 4), H)) }, g);
  const inside = mk("g", {}, g);
  const [wo, wi] = rings(-16, -10, 16, 10, 2, 1);
  put(solid(inside), prism(P, front, wo, wi, H, H + 2.5));
  const spot = mk("path", { class: "nf hi" }, inside);
  const lid = solid(g), lcr = lid.cr;
  const outer = rrect(-W, -D, W, D, 5, 4), inner = rrect(-W + 2, -D + 2, W - 2, D - 2, 3, 4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, behind = false;

  function draw() {
    const c = sp.x;
    if (Math.abs(c - last) < 1e-4) return;
    last = c;
    const phi = lerp(A0, A1, c);
    const ring = (rg, off) => rg.map((q) => P(...lidAt(q.u, q.v, phi, off)));
    lid.sil.setAttribute("d", poly(hull(ring(outer, 0).concat(ring(outer, T)))));
    lcr.setAttribute("d", poly(ring(inner, phi < 1.05 ? T : 0)));
    if (phi > FLIP !== behind) { behind = phi > FLIP; if (behind) inside.before(lid.g); else lid.g.after(inside); }
    spot.setAttribute("d", poly(ringAt(P, disc(3, 0, 1.5 + 4.5 * c, 28), H + 2.6)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(c) {
    sp.t = c == null ? REST : c;
    read.textContent = c == null ? "rest" : Math.round(5 + 45 * c) + " J";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      aim(d > 120 ? null : clamp(1 - (d - 15) / 85, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "laserwelder",
  means: "A laser weld chamber: as the pointer nears, the lid lifts on its hinge and the weld spot on the plate grows.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[210, 300], [167, 271], [200, 255], null],
  mount,
});
