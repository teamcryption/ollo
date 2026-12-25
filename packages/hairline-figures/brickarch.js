/**
 * Brick arch former: two brick piers and a round arch of bricks laid on edge,
 * resting on a timber half-round former held up by two props. The pointer
 * picks a brick along the arch by where it is: the former drops away on its
 * props, that brick lifts out of the ring, and the bricks beside it lift a
 * little, staggered from it. At rest the arch is built on its former and the
 * key brick stands just proud, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the brick
 * whose resting middle is nearest the pointer on screen.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 13, R0 = 22, R1 = 30, ZS = 24, Y0 = 0, Y1 = 10, KEY = 6, DROP = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-36, Y0, 0], [36, Y1, 0], [-36, Y0, ZS + R1 + 8], [36, Y1, ZS + R1 + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the piers, with their brick coursing on the face towards us
  const pier = ([x0, x1]) => {
    const [r, i] = rings(x0, Y0, x1, Y1, 1.6, 0.8);
    const s = solid(g);
    put(s, prism(P, front, r, i, 0, ZS));
    let d = "";
    for (let k = 1; k < 8; k++) {
      const z = k * 3;
      d += seg(P(x0 + 0.8, Y1, z), P(x1 - 0.8, Y1, z));
      const xo = x0 + (k % 2 ? 4 : 8);
      for (let x = xo; x < x1 - 1; x += 8) d += seg(P(x, Y1, z), P(x, Y1, z - 3));
    }
    mk("path", { class: "nf lo", d }, s.g);
  };
  pier([-36, -R0]);

  // the former and its props: a half-round board on a sole plate
  const props = [-13, 13].map(() => solid(g));
  const former = { g: mk("g", {}, g) };
  former.sil = mk("path", { class: "sil" }, former.g);
  former.cr = mk("path", { class: "nf lo" }, former.g);
  pier([R0, 36]);
  const fz = tween(0);
  let fLast = NaN;
  function formerPts(y, f) {
    const pts = [[-R0 + 0.4, ZS - 3 - f]];
    for (let k = 0; k <= 16; k++) { const a = Math.PI - (k / 16) * Math.PI; pts.push([(R0 - 0.4) * Math.cos(a), ZS - f + (R0 - 0.4) * Math.sin(a)]); }
    pts.push([R0 - 0.4, ZS - 3 - f]);
    return pts.map(([x, z]) => P(x, y, z));
  }
  function drawFormer(f) {
    if (f === fLast) return;
    fLast = f;
    [-13, 13].forEach((x, k) => {
      const [r, i] = rings(x - 1.6, 3.4, x + 1.6, 6.6, 0.8, 0.5);
      put(props[k], prism(P, front, r, i, 0, ZS - 3 - f));
    });
    const near = formerPts(Y1 - 2, f), far = formerPts(Y0 + 2, f);
    former.sil.setAttribute("d", poly(hull(near.concat(far))));
    former.cr.setAttribute("d", poly(near) + seg(P(-R0 + 1, Y1 - 2, ZS - 1.6 - f), P(R0 - 1, Y1 - 2, ZS - 1.6 - f)));
  }

  // the bricks of the ring, on edge, each a wedge-ish block lifted along its own radius
  const bricks = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    const a0 = Math.PI - (k / N) * Math.PI - 0.012, a1 = Math.PI - ((k + 1) / N) * Math.PI + 0.012;
    bricks.push({ k, a0, a1, am: (a0 + a1) / 2, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), d: tween(0), last: NaN });
  }
  function drawBrick(b, d) {
    if (d === b.last) return;
    b.last = d;
    const ox = d * Math.cos(b.am), oz = d * Math.sin(b.am);
    const q = [[R0, b.a0], [R0, b.a1], [R1, b.a1], [R1, b.a0]].map(([r, a]) => [ox + r * Math.cos(a), ZS + oz + r * Math.sin(a)]);
    const near = q.map(([x, z]) => P(x, Y1, z)), far = q.map(([x, z]) => P(x, Y0, z));
    b.sil.setAttribute("d", poly(hull(near.concat(far))));
    b.cr.setAttribute("d", open(near.concat([near[0]])));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(fz, now);
    drawFormer(tval(fz, now));
    bricks.forEach((b) => { drawBrick(b, tval(b.d, now)); if (!tdone(b.d, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = bricks.map((b) => P(((R0 + R1) / 2) * Math.cos(b.am), Y1, ZS + ((R0 + R1) / 2) * Math.sin(b.am)));
  function hit([sx, sy]) {
    let best = -1, bd = 22;
    mids.forEach(([x, y], k) => { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bricks.forEach((b, k) => {
      const d = a < 0 ? (k === KEY ? 1.4 : 0) : k === a ? 7 : Math.max(0, 3 - Math.abs(k - a));
      tset(b.d, d, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.sil.classList.toggle("hi", k === (a < 0 ? KEY : a));
    });
    tset(fz, a < 0 ? 0 : DROP, now, 0);
    read.textContent = a < 0 ? "rest" : "brick " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "brickarch",
  means: "A brick arch on its former: the former drops away and the brick under the pointer lifts out, its neighbours a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[151, 118], [190, 117], [227, 158], null],
  mount,
});
