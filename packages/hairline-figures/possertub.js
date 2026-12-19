/**
 * Dolly tub with posser: a ribbed washing tub, a little wider at the rim,
 * and the posser standing in it, a long shaft with a crossbar grip on top
 * and a perforated bell at its foot. The pointer is the hand on the grip:
 * the nearer it comes to the tub, the deeper the posser plunges, on a spring.
 * At rest the posser stands raised, its bell at the rim, the grip bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous depth (terrain's falloff, on one value); the hit
 * is the distance to the tub mouth at rest, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RB = 21, RT = 25, H = 34, BELL = 9, SHAFT = 52, REST = 3, MAXD = 24, REACH = 120;
const disc = (r, n = 48) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0], [0, 0, H - REST + SHAFT + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the tub: wall from a narrower foot to the rim, the opening, three ribs
  const foot = ringAt(P, disc(RB), 0), top = ringAt(P, disc(RT), H);
  mk("path", { class: "sil", d: poly(hull(foot.concat(top))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(RT - 2), H)) }, g);
  const posser = mk("g", {}, g);
  const bell = solid(posser), shaft = solid(posser), grip = solid(posser);
  const holes = [0, 1, 2].map(() => flatDot(posser, C, 0.9, "dot off"));
  // the front wall again, over the posser: rim front, the ribs, the foot front
  const fr = run(disc(RT), front), fb = run(disc(RB), front);
  const wallPts = fr.map((q) => P(q.u, q.v, H)).concat(fb.slice().reverse().map((q) => P(q.u, q.v, 0)));
  mk("path", { class: "fo", d: poly(wallPts) }, g);
  mk("path", { class: "nf sil", d: poly(hull(foot.concat(top))) }, g);
  const ribs = [];
  for (const z of [9, 17, 25]) {
    const r = RB + (RT - RB) * (z / H);
    ribs.push("M" + run(disc(r + 0.6), front).map((q) => P(q.u, q.v, z).join(",")).join("L"));
  }
  mk("path", { class: "nf lo", d: ribs.join("") }, g);
  mk("path", { class: "nf lo", d: "M" + fr.map((q) => P(q.u * (RT - 2) / RT, q.v * (RT - 2) / RT, H).join(",")).join("L") }, g);
  const mid = P(0, 0, H + 14);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const d = sp.x;
    if (Math.abs(d - drawn) < 1e-3) return;
    drawn = d;
    const z0 = H - 4 - d;
    const b0 = ringAt(P, disc(BELL, 32), z0), b1 = ringAt(P, disc(4, 24), z0 + 6);
    bell.sil.setAttribute("d", poly(hull(b0.concat(b1))));
    bell.cr.setAttribute("d", "");
    [[-4, 3], [3, 4], [5, -3]].forEach(([u, v], i) => place(holes[i], P(u * 0.9, v * 0.9, z0 + 2.5)));
    put(shaft, prism(P, front, disc(1.4, 16), null, z0 + 6, z0 + SHAFT));
    const [gr, gi] = rings(-10, -1.8, 10, 1.8, 1.6, 0.6);
    put(grip, prism(P, front, gr, gi, z0 + SHAFT, z0 + SHAFT + 3.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    grip.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(over) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const r = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
      // a falloff with a floor: full depth over the tub, easing out to the reach
      const f = clamp(1 - (r - 30) / (REACH - 30), 0, 1);
      over = r > REACH ? null : REST + (MAXD - REST) * f * f * (3 - 2 * f);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "possertub",
  means: "A ribbed dolly tub with a posser in it: the posser plunges deeper into the tub as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 90], [200, 110], [200, 71], null],
  mount,
});
