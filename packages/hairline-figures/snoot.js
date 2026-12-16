/**
 * Snoot: a studio flash head on its yoke and spigot, a cone on its front
 * narrowing into a telescoping barrel with a honeycomb grid in its mouth.
 * The pointer is where the light should reach: the barrel slides out of the
 * cone toward it, on a spring. At rest the barrel is part way out, its mouth
 * bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (a spring); the pointer is read on the
 * plane of the head's axis, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, proj, unproj, clamp, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const Z = 40, RB = 16, MAX = 40, REST = 14, BL = 16;
const sub = (a, b) => a.map((x, i) => x - b[i]);
function ring3(c, d, r, n) {
  const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, a = Math.cos(t) * r, b = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + a * u[j] + b * v[j]); });
}
function cone(P, a, b, ra, rb, n = 28) {
  const d0 = sub(b, a), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  return poly(hull(ring3(a, d, ra, n).concat(ring3(b, d, rb, n)).map((q) => P(...q))));
}
const disc = (P, c, r, n = 28) => poly(ring3(c, [1, 0, 0], r, n).map((q) => P(...q)));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-44, -RB, Z + RB], [-44, RB, Z - RB], [32 + BL + MAX, 8, Z - 8], [32 + BL + MAX, -8, Z + 8], [-20, 0, Z - 40], [-20, RB + 3, Z - 26]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const path = (cls, d) => { const e = mk("path", { class: cls }, g); if (d) e.setAttribute("d", d); return e; };
  const yz = Z - 26;
  // far yoke arm, spigot and yoke bottom, then the head, then the near arm
  path("sil", cone(P, [-20, -RB - 2, Z], [-20, -RB - 2, yz], 2.4, 2.4, 12));
  path("sil", cone(P, [-20, 0, yz - 2], [-20, 0, yz - 14], 3.4, 3.4, 16));
  path("sil", cone(P, [-20, -RB - 2, yz], [-20, RB + 2, yz], 2.4, 2.4, 12));
  path("sil", cone(P, [-44, 0, Z], [0, 0, Z], RB, RB, 40));
  path("nf lo", disc(P, [0, 0, Z], RB - 2, 40));
  path("sil", cone(P, [-20, RB + 2, Z], [-20, RB + 2, yz], 2.4, 2.4, 12));
  path("sil", cone(P, [-20, RB + 2, Z], [-20, RB + 6, Z], 4, 4, 16));
  path("sil", cone(P, [0, 0, Z], [BL + 16, 0, Z], RB - 2, 8.5, 32));
  const barrel = path("sil"), mouth = path("nf hi"), grid = path("nf lo");
  const ex = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const e = Math.round(ex.x * 100) / 100;
    if (e === last) return;
    last = e;
    const end = BL + 16 + BL * 0.25 + e;
    barrel.setAttribute("d", cone(P, [BL + 10, 0, Z], [end, 0, Z], 7.5, 7.5, 28));
    mouth.setAttribute("d", disc(P, [end, 0, Z], 7.5));
    const hex = [];
    for (const [yy, zz] of [[0, 0], [3, 1.8], [-3, 1.8], [3, -1.8], [-3, -1.8], [0, 3.6], [0, -3.6]]) hex.push(disc(P, [end, yy * 0.95, Z + zz * 0.95], 1.6, 6));
    grid.setAttribute("d", hex.join(" "));
  }

  const B = register(stage, (dt) => { const m = stepS(ex, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    let e = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], Z);
      if (Math.abs(y) < 45 && x > -10 && x < 32 + BL + MAX + 40) e = clamp(x - (BL + 20), 0, MAX);
    }
    ex.t = e ?? REST;
    read.textContent = e == null ? "rest" : Math.round(e) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { ex.k = 100 * v; ex.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "snoot",
  means: "A flash head with a snoot: the telescoping barrel slides out of the cone toward the pointer, its honeycomb mouth leading.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[240, 195], [307, 229], [345, 248], null],
  mount,
});
