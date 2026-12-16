/**
 * Buchner funnel: a porcelain funnel with its perforated plate, stemmed
 * through a rubber stopper into a conical filter flask with a side arm for
 * the vacuum line. The pointer's height against the flask is the filtrate:
 * its level rises or falls in the flask on a spring and reads in ml. At rest
 * the flask holds a little and the level is bright. The slider is the
 * flask's size.
 *
 * The pattern: a continuous level on a spring; the hit is the pointer's
 * height against the flask's rest axis, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, ringAt, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const FR = 30, NZ = 44, NR = 8.5, LO = 3, HI = 34, REST = 12;
const U = [Math.SQRT1_2, -Math.SQRT1_2];
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rad = (z) => FR - ((FR - NR) * z) / NZ;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-FR, -FR, 0], [FR, FR, 0], [FR, -FR, 0], [-FR, FR, 0], [0, 0, 104], [-24, -24, 100], [24, 24, 100], [28 * U[0], 28 * U[1], 56]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A solid from ring a at za to ring b at zb, its crease the front of `inner` at zb. */
  const taper = (a, za, b, zb, inner) => put(solid(g), {
    sil: poly(hull(ringAt(P, a, za).concat(ringAt(P, b, zb)))),
    crease: inner ? open(ringAt(P, run(inner, front), zb)) : "",
  });

  // the side arm, behind the neck: a short round bar out to the right
  const ring = (c, r) => Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * Math.PI * 2;
    return P(c[0] + r * Math.cos(t) * Math.SQRT1_2, c[1] + r * Math.cos(t) * Math.SQRT1_2, c[2] + r * Math.sin(t));
  });
  const a0 = [0, 0, 55], a1 = [26 * U[0], 26 * U[1], 53];
  put(solid(g), { sil: poly(hull(ring(a0, 2.4).concat(ring(a1, 2.4)))), crease: poly(ring(a1, 2.4)) });

  // the flask: a cone, then its neck
  const body = solid(g);
  body.sil.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, FR), 0).concat(ringAt(P, disc(0, 0, NR), NZ)))));
  const level = mk("path", { class: "nf hi" }, g);
  taper(disc(0, 0, NR), NZ, disc(0, 0, NR), 60, null);
  // the stopper, wider at its top
  taper(disc(0, 0, NR - 0.5, 32), 58, disc(0, 0, NR + 1.5, 32), 66, disc(0, 0, NR, 32));
  // the funnel: a short stem, a cone, a tall bowl
  taper(disc(0, 0, 2.6, 20), 64, disc(0, 0, 2.6, 20), 74, null);
  taper(disc(0, 0, 5, 40), 72, disc(0, 0, 22, 56), 80, null);
  put(solid(g), { sil: poly(hull(ringAt(P, disc(0, 0, 22, 56), 80).concat(ringAt(P, disc(0, 0, 22, 56), 100)))), crease: poly(ringAt(P, disc(0, 0, 20, 56), 100)) });
  // the perforated plate, seen through the open top
  for (const [r, n] of [[0, 1], [7, 6], [14, 12]]) {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + r * 0.1;
      place(flatDot(g, C, 0.9, "dot off"), P(r * Math.cos(t), r * Math.sin(t), 100));
    }
  }

  const lvl = spring(REST);
  let last = NaN, over = false;
  function draw() {
    if (lvl.x === last) return;
    last = lvl.x;
    level.setAttribute("d", open(run(disc(0, 0, rad(lvl.x) - 1.2), front).map((q) => P(q.u, q.v, lvl.x))));
  }
  const B = register(stage, (dt) => { const m = stepS(lvl, dt); draw(); return m; });
  bag.add(B.unregister);

  const ml = (z) => Math.round(((cap * (z - LO)) / (HI - LO)) / 10) * 10;
  const y0 = P(0, 0, 0)[1], dy = P(0, 0, 1)[1] - y0, x0 = P(0, 0, 0)[0];
  function set(on, z) {
    over = on;
    lvl.t = on ? z : REST;
    body.sil.classList.toggle("hi", on); level.classList.toggle("hi", !on);
    read.textContent = on ? `${ml(z)} ml` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const z = (p[1] - y0) / dy;
      if (Math.abs(p[0] - x0) > 80 || z < -20 || z > NZ + 4) return over && set(false);
      set(true, clamp(z, LO, HI));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return { set: (v) => { cap = v; if (over) read.textContent = `${ml(lvl.t)} ml`; }, destroy: bag.dispose };
}

hairline({
  name: "buchnerfunnel",
  means: "A Buchner funnel on a filter flask: the filtrate level rises in the flask to the height the pointer sets, read in ml.",
  rules: [1, 3, 5, 8],
  range: [250, 500, 1000],
  tour: [[200, 250], [200, 198], [200, 225], null],
  mount,
});
