/**
 * Cloud platform: a thick cloud held over a row of four server blocks on one
 * base, a link post standing from each block up into the cloud with a lamp on
 * it. The pointer picks a block: the blocks up to it rise in turn and their
 * lamps come on, while the cloud eases up to make room. At rest the second
 * block stands raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the block
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 38, BW = 30, BD = 38, BH = [22, 28, 18, 24], X1 = N * STEP + 4, Y1 = 54;
const UP = 15, REST = [2, 11, 0, 5], FAV = 1, CZ = 62, CUP = 9, CY0 = 13, CY1 = 41;
// the cloud's lobes on its face, [x, z, r], over a flat round-ended foot
const LOBES = [[40, 16, 16], [66, 29, 22], [99, 24, 19], [121, 14, 14]], FOOT = [24, 0, 135, 22, 11];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-3, -3, -5], [X1 + 3, Y1 + 3, -5], [X1 + 3, -3, -5], [-3, Y1 + 3, -5], [66, CY0, CZ + CUP + 51], [40, CY0, CZ + CUP + 32]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  block(-3, -3, X1 + 3, Y1 + 3, 6, 1.8, -5, 0);

  // each post stands on its block's top, so it is painted after it
  const items = BH.map((h, k) => {
    const el = solid(g), face = mk("path", { class: "nf lo" }, el.g);
    const lamps = [0, 1].map(() => mk("circle", { r: 1.5, class: "dot off" }, el.g));
    return { k, x: 6 + k * STEP, h, el, face, lamps, post: solid(g), ball: mk("circle", { r: 3.6, class: "dot off" }, g), z: tween(REST[k]), last: NaN };
  });

  function draw(it, z, lift) {
    const x0 = it.x, x1 = it.x + BW, y0 = 8, y1 = 8 + BD, t = it.h + z, xm = (x0 + x1) / 2;
    block(x0, y0, x1, y1, 4, 1.8, 0, t, it.el);
    let d = "";
    for (let s = 1; s * 8 < t - 2; s++) d += seg(P(x0 + 3, y1, t - s * 8), P(x1 - 3, y1, t - s * 8)) + seg(P(x1, y1 - 3, t - s * 8), P(x1, y0 + 3, t - s * 8));
    it.face.setAttribute("d", d);
    it.lamps.forEach((l, i) => place(l, P(x0 + 6 + i * 5, y1, t - 4.4)));
    const c = circ(2.4, 20).map((q) => ({ ...q, u: q.u + xm, v: q.v + 27 }));
    put(it.post, prism(P, front, c, null, t, CZ + lift + 4));
    place(it.ball, P(xm, 29, (t + CZ + lift) / 2 - 3));
  }

  // the cloud: one outline round its lobes, found by casting rays from its middle, and the same outline swept through its depth
  const cast = (segs, cx, cy, m) => Array.from({ length: m }, (_, i) => {
    const t = (i / m) * Math.PI * 2, dx = Math.cos(t), dy = Math.sin(t);
    let far = 0;
    for (const [[x0, y0], [x1, y1]] of segs) {
      const ex = x1 - x0, ey = y1 - y0, det = ex * dy - ey * dx;
      if (Math.abs(det) < 1e-9) continue;
      const wx = x0 - cx, wy = y0 - cy, q = (ex * wy - ey * wx) / det, u = (dx * wy - dy * wx) / det;
      if (u >= -1e-6 && u <= 1 + 1e-6 && q > far) far = q;
    }
    return [cx + dx * far, cy + dy * far];
  });
  const loop = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  const shapes = [rrect(...FOOT, 10).map((q) => [q.u, q.v]), ...LOBES.map(([x, z, r]) => circ(r, 64).map((q) => [q.u + x, q.v + z]))];
  const outline = cast(shapes.flatMap(loop), 80, 14, 300);
  const near = outline.map(([x, z]) => P(x, CY1, CZ + z)), back = outline.map(([x, z]) => P(x, CY0, CZ + z));
  const swept = cast([...loop(near), ...loop(back), ...near.map((p, i) => [p, back[i]])], ...P(80, (CY0 + CY1) / 2, CZ + 14), 360);
  const arc = (x, z, r, a, b) => Array.from({ length: 13 }, (_, i) => { const t = a + ((b - a) * i) / 12; return P(x + r * Math.cos(t), CY1, CZ + z + r * Math.sin(t)); });
  const curls = [arc(66, 29, 16, 1.7, 2.9), arc(99, 24, 13.5, 0.3, 1.2)], up = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const puff = solid(g);
  function cloud(lift) {
    const at = (pts) => pts.map(([x, y]) => [x, y + up * lift]);
    put(puff, { sil: poly(at(swept)), crease: poly(at(near)) + curls.map((c) => open(at(c))).join("") });
  }

  const rise = tween(0);
  let was = NaN;
  const B = register(stage, (_dt, now) => {
    const lift = tval(rise, now);
    let moving = !tdone(rise, now);
    if (lift !== was) cloud(lift);
    for (const it of items) {
      const z = tval(it.z, now);
      if (z !== it.last || lift !== was) draw(it, (it.last = z), lift);
      if (!tdone(it.z, now)) moving = true;
    }
    was = lift;
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x + BW / 2, 27, it.h));
  function hit([sx, sy]) {
    let best = -1, bd = 60;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return best >= 0 && sy > mids[best][1] - 130 && sy < mids[best][1] + 85 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, on = a < 0 ? FAV : a;
    act = a;
    tset(rise, a < 0 ? 0 : CUP, now, 0);
    for (const it of items) {
      const k = it.k;
      tset(it.z, a < 0 ? REST[k] : k === a ? UP : k < a ? UP * 0.6 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.el.sil.classList.toggle("hi", k === on);
      it.ball.setAttribute("class", k === on ? "dot" : a >= 0 && k < a ? "dot m" : "dot off");
      for (const l of it.lamps) l.setAttribute("class", k === on ? "dot" : "dot m");
    }
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " nodes" : " node");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cloudcomputing",
  means: "A cloud linked to four server blocks: the blocks up to the pointer rise in turn and their link lamps come on.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[115, 170], [165, 200], [270, 250], null],
  mount,
});
