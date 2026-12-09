/**
 * Aqueduct: a stone arcade of five round arches on six piers, a cornice
 * along its face and a channel on top between two low walls. Water runs in
 * the channel from the far end. The pointer's place along the arcade draws
 * the water out to it; leaving lets it settle back part way. At rest the
 * water stands a third of the way along, its edge bright. The slider is the
 * water's depth in the channel.
 *
 * The pattern: one continuous value along a line; the hit is on the fixed
 * plane of the channel floor.
 */
const { Cam, clamp, fillet, fit, open, poly, proj, unproj, spring, stepS, disposer, mk, pointer, register } = HL;

const PW = 6, AS = 18, NA = 5, L = NA * (PW + AS) + PW, W = 18, ZS = 24, H = 42, HT = 45, T = 2, REST = 44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, HT], [0, 0, HT], [0, W, 0], [L, 0, 0]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the arcade's face, in x–z: piers standing on the ground, a half-round arch between each pair
  const prof = [[0, 0]], rad = [1];
  for (let k = 0; k < NA; k++) {
    const xa = k * (PW + AS) + PW, xb = xa + AS, cx = (xa + xb) / 2;
    prof.push([xa, 0]); rad.push(1);
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; prof.push([cx + (AS / 2) * Math.cos(a), ZS + (AS / 2) * Math.sin(a)]); rad.push(0); }
    prof.push([xb, 0]); rad.push(1);
  }
  prof.push([L, 0], [L, HT], [0, HT]); rad.push(1, 1.5, 1.5);
  const face = fillet(prof, rad, 3);
  const at = (y) => face.map(([x, z]) => P(x, y, z));
  const quad = (x0, x1, y0, y1, z0, z1) => poly([P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1)]);

  // back to front: the far face, the channel's far wall and floor, the water, the near face, the end
  mk("path", { class: "lo", d: poly(at(0)) }, g);
  mk("path", { class: "lo", d: quad(0, L, 0, T, HT, HT) }, g);
  mk("path", { class: "lo", d: poly([P(0, T, HT), P(L, T, HT), P(L, T, H), P(0, T, H)]) }, g);
  mk("path", { class: "lo", d: quad(0, L, T, W - T, H, H) }, g);
  const water = mk("path", { class: "hi" }, g);
  mk("path", { class: "sil", d: poly(at(W)) }, g);
  const marks = [seg2(P(0, W, 36), P(L, W, 36))];
  for (let k = 0; k < NA; k++) { const cx = k * (PW + AS) + PW + AS / 2; marks.push(seg2(P(cx, W, ZS + AS / 2), P(cx, W, ZS + AS / 2 + 3))); }
  mk("path", { class: "nf lo", d: marks.join("") }, g);
  mk("path", { class: "lo", d: quad(0, L, W - T, W, HT, HT) }, g);
  const end = [[0, 0], [W, 0], [W, HT], [W - T, HT], [W - T, H], [T, H], [T, HT], [0, HT]];
  mk("path", { class: "sil", d: poly(fillet(end, [1, 1, 1, 0.5, 0.5, 0.5, 0.5, 1], 3).map(([y, z]) => P(L, y, z))) }, g);
  function seg2(a, b) { return open([a, b]); }

  const sp = spring(REST);
  let last = "";
  function draw() {
    const xw = clamp(sp.x, 2, L - 0.5), zw = H + depth, key = xw.toFixed(2) + "," + depth;
    if (key === last) return;
    last = key;
    const ripple = open([P(xw - 9, W / 2, zw), P(xw - 4, W / 2, zw)]);
    water.setAttribute("d", poly([P(0.5, T, zw), P(xw, T, zw), P(xw + 1.2, W / 2, zw), P(xw, W - T, zw), P(0.5, W - T, zw)]) + ripple);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the channel floor's plane, never on the moving water
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    if (x < -12 || x > L + 12 || y < -30 || y > W + 50) return leave();
    sp.t = clamp(x, 8, L - 1);
    read.textContent = Math.round(sp.t) + " m";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; last = ""; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "aqueduct",
  means: "A stone aqueduct of five arches: water runs along the channel on top out to the pointer, and settles back when it leaves.",
  rules: [1, 3, 5, 8],
  range: [1, 2, 2.6],
  tour: [[150, 105], [225, 140], [275, 165], null],
  mount,
});
