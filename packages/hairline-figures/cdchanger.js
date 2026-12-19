/**
 * CD changer: a low player box with a carousel tray in a slot across its
 * front, five discs lying round the carousel. The pointer picks a disc by
 * where it is across the player: the tray slides out and the carousel turns
 * that disc to the front. At rest the tray stands a little open, the front
 * disc bright. The slider is how far the tray slides.
 *
 * The pattern: a discrete choice (two tweens, slide and turn); the hit is on
 * a fixed plane, in five bands across the player, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 52, Y0 = -40, Y1 = 30, TZ = 9, N = 5, RC = 34, RD = 11.5, ORB = 21, REST_OUT = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-W, Y0, 0], [W, Y1, 0], [W, Y0, 0], [-W, Y1, 0], [-W, Y0, 22], [0, Y1 + 62, 0], [RC, Y1 + 40, 0], [-RC, Y1 + 40, 0]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the lower half of the box, the tray in the slot, then the upper half over it
  const [lr, li] = rings(-W, Y0, W, Y1, 4, 1.2);
  put(solid(g), prism(P, front, lr, li, 0, TZ - 1));
  const tray = solid(g), platter = mk("path", { class: "nf lo" }, tray.g);
  const discs = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    return { k, sil: mk("path", { class: "sil" }, grp), hole: mk("path", { class: "nf lo" }, grp) };
  });
  const upper = solid(g);
  const [ur, ui] = rings(-W, Y0, W, Y1, 4, 1.2);
  put(upper, prism(P, front, ur, ui, TZ + 4, 24));
  mk("path", { class: "nf lo", d: seg(P(W - 14, Y1, 18), P(W - 6, Y1, 18)) + seg(P(-W + 6, Y1, 18), P(-W + 22, Y1, 18)) }, upper.g);

  const out = tween(REST_OUT), turn = tween(0);
  let last = "";
  function draw(o, th) {
    const key = o.toFixed(2) + th.toFixed(3);
    if (key === last) return;
    last = key;
    const cy = Y1 - RC + 2 + o;
    const [r, i] = rings(-RC - 4, Y0 + 6 + o, RC + 4, cy + RC + 4, 6, 1);
    put(tray, prism(P, front, r, i, TZ - 1, TZ + 1));
    platter.setAttribute("d", poly(ringAt(P, circ(RC, 64).map((q) => ({ ...q, u: q.u, v: q.v + cy })), TZ + 1)));
    discs.forEach((d) => {
      const a = th + (d.k / N) * Math.PI * 2 + Math.PI / 4, x = ORB * Math.cos(a), y = cy + ORB * Math.sin(a);
      const ring = (rr) => poly(circ(rr, 40).map((q) => P(x + q.u, y + q.v, TZ + 1.6)));
      d.sil.setAttribute("d", ring(RD));
      d.hole.setAttribute("d", ring(1.8));
    });
    // the near discs paint last
    discs.slice().sort((p, q) => Math.sin(th + (p.k / N) * 6.283 + 0.785) - Math.sin(th + (q.k / N) * 6.283 + 0.785))
      .forEach((d) => upper.g.before(d.sil.parentNode));
  }
  const B = register(stage, (_dt, now) => {
    draw(tval(out, now), tval(turn, now));
    return !tdone(out, now) || !tdone(turn, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -W || x > W || y < Y0 || y > Y1 + 70) return -1;
    return clamp(Math.floor(((x + W) / (2 * W)) * N), 0, N - 1);
  }
  let act = -2, th = 0;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const pick = a < 0 ? 0 : a;
    // turn the shortest way to bring the picked disc to the front
    let target = -(pick / N) * Math.PI * 2, d = target - th;
    d = ((d % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    th += d;
    tset(turn, th, now, a < 0 ? 0 : 120);
    tset(out, a < 0 ? REST_OUT : REST_OUT + reach, now, 0);
    discs.forEach((dd) => dd.sil.classList.toggle("hi", dd.k === pick));
    read.textContent = a < 0 ? "rest" : "disc " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cdchanger",
  means: "A five-disc CD changer: the tray slides out and the carousel turns the disc picked by the pointer to the front.",
  rules: [1, 3, 5, 8],
  range: [10, 30, 46],
  tour: [[119, 151], [209, 159], [270, 175], null],
  mount,
});
