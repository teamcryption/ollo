/**
 * Hop press: a timber press, two posts on a base plate under a crossbeam, a
 * screw through the beam with a turning bar on top, and the platen on the
 * screw's end pressing a hop pocket, a tall sack standing on the base. The
 * pointer's height over the press is how far it is screwed down: the platen
 * descends on a spring, the bar turns with it, and the pocket squats and
 * swells. At rest the pocket is half packed, the platen bright. The slider is
 * how deep the press may go.
 *
 * The pattern: a continuous level (spring); the hit is on fixed screen bands
 * taken from the frame, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 5, ZT = 84, ZH = 92, TOP = 68, REST = 0.35;
const spin = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-36, -18, 0], [36, 18, 0], [36, -18, 0], [-36, 18, 0], [0, 0, ZH + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-36, -18, 36, 18, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  const [lr, li] = rings(-31, -4.5, -22, 4.5, 2.5, 1);
  put(solid(g), prism(P, front, lr, li, ZB, ZT));
  const pocket = solid(g), platen = solid(g), screw = solid(g);
  const [rr, ri] = rings(22, -4.5, 31, 4.5, 2.5, 1);
  put(solid(g), prism(P, front, rr, ri, ZB, ZT));
  const [tr, ti] = rings(-36, -6.5, 36, 6.5, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZT, ZH));
  put(solid(g), prism(P, front, circ(2.2, 16), null, ZH, ZH + 7));
  const bar = solid(g);
  put(solid(g), prism(P, front, circ(3.6, 20), circ(2.7, 20), ZH + 7, ZH + 10));

  const t = spring(REST);
  let last = NaN;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const pz = lerp(TOP, 26, t.x), r = 13 + t.x * 4;
    put(pocket, { sil: prism(P, front, circ(r, 40), null, ZB, pz).sil, crease: open(ringAt(P, run(circ(r, 40), front), lerp(ZB, pz, 0.5))) });
    put(platen, prism(P, front, circ(16.5, 48), circ(15.3, 48), pz, pz + 3));
    put(screw, prism(P, front, circ(2.2, 16), null, pz + 3, ZT));
    const [hr, hi] = [rrect(-17, -1.6, 17, 1.6, 1.5, 4), rrect(-16.4, -1, 16.4, 1, 0.9, 4)].map((q) => spin(q, 0.6 + t.x * 4));
    put(bar, prism(P, front, hr, hi, ZH + 7.5, ZH + 10));
  }
  platen.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx, yt] = P(0, 0, ZT), yb = P(0, 0, ZB + 10)[1];
  function set(v) {
    t.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round((lerp(TOP, 26, v) - ZB) * 3) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - cx) > 95 || sy < yt - 50 || sy > yb + 50) return set(null);
      set(clamp((sy - yt) / (yb - yt), 0, 1) * depth);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "hoppress",
  means: "A hop press: the screw drives the platen down to the pointer's height, packing the hop pocket under it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 196], [200, 224], [200, 110], null],
  mount,
});
