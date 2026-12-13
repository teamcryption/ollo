/**
 * Paratrooper: the fairground ride, a round deck, a mast with a hub, and a
 * wheel of eight spokes, each carrying a seat hung under an umbrella canopy.
 * The pointer tilts the wheel up: the higher the pointer, the steeper the
 * wheel leans, while the seats keep hanging straight down. At rest the wheel
 * leans a little and one seat is bright. The slider is how quickly the wheel
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring, on one angle); the hit is
 * a fixed band of the frame, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, R = 42, HUB = 60, MAXT = 42, REST_T = 12, FAV = 2, RD = 58;
const A = [Math.SQRT1_2, Math.SQRT1_2, 0], Wv = [Math.SQRT1_2, -Math.SQRT1_2, 0];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const tip = (k, deg) => {
  const f = (k / N) * Math.PI * 2, t = (deg * Math.PI) / 180, c = R * Math.cos(f), s = R * Math.sin(f);
  return [c * A[0] + s * Math.cos(t) * Wv[0], c * A[1] + s * Math.cos(t) * Wv[1], HUB + s * Math.sin(t)];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const ext = [[-RD, -RD, 0], [RD, RD, 0], [RD, -RD, 0], [-RD, RD, 0]];
  for (let k = 0; k < N; k++) for (const d of [0, MAXT, -MAXT]) { const p = tip(k, d); ext.push([p[0], p[1], p[2] + 10], [p[0], p[1], p[2] - 18]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const deck = solid(g);
  put(deck, prism(P, front, circ(RD, 72), circ(RD - 2, 72), 0, 4));
  const mast = mk("g", {}, g);
  put(solid(mast), prism(P, front, circ(4, 24), null, 4, HUB - 3));
  put(solid(mast), prism(P, front, circ(7, 32), circ(5.8, 32), HUB - 3, HUB + 3));
  const wheel = mk("g", {}, g);
  const spokes = mk("path", { class: "nf lo" }, wheel), rim = mk("path", { class: "nf sil" }, wheel);
  const [sr, si] = rings(-4, -4, 4, 4, 1.6, 0.8);
  const seats = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    const rod = mk("path", { class: "nf lo" }, grp), seat = solid(grp), can = solid(grp);
    return { k, grp, rod, seat, can, d: 0 };
  });

  const sp = spring(REST_T, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, orderKey = "";
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-3) return;
    drawn = t;
    const tips = seats.map((s) => tip(s.k, t));
    const hub = P(0, 0, HUB);
    spokes.setAttribute("d", tips.map((p) => seg(hub, P(...p))).join(""));
    const ringPts = Array.from({ length: 48 }, (_, i) => P(...tip((i / 48) * N, t)));
    rim.setAttribute("d", poly(ringPts));
    seats.forEach((s, k) => {
      const [x, y, z] = tips[k];
      s.d = x + y;
      s.rod.setAttribute("d", seg(P(x, y, z), P(x, y, z - 10)));
      put(s.seat, prism(P, front, sr.map((q) => ({ ...q, u: q.u + x, v: q.v + y })), si.map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z - 15, z - 9));
      s.can.sil.setAttribute("d", poly(hull(ringAt(P, disc(x, y, 6.5), z + 1).concat([P(x, y, z + 9)]))));
    });
    const sorted = [...seats].sort((a, b) => a.d - b.d);
    const key = sorted.map((s) => s.k).join("");
    if (key !== orderKey) {
      orderKey = key;
      const back = sorted.filter((s) => s.d < 0).map((s) => s.grp), fr = sorted.filter((s) => s.d >= 0).map((s) => s.grp);
      g.append(deck.g, ...back, mast, wheel, ...fr);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(0, 0, 0)[1];
  function aim(p) {
    const on = !!p;
    sp.t = on ? clamp((base + 10 - p[1]) / 190, 0, 1) * MAXT : REST_T;
    seats.forEach((s) => s.can.sil.classList.toggle("hi", !on && s.k === FAV));
    rim.classList.toggle("hi", on);
    read.textContent = on ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => aim(Math.abs(p[0] - 200) < 170 && p[1] > 20 && p[1] < 300 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "paratrooper",
  means: "A paratrooper fairground ride: the higher the pointer, the further its wheel of hanging seats tilts up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [160, 120], [240, 60], null],
  mount,
});
