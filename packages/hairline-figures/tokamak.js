/**
 * Tokamak: a doughnut vessel on a round plinth, ringed by D-shaped field
 * coils. The plasma is a bright arc running round the vessel's crown. The
 * pointer is the heating: the arc swings round to the pointer's side and
 * lengthens the nearer it comes, on springs. At rest a short arc burns on the
 * far left. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on an angle (spotlights' spring); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 42, A = 14, ZC = 30, NC = 10, REACH = 120, W0 = 0.5, TH0 = Math.PI * 0.75;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const E = R + A + 4;
  fit(C, [[-E, 0, 0], [E, 0, 0], [0, -E, 0], [0, E, 0], [0, 0, ZC + A + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R - 6, 64), circ(R - 7.5, 64), 0, ZC - A + 2));
  const coil = (phi, keep) => {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const n = [c * Math.cos(phi), c * Math.sin(phi), s], dot = n[0] * V[0] + n[1] * V[1] + n[2] * V[2];
      pts.push(keep(dot) ? P((R + (A + 2.5) * c) * Math.cos(phi), (R + (A + 2.5) * c) * Math.sin(phi), ZC + (A + 3.5) * s) : null);
    }
    let d = "", cur = [];
    for (const p of pts.concat([null])) { if (p) cur.push(p); else { if (cur.length > 1) d += open(cur); cur = []; } }
    return d;
  };
  const phis = Array.from({ length: NC }, (_, i) => (i / NC) * Math.PI * 2 + 0.31);
  // the vessel: its outer silhouette is a lathe of the tube's section; its hole a ring on the crown
  const prof = Array.from({ length: 13 }, (_, i) => { const t = -Math.PI / 2 + (i / 12) * Math.PI; return [R + A * Math.cos(t), ZC + A * Math.sin(t)]; });
  mk("path", { class: "sil", d: poly(hull(prof.flatMap(([r, z]) => ringAt(P, circ(r, 72), z)))) }, g);
  mk("path", { d: poly(ringAt(P, circ(R - A * 0.62, 72), ZC + A * 0.78)) }, g);
  mk("path", { class: "nf lo", d: phis.map((p) => coil(p, (d) => d > 0.05)).join("") }, g);
  const arc = mk("path", { class: "nf hi" }, g);
  const sp = (x) => spring(x, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const th = sp(TH0), w = sp(W0);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3) + "," + w.x.toFixed(3);
    if (key === last) return;
    last = key;
    const pts = [];
    for (let i = 0; i <= 30; i++) { const a = th.x - w.x + (2 * w.x * i) / 30; pts.push(P(R * Math.cos(a), R * Math.sin(a), ZC + A + 0.3)); }
    arc.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(w, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { th.t = TH0; w.t = W0; read.textContent = "rest"; }
    else {
      const [x, y, r] = p, t = clamp((REACH - r) / (REACH - 30), 0, 1);
      let a = Math.atan2(y, x);
      while (a - th.x > Math.PI) a -= 2 * Math.PI;
      while (a - th.x < -Math.PI) a += 2 * Math.PI;
      th.t = a; w.t = 0.45 + 1.1 * t;
      read.textContent = `${Math.round(40 + 110 * t)} MK`;
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], ZC), r = Math.hypot(x, y); aim(r > REACH ? null : [x, y, r]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { for (const q of [th, w]) { q.k = 100 * v; q.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tokamak",
  means: "A tokamak: the plasma arc swings round the vessel to the pointer's side and lengthens as it comes near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[264, 140], [136, 140], [136, 76], null],
  mount,
});
