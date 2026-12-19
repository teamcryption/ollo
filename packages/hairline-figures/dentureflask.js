/**
 * Denture flask: a round two-part flask standing in its clamp, a base plate,
 * two posts and a bridge, with a screw down through the bridge onto a press
 * disc and a tommy bar across its head. The pointer's place along the clamp
 * is how far the screw is wound: the bar turns, the screw drives down and the
 * gap between the flask's halves closes, on a spring. At rest the flask
 * stands half open, the tommy bar bright. The slider is the rest winding.
 *
 * The pattern: a continuous input (camera slider's spring); the hit is the
 * pointer's screen x across the resting footprint.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, ZB = 14, LT = 13, PX = 40, ZBAR = 64, BART = 8, ZK = 80, TURNS = 4;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let restT = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-48, -32, -6], [48, 32, -6], [48, -32, -6], [-48, 32, -6], [0, 0, ZK + 9], [-21, 0, ZK + 6], [21, 0, ZK + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let a, b;
  [a, b] = rings(-48, -32, 48, 32, 9, 2);
  put(solid(g), prism(P, front, a, b, -6, 0));
  [a, b] = rings(-PX - 4, -7, -PX + 4, 7, 3, 1);
  put(solid(g), prism(P, front, a, b, 0, ZBAR));
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 1.6, 48), 0, ZB));
  const lid = solid(g), disc = solid(g), screwLo = solid(g);
  [a, b] = rings(PX - 4, -7, PX + 4, 7, 3, 1);
  put(solid(g), prism(P, front, a, b, 0, ZBAR));
  [a, b] = rings(-PX - 5, -8, PX + 5, 8, 4, 1.4);
  put(solid(g), prism(P, front, a, b, ZBAR, ZBAR + BART));
  put(solid(g), prism(P, front, circ(3, 20), circ(2, 20), ZBAR + BART, ZK));
  put(solid(g), prism(P, front, circ(5, 24), circ(3.6, 24), ZK - 2, ZK + 4));
  const bar = solid(g);
  bar.sil.classList.add("hi");

  const sp = spring(restT);
  let last = NaN;
  function draw(t) {
    t = Math.round(t * 10) / 10;
    if (t === last) return;
    last = t;
    const u = clamp(t / 100, 0, 1), gap = lerp(9, 0.6, u), z0 = ZB + gap, z1 = z0 + LT;
    put(lid, prism(P, front, circ(R, 48), circ(R - 1.6, 48), z0, z1));
    put(disc, prism(P, front, circ(13, 32), circ(11.6, 32), z1, z1 + 3));
    put(screwLo, prism(P, front, circ(3, 20), circ(2, 20), z1 + 3, ZBAR + 1));
    const ang = 0.5 + u * TURNS * Math.PI * 2;
    put(bar, prism(P, front, turn(rrect(-21, -2.2, 21, 2.2, 2.2, 6), ang), turn(rrect(-20.2, -1.4, 20.2, 1.4, 1.4, 6), ang), ZK, ZK + 3.4));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);

  function move([sx, sy]) {
    // the hit: the pointer's screen x across the clamp's resting footprint, which never moves
    const x0 = P(-48, 32, 0)[0], x1 = P(48, -32, 0)[0];
    if (sx < x0 - 30 || sx > x1 + 30 || sy < 20 || sy > 300) return leave();
    sp.t = clamp(((sx - x0) / (x1 - x0)) * 100, 0, 100);
    read.textContent = ((sp.t / 100) * TURNS).toFixed(1) + " turns";
    B.wake();
  }
  function leave() { sp.t = restT; read.textContent = "rest"; B.wake(); }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { restT = v; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "dentureflask",
  means: "A denture flask in its clamp: the screw winds down toward the pointer's place, closing the gap between the flask halves.",
  rules: [1, 3, 5, 8],
  range: [0, 35, 100],
  tour: [[271, 221], [120, 205], [313, 226], null],
  mount,
});
