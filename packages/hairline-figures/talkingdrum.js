/**
 * Talking drum: an hourglass drum standing on its lower head, two skins
 * joined by a fan of lacing cords that run from rim to rim past the narrow
 * waist. The nearer the pointer comes to the drum, the harder the cords are
 * squeezed in toward the waist, on a spring, and the pitch bends up. At rest
 * the cords are lightly pinched and the upper skin is bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous falloff (terrain) from the pointer's distance
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const H = 70, RH = 24, RW = 11, NC = 20, REST = 0.5, REACH = 70;
const prof = (z) => { const t = (z / H) * 2 - 1; return RW + (RH - RW) * Math.pow(Math.abs(t), 1.6); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.8;
  const C = Cam(45, 0.5, S);
  fit(C, [[-RH, -RH, 0], [RH, RH, 0], [RH, -RH, 0], [-RH, RH, 0], [-RH, -RH, H + 2], [RH, RH, H + 2]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the shell: an hourglass of revolution, its outline from the left and right extremes at each height
  const zs = Array.from({ length: 29 }, (_, i) => 2 + (H - 4) * i / 28);
  const ex = (z) => { const c = P(0, 0, z), w = prof(z) * S * 0.98; return [[c[0] - w, c[1]], [c[0] + w, c[1]]]; };
  const bot = circ(RH, 48).filter((q) => front(q)).map((q) => P(q.u, q.v, 0)).sort((a, b) => a[0] - b[0]);
  const shell = zs.slice().reverse().map((z) => ex(z)[0]).concat(bot, zs.map((z) => ex(z)[1]));
  mk("path", { class: "sil", d: poly(shell) }, g);
  const rimLo = circ(RH, 48).filter((q) => front(q)).map((q) => P(q.u, q.v, 2.5)).sort((a, b) => a[0] - b[0]);
  mk("path", { class: "nf lo", d: open(rimLo) }, g);
  const cords = mk("path", { class: "nf lo" }, g);
  const head = mk("path", { class: "hi", d: poly(circ(RH, 56).map((q) => P(q.u, q.v, H))) }, g);
  mk("path", { class: "nf lo", d: poly(circ(RH - 3, 56).map((q) => P(q.u, q.v, H))) }, g);

  const sq = spring(REST);
  let last = "";
  const ang = Array.from({ length: NC }, (_, i) => (i / NC) * Math.PI * 2 + 0.1);
  function draw() {
    const key = sq.x.toFixed(3);
    if (key === last) return;
    last = key;
    let d = "";
    for (const a of ang) {
      const c = Math.cos(a), s = Math.sin(a);
      if (!front({ u: c, v: s, nu: c, nv: s })) continue;
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const z = 2 + (H - 4) * i / 12, t = 1 - Math.pow(Math.abs((z / H) * 2 - 1), 1.6);
        const r = Math.max(prof(z) + 0.6, lerpR(z) - t * sq.x * (RH - RW - 1));
        pts.push(P(r * c, r * s, z));
      }
      d += open(pts);
    }
    cords.setAttribute("d", d);
  }
  const lerpR = () => RH;

  const B = register(stage, (dt) => { const m = stepS(sq, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(v, txt) { sq.t = v; read.textContent = txt; B.wake(); }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H / 2), r = Math.hypot(x, y);
      if (r > REACH + 30) return aim(REST, "rest");
      const v = clamp(1 - r / REACH, 0.05, 1);
      aim(v, Math.round(180 + v * 160) + " Hz");
    },
    leave: () => aim(REST, "rest"),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return {
    set: (v) => { sq.k = 100 * v; sq.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "talkingdrum",
  means: "A talking drum: the nearer the pointer comes, the harder its lacing cords squeeze in to the waist, and the pitch bends up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 166], [150, 200], [260, 140], null],
  mount,
});
