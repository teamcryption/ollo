/**
 * Cooling tower: a hyperboloid concrete shell standing in its round basin,
 * a ring of raking legs at its foot and a lip round its mouth. A plume of
 * vapour billows from the mouth. As the pointer nears the tower the plume
 * rises higher and drifts further. At rest the plume is a low cloud and the
 * mouth is bright. The slider is the plume's full height.
 *
 * The pattern: one object answering how near the pointer is (spring).
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const A = 26, ZT = 72, CC = 61, Z0 = 5, HT = 96, RB = 52;
const rz = (z) => A * Math.sqrt(1 + ((z - ZT) / CC) ** 2);
const disc = (r, n = 48) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let H = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, HT + 92], [30, -30, HT + 86], [-12, 12, HT + 70]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the basin, a low round wall
  put(solid(g), prism(P, front, disc(RB), disc(RB - 2), 0, Z0));
  mk("path", { d: poly(ringAt(P, disc(RB - 4), Z0)), class: "nf lo" }, g);

  // the shell: left and right edges level by level, back arc of the mouth, front arc of the foot
  const left = [], right = [];
  for (let z = Z0 + 6; z <= HT + 0.01; z += 3) {
    const pts = ringAt(P, disc(rz(z)), z);
    let l = pts[0], r = pts[0];
    for (const q of pts) { if (q[0] < l[0]) l = q; if (q[0] > r[0]) r = q; }
    left.push(l); right.push(r);
  }
  const arc = (r, z, upper) => {
    const c = P(0, 0, z), pts = ringAt(P, disc(r, 64), z).filter((q) => (upper ? q[1] <= c[1] : q[1] >= c[1]));
    return pts.sort((a, b) => (upper ? a[0] - b[0] : b[0] - a[0]));
  };
  const shell = mk("path", { class: "sil", d: poly(left.concat(arc(rz(HT), HT, true), right.slice().reverse(), arc(rz(Z0 + 6), Z0 + 6, false))) }, g);
  const mouth = mk("path", { class: "nf lo", d: poly(ringAt(P, disc(rz(HT) - 1.6), HT)) }, g);
  // the raking legs under the shell's foot, and the lintel ring above them
  const legs = [], fr = run(disc(rz(Z0 + 6), 24), front);
  fr.forEach((q, i) => { const d = i % 2 ? 1 : -1; legs.push(open([P(q.u * 0.96, q.v * 0.96, Z0), P(q.u, q.v, Z0 + 6)]), open([P(q.u * 0.96, q.v * 0.96, Z0), P(q.u + d * 0, q.v, Z0 + 6)])); });
  mk("path", { class: "nf lo", d: legs.join("") + open(ringAt(P, run(disc(rz(Z0 + 10)), front), Z0 + 10)) }, g);

  // the plume: puffs drawn top first, so lower ones overlap them
  const pg = mk("g", {}, g);
  const puffs = [];
  for (let i = 4; i >= 0; i--) puffs.push({ i, el: mk("path", { class: "" }, pg) });
  const h = spring(16);
  let last = NaN;
  function draw() {
    if (Math.abs(h.x - last) < 0.02) return;
    last = h.x;
    const t = clamp(h.x, 4, 60);
    for (const p of puffs) {
      const f = p.i / 4, z = HT + 10 + f * t, c = P(f * t * 0.3, -f * t * 0.3, z), rr = (13 + f * 5 + t * 0.04 * p.i) * C.S, pts = [];
      for (let j = 0; j < 28; j++) { const a = (j / 28) * Math.PI * 2; pts.push([c[0] + rr * Math.cos(a), c[1] + rr * 0.8 * Math.sin(a)]); }
      p.el.setAttribute("d", poly(pts));
    }
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, HT * 0.6);
  let lit = null;
  function aim(pt) {
    let f = -1;
    if (pt) {
      const d = Math.hypot(pt[0] - mid[0], (pt[1] - mid[1]) * 0.8);
      if (d < 190) f = 1 - clamp((d - 30) / 150, 0, 0.85);
    }
    h.t = f < 0 ? 16 : 8 + (H - 8) * f;
    const on = f >= 0;
    if (on !== lit) { lit = on; mouth.classList.toggle("hi", !on); mouth.classList.toggle("lo", on); puffs.forEach((p) => p.el.classList.toggle("hi", on)); }
    read.textContent = f < 0 ? "rest" : Math.round(f * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { H = v; }, destroy: bag.dispose };
}

hairline({
  name: "coolingtower",
  means: "A hyperboloid cooling tower in its basin: as the pointer nears it, the vapour plume from its mouth rises higher.",
  rules: [3, 4, 5, 8],
  range: [30, 50, 60],
  tour: [[90, 259], [200, 181], [236, 110], null],
  mount,
});
