/**
 * Berimbau: the musical bow of capoeira, a long wooden stick held at a lean,
 * bent by a single steel wire, and a hollow gourd tied near its foot, its
 * round mouth turned toward the player. The pointer is where the mouth should
 * open to: the gourd swings round its tie, away from the body, and its mouth
 * turns to face the pointer on a spring. At rest the mouth sits a little open.
 * The slider is how quickly the gourd follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the level plane through the tie, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, BEND = 12, LEAN = rad(40), TIE = 0.22, R = 21, MOUTH = 12, REST = 22, MAX = 80;
const AX = [-Math.sin(LEAN), 0, Math.cos(LEAN)], BX = [Math.cos(LEAN), 0, Math.sin(LEAN)];
const along = (t, off = 0) => { const b = BEND * Math.sin(Math.PI * t) + off; return [AX[0] * t * L + BX[0] * b, 0, AX[2] * t * L + BX[2] * b]; };
const A = along(TIE, 1.6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const far = (deg) => { const n = [Math.sin(rad(deg)), Math.cos(rad(deg)), 0]; return [0, 1, 2].map((j) => A[j] + n[j] * (2 * R + 1)); };
  fit(C, [along(0), along(1), far(0), far(MAX), [A[0], A[1] + R, A[2] - R - 2], [A[0], A[1] + R, A[2] + R]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the wire behind, the stick over it, the cord that ties wire and gourd to the stick
  mk("path", { class: "nf lo", d: seg(P(...along(0.015)), P(...along(0.985))) }, g);
  const left = [], right = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, w = 2.2 - 0.7 * t; left.push(P(...along(t, -w))); right.push(P(...along(t, w))); }
  const stick = solid(g);
  put(stick, { sil: poly(left.concat(right.reverse())), crease: "" });
  const tieAt = along(TIE);
  mk("path", { class: "nf lo", d: seg(P(tieAt[0] - BX[0] * BEND * Math.sin(Math.PI * TIE), 0, tieAt[2] - BX[2] * BEND * Math.sin(Math.PI * TIE)), P(...A)) }, g);

  // the gourd: a ball, and its mouth with the lip's inner edge
  const ball = mk("path", { class: "sil" }, g);
  const lip = mk("path", { class: "nf lo" }, g);
  const mouth = mk("path", { class: "nf hi" }, g);
  const phi = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = clamp(phi.x, 0, MAX);
    if (a === last) return;
    last = a;
    const n = [Math.sin(rad(a)), Math.cos(rad(a)), 0], u = [Math.cos(rad(a)), -Math.sin(rad(a)), 0];
    const c = [0, 1, 2].map((j) => A[j] + n[j] * (R + 0.5));
    const pts = [];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 24; j++) {
      const th = (i / 11) * Math.PI, ps = (j / 24) * Math.PI * 2;
      pts.push(P(c[0] + R * Math.sin(th) * Math.cos(ps), c[1] + R * Math.sin(th) * Math.sin(ps), c[2] + R * Math.cos(th)));
    }
    ball.setAttribute("d", poly(hull(pts)));
    const ring = (r, h) => Array.from({ length: 32 }, (_, i) => {
      const t = (i / 32) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + n[j] * h + r * (Math.cos(t) * u[j] + (j === 2 ? Math.sin(t) : 0))));
    });
    mouth.setAttribute("d", poly(ring(MOUTH, Math.sqrt(R * R - MOUTH * MOUTH))));
    lip.setAttribute("d", poly(ring(MOUTH - 1.8, Math.sqrt(R * R - MOUTH * MOUTH) - 1.2)));
  }

  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], A[2]), dx = x - A[0], dy = y - A[1];
      if (Math.hypot(dx, dy) < 95) { on = true; t = clamp((Math.atan2(dx, dy) * 180) / Math.PI, 0, MAX); }
    }
    phi.t = t;
    read.textContent = on ? Math.round(2 + (12 * t) / MAX) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { phi.k = 100 * v; phi.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "berimbau",
  means: "A berimbau: the gourd at the foot of the bow swings round its tie and opens its mouth toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[156, 120], [215, 277], [275, 290], null],
  mount,
});
