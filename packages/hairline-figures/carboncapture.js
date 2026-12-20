/**
 * Carbon capture: a wall of stacked fan modules on a block of ground cut open
 * to show its layers, with a pipe from the modules down to a store under a cap
 * of rock. The pointer's way across is the running time: the fans turn, coming
 * on from the left, and the store fills upward in level lines. At rest the store
 * holds a little, its top line bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -54, X1 = 54, Y0 = -34, Y1 = 30, DEEP = -66, N = 11, MX = [-48, -16, 16], MW = 31;
const roof = (u) => -25 - 17 * Math.pow(Math.abs(u), 2.2);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[X0, Y1, DEEP], [X1, Y0, DEEP], [X1, Y1, DEEP], [X0, Y0, 56], [X1 - 8, Y0, 56]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1, to = g) => {
    const s = solid(to), [a, c] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const shape = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 1.6), 3)); };
  const quad = (a, b, c, d, r = 0.8) => fillet([[a, b], [c, b], [c, d], [a, d]], [r, r, r, r], 3);
  const onX = (x, y0, z0, y1, z1, r) => poly(quad(y0, z0, y1, z1, r).map(([y, z]) => P(x, y, z)));
  const onY = (y, x0, z0, x1, z1, r) => poly(quad(x0, z0, x1, z1, r).map(([x, z]) => P(x, y, z)));

  // the block of ground, its strata on both cut faces
  box(X0, Y0, X1, Y1, DEEP, 0, 3, 1.6);
  const strata = (z, a) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const x = lerp(X0 + 1, X1 - 1.5, i / 20); pts.push(P(x, Y1, z + a * Math.sin(x / 17))); }
    for (let i = 0; i <= 12; i++) { const y = lerp(Y1 - 1.5, Y0 + 1, i / 12); pts.push(P(X1, y, z + a * Math.sin((X1 + Y1 - y) / 17))); }
    return open(pts);
  };
  line("nf lo", strata(-8, 1.2) + strata(-16, 1.6));

  // the store: one domed pocket cut by both near faces, and its level lines
  // (s runs along the near face, then round the corner)
  const HX = 78, CX = 32, FLOOR = -59, cap = [];
  const at = (s, z) => s <= X1 ? P(s, Y1, z) : P(X1, Y1 - s + X1, z);
  const along = (a, b, z) => open(a < X1 && b > X1 ? [at(a, z), at(X1, z), at(b, z)] : [at(a, z), at(b, z)]);
  for (let i = 0; i <= 36; i++) { const u = -1 + i / 18; cap.push([CX + HX * u, roof(u)]); }
  const pocket = fillet(cap.concat([[CX + HX, FLOOR], [X1, FLOOR], [CX - HX, FLOOR]]), cap.map(() => 0.2).concat([6, 0.2, 6]), 4);
  line("", poly(pocket.map(([s, z]) => at(s, z))));
  const wide = (z) => { let u = 1; while (u > 0.02 && roof(u) < z + 1.2) u -= 0.01; return HX * u - 2.5 - (z < FLOOR + 4 ? 2.5 : 0); };
  const top = mk("path", { class: "nf hi" }, g);
  const fills = Array.from({ length: N }, (_, i) => line("nf", ""));

  // the modules, two high, each with a fan on its near face
  box(-51, -31, 50, -1, 0, 4, 1.5, 1.2);
  const fans = [];
  for (const z of [4, 30]) MX.forEach((x, k) => {
    box(x, -29, x + MW, -4, z, z + 25, 1.6, 1.3);
    if (k === 2) line("nf lo", [0, 1, 2, 3].map((i) => seg(P(x + MW, -26, z + 5 + i * 5), P(x + MW, -7, z + 5 + i * 5))).join(""));
    const cx = x + MW / 2, cz = z + 12.5;
    line("", poly(circ(10.6, 40).map((q) => P(cx + q.u, -4, cz + q.v))));
    fans.push({ k, cx, cz, el: line("nf lo", ""), hub: line("", poly(circ(2.2, 18).map((q) => P(cx + q.u, -4, cz + q.v)))) });
  });

  // the pipe: out of the modules, over the ground, down the cut face to the store
  box(-6, -3, 2, 5, 0, 7, 1, 1);
  const px = -2;
  line("sil", shape([[px - 2, 4, 2], [px + 2, 4, 2], [px - 2, 4, 5.5], [px + 2, 4, 5.5], [px - 2, Y1 - 1, 2], [px + 2, Y1 - 1, 2], [px - 2, Y1 - 1, 5.5], [px + 2, Y1 - 1, 5.5]]));
  box(px - 4, Y1 - 8, px + 4, Y1 + 0.5, 0, 9, 1.4, 1);
  line("", onY(Y1, px - 2, -33, px + 2, 0, 0.3));

  function draw(t) {
    for (const f of fans) {
      const a = clamp(t * 1.5 - f.k * 0.25, 0, 1) * 5.2 + f.k * 0.5 + (f.cz > 25 ? 0.6 : 0);
      let d = "";
      for (let b = 0; b < 4; b++) {
        const bl = (r, o) => { const w = a + b * Math.PI / 2 + o; return P(f.cx + r * Math.cos(w), -4, f.cz + r * Math.sin(w)); };
        d += poly(fillet([bl(2.4, -0.3), bl(9.4, -0.12), bl(9.4, 0.62), bl(2.4, 0.5)], [0.4, 1.5, 1.5, 0.4], 3));
      }
      f.el.setAttribute("d", d);
    }
    const lv = lerp(FLOOR + 2.5, -31, t), hi = wide(lv), cut = lv > -33.5 ? 2.6 : 0;
    top.setAttribute("d", along(CX - hi, px - cut, lv) + along(px + cut, CX + hi, lv));
    fills.forEach((el, i) => {
      const z = FLOOR + 2.6 + i * 2.5, w = wide(z), n = Math.round(w / 5), s = (2 * w) / n;
      const row = () => Array.from({ length: n }, (_, j) => { const a = CX - w + (j + (i % 2 ? 0.38 : 0)) * s; return along(a, a + s * 0.62, z); }).join("");
      el.setAttribute("d", z < lv - 1.2 ? row() : "");
    });
  }

  const REST = 0.15, sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => {
    const more = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return more;
  });
  bag.add(B.unregister);
  draw(REST);

  // the hit: the pointer's own place on the still frame, never the drawing
  function aim(p) {
    const on = p && p[0] > 30 && p[0] < 370 && p[1] > 16 && p[1] < 308;
    sp.t = on ? clamp((p[0] - 80) / 220, 0, 1) : REST;
    read.textContent = on ? Math.round(lerp(4, 90, sp.t)) + " t" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "carboncapture",
  means: "Stacked fan modules over ground cut open: the fans turn as the pointer crosses, and the store under the rock fills.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 120], [210, 180], [300, 190], null],
  mount,
});
