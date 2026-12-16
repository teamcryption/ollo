/**
 * Point load tester: a rock-testing press. A base with a hydraulic jack, two
 * round columns, a crosshead carrying a downward cone, and a rising cone on
 * the jack's ram with a rock lump between the two points. The pointer's
 * height over the press closes the platens: the ram rises and lifts the rock
 * into the upper cone, and the read-out gives the load. At rest the rock sits
 * just short of the upper point, bright. The slider is the press's capacity.
 *
 * The pattern: a continuous value on a spring, read from the pointer's screen
 * height against the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** An oriented rounded box: centre c, unit axes ex ey ez, half sizes; the crease sits on the +ez face. */
function obox(P, c, ex, ey, ez, hx, hy, hz, r, b = 1) {
  const at = (rg, w) => rg.map((q) => P(...[0, 1, 2].map((j) => c[j] + ex[j] * q.u + ey[j] * q.v + ez[j] * w)));
  const ring = rrect(-hx, -hy, hx, hy, r), inner = rrect(-hx + b, -hy + b, hx - b, hy - b, Math.max(0.3, r - b));
  const keep = (q) => dot3([0, 1, 2].map((j) => ex[j] * q.nu + ey[j] * q.nv), V) > 0;
  return { sil: poly(hull(at(ring, -hz).concat(at(ring, hz)))), crease: open(at(run(inner, keep), hz)) };
}

const S2 = Math.SQRT1_2, EX = [S2, -S2, 0], EY = [S2, S2, 0], EZ = [0, 0, 1];
const TRAVEL = 24, REST = 4, TIP = 88;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-36 * S2, 36 * S2, 0], [36 * S2, -36 * S2, 0], [-16, -16, 0], [16, 16, 0], [-32 * S2, 32 * S2, 118], [32 * S2, -32 * S2, 118]], 200, 166);
  const P = proj(C);
  const front = (q) => q.nu * S2 + q.nv * S2 >= -1e-6;
  const g = mk("g", {}, svg);
  put(solid(g), obox(P, [0, 0, 4], EX, EY, EZ, 46, 22, 4, 6, 1.6));
  for (const s of [-30, 30]) put(solid(g), prism(P, front, disc(s * S2, -s * S2, 4.2, 20), disc(s * S2, -s * S2, 3, 20), 8, 104));
  put(solid(g), prism(P, front, disc(0, 0, 13), disc(0, 0, 11.4), 8, 30));
  const ram = solid(g), lower = solid(g), rock = solid(g), upper = solid(g);
  put(solid(g), obox(P, [0, 0, 110], EX, EY, EZ, 40, 10, 6, 4, 1.4));
  // the upper cone hangs from the crosshead: fixed
  const cone = (z0, z1, r) => poly(hull(ringAt(P, disc(0, 0, r, 24), z0).concat(ringAt(P, disc(0, 0, 1.2, 12), z1))));
  upper.sil.setAttribute("d", cone(104, TIP, 8));
  const lump = (z0) => {
    const lv = [[5, 0], [11, 3.5], [12.5, 8], [10, 12.5], [5, 15.5]], pts = [];
    for (const [r, z] of lv) pts.push(...circ(r, 20).map((q, i) => { const t = (i / 20) * 6.283, k = 1 + 0.16 * Math.sin(3 * t + z) + 0.08 * Math.cos(5 * t); return P(q.u * k + 1, q.v * k, z0 + z); }));
    return { sil: poly(hull(pts)), crease: open(ringAt(P, run(disc(1, 0, 10.6, 20), front), z0 + 8)) };
  };
  const lift = spring(REST);
  let last = NaN, on = false;
  function draw(L) {
    if (L === last) return;
    last = L;
    put(ram, prism(P, front, disc(0, 0, 8, 28), disc(0, 0, 6.6, 28), 30, 34 + L));
    lower.sil.setAttribute("d", cone(34 + L, 48 + L, 8));
    put(rock, lump(48 + L));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(clamp(lift.x, 0, TRAVEL)); return m; });
  bag.add(B.unregister);

  const yLo = P(0, 0, 40)[1], yHi = P(0, 0, 106)[1], cx = P(0, 0, 0)[0];
  function setLift(c) {
    on = c !== null;
    lift.t = on ? c * TRAVEL : REST;
    rock.sil.classList.toggle("hi", !on);
    lower.sil.classList.toggle("hi", on);
    const k = on ? c * c * 12 * cap : 0;
    read.textContent = on ? `${k.toFixed(1)} kN` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => setLift(Math.abs(sx - cx) < 80 && sy > yHi - 30 && sy < yLo + 70 ? clamp((yLo - sy) / (yLo - yHi), 0, 1) : null),
    leave: () => setLift(null),
  }));
  draw(REST);
  setLift(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { cap = v; }, destroy: bag.dispose };
}

hairline({
  name: "pointload",
  means: "A rock press: the pointer's height lifts the ram, closing the two cones on the rock lump, and the read-out gives the load.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 2],
  tour: [[200, 190], [200, 140], [200, 95], null],
  mount,
});
