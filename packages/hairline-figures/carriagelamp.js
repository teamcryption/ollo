/**
 * Carriage lamp: a square coach lantern on its socket, four corner posts with
 * glass between them, a front glass door on a hinge, a tapered roof and a
 * chimney. The pointer is a hand reaching for it: the nearer it comes, the
 * wider the door swings and the higher the flame climbs, on one spring. At
 * rest the door stands ajar over a low flame, the one bright mark. The slider
 * is how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 11.5, Z0 = 15, Z1 = 45, HX = 12, HY = 12.5, DW = 22, MAX = 110, H0 = 6, H1 = 17, REACH = 95, T0 = 0.2;
const rad = Math.PI / 180;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.9);
  const ox = HX + DW * Math.cos(70 * rad), oy = HY + DW * Math.sin(70 * rad);
  fit(C, [[-14, -14, 0], [14, 14, 0], [14, -14, 0], [-14, 14, 0], [0, 0, Z1 + 21], [ox, oy, Z1], [ox, oy, Z0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 3.6, 24), null, 0, 10));
  let [r, i] = rings(-13, -13, 13, 13, 3, 1.2);
  put(solid(g), prism(P, front, r, i, 10, Z0));
  const post = (x, y) => put(solid(g), prism(P, front, disc(x, y, 1.3, 12), null, Z0, Z1));
  const pane = (pts) => mk("path", { class: "nf lo", d: poly(fillet(pts, [1.5, 1.5, 1.5, 1.5])) }, g);
  const a0 = Z0 + 1.5, a1 = Z1 - 1.5, b0 = -H + 1.5, b1 = H - 1.5;
  post(-H, -H);
  pane([P(-H, b0, a0), P(-H, b1, a0), P(-H, b1, a1), P(-H, b0, a1)]);
  pane([P(b0, -H, a0), P(b1, -H, a0), P(b1, -H, a1), P(b0, -H, a1)]);
  post(H, -H); post(-H, H);
  put(solid(g), prism(P, front, disc(0, 0, 2.2, 16), null, Z0, Z0 + 3));
  const flame = mk("path", { class: "sil hi" }, g);
  pane([P(H, b0, a0), P(H, b1, a0), P(H, b1, a1), P(H, b0, a1)]);
  post(H, H);
  const door = mk("path", { class: "nf sil" }, g), glass = mk("path", { class: "nf lo" }, g);
  // the roof: a rim, a tapered hood, the chimney and its cap
  [r, i] = rings(-14, -14, 14, 14, 3, 1.2);
  put(solid(g), prism(P, front, r, i, Z1, Z1 + 3));
  const foot = rrect(-13, -13, 13, 13, 4, 6), top = rrect(-4.5, -4.5, 4.5, 4.5, 2, 6), inner = rrect(-3.5, -3.5, 3.5, 3.5, 1.5, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, Z1 + 3).concat(ringAt(P, top, Z1 + 11)))), crease: open(ringAt(P, run(inner, front), Z1 + 11)) });
  put(solid(g), prism(P, front, disc(0, 0, 3.2, 20), null, Z1 + 11, Z1 + 18));
  put(solid(g), prism(P, front, disc(0, 0, 5.2, 24), disc(0, 0, 4, 24), Z1 + 18, Z1 + 20));

  const t = spring(T0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(t.x - drawn) < 0.002) return;
    drawn = t.x;
    const a = (180 - t.x * MAX) * rad, c = Math.cos(a), s = Math.sin(a);
    const at = (u, z) => P(HX + c * u, HY + s * u, z);
    door.setAttribute("d", poly(fillet([at(0, Z0 + 0.5), at(DW, Z0 + 0.5), at(DW, Z1 - 0.5), at(0, Z1 - 0.5)], [1.5, 1.5, 1.5, 1.5])));
    glass.setAttribute("d", poly(fillet([at(2.5, Z0 + 3), at(DW - 2.5, Z0 + 3), at(DW - 2.5, Z1 - 3), at(2.5, Z1 - 3)], [1, 1, 1, 1])));
    const h = H0 + (H1 - H0) * t.x, L = [], R = [], base = Z0 + 3;
    for (let k = 0; k <= 12; k++) {
      const q = k / 12, w = 3 * Math.sin(Math.PI * Math.pow(q, 0.55)) * (1 - 0.25 * q), z = base + h * q;
      L.push(P(-w * 0.707, w * 0.707, z)); R.push(P(w * 0.707, -w * 0.707, z));
    }
    flame.setAttribute("d", poly(L.concat(R.reverse())));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    t.t = v == null ? T0 : v;
    read.textContent = v == null ? "rest" : Math.round(v * MAX) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      aim(d > REACH ? null : clamp((REACH - d) / (REACH - 20), 0.05, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "carriagelamp",
  means: "A coach lantern: the nearer the pointer, the wider its glass door swings and the higher the flame climbs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[167, 173], [200, 200], [230, 150], null],
  mount,
});
