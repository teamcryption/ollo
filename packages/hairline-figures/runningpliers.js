/**
 * Running pliers: a sheet of glass with a score line across it, a pair of
 * running pliers gripping its edge on the line. The pointer is the hand: the
 * nearer it comes to the handles, the harder they squeeze, the jaws close and
 * the break runs along the score toward the far edge. At rest the pliers hang
 * open and the score is bright. The slider is how far the squeeze reaches.
 *
 * The pattern: a continuous squeeze (one spring, a falloff to a floor); the
 * hit is on the glass's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 54, D = 40, ZG = 14, XE = 46, HL1 = 104, REST = 0.08;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-W, -D, ZG], [XE, D, ZG], [-W, D, ZG], [XE, -D, ZG], [HL1, 0, ZG + 14], [HL1, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const lower = mk("path", { class: "sil" }, g);
  const [gr, gi] = rings(-W, -D, XE, D, 4, 1.4);
  put(solid(g), prism(P, front, gr, gi, ZG - 2, ZG));
  const score = mk("path", { class: "nf", d: open([P(-W + 1, 0, ZG), P(XE - 1, 0, ZG)]) }, g);
  const crack = mk("path", { class: "nf hi" }, g);
  const upper = mk("path", { class: "sil" }, g), pivot = mk("path", { class: "nf lo" }, g);
  const sq = spring(REST);
  let last = NaN, over = null;

  const ring = (x, y, z, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const rod = (a, b, r) => poly(hull(ring(...a, r).concat(ring(...b, r))));
  function draw() {
    const s = sq.x;
    if (s === last) return;
    last = s;
    const gap = 5 - 2.6 * s, open1 = (14 - 11 * s) * (Math.PI / 180), zl = ZG - 1 - gap / 2, zu = ZG - 1 + gap / 2, xp = XE + 14;
    const zc = ZG - 1, hl = HL1 - xp;
    lower.setAttribute("d", rod([XE - 8, 0, zl], [xp, 0, zc - 1.2], 2.6) + rod([xp, 0, zc - 1.2], [HL1, 0, zc - 1.2 - hl * Math.sin(open1)], 2.2));
    upper.setAttribute("d", rod([XE - 8, 0, zu + 1], [xp, 0, zc + 1.2], 2.6) + rod([xp, 0, zc + 1.2], [HL1, 0, zc + 1.2 + hl * Math.sin(open1)], 2.2));
    pivot.setAttribute("d", poly(ring(xp, 0, zc, 1.4)));
    const xr = XE - clamp((s - 0.15) / 0.85, 0, 1) * (XE + W - 1);
    crack.setAttribute("d", xr < XE ? open([P(XE, 0, ZG), P(xr, 0, ZG)]) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sq, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const s = over ? clamp(1 - Math.hypot(over[0] - HL1, over[1]) / (90 * reach), 0.2, 1) : REST;
    sq.t = s;
    score.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(clamp((s - 0.15) / 0.85, 0, 1) * (XE + W - 1))}mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZG);
      over = x > -W - 10 && x < HL1 + 16 && Math.abs(y) < D + 10 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "runningpliers",
  means: "Running pliers on scored glass: the jaws squeeze as the pointer nears the handles, and the break runs along the score.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.5],
  tour: [[338, 221], [300, 205], [250, 190], null],
  mount,
});
