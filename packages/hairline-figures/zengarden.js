/**
 * Zen garden: a bed of raked sand behind a low tiled wall, three rocks with the
 * rake lines drawn round them, a stone lantern and a maple on their moss. The
 * pointer is where the rake goes round: the lines part about it and close up
 * again farther off, on one spring, with two rings raked in the eye. At rest
 * the eye sits left of the rocks, its ring bright. The slider is how wide the
 * lines part.
 *
 * The pattern: a continuous field (terrain) on a set of lines; the hit is on
 * the sand's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 60, HY = 48, GAP = 5, S = 1.72;
const REST = [-24, 24.5];
const ROCKS = [[-12, -9, 12, 16, 1], [6, -2, 7, 8, 2], [35, 14, 9, 10, 3]];
const EYES = [[-9, -9, 1.7, 13], [34, 15, 1.5, 10]];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-HX - 6, -HY - 6, -5], [HX + 6, HY + 6, -5], [HX + 6, -HY - 6, -5], [-HX - 6, HY + 6, -5], [-44, -30, 58]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const path = (d, cls) => mk("path", { d, class: cls }, g);
  const two = (a, z0, b, z1) => poly(hull(ringAt(P, a, z0).concat(ringAt(P, b, z1))));

  box(-HX - 6, -HY - 6, HX + 6, HY + 6, 4, 1.4, -5, 0);
  path(poly(ringAt(P, rrect(-HX, -HY, HX, HY, 3, 4), 0)), "nf");
  // the rake lines, then everything that stands on the sand
  const lines = [];
  for (let y = -HY + 3; y < HY; y += GAP) lines.push({ y, el: path("", "nf") });
  const ringOut = path("", "nf"), ringIn = path("", "nf hi");
  // the wall on the two far sides, plaster under a tiled cap
  const wall = (x0, y0, x1, y1) => {
    box(x0 + 1.2, y0 + 1.2, x1 - 1.2, y1 - 1.2, 0.8, 0.5, 0, 14);
    const m = x1 - x0 > y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    path(two(rrect(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 1, 3), 14, m ? rrect(x0, cy - 0.8, x1, cy + 0.8, 0.5, 3) : rrect(cx - 0.8, y0, cx + 0.8, y1, 0.5, 3), 19), "sil");
    let d = "";
    for (let t = (m ? x0 : y0) + 5; t < (m ? x1 : y1) - 1; t += 6) d += m ? seg(P(t, cy + 0.8, 19), P(t, y1 + 1, 14)) : seg(P(cx + 0.8, t, 19), P(x1 + 1, t, 14));
    path(d, "nf lo");
  };
  wall(-HX - 5, -HY - 5, HX + 5, -HY + 1);
  wall(-HX - 5, -HY + 1, -HX + 1, HY + 5);
  const moss = (cx, cy, r, sd) => path(poly(ringAt(P, circ(r, 48).map((q, i) => { const k = 1 + 0.09 * Math.sin((i / 48) * Math.PI * 6 + sd); return { ...q, u: cx + q.u * k, v: cy + q.v * k * 0.85 }; }), 0.2)), "");
  moss(-43, -31, 14, 1);

  // the maple: a leaning trunk, two limbs, and layered pads with a lobed edge
  const [bx, by] = P(-44, -31, 0), at = (u, v) => [bx + u * S, by + v * S];
  const limb = (a, b, wa, wb) => path(poly(hull([[a, wa], [b, wb]].flatMap(([q, w]) => circ(w, 14).map((s) => at(q[0] + s.u, q[1] + s.v))))), "sil");
  limb([-3, -17], [-17, -32], 1.5, 0.9);
  limb([-3, -17], [13, -31], 1.6, 0.9);
  limb([1, -1], [-3, -18], 2.8, 1.7);
  const pad = (u, v, rx, ry, n) => path(poly(Array.from({ length: n * 8 }, (_, i) => { const t = (i / (n * 8)) * Math.PI * 2, k = 0.86 + 0.17 * Math.abs(Math.sin((t * n) / 2)); return at(u + rx * k * Math.cos(t), v + ry * k * Math.sin(t)); })), "sil");
  pad(0, -47, 19, 9, 11); pad(-21, -36, 16, 7.5, 10); pad(17, -36, 18, 8, 10); pad(-3, -31, 14, 6, 9);

  /** A rock: a lumpy foot, a narrower shoulder, a small top set to one side. */
  function rock(x, y, r, h, sd) {
    const lump = (k, dx) => circ(r * k, 11).map((q, i) => ({ ...q, u: x + dx + q.u * (1 + 0.14 * Math.sin(i * 2.3 + sd)), v: y + q.v * (1 + 0.14 * Math.cos(i * 1.7 + sd)) }));
    const top = ringAt(P, lump(0.42, -r * 0.14), h), mid = lump(0.86, 0), foot = lump(1, 0);
    path(poly(hull(ringAt(P, foot, 0).concat(ringAt(P, mid, h * 0.62), top))), "sil");
    path(open(ringAt(P, run(lump(0.42, -r * 0.14), front), h)) + seg(P(x + r * 0.2, y + r * 0.25, h * 0.95), P(x + r * 0.6, y + r * 0.62, h * 0.4)), "nf lo");
  }
  for (const q of ROCKS) rock(...q);

  // the lantern on its moss, at the near left
  const LX = 46, LY = -33;
  moss(LX, LY, 11, 2);
  const sq = (a, r, b, z0, z1) => box(LX - a, LY - a, LX + a, LY + a, r, b, z0, z1);
  sq(6, 1.5, 1, 0, 3);
  put(solid(g), prism(P, front, disc(LX, LY, 2.6), null, 3, 15));
  sq(5.6, 1.4, 1, 15, 17.5);
  sq(4.4, 0.8, 0.6, 17.5, 26);
  path(poly(fillet([[LX - 2.4, 19], [LX + 2.4, 19], [LX + 2.4, 24.5], [LX - 2.4, 24.5]].map(([x, z]) => P(x, LY + 4.4, z)), [1, 1, 1, 1])), "nf");
  path(poly(fillet([[-2.4, 19], [2.4, 19], [2.4, 24.5], [-2.4, 24.5]].map(([y, z]) => P(LX + 4.4, LY + y, z)), [1, 1, 1, 1])), "nf");
  path(two(rrect(LX - 9, LY - 9, LX + 9, LY + 9, 2, 4), 26, rrect(LX - 1.6, LY - 1.6, LX + 1.6, LY + 1.6, 0.8, 4), 33), "sil");
  path(two(disc(LX, LY, 1.8), 33.5, disc(LX, LY, 0.5), 37), "sil");

  const ex = spring(REST[0]), ey = spring(REST[1]), open0 = spring(0.75);
  let key = "";
  const part = (x, y, cx, cy, k, s) => { const dx = x - cx, dy = y - cy; return y + k * dy * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)); };
  function draw() {
    const now = [ex.x, ey.x, open0.x].map((v) => v.toFixed(2)).join();
    if (now === key) return;
    key = now;
    for (const l of lines) {
      const pts = [], hold = 1 - (l.y / HY) ** 4;
      for (let x = -HX + 1; x <= HX - 1; x += 2) {
        let y = l.y;
        for (const e of EYES) y = part(x, y, ...e);
        y = part(x, y, ex.x, ey.x, 2 * open0.x, 19);
        pts.push(P(x, l.y + (y - l.y) * hold, 0));
      }
      l.el.setAttribute("d", open(pts));
    }
    ringOut.setAttribute("d", poly(ringAt(P, disc(ex.x, ey.x, 11.5 * open0.x, 48), 0)));
    ringIn.setAttribute("d", poly(ringAt(P, disc(ex.x, ey.x, 6 * open0.x, 40), 0)));
  }
  const B = register(stage, (dt) => { const a = stepS(ex, dt), b = stepS(ey, dt), c = stepS(open0, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const [x, y] = over ?? REST;
    ex.t = x; ey.t = y; open0.t = over ? amp : 0.75;
    read.textContent = over ? Math.round(34 * amp) + Math.round(Math.abs(x) / 6) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      // the eye sits between two lines, so no line runs through its rings
      over = Math.abs(x) > HX + 8 || Math.abs(y) > HY + 8 ? null : [clamp(x, -40, 30), clamp(Math.round(y / GAP) * GAP - 0.5, -25.5, 25)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "zengarden",
  means: "A raked sand garden: the rake lines part round the pointer as they do round the rocks, and close again farther off.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.1],
  tour: [[181, 224], [250, 196], [100, 180], null],
  mount,
});
