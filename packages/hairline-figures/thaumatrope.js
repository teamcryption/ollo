/**
 * Thaumatrope: a card disc strung between two twisted strings, each ending
 * in a finger loop, a bird's ring on one face and cage bars on the other.
 * The pointer's place along the strings winds the disc round on a spring,
 * and the loop on the pointer's side is the hand that twirls it. At rest the
 * disc hangs turned a little, its rim bright. The slider is how far a
 * stroke winds it.
 *
 * The pattern: one continuous value (a spring on an angle); the hit is on a
 * fixed plane through the strings, which never moves.
 */
const {
  Cam, clamp, fit, open, poly, proj, hull, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 30, T = 1.8, ZA = 40, XE = 62, RL = 6, REST = -0.35;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wind = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-XE - 2 * RL, 0, ZA - R], [XE + 2 * RL, 0, ZA + R], [0, -R, ZA], [0, R, ZA]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // strings and loops behind (far, left), then the disc, then the near side
  const loops = [-1, 1].map((s) => mk("path", { class: "nf" }, g));
  const strs = mk("path", { class: "nf lo" }, g);
  const disc = mk("path", { class: "sil" }, g);
  const face = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST);
  let last = NaN, side = 0;

  function loopPts(s) {
    return Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(s * (XE + RL + RL * Math.cos(a)), 0, ZA + RL * Math.sin(a)); });
  }
  loops.forEach((l, i) => l.setAttribute("d", poly(loopPts(i ? 1 : -1))));

  function draw() {
    const th = Math.round(ang.x * 200) / 200;
    if (th === last) return;
    last = th;
    const n = [0, -Math.sin(th), Math.cos(th)], w = [0, Math.cos(th), Math.sin(th)];
    const pt = (a, r, off) => P(r * Math.cos(a), r * Math.sin(a) * w[1] + off * n[1], ZA + r * Math.sin(a) * w[2] + off * n[2]);
    const rim = (off, r) => Array.from({ length: 48 }, (_, i) => pt((i / 48) * Math.PI * 2, r, off));
    const vis = n[0] * V[0] + n[1] * V[1] + n[2] * V[2] >= 0 ? 1 : -1;
    disc.setAttribute("d", poly(hull(rim(T / 2, R).concat(rim(-T / 2, R)))));
    let d = poly(rim(vis * T / 2, R - 2.4));
    const q = (u, v) => P(u, v * w[1] + vis * T / 2 * n[1], ZA + v * w[2] + vis * T / 2 * n[2]);
    if (vis > 0) d += poly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return q(-4 + 7 * Math.cos(a), 3 + 7 * Math.sin(a)); }));
    else for (const u of [-10, -3.5, 3, 9.5]) d += open([q(u, -12), q(u, 12)]);
    face.setAttribute("d", d);
    let sd = "";
    for (const s of [-1, 1]) for (const ph of [0, Math.PI]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const x = s * (R + (i / 16) * (XE - R)), a = th * 2 + ph + i * 0.9; pts.push(P(x, 1.1 * Math.cos(a), ZA + 1.1 * Math.sin(a))); }
      sd += open(pts);
    }
    strs.setAttribute("d", sd);
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function setSide(x) {
    side = x === null ? 0 : x < 0 ? -1 : 1;
    ang.t = x === null ? REST : REST + (x / XE) * Math.PI * 2 * wind;
    disc.classList.toggle("hi", side === 0);
    loops.forEach((l, i) => l.classList.toggle("hi", side === (i ? 1 : -1)));
    read.textContent = x === null ? "rest" : Math.round(Math.abs(x / XE) * 600 * wind) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZA);
      setSide(Math.abs(x) > XE + 24 || Math.abs(y) > R + 20 ? null : clamp(x, -XE, XE));
    },
    leave: () => setSide(null),
  }));
  bag.add(() => svg.replaceChildren());
  setSide(null);
  draw();
  return { set: (v) => { wind = v; }, destroy: bag.dispose };
}

hairline({
  name: "thaumatrope",
  means: "A thaumatrope: the pointer's place along the strings winds the disc round, bird ring on one face, cage bars on the other.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[90, 111], [150, 140], [292, 212], null],
  mount,
});
