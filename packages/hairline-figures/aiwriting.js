/**
 * AI writing: a sheet of paper on a desk between two rails, and a robot pen
 * plotter riding them: a bridge on two posts with a carriage holding the pen
 * down on the page. The pointer picks a line on the sheet: the lines above it
 * lay themselves down, those below lift away, staggered from it, and the
 * bridge rolls to it with the pen at the line's end. At rest three lines are
 * written, the last one bright. The slider is the stagger.
 *
 * The pattern: one of many along one axis (riffle); the hit is on the sheet's
 * top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, Y0 = 11, PITCH = 9, X0 = 8, LEN = [46, 50, 42, 48, 52, 44, 28], PZ = 2, REST = 2;
const W = 62, D = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-16, -8, -4], [W + 14, D + 6, -4], [W + 14, -8, -4], [-16, D + 6, -4], [-12, 2, 28], [W + 10, 2, 28]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the desk, the two rails, the sheet
  block(-16, -8, W + 14, D + 6, 6, 1.8, -4, 0);
  block(-12, -4, -6, D + 2, 2, 0.8, 0, 3);
  block(W + 4, -4, W + 10, D + 2, 2, 0.8, 0, 3);
  block(0, 0, W, D, 2.5, 1.2, 0, PZ);

  // the lines: low bars whose length tweens; a line not yet written draws nothing
  const lines = LEN.map((len, k) => ({ k, len, el: solid(g), l: tween(k <= REST ? len : 0), last: NaN }));
  function drawLine(s, l) {
    if (l === s.last) return;
    s.last = l;
    const y = Y0 + s.k * PITCH;
    if (l < 1.5) { s.el.sil.setAttribute("d", ""); s.el.cr.setAttribute("d", ""); return; }
    const [o, i] = rings(X0, y - 1.6, X0 + l, y + 1.6, 1.4, 0.6);
    put(s.el, prism(P, front, o, i, PZ, PZ + 1.2));
  }

  // the plotter: far post, bridge, carriage and pen, near post
  const postA = solid(g), beam = solid(g), pen = solid(g), car = solid(g), postB = solid(g);
  const gy = tween(Y0 + REST * PITCH), gx = tween(X0 + LEN[REST]);
  let gLast = "";
  function drawGantry(y, x) {
    const key = y.toFixed(2) + "," + x.toFixed(2);
    if (key === gLast) return;
    gLast = key;
    const yb = y - 6;
    block(-12, yb - 3, -6, yb + 3, 2, 0.8, 3, 22, postA);
    block(-12, yb - 2.5, W + 10, yb + 2.5, 2, 0.8, 22, 27, beam);
    const at = (r) => circ(r, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(pen, prism(P, front, at(1.5), at(0.8), PZ + 1.2, 16));
    block(x - 5, yb + 2.5, x + 5, yb + 9, 2, 0.8, 14, 29, car);
    block(W + 4, yb - 3, W + 10, yb + 3, 2, 0.8, 3, 22, postB);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of lines) { drawLine(s, tval(s.l, now)); if (!tdone(s.l, now)) moving = true; }
    drawGantry(tval(gy, now), tval(gx, now));
    return moving || !tdone(gy, now) || !tdone(gx, now);
  });
  bag.add(B.unregister);

  /** The line nearest the pointer on the sheet's top plane; -1 off the sheet. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ);
    if (x < -2 || x > W + 2 || y < 0 || y > D + 2) return -1;
    return clamp(Math.round((y - Y0) / PITCH), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, upto = a < 0 ? REST : a;
    act = a;
    lines.forEach((s, k) => {
      tset(s.l, k <= upto ? s.len : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.el.sil.classList.toggle("hi", k === upto);
    });
    tset(gy, Y0 + upto * PITCH, now, 0);
    tset(gx, X0 + LEN[upto], now, 0);
    read.textContent = a < 0 ? "rest" : a + 1 + " lines";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiwriting",
  means: "A robot pen plotter over a sheet: the lines down to the one under the pointer lay themselves in, and the pen rolls to its end.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[230, 166], [173, 195], [159, 202], null],
  mount,
});
