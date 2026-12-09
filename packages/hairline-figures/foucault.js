/**
 * Foucault pendulum: a heavy bob on a long wire, hung from an arm on a post,
 * swinging over a round floor with a ring of small pins standing round its
 * edge. The pointer picks a direction across the floor: the bob swings out
 * towards it and the pin there topples, its neighbours tipping a little,
 * staggered from it. At rest one pin already lies fallen, bright, the bob
 * leaning its way. The slider is the stagger.
 *
 * The pattern: one of many round a ring; the hit is the angle of the pointer
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 54, RP = 46, N = 16, PH = 11, PR = 1.5, H = 118, BR = 7, BZ = 18, SW = 38, FAV = 5;
const disc = (x, y, z, r, n = 12) => circ(r, n).map((q) => [x + q.u, y + q.v, z]);
const ang = (k) => (k / N) * Math.PI * 2 + Math.PI / N;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-RF, -RF, 0], [RF, RF, 0], [RF, -RF, 0], [-RF, RF, 0], [-RF - 8, 0, H + 6], [0, 0, H + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the post and its arm, behind the floor
  const [pr, pi] = rings(-RF - 12, -4, -RF - 4, 4, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 0, H + 4));
  const [ar, ai] = rings(-RF - 10, -2, 2, 2, 1.5, 0.6);
  put(solid(g), prism(P, front, ar, ai, H, H + 4));
  // the floor
  put(solid(g), prism(P, front, circ(RF, 64), circ(RF - 2, 64), -4, 0));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RP - 6, 48), 0)) + seg(P(-RP + 6, 0, 0), P(RP - 6, 0, 0)) + seg(P(0, -RP + 6, 0), P(0, RP - 6, 0)) }, g);

  // the pins, far to near, each a small capsule that leans outward
  const pins = Array.from({ length: N }, (_, k) => ({ k, a: ang(k) }))
    .sort((p, q) => (Math.cos(p.a) + Math.sin(p.a)) - (Math.cos(q.a) + Math.sin(q.a)))
    .map((p) => ({ ...p, el: mk("path", { class: "sil" }, g), lean: tween(p.k === FAV ? 82 : 0), last: NaN }));
  const byK = []; pins.forEach((p) => { byK[p.k] = p; });

  const wire = mk("path", { class: "nf" }, g), bob = mk("path", { class: "sil" }, g);
  const sw = tween(1); let dir = ang(FAV), lastB = "";

  function drawPin(p, lean) {
    if (lean === p.last) return;
    p.last = lean;
    const x = RP * Math.cos(p.a), y = RP * Math.sin(p.a), l = (lean * Math.PI) / 180;
    const tx = x + PH * Math.sin(l) * Math.cos(p.a), ty = y + PH * Math.sin(l) * Math.sin(p.a), tz = PR + PH * Math.cos(l);
    p.el.setAttribute("d", poly(hull(disc(x, y, PR * 0.4, PR).concat(disc(tx, ty, tz, PR)).map((q) => P(...q)))));
  }
  function drawBob(s) {
    const key = s.toFixed(3) + dir.toFixed(3);
    if (key === lastB) return;
    lastB = key;
    const bx = SW * s * Math.cos(dir), by = SW * s * Math.sin(dir), bz = BZ + 6 * s * s;
    wire.setAttribute("d", seg(P(0, 0, H), P(bx, by, bz + BR)));
    const pts = [];
    for (let i = -3; i <= 3; i++) { const t = (i / 3) * (Math.PI / 2); pts.push(...disc(bx, by, bz + BR * Math.sin(t), BR * Math.cos(t), 20)); }
    pts.push([bx, by, bz - BR - 3]);
    bob.setAttribute("d", poly(hull(pts.map((q) => P(...q)))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    pins.forEach((p) => { drawPin(p, tval(p.lean, now)); if (!tdone(p.lean, now)) moving = true; });
    drawBob(tval(sw, now));
    return moving || !tdone(sw, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y);
    if (r < 12 || r > RF + 16) return -1;
    let a = Math.atan2(y, x) - Math.PI / N; if (a < 0) a += Math.PI * 2;
    return Math.round((a / (Math.PI * 2)) * N) % N;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, c = a < 0 ? FAV : a;
    act = a;
    pins.forEach((p) => {
      let dd = Math.abs(p.k - c); dd = Math.min(dd, N - dd);
      let fd = Math.abs(p.k - from); fd = Math.min(fd, N - fd);
      tset(p.lean, dd === 0 ? 82 : a >= 0 && dd === 1 ? 28 : 0, now, from < 0 ? 0 : fd * stag);
      p.el.classList.toggle("hi", p.k === c);
    });
    dir = ang(c);
    tset(sw, a < 0 ? 0.55 : 1, now, 0);
    lastB = "";
    read.textContent = a < 0 ? "rest" : Math.round((ang(a) * 180) / Math.PI) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "foucault",
  means: "A Foucault pendulum over a ring of pins: the bob swings towards the pointer and the pin there topples.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[213, 202], [132, 243], [213, 270], null],
  mount,
});
