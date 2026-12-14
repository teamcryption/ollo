/**
 * Grain cradle: a scythe whose long curved blade carries a comb of four
 * wooden fingers above it, on an upright at the heel, with a bent snath and
 * two hand nibs. The pointer, across the figure, is where the swing should
 * reach: blade and fingers turn together about the heel on a spring. At rest
 * the cradle is drawn back a little and the blade is bright; when swinging,
 * the fingers take the bright. The slider is how stiffly it follows.
 *
 * The pattern: a continuous swing (terrain's spring, on an angle); the hit is
 * the pointer's screen x against the rest frame, which never moves.
 */
const {
  Cam, clamp, fit, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const L = 80, ZB = 5, FZ = [13, 20, 27, 34], REST = -14, SW = 40, BASE = -45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const c = (x) => -0.005 * x * x, w = (x) => 6 * Math.pow(1 - x / L, 0.7) + 0.4;
  const snath = (s) => [-40 * s, 2 + 8 * s, 6 + 58 * s];
  const rot = (th) => { const ct = Math.cos(rad(th)), st = Math.sin(rad(th)); return ([x, y, z]) => [x * ct - y * st, x * st + y * ct, z]; };
  const ext = [];
  for (let th = BASE - SW; th <= BASE + SW; th += 10) { const R = rot(th); ext.push(R([L, c(L), ZB]), R([L - 6, c(L - 6) + 3, 36]), R(snath(1)), R([-40, 18, 52]), R([0, 0, 0])); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const blade = mk("path", { class: "sil" }, g), bevel = mk("path", { class: "nf lo" }, g);
  const post = mk("path", { class: "sil" }, g);
  const fingers = FZ.map(() => mk("path", { class: "sil" }, g));
  const sn = mk("path", { class: "sil" }, g), nibs = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  // a ribbon: a centre line given its thickness by an offset, as one closed shape
  const ribbon = (R, pts, off) => poly(pts.map((p) => P(...R(p.map((v, i) => v + off[i])))).concat(pts.slice().reverse().map((p) => P(...R(p.map((v, i) => v - off[i]))))));

  function draw() {
    const s = Math.round(sp.x * 100) / 100;
    if (s === last) return;
    last = s;
    const R = rot(BASE + s), PR = (p) => P(...R(p));
    const back = [], edge = [], mid = [];
    for (let i = 0; i <= 20; i++) { const x = (i / 20) * L; back.push(PR([x, c(x) + w(x), ZB])); edge.unshift(PR([x, c(x), ZB])); mid.push(PR([x, c(x) + 1.4, ZB])); }
    blade.setAttribute("d", poly(back.concat(edge)));
    bevel.setAttribute("d", poly(mid.slice(0, 18)).replace(/Z$/, ""));
    post.setAttribute("d", poly([[1, 4, ZB], [5, 4, ZB], [5, 4, 36], [1, 4, 36]].map(PR)));
    FZ.forEach((z, k) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) { const x = 4 + (i / 12) * (L - 6 - k * 5); pts.push([x, c(x) + 3.5, z - k * 0.4 * (x / L) * 6]); }
      fingers[k].setAttribute("d", ribbon(R, pts, [0, 0, 1.3]));
    });
    const sPts = Array.from({ length: 11 }, (_, i) => snath(i / 10));
    sn.setAttribute("d", ribbon(R, sPts, [1.8, 0, 0]));
    [0.45, 0.85].forEach((t, k) => { const a = snath(t); nibs[k].setAttribute("d", ribbon(R, [a, [a[0], a[1] + 9, a[2]]], [0, 0, 1.4])); });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(on, target) {
    sp.t = on ? target : REST;
    blade.classList.toggle("hi", !on);
    fingers.forEach((f) => f.classList.toggle("hi", on));
    read.textContent = on ? Math.round(target) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < 50 || sx > 350 || sy < 30 || sy > 300) return set(false);
      set(true, Math.round(clamp((sx - 200) / 120, -1, 1) * SW));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "graincradle",
  means: "A grain cradle: its curved blade and comb of fingers swing about the heel to follow the pointer across.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 160], [140, 160], [220, 170], null],
  mount,
});
