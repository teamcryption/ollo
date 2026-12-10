/**
 * Lightning machine: a lamp housing on a post, its front lens behind a hinged
 * shutter. The pointer over the housing snaps the shutter open and the lens
 * flashes bright; each flash is counted. At rest the shutter hangs ajar.
 * The slider is how far the shutter swings open.
 *
 * The pattern: one part on a discrete change (the 700ms tween), hit by the
 * housing's rest centre on screen, which never moves.
 */
const {
  Cam, fit, facing, fillet, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 28, W = 13, HX = 17, HZ = 56, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-22, -22, 0], [22, 22, 0], [22, -22, 0], [-22, 22, 0], [-16, -16, 58], [46, -14, 74], [46, 14, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-22, -22, 22, 22, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [pr, pi] = rings(-3, -3, 3, 3, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 4, 24));
  const [hr, hn] = rings(-16, -16, 16, 16, 5, 1.6);
  put(solid(g), prism(P, front, hr, hn, 24, HZ));
  const lensPts = Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(16, 8 * Math.cos(t), 40 + 8 * Math.sin(t)); });
  const lens = mk("path", { class: "nf", d: poly(lensPts) }, g);
  mk("path", { class: "nf lo", d: seg(P(HX, -W, HZ), P(HX, W, HZ)) }, g);
  const sh = mk("path", { class: "sil" }, g);
  const edge = mk("path", { class: "nf lo" }, g);
  const ang = tween(REST);
  let last = NaN, over = null, count = 0;

  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)) * L, c = Math.cos(rad(a)) * L;
    const pts = [P(HX, -W, HZ), P(HX, W, HZ), P(HX + s, W, HZ - c), P(HX + s, -W, HZ - c)];
    sh.setAttribute("d", poly(fillet(pts, [1.5, 1.5, 1.5, 1.5])));
    const s2 = Math.sin(rad(a)) * (L - 3), c2 = Math.cos(rad(a)) * (L - 3);
    edge.setAttribute("d", seg(P(HX + s2, -W + 2, HZ - c2), P(HX + s2, W - 2, HZ - c2)));
  }

  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  const mid = P(0, 0, 40);
  function setOver(o) {
    if (o === over) return;
    over = o;
    if (o) count++;
    tset(ang, o ? max : REST, performance.now(), 0);
    lens.classList.toggle("hi", o);
    sh.classList.toggle("hi", !o);
    read.textContent = o ? "flash " + count : "rest";
    B.wake();
  }
  over = true; setOver(false);
  bag.add(pointer(stage, {
    move: (p) => setOver(Math.hypot(p[0] - mid[0], p[1] - mid[1]) < 80),
    leave: () => setOver(false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (over) { tset(ang, v, performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "lightningmachine",
  means: "A lamp housing with a hinged shutter: the pointer snaps the shutter open and the lens flashes; each flash is counted.",
  rules: [1, 4, 5, 8],
  range: [70, 110, 140],
  tour: [[184, 100], [220, 140], [184, 190], null],
  mount,
});
