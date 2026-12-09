/**
 * Teleprinter: a rounded base with a sloped-in keyboard deck at the front,
 * rows of keys on it, a housing behind with a platen lying across its top
 * and a paper roll on the back. The pointer's height over the machine is how
 * much paper has been printed: the sheet feeds up out of the platen on a
 * spring, its printed lines riding up with it and new ones appearing at the
 * platen. At rest a short sheet shows and one key is bright. The slider is
 * how far the sheet can reach.
 *
 * The pattern: one continuous value (a spring) from the pointer's screen
 * height, tested against the machine's fixed screen box.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 52, HB = 8, HH = 26, PY = 15, PZ = HH + 5, PR = 5, RY = 3, RZ = HH + 8, RR = 6;
const SX0 = 13, SX1 = 51, Z0 = PZ + 3, LMIN = 9, LMAX = 46, STEP = 4.6, FAV = 13;
const LEN = [0.9, 0.6, 0.8, 0.45, 0.95, 0.7, 0.55, 0.85, 0.3, 0.75, 0.65, 0.9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [SX0, PY + 1, Z0 + LMAX], [SX1, PY + 1, Z0 + LMAX], [0, RY - RR, RZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base, the housing on its back half, the keyboard deck on its front
  const [br, bi] = rings(0, 0, X1, Y1, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, HB));
  const [hr, hi] = rings(3, 2, X1 - 3, 28, 5, 1.5);
  put(solid(g), prism(P, front, hr, hi, HB, HH));
  const [dr, di] = rings(5, 31, X1 - 5, Y1 - 3, 2.5, 1);
  put(solid(g), prism(P, front, dr, di, HB, HB + 2.5));
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
    const k = flatDot(g, C, 1.3, "dot off");
    place(k, P(10 + c * 5.5 + (r % 2) * 2, 34 + r * 4, HB + 2.5));
    keys.push(k);
  }

  // a cylinder lying along x: the hull of its two end circles, and the near end as its crease
  const lying = (x0, x1, y, z, R) => {
    const end = (x) => { const pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(P(x, y + R * Math.cos(a), z + R * Math.sin(a))); } return pts; };
    const el = solid(g), a = end(x0), b = end(x1);
    el.sil.setAttribute("d", poly(hull(a.concat(b))));
    el.cr.setAttribute("d", poly(b));
    return el;
  };
  // the paper roll on the back, its brackets, then the platen with its knob
  const brk = (x) => { const [r, i] = rings(x - 1.5, RY - 3, x + 1.5, RY + 3, 1, 0.5); put(solid(g), prism(P, front, r, i, HH, RZ)); };
  brk(SX0 - 3);
  lying(SX0 - 1, SX1 + 1, RY, RZ, RR);
  brk(SX1 + 3);
  lying(6, X1 - 6, PY, PZ, PR);
  lying(X1 - 6, X1 - 3, PY, PZ, 2.6);

  // the sheet: a plane at y PY + PR - 1 rising out of the platen, printed lines riding on it
  const sheet = mk("path", { class: "sil" }, g), lines = mk("path", { class: "nf lo" }, g);
  const sp = spring(LMIN, { eps: 0.02 });
  let last = NaN;
  const YS = PY + PR - 1;
  function draw(L) {
    L = Math.round(L * 100) / 100;
    if (L === last) return;
    last = L;
    const top = Z0 + L;
    sheet.setAttribute("d", poly(fillet([[SX0, Z0 - 4], [SX1, Z0 - 4], [SX1, top], [SX0, top]], [0, 0, 1.2, 1.2], 3).map(([x, z]) => P(x, YS, z))));
    let d = "";
    for (let i = 0; top - 4 - i * STEP > Z0 + 1; i++) {
      const z = top - 4 - i * STEP;
      d += seg(P(SX0 + 4, YS, z), P(SX0 + 4 + (SX1 - SX0 - 8) * LEN[i % LEN.length], YS, z));
    }
    lines.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the machine's fixed screen box; the pointer's height in it is the fraction fed
  const xs = [P(0, Y1, 0)[0], P(X1, 0, 0)[0]], yb = P(X1, Y1, 0)[1], yt = P(SX0, YS, Z0 + LMAX)[1];
  function hit([sx, sy]) {
    if (sx < xs[0] - 4 || sx > xs[1] + 4 || sy < yt - 10 || sy > yb + 4) return -1;
    return clamp((yb - 20 - sy) / (yb - 20 - yt), 0, 1);
  }

  let act = -1;
  function setActive(f) {
    act = f;
    const L = f < 0 ? LMIN : LMIN + 4 + (LMAX - LMIN - 4) * f * (0.4 + 0.6 * reach);
    sp.t = L;
    sheet.classList.toggle("hi", f >= 0);
    keys[FAV].setAttribute("class", f < 0 ? "dot" : "dot off");
    read.textContent = f < 0 ? "rest" : "lines " + String(Math.floor((L - 1) / STEP)).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; setActive(act); }, destroy: bag.dispose };
}

hairline({
  name: "teleprinter",
  means: "A teleprinter: the higher the pointer rises over it, the more printed paper feeds up out of the platen.",
  rules: [1, 3, 5, 8],
  range: [0, 0.5, 1],
  tour: [[146, 250], [215, 105], [215, 50], null],
  mount,
});
