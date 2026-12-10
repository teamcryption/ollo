/**
 * Beetling engine: a cloth roller lying between two posts, and above it a
 * row of eight wooden beetles standing through a guide beam, each ready to
 * drop onto the cloth. The pointer picks a beetle by where it stands: it
 * lifts high for its blow, the beetles beside it lift less, staggered from
 * it. At rest the beetles stand at uneven heights, one bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the beetle
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, STEP = 8, BW = 5, R = 10, ZC = 12, YC = 12, BL = 44, LIFT = 20;
const L = 4 + N * STEP, ZB = ZC + R + 1, BEAM = ZB + 24;
const REST = [2, 8, 0, 5, 11, 1, 6, 3], FAV = 4, BPM = [60, 66, 72, 78, 84, 90, 96, 102];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-7, YC - 7, 0], [L + 7, YC + 7, 0], [L + 7, YC - 7, 0], [-7, YC + 7, 0], [0, YC, ZB + LIFT + BL], [L, YC, ZB + LIFT + BL]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const post = (x0) => box(solid(g), x0, YC - 7, x0 + 5, YC + 7, 0, BEAM + 6, 2, 0.8);

  post(-7);
  // the roller: a cylinder along x, its near end as the crease
  const circle = (x, r) => { const p = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; p.push(P(x, YC + r * Math.cos(t), ZC + r * Math.sin(t))); } return p; };
  put(solid(g), { sil: poly(hull(circle(0, R).concat(circle(L, R)))), crease: poly(circle(L, R - 1.4)) });

  const bs = [];
  for (let k = 0; k < N; k++) bs.push({ k, x: 4 + k * STEP, el: solid(g), z: tween(REST[k]), last: NaN });
  box(solid(g), -7, YC - 5, L + 7, YC + 5, BEAM, BEAM + 5, 2, 0.8);
  post(L + 2);

  function draw(b, z) {
    if (z === b.last) return;
    b.last = z;
    box(b.el, b.x, YC - 3, b.x + BW, YC + 3, ZB + z, ZB + z + BL, 1.2, 0.6);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bs) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bs.map((b) => P(b.x + BW / 2, YC, ZB + REST[b.k] + BL / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 12 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bs.forEach((b, k) => {
      const d = Math.abs(k - a);
      tset(b.z, a < 0 ? REST[k] : Math.max(0, LIFT - d * 6), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : BPM[a] + "/min";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "beetlingengine",
  means: "A beetling engine: the wooden beetle under the pointer lifts high over the cloth roller, its neighbours lifting less.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[151, 122], [207, 150], [249, 170], null],
  mount,
});
