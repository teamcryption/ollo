/**
 * Date coder: an inkjet coding unit, a print head hung from a post over a
 * conveyor, and a line of bottles riding the belt. The pointer says how far
 * along the belt the line has run: the bottles slide toward it until the one
 * that many back stands under the head, and every bottle that has passed the
 * head carries a code band on its shoulder, printed one after another. At
 * rest one bottle stands under the head, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane over the belt, so the moving bottles never move the choice.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, GAP = 22, X0 = 12, L = 150, BW = 18, BZ = 8, HX = 78, BY = BW / 2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const offFor = (a) => HX - (X0 + a * GAP);
const REST = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, -12, 0], [L, BW, 0], [L, -12, 0], [0, BW, 0], [HX, -12, 56], [HX, BW, 56]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the post at the back, then the belt
  const [qr, qi] = rings(HX - 4, -12, HX + 4, -5, 2.5, 1);
  put(solid(g), prism(P, front, qr, qi, 0, 54));
  const [br, bi] = rings(0, 0, L, BW, 8, 1.6);
  const belt = solid(g);
  put(belt, prism(P, front, br, bi, 0, BZ));
  const rollers = [];
  for (let x = 14; x < L - 6; x += 16) rollers.push(open([P(x, 1.6, BZ), P(x, BW - 1.6, BZ)]));
  mk("path", { class: "nf lo", d: rollers.join("") }, belt.g);

  const bots = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), band = mk("path", { class: "nf lo" }, s.g);
    bots.push({ k, s, band, ink: tween(0), last: "" });
  }
  // the head: an arm from the post and a box hanging over the belt
  const head = solid(g), arm = solid(g);
  put(arm, prism(P, front, ...rings(HX - 3, -10, HX + 3, BY, 1.5, 0.8), 48, 52));
  put(head, prism(P, front, ...rings(HX - 6, BY - 6, HX + 6, BY + 6, 3, 1.2), 34, 48));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(HX, BY, 1.5, 12), 34)) }, head.g);
  const off = tween(offFor(REST));

  function bottle(x) {
    const pts = [];
    for (const [r, z] of [[5, 0], [5, 14], [4, 17], [2, 20], [2, 24]]) pts.push(...ringAt(P, disc(x, BY, r), BZ + z));
    return poly(hull(pts));
  }
  function bandOf(x, on) {
    if (on <= 0.01) return "";
    const ring = disc(x, BY, 5, 24).filter(front), z = BZ + 8, cut = Math.max(2, Math.round(ring.length * on));
    return open(ring.slice(0, cut).map((q) => P(q.u, q.v, z))) + open(ring.slice(0, cut).map((q) => P(q.u, q.v, z + 3)));
  }
  let headAfter = -1;
  const B = register(stage, (_dt, now) => {
    const o = tval(off, now);
    let moving = !tdone(off, now), after = N;
    for (const b of bots) {
      const x = X0 + b.k * GAP + o, on = tval(b.ink, now), key = x.toFixed(2) + on.toFixed(3);
      if (!tdone(b.ink, now)) moving = true;
      if (x > HX + 1 && after === N) after = b.k;
      if (key === b.last) continue;
      b.last = key;
      b.s.sil.setAttribute("d", bottle(x));
      b.s.cr.setAttribute("d", poly(ringAt(P, disc(x, BY, 2, 12), BZ + 24)));
      b.band.setAttribute("d", bandOf(x, on));
    }
    // the head sits after the bottles behind it and before the ones past it
    if (after !== headAfter) {
      headAfter = after;
      if (after < N) { g.insertBefore(arm.g, bots[after].s.g); g.insertBefore(head.g, bots[after].s.g); } else { g.append(arm.g, head.g); }
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ + 12);
    if (x < -6 || x > L + 6 || y < -16 || y > BW + 10) return -1;
    return clamp(Math.round((x / L) * (N - 1)), 0, N - 1);
  }

  let act = -2;
  function setActive(c) {
    if (c === act) return;
    const now = performance.now();
    act = c;
    const a = c < 0 ? REST : N - 1 - c;
    tset(off, offFor(a), now, 0);
    bots.forEach((b) => {
      tset(b.ink, b.k >= a ? 1 : 0, now, (b.k >= a ? b.k - a : 0) * stag);
      b.s.sil.classList.toggle("hi", b.k === a);
    });
    read.textContent = c < 0 ? "rest" : N - a + " codes";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "datecoder",
  means: "An inkjet date coder over a conveyor: the bottles ride toward the pointer and each one past the head comes out coded.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 131], [191, 156], [242, 182], null],
  mount,
});
