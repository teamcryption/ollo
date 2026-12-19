/**
 * Vein finder: a projector head on a swing arm, a stand at the back and a
 * forearm rest in front with the vein map on it. The pointer is where the
 * light should go: the arm swings round its pole toward it on a spring, the
 * spot follows, and once the head is over the rest the vein map goes bright.
 * At rest the arm is swung aside, the head bright. The slider is the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -34, PY = -34, TOP = 74, L = 62, A0 = -12, AMIN = -25, AMAX = 105;
const PAD = [-14, 2, 38, 24], PZ = 7, VC = [12, 13];
const VEINS = [
  [[-8, 14], [2, 12], [12, 13], [22, 11], [32, 12.5]],
  [[6, 12.4], [14, 8], [24, 6]],
  [[16, 12.2], [24, 18], [33, 19]],
];

function rot(ring, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}
const headAt = (a) => [PX + L * Math.cos(rad(a)), PY + L * Math.sin(rad(a))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [AMIN, 45, AMAX].map((a) => [...headAt(a), TOP]);
  fit(C, [[PX - 13, PY - 13, 0], [PAD[2], PAD[3], 0], [PAD[0], PAD[3], 0], [PAD[2], PAD[1], 0], [PX, PY, TOP + 2], ...ext, ...ext.map((p) => [p[0], p[1], 0])], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stand: a rounded foot and a pole, far corner
  const [br, bi] = rings(PX - 13, PY - 13, PX + 13, PY + 13, 10, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, rot(circ(2.6, 24), PX, PY, 0), null, 5, TOP - 4));
  // the forearm rest and the vein map on its top
  const padG = mk("g", {}, g);
  const [pr, pi] = rings(...PAD, 9, 1.5);
  put(solid(padG), prism(P, front, pr, pi, 0, PZ));
  const veins = mk("path", { class: "nf lo", d: VEINS.map((v) => open(v.map(([x, y]) => P(x, y, PZ)))).join("") }, padG);
  const spotEl = mk("path", { class: "nf dash" }, g);
  // the swing arm, the hub on the pole and the head at the arm's end
  const arm = solid(g), hub = solid(g), head = solid(g);
  put(hub, prism(P, front, rot(circ(4.5, 24), PX, PY, 0), rot(circ(3.6, 24), PX, PY, 0), TOP - 5, TOP + 1));
  const lens = mk("path", { class: "nf lo" }, head.g);
  const [ar, ai] = rings(0, -2.2, L, 2.2, 2, 0.6), [hr, hi] = rings(L - 10, -7, L + 9, 7, 4, 1.2);

  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const ang = spring(A0, sp);
  let last = NaN, over = false;

  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const r = rad(a), [hx, hy] = headAt(a);
    put(arm, prism(P, front, rot(ar, PX, PY, r), rot(ai, PX, PY, r), TOP - 4, TOP));
    put(head, prism(P, front, rot(hr, PX, PY, r), rot(hi, PX, PY, r), TOP - 17, TOP - 3));
    lens.setAttribute("d", poly(circ(3.2, 20).map((q) => P(hx + q.u, hy + q.v, TOP - 3))));
    const onPad = hx > PAD[0] + 4 && hx < PAD[2] - 4 && hy > PAD[1] + 2 && hy < PAD[3] - 2;
    spotEl.setAttribute("d", poly(circ(7, 28).map((q) => P(hx + q.u, hy + q.v, onPad ? PZ : 0))));
    if (onPad) padG.after(spotEl); else padG.before(spotEl);
    const pct = clamp(1 - Math.hypot(hx - VC[0], hy - VC[1]) / 40, 0, 1);
    const lit = pct >= 0.5;
    veins.setAttribute("class", lit ? "nf hi" : "nf lo");
    head.sil.classList.toggle("hi", !lit);
    read.textContent = over ? Math.round(pct * 100) + "%" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    over = t !== null;
    ang.t = over ? t : A0;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - PX, dy = y - PY, r = Math.hypot(dx, dy);
      if (r > L + 45 || dx + dy < 4) return aim(null);
      aim(clamp((Math.atan2(dy, dx) * 180) / Math.PI, AMIN, AMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "veinfinder",
  means: "A vein finder on a swing arm: the projector head swings toward the pointer, and over the forearm rest the vein map lights up.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.6],
  tour: [[319, 218], [194, 241], [110, 225], null],
  mount,
});
