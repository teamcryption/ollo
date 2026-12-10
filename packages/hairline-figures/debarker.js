/**
 * Ring debarker: a log runs through an upright rotor ring set in a stand;
 * four knives on the ring's bore press on the log. The far end still wears
 * its bark, the near end comes out clean, with growth rings on its face. The
 * pointer spins the knife ring: across the stage it turns the rotor, and the
 * read-out gives its speed. At rest one knife is bright. The slider is how
 * far a sweep turns the ring.
 *
 * The pattern: a continuous turn on a spring; the hit is the stage itself.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 36, RO = 28, RI = 21, RL = 11, TH = 4, X0 = -72, X1 = 66, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[X0, -RL, ZC + RL], [X1, RL, ZC - RL], [0, -RO, ZC + RO], [0, RO, 0], [-12, -30, 0], [12, 30, 0]], 200, 164);
  const P = proj(C);
  const circle = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  // the bark end, with its furrows
  mk("path", { d: poly(hull(circle(X0, RL).concat(circle(-TH, RL)))), class: "sil" }, g);
  for (const [t, a, b] of [[0.5, -66, -40], [0.5, -32, -10], [1.1, -60, -24], [1.7, -50, -14], [0.15, -70, -52]]) {
    mk("path", { d: open([P(a, RL * Math.cos(t), ZC + RL * Math.sin(t)), P(b, RL * Math.cos(t), ZC + RL * Math.sin(t))]), class: "nf lo" }, g);
  }
  const [br, bi] = rings(-12, -30, 12, 30, 4, 1.6);
  put(solid(g), prism(P, () => true, br, bi, 0, 10));
  const ring = mk("path", { d: poly(hull(circle(-TH, RO, 64).concat(circle(TH, RO, 64)))), class: "sil" }, g);
  mk("path", { d: poly(circle(TH, RO - 2, 64)), class: "nf lo" }, g);
  mk("path", { d: poly(circle(TH, RI, 48)), class: "lo" }, g);
  mk("path", { d: poly(hull(circle(-TH, RL).concat(circle(TH, RL)))), class: "sil" }, g);
  const knives = [0, 1, 2, 3].map(() => mk("path", {}, g));
  mk("path", { d: poly(hull(circle(TH, RL).concat(circle(X1, RL)))), class: "sil" }, g);
  mk("path", { d: poly(circle(X1, RL)), class: "" }, g);
  mk("path", { d: poly(circle(X1, 6.5, 28)), class: "nf lo" }, g);
  mk("path", { d: poly(circle(X1, 2.5, 16)), class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN, over = false;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    knives.forEach((el, k) => {
      const a = sp.x + (k * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), tc = -s, ts = c;
      const q = (r, w) => P(TH + 0.4, r * c + w * tc, ZC + r * s + w * ts);
      el.setAttribute("d", poly([q(RI + 0.5, -2.2), q(RI + 0.5, 2.2), q(RL + 1.2, 0.7), q(RL + 1.2, -0.7)]));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const ctr = P(0, 0, ZC);
  function at(p) {
    if (!p || Math.hypot(p[0] - ctr[0], (p[1] - ctr[1]) * 1.3) > 170) { over = false; sp.t = REST; read.textContent = "rest"; }
    else {
      const t = clamp((p[0] - 40) / 320, 0, 1);
      over = true; sp.t = REST + lerp(-1, 1, t) * Math.PI * reach;
      read.textContent = `${Math.round(lerp(300, 1200, t) / 10) * 10}rpm`;
    }
    ring.classList.toggle("hi", over);
    knives.forEach((el, k) => el.classList.toggle("hi", !over && k === 0));
    B.wake();
  }
  bag.add(pointer(stage, { move: at, leave: () => at(null) }));
  bag.add(() => svg.replaceChildren());
  at(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "debarker",
  means: "A ring debarker: the pointer spins the knife ring around the log, bark going in and clean wood coming out.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.5],
  tour: [[110, 150], [204, 109], [297, 203], null],
  mount,
});
