/**
 * Plugboard: a standing patch panel with three rows of five jacks on its face
 * and one patch cord, one plug fixed low on the left, the other free. The
 * pointer picks a jack: the free plug pulls out, arcs over and seats in it,
 * the cord swinging after. At rest the free plug sits top right, the cord
 * bright. The slider is how far the plug pulls out on the way.
 *
 * The pattern: one of many on a face plane (depositboxes); the jacks never
 * move, so the hit is their rest centres.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 120, D = 14, H = 72, PL = 9, PR = 3, FIX = 10, REST = 4;
const JX = [16, 38, 60, 82, 104], JZ = [56, 38, 20];
const jack = (k) => [JX[k % 5], JZ[Math.floor(k / 5)]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pull = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D + 34, 0], [W, D + 34, 0], [0, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(0, 0, W, D, 3, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, H));
  const ring = (x, y, z, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const mids = [];
  for (let k = 0; k < 15; k++) { const [x, z] = jack(k); mk("path", { class: "nf", d: poly(ring(x, D, z, 4.2)) }, g); mids.push(P(x, D, z)); }
  const plug = (x, z, out, el) => el.setAttribute("d", poly(hull(ring(x, D + out, z, PR).concat(ring(x, D + out + PL, z, PR)))));
  const [fx, fz] = jack(FIX);
  plug(fx, fz, 0, mk("path", { class: "sil" }, g));
  const free = mk("path", { class: "sil hi" }, g), cord = mk("path", { class: "nf hi" }, g);

  let from = jack(REST), to = jack(REST), fromOut = 0, last = "", tw = tween(1);
  function draw(e) {
    const x = lerp(from[0], to[0], e), z = lerp(from[1], to[1], e) + 6 * Math.sin(Math.PI * e) * (from[0] === to[0] && from[1] === to[1] ? 0 : 1);
    const out = lerp(fromOut, 0, e) + (from[0] === to[0] && from[1] === to[1] ? 0 : pull * Math.sin(Math.PI * e));
    const key = x.toFixed(2) + z.toFixed(2) + out.toFixed(2);
    if (key === last) return;
    last = key;
    plug(x, z, out, free);
    const a = P(fx, D + PL, fz), b = P(x, D + out + PL, z), ca = P(fx, D + PL + 26, fz - 22), cb = P(x, D + out + PL + 26, z - 22);
    cord.setAttribute("d", `M${a}C${ca} ${cb} ${b}`);
    cur = [x, z, out];
  }
  let cur = [...from, 0];
  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  let act = -2;
  function choose(k) {
    if (k === act) return;
    act = k;
    const now = performance.now(), j = jack(k < 0 ? REST : k);
    from = [cur[0], cur[1]]; fromOut = cur[2]; to = j;
    tw = tween(0); tset(tw, 1, now, 0);
    read.textContent = k < 0 ? "rest" : String(k + 1).padStart(2, "0");
    B.wake();
  }
  function hit([sx, sy]) {
    let best = -1, bd = 14;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd && k !== FIX) { bd = d; best = k; } });
    return best;
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => { const k = hit(p); if (k >= 0) choose(k); }, leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pull = clamp(v, 4, 18); }, destroy: bag.dispose };
}

hairline({
  name: "plugboard",
  means: "A patch panel with one cord: the pointer picks a jack, and the free plug pulls out, arcs over and seats in it.",
  rules: [1, 4, 5, 8],
  range: [4, 12, 18],
  tour: [[183, 141], [214, 125], [274, 216], null],
  mount,
});
