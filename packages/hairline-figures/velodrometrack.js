/**
 * Velodrome: a banked oval of boards round a flat infield, steep in the bends
 * and shallow in the straights, with a small stand behind the far straight.
 * Three riders run the lap to the place the pointer asks for, the leader
 * bright, and the boards they have covered from the line close up behind them.
 * At rest they are strung along the far straight. The slider is how far apart the
 * riders run.
 *
 * The pattern: one position on a closed loop, going the short way round.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 46, R0 = 33, R1 = 64, RM = 49, S = 1.48, LAP = 4 * L + 2 * Math.PI * RM, REST = 0.5;
/** A place on the track: lap fraction t from the line on the near straight, radius r; gives [x, y] and the outward way. */
function oval(t, r) {
  let s = (((t % 1) + 1) % 1) * LAP;
  const b = Math.PI * RM;
  if (s < L) return [s, r, 0, 1];
  s -= L;
  if (s < b) { const a = Math.PI / 2 - s / RM; return [L + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
  s -= b;
  if (s < 2 * L) return [L - s, -r, 0, -1];
  s -= 2 * L;
  if (s < b) { const a = -Math.PI / 2 - s / RM; return [-L + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
  return [-L + s - b, r, 0, 1];
}
const rise = (t, r) => { const [x, , nx] = oval(t, r); return 2 + (6 + 12 * Math.pow(Math.abs(nx), 1.3)) * clamp((r - R0) / (R1 - R0), 0, 1.1); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[L, R1, -8], [L + R1 * 0.7, R1 * 0.7, -8], [-L - 45, 45, 18], [L + 45, -45, 18], [-30, -98, 38], [-L, -R1, 10]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls = "", to = g) => mk("path", { d, class: cls }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const at = (t, r, dz = 0) => { const [x, y] = oval(t, r); return P(x, y, rise(t, r) + dz); };
  const N = 120, T = Array.from({ length: N }, (_, i) => i / N), loop = (r, dz) => T.map((t) => at(t, r, dz)), foot = T.map((t) => { const [x, y] = oval(t, R1 + 2); return P(x, y, -8); });

  // the stand behind the far straight: four rows, then a roof on posts
  for (let i = 3; i >= 0; i--) box(-50, -74 - i * 7, 50, -67 - i * 7, -8, 13 + i * 5, 1);
  for (const x of [-25, 0, 25]) path(open([0, 1, 2, 3].flatMap((i) => [P(x, -67 - i * 7, 13 + i * 5), P(x, -74 - i * 7, 13 + i * 5)])), "nf lo");
  for (const x of [-46, 0, 46]) path(seg(P(x, -93, 28), P(x, -93, 44)), "nf");
  box(-54, -97, 54, -74, 44, 47, 2);
  // the bowl: its outer wall, the rim, then the boards
  path(poly(hull([...loop(R1 + 2, 0), ...foot])), "sil");
  path(Array.from({ length: 60 }, (_, i) => i / 60).filter((t) => { const [, , a, b] = oval(t, R1); return a + b > 0.15; }).map((t) => { const [x, y] = oval(t, R1 + 2); return seg(P(x, y, -7), P(x, y, rise(t, R1 + 2) - 2)); }).join(""), "nf lo");
  path(poly(loop(R1 + 2, 0)), "sil");
  path(poly(loop(R1 - 0.5, 0)), "nf");
  path(Array.from({ length: 48 }, (_, i) => seg(at(i / 48, R0 + 1), at(i / 48, R1 - 1.5))).join(""), "nf lo");
  path(poly(loop(R0 + 5, 0)), "nf lo");
  const swept = path("", "nf");
  // the infield: a lower floor with a court and a podium on it
  path(poly(loop(R0, 0)), "sil");
  path(poly(loop(R0 - 4, 0)), "nf lo");
  path(poly(rrect(-44, -18, 20, 18, 2, 5).map((q) => P(q.u, q.v, 2))), "nf lo");
  path(seg(P(-12, -18, 2), P(-12, 18, 2)) + poly(rrect(-18, -6, -6, 6, 6, 8).map((q) => P(q.u, q.v, 2))), "nf lo");
  for (const [y, h] of [[-10, 5], [2, 8], [14, 3]]) box(36, y - 10 + 4, 48, y + 2 + 4, 2, 2 + h, 1);
  // the finish line
  path(seg(at(0.003, R0), at(0.003, R1)) + seg(at(0.012, R0), at(0.012, R1)), "nf");

  // riders: two disc wheels, a low frame, a flat back and a helmet, leaning with the bank
  const team = [0, 1, 2].map(() => { const s = mk("g", {}, svg); return { g: s, wheels: path("", "sil", s), body: path("", "sil", s), head: path("", "sil", s) }; });
  for (const el of [team[0].wheels, team[0].body, team[0].head]) el.classList.add("hi");
  function ride(m, t, r) {
    const [x, y, nx, ny] = oval(t, r), z = rise(t, r), f = [ny, -nx], k = (rise(t, r + 5) - rise(t, r - 5)) / 10, n = Math.hypot(1, k);
    const q = (u, h) => P(x + f[0] * u - nx * k / n * h, y + f[1] * u - ny * k / n * h, z + h / n);
    const disc = (u, h, rr) => Array.from({ length: 22 }, (_, i) => q(u + rr * Math.cos(i * Math.PI / 11), h + rr * Math.sin(i * Math.PI / 11)));
    const ball = ([a, b], rr) => Array.from({ length: 14 }, (_, i) => [a + rr * S * Math.cos(i * Math.PI / 7), b + rr * S * Math.sin(i * Math.PI / 7)]);
    const limb = (a, b, r0, r1) => poly(hull([...ball(q(...a), r0), ...ball(q(...b), r1)]));
    m.wheels.setAttribute("d", poly(disc(-6, 4, 4)) + poly(disc(6, 4, 4)));
    m.body.setAttribute("d", limb([-2.5, 11], [0.5, 4], 1.5, 1) + limb([5, 13], [7.5, 8], 1.2, 0.9) + limb([-3.5, 12], [5, 14.5], 2.2, 2.2));
    m.head.setAttribute("d", limb([9, 16.5], [7, 17.2], 2.1, 1.6));
    m.depth = x + y;
  }
  const pos = spring(REST), sp = spring(gap);
  let last = "", order = "";
  function draw() {
    const key = pos.x.toFixed(4) + sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    team.forEach((m, i) => ride(m, pos.x - i * sp.x / LAP, [44, 49, 45][i]));
    const now = team.map((m, i) => i).sort((a, b) => team[a].depth - team[b].depth);
    if (now.join() !== order) { order = now.join(); now.forEach((i) => svg.append(team[i].g)); }
    const t = ((pos.x % 1) + 1) % 1, n = Math.floor(t * 240);
    swept.setAttribute("d", Array.from({ length: n }, (_, i) => seg(at(i / 240, R0 + 5), at(i / 240, R1 - 1.5))).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(pos, dt), b = stepS(sp, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function go(t, over) {
    pos.t = t + Math.round(pos.t - t);
    read.textContent = over ? Math.round(t * 250) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [wx, wy] = unproj(C, px, py, 8);
      let best = 0, d = Infinity;
      for (const t of T) { const [x, y] = oval(t, RM), e = Math.hypot(x - wx, y - wy); if (e < d) { d = e; best = t; } }
      go(best, true);
    },
    leave: () => go(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); go(REST, false);
  return { set: (v) => { gap = v; sp.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "velodrometrack",
  means: "A velodrome: the riders run the banked lap to the pointer, and the boards they have covered close up behind them.",
  rules: [1, 4, 6, 8],
  range: [22, 31, 42],
  tour: [[80, 146], [149, 201], [315, 212], null],
  mount,
});
