/**
 * Lane reel: a swimming-pool lane rope reel, a drum between two flanges on a
 * stand, the float line running off it along the deck, a float every metre or
 * so. The pointer is where the line should end: the reel turns and winds the
 * line in toward it, or pays it out, and the rope bundle on the drum grows or
 * shrinks with it. At rest half the line is out, the lead float bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous length on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AX = 26, RF = 21, YF = 19, YP = 24, X0 = 30, LMIN = 6, LMAX = 84, REST = 44, SP = 11, N = 9, RFL = 4.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-22, -YP - 3, 0], [X0 + LMAX + 3, 6, 0], [-22, YP + 3, 0], [0, -YP, AX + RF], [0, YP, AX + RF]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  /** A cylinder along y, from y0 to y1: its hull and its near end. */
  const ringY = (cx, cz, y, r, n = 40) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t));
  });
  const cylY = (s, y0, y1, r) => {
    const far = ringY(0, AX, y0, r), near = ringY(0, AX, y1, r);
    s.sil.setAttribute("d", poly(hull(far.concat(near))));
    s.cr.setAttribute("d", poly(near));
  };
  const stand = (y) => {
    put(solid(g), prism(P, front, ...rings(-20, y - 2.5, 20, y + 2.5, 2.5, 0.8), 0, 3));
    put(solid(g), prism(P, front, ...rings(-3, y - 2, 3, y + 2, 2, 0.7), 3, AX + 3));
  };

  stand(-YP);
  const farF = solid(g), bundle = solid(g), line = mk("path", { class: "nf lo" }, g), nearF = solid(g);
  const spokes = mk("path", { class: "nf lo" }, nearF.g);
  cylY(farF, -YF - 2, -YF, RF);
  stand(YP);
  const floats = [];
  for (let k = N - 1; k >= 0; k--) {
    const s = solid(g);
    if (k === 0) s.sil.classList.add("hi");
    floats[k] = s;
  }
  const L = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(l) {
    if (l === last) return;
    last = l;
    const rw = 8 + 10 * (1 - l / LMAX), rot = -l / 9;
    cylY(bundle, -YF, YF, rw);
    cylY(nearF, YF, YF + 2, RF);
    let d = poly(ringY(0, AX, YF + 2, 4, 20));
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      d += seg(P(4 * Math.cos(a), YF + 2, AX + 4 * Math.sin(a)), P(17 * Math.cos(a), YF + 2, AX + 17 * Math.sin(a)));
    }
    spokes.setAttribute("d", d);
    line.setAttribute("d", seg(P(2, 0, AX - rw), P(X0 - 6, 0, RFL)) + seg(P(X0 - 6, 0, RFL), P(X0 + l, 0, RFL)));
    floats.forEach((s, k) => {
      const x = X0 + l - k * SP;
      if (x < X0 - 2) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); return; }
      const ring = (xx) => Array.from({ length: 20 }, (_, i) => {
        const t = (i / 20) * Math.PI * 2;
        return P(xx, RFL * Math.cos(t), RFL + RFL * Math.sin(t));
      });
      const a = ring(x - 3), b = ring(x + 3);
      s.sil.setAttribute("d", poly(hull(a.concat(b))));
      s.cr.setAttribute("d", poly(b));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(L.x); return m; });
  bag.add(B.unregister);

  function aim(l, on) {
    L.t = l;
    read.textContent = on ? Math.round(l * 0.3) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 36 || x < -24 || x > X0 + LMAX + 16) return aim(REST, false);
      aim(clamp(Math.round(x - X0), LMIN, LMAX), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST, false);
  draw(REST);
  return {
    set: (v) => { L.k = 100 * v; L.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lanereel",
  means: "A lane rope reel: the drum turns and winds the float line in or pays it out to where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[230, 206], [300, 240], [190, 195], null],
  mount,
});
