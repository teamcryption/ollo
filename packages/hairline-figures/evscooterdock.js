/**
 * E-scooter dock: a paved bay strip with five painted bays, a dock post with
 * a charge gauge at the head of each, a tall kiosk pillar at the end, and an
 * e-scooter parked nose-in at every post. The pointer picks a bay by where it
 * is along the strip: that scooter rolls out of its slot, its neighbours ease
 * back a little, staggered from it. At rest one scooter stands half out,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; nearest rest centre by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 17, X0 = 10, WX = X0 * 2 + (N - 1) * STEP, DY = 82, Z = 1.5, R = 4.5, OUT = 30;
const REST = [4, 6.5, 4, 15, 5], BAT = [82, 45, 97, 64, 23], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-16, 0, 0], [WX, DY, 0], [WX, 0, 0], [0, DY, 0], [-16, 0, 48], [WX, 0, 22]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bay strip, its bay lines, the kiosk pillar with its screen, and the dock posts
  const [br, bi] = rings(-18, -2, WX, DY, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, Z));
  let lines = "";
  for (let k = 0; k <= N; k++) { const x = X0 - STEP / 2 + k * STEP; lines += seg(P(x, 10, Z), P(x, DY - 4, Z)); }
  mk("path", { class: "nf lo", d: lines }, g);
  const [kr, ki] = rings(-15, 1, -5, 9, 2.5, 1);
  put(solid(g), prism(P, front, kr, ki, Z, 48));
  mk("path", { class: "nf lo", d: poly(rrect(-13, 26, -7, 42, 1.2, 3).map((q) => P(q.u, 9, q.v))) }, g);
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, [pr, pi] = rings(x - 3, 1, x + 3, 5.5, 1.8, 0.7);
    put(solid(g), prism(P, front, pr, pi, Z, 22));
    mk("path", { class: "nf lo", d: seg(P(x, 5.5, 8), P(x, 5.5, 8 + (BAT[k] / 100) * 10)) + seg(P(x - 1.6, 5.5, 19), P(x + 1.6, 5.5, 19)) }, g);
  }

  // a scooter: front wheel, stem and bar, deck, rear wheel, painted far to near
  const wheel = (x, y) => {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const dx of [-1.3, 1.3]) pts.push(P(x + dx, y + R * Math.cos(a), Z + R + R * Math.sin(a)));
    }
    return poly(hull(pts));
  };
  const tube = (a, b, r) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2, u = r * Math.cos(t), v = r * Math.sin(t);
      pts.push(P(a[0] + u, a[1] + v, a[2]), P(b[0] + u, b[1] + v, b[2]));
    }
    return poly(hull(pts));
  };
  const sc = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    const parts = ["fw", "stem", "bar", "deck", "rw"].map(() => mk("path", { class: "sil" }, grp));
    sc.push({ k, x: X0 + k * STEP, parts, crease: mk("path", { class: "nf lo" }, grp), t: tween(REST[k]), last: NaN });
  }
  function draw(s, off) {
    if (off === s.last) return;
    s.last = off;
    const x = s.x, y = 8 + off, [fw, stem, bar, deck, rw] = s.parts;
    fw.setAttribute("d", wheel(x, y + 6));
    stem.setAttribute("d", tube([x, y + 6, Z + R], [x, y + 9, 36], 1.3));
    bar.setAttribute("d", tube([x - 7, y + 9, 36], [x + 7, y + 9, 36], 1.1));
    const [dr, di] = rings(x - 3.2, y + 9, x + 3.2, y + 36, 1.6, 0.7), d = prism(P, front, dr, di, Z + 4.5, Z + 7);
    deck.setAttribute("d", d.sil);
    s.crease.setAttribute("d", d.crease);
    rw.setAttribute("d", wheel(x, y + 37));
    rw.after(s.crease);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    sc.forEach((s) => { draw(s, tval(s.t, now)); if (!tdone(s.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // nearest bay by its scooter's rest centre, screen x, inside the strip's band
  function hit([sx, sy]) {
    const top = P(-16, 0, 48)[1], bot = P(WX, DY, 0)[1];
    if (sy < top || sy > bot) return -1;
    let best = -1, bd = Infinity;
    sc.forEach((s, k) => {
      const [cx, cy] = P(s.x, 8 + REST[k] + 20, 10), d = Math.abs(cx - sx) + 0.25 * Math.abs(cy - sy);
      if (d < bd) { bd = d; best = k; }
    });
    return bd < STEP * C.S * 1.4 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    sc.forEach((s, k) => {
      const t = a < 0 ? REST[k] : k === a ? OUT : clamp(9 - 3 * Math.abs(k - a), 3, 9);
      tset(s.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.parts.forEach((el) => el.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    read.textContent = a < 0 ? "rest" : `${BAT[a]}%`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "evscooterdock",
  means: "An e-scooter dock of five bays and a kiosk: the scooter in the bay under the pointer rolls out of its slot, the others ease back a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[160, 200], [216, 223], [262, 240], null],
  mount,
});
