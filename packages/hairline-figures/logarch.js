/**
 * Log arch: a two-wheeled skidding arch standing over the butt end of a log,
 * a chain hanging from its crossbar to the log's end. The pointer is how far
 * the chain is wound: toward the arch the log end rises clear of the ground,
 * away from it the log settles. At rest the end hangs a little off the ground,
 * its end face bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rings, prism, facing, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 96, R = 9, AX = 40, WR = 18, TOP = 50, HMAX = 30, REST = 0.3;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 20) {
  d = nrm(d);
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = cross(d, [1, 0, 0]);
  u = nrm(u); const v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}
const rod = (P, a, b, r, n = 16) => poly(hull(disk(P, a, sub(b, a), r, n).concat(disk(P, b, sub(b, a), r, n))));
const tip = (h) => { const s = h / L, c = Math.sqrt(1 - s * s); return [-60 + L * c, 0, R + h]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-70, -10, 0], [-60, 10, 0], [AX, -30, 0], [AX, 30, 0], [AX, 0, TOP + 3], [AX + 36, 0, 24], tip(HMAX).map((v, j) => v + (j === 2 ? R : 0))], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the far wheel and the far leg of the arch
  const wheel = (y0, y1, face) => {
    mk("path", { class: "sil", d: rod(P, [AX, y0, WR], [AX, y1, WR], WR, 32) }, g);
    mk("path", { class: "nf lo", d: poly(disk(P, [AX, face, WR], [0, 1, 0], WR - 4, 32)) }, g);
    mk("path", { class: "sil", d: poly(disk(P, [AX, face, WR], [0, 1, 0], 3, 12)) }, g);
  };
  wheel(-28, -24, -24);
  mk("path", { class: "sil", d: rod(P, [AX, -26, WR], [AX, -12, TOP], 2.6) }, g);
  const log = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf hi" }, g), ring = mk("path", { class: "nf lo" }, g);
  const chain = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "sil", d: rod(P, [AX, -13, TOP], [AX, 13, TOP], 3) }, g);
  mk("path", { class: "sil", d: rod(P, [AX, 0, TOP], [AX + 36, 0, 24], 2.4) }, g);
  mk("path", { class: "sil", d: rod(P, [AX, 26, WR], [AX, 12, TOP], 2.6) }, g);
  wheel(24, 28, 28);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const h = clamp(sp.x, 0, 1) * HMAX, a = [-60, 0, R], b = tip(h), d = sub(b, a);
    log.setAttribute("d", rod(P, a, b, R, 28));
    face.setAttribute("d", poly(disk(P, b, d, R, 28)));
    ring.setAttribute("d", poly(disk(P, b, d, R * 0.55, 20)));
    const top = [b[0], 0, b[2] + R], links = [];
    for (let i = 0; i <= 6; i++) links.push(P(lerp(top[0], AX, i / 6), 0, lerp(top[2], TOP - 3, i / 6)));
    chain.setAttribute("d", open(links));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(over * HMAX * 1.5) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 70 || x < -110 || x > 110 ? null : clamp((x + 60) / 110, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "logarch",
  means: "A log arch over a log's end: the pointer winds the chain, lifting the end clear of the ground toward the arch.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[93, 123], [229, 191], [297, 225], null],
  mount,
});
