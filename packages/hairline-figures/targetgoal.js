/**
 * Goal staircase: six steps climbing to a summit block with a round target on
 * its side and a flag on its top. The pointer picks a step: it rises, the
 * steps around it rise less, staggered from it, and the flag goes up its pole
 * by as many steps as have been climbed. At rest the stair is gently uneven
 * and the flag waits part way up, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; each step is tested on its own
 * resting top, which never moves.
 */
const {
  Cam, facing, fillet, fit, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, D = 46, SX = 38, SW = 15, SH = 58, POLE = 44, LIFT = [22, 13, 6, 1, 0, 0, 0], REST = [0, 0, 2, 0, 1.5, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2);
  fit(C, [[0, 0, 0], [SX + N * SW, 0, 0], [0, D, 0], [SX + N * SW, D, 0], [18, 23, SH + POLE + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // part 0 is the summit, 1..N the steps down from it, far to near
  const parts = [];
  for (let i = 0; i <= N; i++) {
    const x0 = i ? SX + (i - 1) * SW + 0.5 : 0, x1 = i ? x0 + SW - 0.5 : SX, h = i ? SH - i * 8.2 : SH;
    const [r, n] = rings(x0, 0, x1, D, 1.6, 1.1);
    const s = solid(g);
    parts.push({ i, x0, x1, h, r, n, s, mark: i ? null : mk("path", { class: "nf" }, s.g), z: tween(REST[i]), last: NaN });
    if (!i) parts[0].top = mk("g", {}, g);
  }
  const pole = mk("path", { class: "nf sil" }, parts[0].top);
  const flag = mk("path", { class: "sil" }, parts[0].top), fold = mk("path", { class: "nf lo" }, parts[0].top);
  const fz = tween(16);
  let flagKey = "";

  const ringOn = (cx, cz, r) => {
    const pts = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(P(cx + r * Math.cos(a), D, cz + r * Math.sin(a))); }
    return poly(pts);
  };
  function draw(p, z) {
    if (z === p.last) return;
    p.last = z;
    put(p.s, prism(P, front, p.r, p.n, 0, p.h + z));
    if (p.mark) p.mark.setAttribute("d", ringOn(19, 33 + z, 14) + ringOn(19, 33 + z, 9) + ringOn(19, 33 + z, 4));
  }
  function drawFlag(lift, f) {
    const key = lift.toFixed(2) + "," + f.toFixed(2);
    if (key === flagKey) return;
    flagKey = key;
    const b = SH + lift, z = b + f;
    pole.setAttribute("d", seg(P(18, 23, b), P(18, 23, b + POLE)));
    const wave = (t) => 2.2 * Math.sin(t * Math.PI * 2), up = [], dn = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; up.push([18 + 30 * t, 23 - wave(t), z + 17 - 3 * t]); dn.unshift([18 + 30 * t, 23 - wave(t), z + 3 * t]); }
    const pts = up.concat([[42, 23, z + 8.5]], dn).map((q) => P(...q));
    flag.setAttribute("d", poly(fillet(pts, pts.map(() => 0.8), 2)));
    fold.setAttribute("d", open([P(22, 23 - wave(4 / 30), z + 14), P(22, 23 - wave(4 / 30), z + 2.6)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(fz, now);
    for (const p of parts) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    drawFlag(tval(parts[0].z, now), tval(fz, now));
    return moving;
  });
  bag.add(B.unregister);

  /** Each step on its own resting top: the one that puts the pointer nearest its middle. */
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (const p of parts) {
      const [x, y] = unproj(C, sx, sy, p.h);
      const dx = Math.abs(x - (p.x0 + p.x1) / 2) - (p.i ? 0 : 11), dy = Math.max(0, Math.abs(y - D / 2) - D / 2);
      const d = Math.max(dx, 0) + dy * 0.7;
      if (d < bd) { bd = d; best = p.i; }
    }
    return bd < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const p of parts) {
      const d = Math.abs(p.i - from);
      tset(p.z, a < 0 ? REST[p.i] : LIFT[d] * (p.i ? 1 : 0.5), now, from < 0 ? 0 : d * stag);
      p.s.sil.classList.toggle("hi", p.i === a);
    }
    tset(fz, a < 0 ? 16 : ((N - a) / N) * (POLE - 18), now, 0);
    flag.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : a === 0 ? "summit" : N - a + 1 + (a === N ? " step" : " steps");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "targetgoal",
  means: "A stair to a summit with a target and a flag: the step under the pointer rises, its neighbours follow, and the flag climbs its pole.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[279, 276], [216, 202], [136, 120], null],
  mount,
});
