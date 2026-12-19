/**
 * Guzheng: one long zither, a rounded soundboard with a bridge at each end
 * and thirteen strings running its length, each over its own movable bridge
 * set on a slant. The pointer plays it: the string under it swings out
 * deepest and bright, its neighbours ripple less, each on its own spring. At
 * rest one string still sounds. The slider is the reach, in strings.
 *
 * The pattern: a continuous field across one row; the hit is on the plane of
 * the strings at rest, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, proj, prism, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 13, X0 = -72, X1 = 72, W = 20, H = 9, SZ = 12, AMP = 7, GAP = 2.8;
const REST = { 5: 3.4, 4: 1.2, 6: 1.2 }, FAV = 5, SEGS = 14;
const falloff = (u) => (u <= 0 ? 1 : u >= 1 ? 0.08 : 1 - 0.92 * u);
const ys = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * GAP);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * 4, over = null;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[X0, -W, 0], [X1, W, 0], [X0, W, 0], [X1, -W, 0], [X0, -W, SZ + AMP], [X1, W, SZ + AMP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  block(X0, -W, X1, W, 9, 2, 0, H);
  block(X0 + 6, -W + 3, X0 + 10, W - 3, 1.5, 0.6, H, SZ);
  block(X1 - 12, -W + 3, X1 - 8, W - 3, 1.5, 0.6, H, SZ);
  const strings = ys.map((y, i) => {
    const bx = -34 + i * 4.2;
    block(bx - 1.4, y - 0.9, bx + 1.4, y + 0.9, 0.6, 0.3, H, SZ);
    return { i, y, bx, el: null, sp: spring(REST[i] || 0, { eps: 0.02 }), drawn: NaN };
  });
  for (const s of strings) s.el = mk("path", { class: "nf lo" }, g);

  /** One string: straight from the far bridge to its own bridge, then bowed by a toward the near end. */
  function draw(s) {
    const a = clamp(s.sp.x, -AMP, AMP);
    if (a === s.drawn) return;
    s.drawn = a;
    const pts = [P(X0 + 8, s.y, SZ)];
    for (let k = 0; k <= SEGS; k++) {
      const x = s.bx + ((X1 - 10 - s.bx) * k) / SEGS;
      pts.push(P(x, s.y, SZ + a * Math.sin((Math.PI * k) / SEGS)));
    }
    s.el.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of strings) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const hit = over == null ? null : strings[clamp(Math.round(over / GAP + (N - 1) / 2), 0, N - 1)];
    for (const s of strings) {
      s.sp.t = !hit ? REST[s.i] || 0 : s === hit ? AMP : AMP * 0.7 * falloff(Math.abs(s.i - hit.i) / RAD);
      const on = hit ? s === hit : s.i === FAV;
      s.el.setAttribute("class", on ? "nf hi" : "nf lo");
    }
    read.textContent = hit ? Math.round(147 * Math.pow(2, (2 * hit.i) / 12)) + " Hz" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], SZ);
      over = x > X0 && x < X1 && y > -W - 4 && y < W + 4 ? y : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * 4; if (over != null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "guzheng",
  means: "A guzheng zither: the string under the pointer swings out deepest and its neighbours ripple less, each on its own spring.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 2],
  tour: [[86, 130], [245, 184], [314, 193], null],
  mount,
});
