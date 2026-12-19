/**
 * Rivet forge: a round hearth pan on four legs, a fire pot of coals in its
 * middle, and a hand blower beside it, a drum with a crank, piped into the
 * pot. As the pointer nears the hearth the crank turns and the coals glow
 * hotter, from the middle of the pot outward. At rest the crank is part way
 * round and one coal is bright. The slider is how many turns the crank makes.
 *
 * The pattern: a continuous nearness (spring); the hit is the distance to the
 * hearth's rest centre on screen, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, ringAt, seg,
  disposer, flatDot, mk, place, pointer, put, register, solid, spring, stepS,
} = HL;

const HX = 35, HY = 35, HR = 32, HZ = 30, DX = 92, DY = 35, DR = 13, REST = 0.18;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const COALS = [[0, 0], [5, -3], [-4, 4], [-5, -4], [4, 5], [9, 2], [-1, -9], [-9, 1], [1, 9], [8, -7]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[HX - HR, HY - HR, 0], [HX + HR, HY + HR, 0], [DX + DR, DY - DR, 0], [DX, DY + DR + 8, 0], [HX - HR, HY, HZ + 6], [DX, DY, 52]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // legs, far to near
  for (const [x, y] of [[HX - 20, HY - 20], [HX + 20, HY - 20], [HX - 20, HY + 20], [HX + 20, HY + 20]]) {
    const [lr, li] = rings(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.6);
    put(solid(g), prism(P, front, lr, li, 0, HZ));
  }
  put(solid(g), prism(P, front, disc(HX, HY, HR, 64), disc(HX, HY, HR - 2, 64), HZ, HZ + 6));
  mk("path", { d: poly(ringAt(P, disc(HX, HY, 15, 40), HZ + 6)), class: "nf lo" }, g);
  const coals = COALS.map(([u, v]) => {
    const el = flatDot(g, C, 1.7, "dot off");
    place(el, P(HX + u, HY + v, HZ + 6));
    return { el, th: Math.hypot(u, v) / 13, cls: "" };
  });
  // the pipe from the blower to the pan, then the drum and its crank
  const [pr, pi] = rings(HX + HR - 4, DY - 3.5, DX - DR + 2, DY + 3.5, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, HZ - 8, HZ - 1));
  put(solid(g), prism(P, front, disc(DX, DY, DR, 48), disc(DX, DY, DR - 2, 48), 20, 44));
  const [sr, si] = rings(DX - 4, DY - 4, DX + 4, DY + 4, 1.5, 0.7);
  put(solid(g), prism(P, front, sr, si, 0, 20));
  const hub = [DX, DY + DR + 1, 32];
  mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(hub[0] + 3 * Math.cos(t), hub[1], hub[2] + 3 * Math.sin(t)); })), class: "nf" }, g);
  const arm = mk("path", { class: "nf" }, g), grip = mk("path", { class: "nf sil" }, g);

  const heat = spring(REST);
  let last = NaN;
  function draw(h) {
    if (Math.abs(h - last) < 0.0005) return;
    last = h;
    const a = 0.7 + h * turns * Math.PI * 2, ex = hub[0] + 10 * Math.cos(a), ez = hub[2] + 10 * Math.sin(a);
    arm.setAttribute("d", seg(P(...hub), P(ex, hub[1], ez)));
    grip.setAttribute("d", seg(P(ex, hub[1], ez), P(ex, hub[1] + 6, ez)));
    coals.forEach((c, i) => {
      const cls = h >= c.th + 0.08 || (i === 0 && h > 0.1) ? "dot" : h >= c.th - 0.25 ? "dot m" : "dot off";
      if (cls !== c.cls) { c.cls = cls; c.el.setAttribute("class", cls); }
    });
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(heat, dt); draw(heat.x); return m; });
  bag.add(B.unregister);

  const mid = P(HX, HY, HZ + 6);
  function aim(pt) {
    let f = -1;
    if (pt) {
      const d = Math.hypot(pt[0] - mid[0], (pt[1] - mid[1]) * 1.6);
      if (d < 190) f = 1 - clamp((d - 25) / 140, 0, 1);
    }
    heat.t = f < 0 ? REST : 0.1 + 0.9 * f;
    read.textContent = f < 0 ? "rest" : Math.round(500 + 900 * f) + "°C";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "rivetforge",
  means: "A rivet forge: as the pointer nears the hearth the blower's crank turns and the coals glow hotter from the middle out.",
  rules: [1, 3, 5, 8],
  range: [1, 2, 3],
  tour: [[200, 160], [230, 175], [170, 150], null],
  mount,
});
