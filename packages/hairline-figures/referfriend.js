/**
 * Refer a friend: two people as rounded pawns on plinths, joined by a little
 * arched bridge, and a wrapped gift riding over it on the pointer. The gift
 * goes where the pointer is between them; the plinth it nears rises and the
 * one it leaves sinks. At rest the gift is a third of the way over, bright.
 * The slider is how far the plinths rise.
 *
 * The pattern: a continuous place on a path (a spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AX = 52, SPAN = 33, RW = 8, RISE = 11, Z0 = 13, REST = -0.4, GX = 23;
// a person's outline, hem to neck: a straight coat under round shoulders, as [height, radius]
const BODY = [[0, 10.4], [1.4, 11.6], [12, 11.6]].concat(Array.from({ length: 9 }, (_, i) => [12 + 13.5 * Math.sin((i + 1) * 0.17), 11.6 * Math.cos((i + 1) * 0.15)]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-74, -24, -6], [74, 24, -6], [-74, 24, -6], [74, -24, -6], [-AX, -10, 66], [-AX, 0, 68]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sr = rrect(-74, -24, 74, 24, 22, 14), si = rrect(-72.4, -22.4, 72.4, 22.4, 20.4, 14);
  put(solid(g), prism(P, front, sr, si, -6, 0));

  // a person: a round plinth, a bell of shoulders, a collar and a head
  function person(x, big) {
    const pl = solid(g), bod = mk("path", { class: "sil" }, g), col = mk("path", { class: "nf lo" }, g);
    const head = mk("ellipse", { class: "sil", rx: 8.4 * big * 2.15, ry: 8.4 * big * 2.15 }, g), ring = circ(17, 56), inner = circ(15.6, 56);
    let last = NaN;
    return (h) => {
      if (h === last) return;
      last = h;
      const at = (z, r) => circ(r * big, 40).map((q) => P(x + q.u, q.v, h + z * big));
      put(pl, prism((u, v, z) => P(u + x, v, z), front, ring, inner, 0, h));
      bod.setAttribute("d", poly(hull(BODY.flatMap(([z, r]) => at(z, r)))));
      const c = circ(8.6 * big, 40);
      col.setAttribute("d", open(run(c, front).map((q) => P(x + q.u, q.v, h + 19.5 * big))));
      const [hx, hy] = P(x, 0, h + 33 * big);
      head.setAttribute("cx", hx); head.setAttribute("cy", hy);
    };
  }
  const giver = person(-AX, 1.06);

  // the arched bridge: its deck and the side that faces us
  const deckZ = (x) => Z0 + RISE * (1 - (x / SPAN) ** 2);
  const xs = Array.from({ length: 33 }, (_, i) => -SPAN - 3 + (i * (2 * SPAN + 6)) / 32);
  const line = (y, dz) => xs.map((x) => P(x, y, Math.max(0, deckZ(x) + dz)));
  const legs = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(line(-RW, 0).concat(line(RW, 0).reverse())) }, legs);
  mk("path", { class: "sil", d: poly(line(RW, 0).concat(line(RW, -4).reverse())) }, legs);
  mk("path", { class: "nf lo", d: open(line(RW - 5, 0)) + open(line(-RW + 5, 0)) }, legs);

  // the gift: box, lid, ribbon, bow
  const gift = mk("g", {}, g), box = solid(gift), lid = solid(gift);
  const rib = mk("path", { class: "nf lo" }, gift), bow = mk("path", { class: "sil" }, gift);
  const R = 9.5, [br, bi] = rings(-R, -R, R, R, 1.4, 0.8), [lr, li] = rings(-R - 1.4, -R - 1.4, R + 1.4, R + 1.4, 1.6, 0.9);
  function drawGift(x) {
    const z = deckZ(x) + 1, Q = (u, v, w) => P(x + u, v, z + w), L = R + 1.4;
    put(box, prism(Q, front, br, bi, 0, 14));
    put(lid, prism(Q, front, lr, li, 13, 18.5));
    const band = (s) => open([Q(s, -L, 18.5), Q(s, L, 18.5), Q(s, L, 13)]) + open([Q(s, R, 13), Q(s, R, 0)])
      + open([Q(-L, s, 18.5), Q(L, s, 18.5), Q(L, s, 13)]) + open([Q(R, s, 13), Q(R, s, 0)]);
    rib.setAttribute("d", band(-1.8) + band(1.8));
    const loop = (dir) => Array.from({ length: 25 }, (_, i) => {
      const t = (i / 24) * Math.PI, r = 13 * Math.sin(t), w = (i / 24 - 0.5) * 13;
      return Q(dir * r * 0.75, -dir * r * 0.75, 18.7 + r * 0.55 + w * (r / 13));
    });
    bow.setAttribute("d", poly(loop(-1)) + poly(loop(1)));
  }
  const friend = person(AX, 0.96);

  const s = spring(REST);
  let last = "";
  const B = register(stage, (dt) => {
    const m = stepS(s, dt), key = s.x.toFixed(3) + "," + amp;
    if (key !== last) {
      last = key;
      const v = clamp(s.x, -1.05, 1.05);
      giver(9 - v * amp * 0.5 + amp * 0.2); friend(9 + v * amp * 0.5 + amp * 0.2); drawGift(v * GX * 0.96);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let v = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 12);
      if (Math.abs(x) < 92 && Math.abs(y) < 46) v = clamp((x + y * -0.2) / 44, -1, 1);
    }
    s.t = v ?? REST;
    [box.sil, lid.sil, bow].forEach((e) => e.classList.add("hi"));
    read.textContent = v === null ? "rest" : Math.round((v + 1) * 50) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "referfriend",
  means: "Two friends on plinths with a gift on the bridge between: it rides over to the pointer, and the one it nears rises.",
  rules: [1, 3, 5, 8],
  range: [4, 13, 18],
  tour: [[255, 211], [145, 157], [200, 184], null],
  mount,
});
