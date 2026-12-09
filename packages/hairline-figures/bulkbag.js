/**
 * Bulk bag unloader: a four-post frame with a bulk bag hung from its top
 * beams on four loops, the bag's spout over a tapered hopper. The pointer's
 * place across the frame opens the spout on a spring: it widens, powder runs,
 * the bag slumps as it empties and the heap in the hopper rises. At rest the spout is tied nearly shut
 * and is the bright mark.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Q = 28, TOPZ = 99, HZ = 28, SP0 = 42, SP1 = 50, BAG0 = 58, BAG1 = 90, REST = 0.15;
const disc = (r, n = 28) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-Q - 3, -Q - 3, 0], [Q + 3, Q + 3, 0], [Q + 3, -Q - 3, 0], [-Q - 3, Q + 3, 0], [-Q - 3, -Q - 3, TOPZ], [Q + 3, -Q - 3, TOPZ], [-Q - 3, Q + 3, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y) => { const [r, i] = rings(x - 3, y - 3, x + 3, y + 3, 1.2, 0.5); put(solid(g), prism(P, front, r, i, 0, TOPZ)); };
  const beam = (x0, y0, x1, y1) => { const [r, i] = rings(x0, y0, x1, y1, 1.2, 0.5); put(solid(g), prism(P, front, r, i, TOPZ - 5, TOPZ)); };

  post(-Q, -Q);
  beam(-Q - 3, -Q - 3, Q + 3, -Q + 3);
  beam(-Q - 3, -Q - 3, -Q + 3, Q + 3);
  // the hopper: a tapered solid on a short outlet, its open rim
  const [or, oi] = rings(-6, -6, 6, 6, 2.5, 1);
  put(solid(g), prism(P, front, or, oi, 0, 8));
  const foot = rrect(-8, -8, 8, 8, 3, 4), top = rrect(-20, -20, 20, 20, 5, 6);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, 8).concat(ringAt(P, top, HZ)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-18, -18, 18, 18, 4, 6), HZ)) }, g);
  const heap = mk("path", { class: "nf" }, g);
  const stream = mk("path", { class: "nf lo" }, g);
  const spout = mk("path", { class: "sil" }, g);
  // the bag: a rounded body tapering to its spout, and its four loops
  const body = rrect(-21, -21, 21, 21, 7, 6), neck = rrect(-6, -6, 6, 6, 3, 4);
  const sack = mk("path", { class: "sil" }, g), lip = mk("path", { class: "nf lo" }, g), loops = mk("path", { class: "nf" }, g);
  post(Q, -Q);
  post(-Q, Q);
  post(Q, Q);
  beam(Q - 3, -Q - 3, Q + 3, Q + 3);
  beam(-Q - 3, Q - 3, Q + 3, Q + 3);

  const s = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(s.x * 200) / 200;
    if (v === last) return;
    last = v;
    const r = lerp(1.2, 4.5, v), hh = lerp(2.5, 10, v), R = lerp(9, 18, v), bz = lerp(BAG1, BAG0 + 12, v);
    sack.setAttribute("d", poly(hull(ringAt(P, neck, SP1).concat(ringAt(P, body, BAG0), ringAt(P, rrect(-20, -20, 20, 20, 8, 6), bz)))));
    lip.setAttribute("d", poly(ringAt(P, rrect(-18, -18, 18, 18, 7, 6), bz)));
    let l = "";
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l += seg(P(x * 16, y * 16, bz), P(x * (Q - 1), y * (Q - 1), TOPZ - 5));
    loops.setAttribute("d", l);
    spout.setAttribute("d", poly(hull(ringAt(P, disc(r), SP0).concat(ringAt(P, disc(r + 0.8), SP1)))));
    const pts = [];
    for (const [k, z] of [[1, 0], [0.75, 0.5], [0.45, 0.85], [0.12, 1]]) pts.push(...ringAt(P, disc(R * k, 24), HZ + hh * z));
    heap.setAttribute("d", poly(hull(pts)));
    let d = "";
    if (v > 0.2) for (const dx of [-0.6 * r, 0, 0.6 * r]) d += seg(P(dx, 0, SP0), P(dx * 0.6, 0, HZ + hh - 0.5));
    stream.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(-Q, Q, 0)[0], sx1 = P(Q, -Q, 0)[0], sy0 = P(-Q, -Q, TOPZ)[1] - 6, sy1 = P(Q, Q, 0)[1] + 6;
  let on = null;
  function move([sx, sy]) {
    if (sx < sx0 - 10 || sx > sx1 + 10 || sy < sy0 || sy > sy1) return leave();
    const t = clamp((sx - sx0) / (sx1 - sx0), 0, 1);
    s.t = lerp(REST, 1, t * reach / 100);
    if (on !== true) { on = true; heap.classList.add("hi"); spout.classList.remove("hi"); }
    read.textContent = Math.round(s.t * 1000) + " kg";
    B.wake();
  }
  function leave() {
    s.t = REST;
    if (on !== false) { on = false; heap.classList.remove("hi"); spout.classList.add("hi"); }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  draw();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bulkbag",
  means: "A bulk bag unloader: the pointer across the frame opens the bag's spout, powder runs and the heap in the hopper rises.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[140, 200], [200, 127], [262, 200], null],
  mount,
});
