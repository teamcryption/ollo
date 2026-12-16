/**
 * Angklung: one bamboo frame, a trough on the ground, two posts and a top
 * rail, holding three tuned tubes of falling height. The pointer shakes it:
 * the tube under it jumps up in its slot and its neighbours rattle less,
 * each on its own spring. At rest the middle tube is lifted and bright.
 * The slider is the reach of the rattle, in tube widths.
 *
 * The pattern: a single row, picked by the rest centre's screen x.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-21, 0, 21], HS = [60, 48, 37], R = 8, LIFT = 10, HZ = [523, 659, 784];
const REST = [1.5, 5, 0.8], FAV = 1, ZB = 9, TOP = 80, PX = 36;
const falloff = (u) => (u <= 0 ? 1 : u >= 1 ? 0.12 : 1 - 0.88 * u);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * 22, over = null;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-PX - 4, -12, 0], [PX + 4, 12, 0], [-PX - 4, 12, 0], [PX + 4, -12, 0], [-PX - 4, 0, TOP + 5], [PX + 4, 0, TOP + 5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const disc = (x, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x }));

  // trough, far post, the tubes far to near, near post, top rail
  block(-PX - 4, -12, PX + 4, 12, 4, 1.4, 0, ZB);
  const post = (x) => put(solid(g), prism(P, front, disc(x, 3), disc(x, 2), ZB, TOP));
  post(-PX);
  const tubes = XS.map((x, i) => ({ i, x, h: HS[i], el: solid(g), sp: spring(REST[i], { eps: 0.02 }), drawn: NaN, cx: 0 }));
  post(PX);
  block(-PX - 4, -3.5, PX + 4, 3.5, 3, 1.2, TOP, TOP + 5);
  for (const t of tubes) t.cx = P(t.x, 0, ZB + t.h / 2)[0];

  function draw(t) {
    const d = clamp(t.sp.x, 0, LIFT * 1.2);
    if (d === t.drawn) return;
    t.drawn = d;
    put(t.el, prism(P, front, disc(t.x, R), disc(t.x, R - 1.6), ZB + d, ZB + t.h + d));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tubes) { if (stepS(t.sp, dt)) m = true; draw(t); }
    return m;
  });
  bag.add(B.unregister);
  const box = [P(-PX - 8, 12, 0)[0], P(PX + 8, -12, 0)[0], P(0, 0, TOP + 10)[1], P(PX, 12, 0)[1] + 8];

  function retarget() {
    let hit = null;
    if (over != null) hit = tubes.reduce((a, b) => (Math.abs(b.cx - over) < Math.abs(a.cx - over) ? b : a));
    for (const t of tubes) {
      t.sp.t = !hit ? REST[t.i] : t === hit ? LIFT : LIFT * 0.6 * falloff(Math.abs(t.x - hit.x) / RAD);
      t.el.sil.classList.toggle("hi", hit ? t === hit : t.i === FAV);
    }
    read.textContent = hit ? HZ[hit.i] + " Hz" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = p[0] > box[0] && p[0] < box[1] && p[1] > box[2] && p[1] < box[3] ? p[0] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * 22; if (over != null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "angklung",
  means: "A bamboo angklung: the tube under the pointer jumps in its slot and its neighbours rattle less, each on its own spring.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 2],
  tour: [[168, 113], [200, 166], [232, 201], null],
  mount,
});
