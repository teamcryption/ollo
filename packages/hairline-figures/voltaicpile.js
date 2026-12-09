/**
 * Voltaic pile: a stack of metal discs with cloth pads between them on a
 * wooden board, held by three glass rods, a cap pressing the top, and two
 * wires leading out to a spark gap beside it. The pointer, held up the
 * column, says how high the pile goes: discs drop in or lift away from the
 * top, staggered, and a spark jumps the gap, bright, growing with the stack.
 * At rest the pile stands half built and the cap is bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a column (riffle's static bands, picked by
 * screen height), discrete tweens with a stagger from the top.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, UH = 3.4, Z0 = 5, ZR = Z0 + N * UH + 10, REST = 5, WX = 28, WY = 4, ZG = 13, GAP = 8;
const ROD = [205, 325, 85].map((d) => (d * Math.PI) / 180);
const disc = (r, n = 40) => circ(r, n);
const at = (x, y, r) => circ(r, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-20, -18, 0], [33, 18, 0], [-20, 18, 0], [33, -18, 0], [0, 0, ZR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-20, -18, 33, 18, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, Z0));
  const rods = ROD.map((a) => ({ x: 15 * Math.cos(a), y: 15 * Math.sin(a) }));
  const rod = (r) => put(solid(g), prism(P, front, at(r.x, r.y, 1.3), null, Z0, ZR));
  for (const r of rods) if (r.x + r.y < 0) rod(r);
  const units = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    units.push({ k, metal: solid(grp), pad: solid(grp), v: tween(k < REST ? 1 : 0), last: NaN });
  }
  const cap = solid(g);
  for (const r of rods) if (r.x + r.y >= 0) rod(r);
  const wires = mk("path", { class: "nf sil" }, g);
  const spark = mk("path", { class: "nf" }, g);
  const M = [disc(12), disc(10.8)], PD = [disc(10.5), disc(9.5)], CP = [disc(13, 48), disc(11.8, 48)];

  let lastTop = NaN;
  function draw(now) {
    let top = Z0, moving = false;
    for (const u of units) {
      const v = tval(u.v, now);
      if (!tdone(u.v, now)) moving = true;
      top += v * UH;
      if (v === u.last) continue;
      u.last = v;
      if (v < 0.02) { put(u.metal, { sil: "", crease: "" }); put(u.pad, { sil: "", crease: "" }); continue; }
      const z = Z0 + u.k * UH + (1 - v) * 22;
      put(u.metal, prism(P, front, M[0], M[1], z, z + 2));
      put(u.pad, prism(P, front, PD[0], PD[1], z + 2, z + UH));
    }
    if (top !== lastTop) {
      lastTop = top;
      put(cap, prism(P, front, CP[0], CP[1], top, top + 3));
      const zc = top + 1.5;
      wires.setAttribute("d", open([P(12.5, WY, zc), P(WX, WY, zc), P(WX, WY, ZG + GAP)]) + open([P(12, WY, Z0 + 1), P(WX, WY, Z0 + 1), P(WX, WY, ZG)]));
    }
    return moving;
  }
  function zap(n) {
    if (n < 0) { spark.setAttribute("d", ""); return; }
    const amp = 1 + n * 0.35, pts = [P(WX, WY, ZG + GAP)];
    for (let i = 1; i < 6; i++) pts.push(P(WX + (i % 2 ? amp : -amp) * 0.7, WY - (i % 2 ? amp : -amp) * 0.7, ZG + GAP - (i / 6) * GAP));
    pts.push(P(WX, WY, ZG));
    spark.setAttribute("d", open(pts));
  }

  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  const y0 = P(0, 0, Z0)[1], pitch = (y0 - P(0, 0, Z0 + UH)[1]), cx = P(0, 0, Z0)[0];
  const yTop = P(0, 0, ZR)[1];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 50 || sy > y0 + 30 || sy < yTop - 20) return -1;
    return clamp(Math.round((y0 + 10 - sy) / pitch), 2, N);
  }
  let cur = -2;
  function setN(n) {
    if (n === cur) return;
    cur = n;
    const now = performance.now(), want = n < 0 ? REST : n;
    units.forEach((u, k) => tset(u.v, k < want ? 1 : 0, now, Math.abs(k - want) * stag));
    cap.sil.classList.toggle("hi", n < 0);
    spark.classList.toggle("hi", n >= 0);
    zap(n);
    read.textContent = n < 0 ? "rest" : (n * 1.1).toFixed(1) + "V";
    B.wake();
  }
  setN(-1);
  draw(performance.now());
  bag.add(pointer(stage, { move: (p) => setN(hit(p)), leave: () => setN(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "voltaicpile",
  means: "A voltaic pile: discs stack up to the height of the pointer, and a spark jumps the gap between its wires.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 70],
  tour: [[186, 105], [186, 140], [186, 179], null],
  mount,
});
