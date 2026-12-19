/**
 * Debris chute: a flared hopper hung from an outrigger beam, and a string of
 * tapered sections below it, each one's narrow foot dropped into the mouth of
 * the next, the last one with a wider skirt. The pointer's height says how
 * far the chute should reach: the sections down to it slide out, staggered
 * from the pointer, and the end section is bright. At rest the chute hangs
 * part way, its lower sections still nested. The slider is the stagger.
 *
 * The pattern: one of many in a single column (riffle, stood up); the hit is
 * on fixed bands at the sections' extended tops, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, proj, ringAt, run, tset, tval, tdone, tween,
  disposer, mk, pointer, register, solid,
} = HL;

const N = 6, TOP0 = 106, L = 16, OUT = 14, IN = 4, RT = 10, RB = 7.5;
const REST = [1, 1, 0.55, 0.2, 0.05, 0], REND = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  const zEnd = TOP0 - (N - 1) * OUT - L;
  fit(C, [[-44, -4, 126], [44, 4, 126], [-14, 14, 126], [14, -14, 126], [-10, 10, zEnd], [10, -10, zEnd]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const secs = [];
  for (let k = N - 1; k >= 0; k--) {
    const s = solid(g);
    const lip = mk("path", { class: "nf sil" }, g);
    secs[k] = { s, lip, e: tween(REST[k]) };
  }
  // the outrigger beam, then the hopper over its middle
  const bt = (x0, x1, z0, z1) => { const pts = []; for (const x of [x0, x1]) for (const y of [-4, 4]) for (const z of [z0, z1]) pts.push(P(x, y, z)); return poly(hull(pts)); };
  const beam = solid(g);
  beam.sil.setAttribute("d", bt(-44, 44, 117, 121));
  beam.cr.setAttribute("d", open([P(-43, 4, 120), P(43, 4, 120)]));
  const hop = solid(g);
  const foot = circ(11, 32), mouth = circ(20, 40), inner = circ(18.6, 40);
  hop.sil.setAttribute("d", poly(hull(ringAt(P, foot, 102).concat(ringAt(P, mouth, 124)))));
  hop.cr.setAttribute("d", poly(ringAt(P, inner, 124)));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(15.5, 40), front), 113)) }, hop.g);
  // the fixed bands: each section's top when the chute is fully out
  const band = Array.from({ length: N }, (_, k) => P(0, 0, TOP0 - k * OUT)[1]);
  let a = -1, lastKey = "";

  const tops = (now) => { const z = [TOP0]; for (let k = 1; k < N; k++) z.push(z[k - 1] - lerp(IN, OUT, tval(secs[k].e, now))); return z; };
  const lerp = (p, q, t) => p + (q - p) * t;

  function draw(now) {
    const z = tops(now), key = z.map((v) => v.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    for (let k = 0; k < N; k++) {
      const last = k === N - 1, zb = last ? z[k] - L : z[k + 1], rb = last ? 9.5 : lerp(RT, RB, (z[k] - zb) / L);
      const top = ringAt(P, circ(RT, 28), z[k]), bot = ringAt(P, circ(rb, 28), zb);
      secs[k].s.sil.setAttribute("d", poly(hull(top.concat(bot))));
      secs[k].s.cr.setAttribute("d", poly(ringAt(P, circ(RT - 1.4, 28), z[k])));
      secs[k].lip.setAttribute("d", k < N - 1 ? open(ringAt(P, run(circ(RT, 28), front), z[k + 1])) : "");
      if (last) secs[k].s.cr.setAttribute("d", poly(ringAt(P, circ(RT - 1.4, 28), z[k])) + open(ringAt(P, run(circ(9.5, 28), front), zb + 3)));
    }
    let end = 0;
    for (let k = 1; k < N; k++) if (secs[k].e.to > 0.5) end = k;
    secs.forEach((s, k) => s.s.sil.classList.toggle("hi", k === (a < 0 ? REND : end)));
    read.textContent = a < 0 ? "rest" : `${((102 - (TOP0 - [0, ...secs.slice(1).map((s) => s.e.to)].reduce((m, t, k) => k ? m + lerp(IN, OUT, t) : 0, 0) - L)) / 10).toFixed(1)} m`;
  }

  const B = register(stage, (dt, now) => { draw(now); return secs.some((s) => !tdone(s.e, now)); });
  bag.add(B.unregister);

  function retarget(na) {
    if (na === a) return;
    a = na;
    const now = performance.now();
    secs.forEach((s, k) => { if (k) tset(s.e, a < 0 ? REST[k] : k <= a ? 1 : 0, now, Math.abs(k - Math.max(a, 0)) * stag); });
    lastKey = "";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.abs(p[0] - 200) > 90) return retarget(-1);
      let n = 0;
      for (let k = 1; k < N; k++) if (p[1] > band[k] - 6) n = k;
      retarget(n);
    },
    leave: () => retarget(-1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(performance.now());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "debrischute",
  means: "A debris chute under its hopper: the pointer's height slides the tapered sections out down to it, staggered.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[200, 150], [200, 236], [200, 280], null],
  mount,
});
