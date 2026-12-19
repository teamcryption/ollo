/**
 * Envelope inserter: a mailing machine, a long track with a row of six
 * insert stations along it, each hopper holding an insert card standing in
 * its slot, and an envelope waiting flat at the end of the track. The
 * pointer picks a station by where it is along the row: every station up to
 * it pushes its insert down into the track, staggered from the pointer, and
 * the ones past it stand up full. At rest the cards stand unevenly, one
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the nearest resting
 * station by screen x.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 17, HW = 6.5, Y0 = 4, Y1 = 26, BASE = 8, TOP = 30, UP = 20, DOWN = 1.5;
const X1 = N * STEP + 34, REST = [8, 14, 5, 11, 3, 9], FAV = 1;
const CX = (k) => 10 + k * STEP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-4, -2, 0], [X1, 34, 0], [X1, -2, 0], [-4, 34, 0], [CX(0), Y0, TOP + UP], [CX(N - 1), Y1, TOP + UP]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the track: a long base with its conveyor groove
  const track = box(-4, -2, X1, 34, 0, BASE, 5, 2);
  mk("path", { class: "nf lo", d: seg(P(0, 29, BASE), P(X1 - 4, 29, BASE)) + seg(P(0, 31, BASE), P(X1 - 4, 31, BASE)) }, track.g);

  // the stations, far to near, each hopper with its slot and its insert card
  const st = [];
  for (let k = 0; k < N; k++) {
    const x = CX(k), hop = box(x - HW, Y0, x + HW, Y1, BASE, TOP, 3, 1.2);
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x - 1.6, Y0 + 2.5, x + 1.6, Y1 - 2.5, 1.2, 4), TOP)) }, hop.g);
    const grp = mk("g", {}, g);
    st.push({ k, x, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), h: tween(REST[k]), last: NaN });
  }
  // the envelope waiting at the end of the track, its flap folded back
  const ex0 = CX(N - 1) + 13, ex1 = X1 - 4, env = box(ex0, Y0 + 1, ex1, Y1 - 1, BASE, BASE + 1.6, 1, 0.5);
  mk("path", { class: "nf lo", d: open([P(ex0 + 1.5, Y0 + 2, BASE + 1.6), P(ex0 + 9, (Y0 + Y1) / 2, BASE + 1.6), P(ex0 + 1.5, Y1 - 2, BASE + 1.6)]) }, env.g);

  function profile(x, h) {
    const zt = TOP + h, pts = [[Y0 + 3, TOP], [Y1 - 3, TOP], [Y1 - 3, zt], [Y0 + 3, zt]];
    return fillet(pts, [0, 0, 1.8, 1.8], 4).map(([y, z]) => [x, y, z]);
  }
  function draw(s, h) {
    if (h === s.last) return;
    s.last = h;
    const near = profile(s.x + 0.8, h), far = profile(s.x - 0.8, h);
    s.sil.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    s.cr.setAttribute("d", open(near.filter((p) => p[2] > TOP + 0.5).map((p) => P(...p))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    st.forEach((s) => { draw(s, tval(s.h, now)); if (!tdone(s.h, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest resting station by screen x, inside the track's band
  const sxs = st.map((s) => P(s.x, (Y0 + Y1) / 2, TOP)[0]);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -14 || x > X1 + 4 || y < -24 || y > 44) return -1;
    let best = 0;
    sxs.forEach((v, k) => { if (Math.abs(v - sx) < Math.abs(sxs[best] - sx)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    st.forEach((s, k) => {
      tset(s.h, a < 0 ? REST[k] : k <= a ? DOWN : UP, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " ins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "envelopeinserter",
  means: "An envelope inserter: every insert station along the track up to the pointer pushes its card down, staggered from it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[116, 93], [194, 132], [246, 157], null],
  mount,
});
