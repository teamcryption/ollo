/**
 * Imhoff cone: a tall glass cone standing point-down in a stand, a base plate,
 * a cup under the tip, a post and a collar holding it. Sludge has settled in
 * its tip. The pointer's height along the cone is where the sediment line
 * settles to, on a spring, and the read-out gives the settled volume. At rest
 * a little sediment sits in the tip, its surface bright. The slider is the
 * deepest the sediment may reach.
 *
 * The pattern: a continuous level (terrain's spring, on one height); the hit
 * reads the cone's rest silhouette, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 74, R = 22, ZT = 9, REST = 0.3, CZ = ZT + H * 0.72;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [-R, 0, ZT + H], [R, 0, ZT + H], [0, -R, ZT + H], [0, R, ZT + H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-26, -26, 26, 26, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  // the post at the back, and its arm out to the collar
  put(solid(g), prism(P, front, disc(-20, -20, 2.4, 20), null, 3, CZ + 3));
  put(solid(g), prism(P, front, disc(0, 0, 5, 32), disc(0, 0, 4, 32), 3, ZT));
  const rc = R * (CZ - ZT) / H + 1.5;
  mk("path", { class: "nf", d: seg(P(-20, -20, CZ + 1.5), P(-rc * 0.7, -rc * 0.7, CZ + 1.5)) }, g);
  // the cone: its top ring and its tip, one hull
  const tipP = P(0, 0, ZT), topR = circ(R, 64);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, topR, ZT + H).concat([tipP]))) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, topR, ZT + H)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(R - 1.4, 64), ZT + H)) }, g);
  // graduations on the near side, low on the cone where they are read
  let ticks = "";
  for (const f of [0.12, 0.2, 0.3, 0.42, 0.56]) { const r = R * f, z = ZT + H * f; ticks += seg(P(r * Math.cos(0.35), r * Math.sin(0.35), z), P(r * Math.cos(0.75), r * Math.sin(0.75), z)); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const sed = mk("path", { class: "nf lo" }, g), surf = mk("path", { class: "nf" }, g);
  // the collar's near arcs, over the glass
  const near = run(circ(rc, 48), front);
  mk("path", { class: "nf sil", d: open(ringAt(P, near, CZ)) + open(ringAt(P, near, CZ + 3)) }, g);

  const sp = spring(REST * H);
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const h = sp.x, ring = ringAt(P, circ(R * h / H, 40), ZT + h);
    sed.setAttribute("d", poly(hull(ring.concat([tipP]))));
    surf.setAttribute("d", poly(ring));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTip = tipP[1], yTop = P(0, 0, ZT + H)[1], cx = tipP[0];
  function level(f) {
    sp.t = clamp(f == null ? REST : f, 0.08, top) * H;
    surf.classList.toggle("hi", true);
    read.textContent = f == null ? "rest" : Math.round(1000 * Math.pow(sp.t / H, 3)) + " ml/l";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => level(Math.abs(sx - cx) < 90 && sy > yTop - 30 && sy < yTip + 40 ? clamp((yTip - sy) / (yTip - yTop), 0, 1) : null),
    leave: () => level(null),
  }));
  bag.add(() => svg.replaceChildren());
  level(null);
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "imhoffcone",
  means: "An Imhoff cone in its stand: the sediment line settles to the pointer's height, and the read-out gives millilitres per litre.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.6, 0.85],
  tour: [[200, 157], [200, 205], [200, 118], null],
  mount,
});
