/**
 * Friabilator: a friability tester, a motor housing on a base plate with a
 * clear drum on its axle, a curved baffle inside the drum and a handful of
 * tablets lying in it. The pointer is which way the drum turns: it rotates
 * toward the pointer on a spring, the baffle sweeping round, and the tablets
 * tumble after it, each carried a different way so they spread. At rest the
 * drum sits a little turned, the baffle bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit reads
 * the pointer against the drum's fixed centre on screen.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 28, CZ = 40, YB = -16, YF = -4, REST = 0.45, MAX = 2.6;
const TAB = [[-0.5, 0.55], [-0.25, 0.75], [0, 0.95], [0.22, 0.65], [0.45, 0.85], [-0.1, 0.45]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-32, -40, 0], [32, 8, 0], [-32, 8, 0], [32, -40, 0], [0, -30, 70], [-R, YF, CZ + R], [R, YB, CZ + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (y, r, a0 = 0, n = 48) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return P(r * Math.cos(a), y, CZ + r * Math.sin(a)); });

  // the base plate and the motor housing behind the drum, with its switch panel
  put(solid(g), prism(P, front, ...rings(-32, -40, 32, 8, 6, 1.6), 0, 4));
  const house = solid(g);
  put(house, prism(P, front, ...rings(-24, -38, 24, -22, 5, 1.4), 4, 70));
  // the hub on its axle, then the drum: a short cylinder across y
  mk("path", { class: "", d: poly(hull(disc(-22, 6, 0, 24).concat(disc(YB, 6, 0, 24)))) }, g);
  mk("path", { class: "sil", d: poly(hull(disc(YB, R).concat(disc(YF, R)))) }, g);
  mk("path", { class: "nf lo", d: poly(disc(YF, R - 2.5)) }, g);
  const baffle = mk("path", { class: "nf hi" }, g);
  const tabs = TAB.map(() => mk("path", { class: "" }, g));
  mk("path", { class: "", d: poly(disc(YF, 4.5, 0, 24)) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(th) {
    if (th === last) return;
    last = th;
    const b = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, rr = 5 + t * (R - 7.5), a = th + t * 0.9; b.push(P(rr * Math.cos(a), YF, CZ + rr * Math.sin(a))); }
    const t2 = b.slice().reverse().map((_, i) => { const t = 1 - i / 16, rr = 5 + t * (R - 7.5), a = th + t * 0.9 + 0.12; return P(rr * Math.cos(a), YF, CZ + rr * Math.sin(a)); });
    baffle.setAttribute("d", poly(b.concat(t2)));
    TAB.forEach(([off, f], i) => {
      const a = -Math.PI / 2 + off + (th - REST) * f, rr = R - 6.5, cx = rr * Math.cos(a), cz = CZ + rr * Math.sin(a), pts = [];
      for (let k = 0; k < 16; k++) { const q = (k / 16) * Math.PI * 2; pts.push(P(cx + 3.4 * Math.cos(q), YF - 0.5, cz + 2.2 * Math.sin(q))); }
      tabs[i].setAttribute("d", poly(pts));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const [cx, cy] = P(0, (YB + YF) / 2, CZ), span = R * 2.4 * 1.6;

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round((Math.abs(over) / MAX) * 25) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - cx) > span || Math.abs(sy - cy) > span ? null : clamp(((cx - sx) / (R * 2.4)) * MAX, -MAX, MAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "friabilator",
  means: "A friability tester: the clear drum turns toward the pointer, its baffle sweeping round and the tablets tumbling after.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[146, 131], [227, 172], [180, 140], null],
  mount,
});
