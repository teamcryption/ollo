/**
 * AI tutor: a student sits behind a desk with a tablet; on the desk a small
 * robot tutor stands beside a slotted rack of four lesson cards and reaches
 * an arm to one. The pointer picks a card by where it stands along the rack:
 * that card rises out of its slot and the robot's arm follows it, the cards
 * beside it rise a little, staggered. At rest one card is half raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * cards' rest centres along screen x.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, CX0 = 15, STEP = 12, CW = 9, CY = 20, DT = 33, CH = 16, LIFT = 24, FAV = 1;
const REST = [1, 4, 0, 2];
const disc = (x, y, r, n = 20) => circ(Math.max(r, 0.01), n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, -27, 0], [90, 40, 0], [90, -27, 0], [0, 40, 0], [37, -14, 66], [CX0 + STEP, CY, DT + CH + LIFT + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ball = (x, y, z, r) => { const pts = []; for (let i = -3; i <= 3; i++) { const t = (i / 3) * Math.PI / 2; pts.push(...ringAt(P, disc(x, y, r * Math.cos(t)), z + r * Math.sin(t))); } return poly(hull(pts)); };

  // the student behind the desk: chair back, torso, head
  box(27, -27, 47, -23, 2, 0.8, 16, 46);
  box(30, -21, 44, -8, 5, 1.5, 18, 50);
  mk("path", { d: ball(37, -14, 58, 6.5) }, g);
  // the desk: two side panels and a top, a tablet in front of the student
  box(2, 2, 8, 38, 2, 1, 0, DT - 3);
  box(82, 2, 88, 38, 2, 1, 0, DT - 3);
  box(0, 0, 90, 40, 3, 1.5, DT - 3, DT);
  box(29, 3, 45, 13, 1.5, 0.6, DT, DT + 1);
  // the rack's back half, then the cards, then its front half
  box(11, 16, 63, CY, 1.5, 0.6, DT, DT + 5);
  const cards = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), x = CX0 + k * STEP;
    cards.push({ k, x, s: solid(grp), mark: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN });
  }
  box(11, CY + 1.6, 63, 25, 1.5, 0.6, DT, DT + 5);
  // the robot: body, head, eyes, antenna, and an arm to the chosen card
  box(68, 14, 82, 28, 4, 1.5, DT, DT + 12);
  box(69, 15, 81, 27, 3, 1.2, DT + 12, DT + 22);
  for (const u of [19, 24]) mk("circle", { class: "dot off", r: 1.6, cx: P(81, u, DT + 18)[0], cy: P(81, u, DT + 18)[1] }, g);
  mk("path", { class: "nf lo", d: seg(P(75, 21, DT + 22), P(75, 21, DT + 27)) }, g);
  mk("path", { d: ball(75, 21, DT + 28.5, 1.6) }, g);
  const arm = mk("path", { class: "nf" }, g);

  function draw(c, lift) {
    if (lift === c.last) return;
    c.last = lift;
    const z0 = DT + 1 + lift, [o, i] = rings(c.x, CY, c.x + CW, CY + 1.6, 0.8, 0.4);
    put(c.s, prism(P, front, o, i, z0, z0 + CH));
    const fy = CY + 1.6;
    c.mark.setAttribute("d", seg(P(c.x + 2, fy, z0 + CH - 4), P(c.x + 7, fy, z0 + CH - 4)) + seg(P(c.x + 2, fy, z0 + CH - 7), P(c.x + 5.5, fy, z0 + CH - 7)));
  }
  let armTo = FAV, armLast = "";
  function drawArm(now) {
    const c = cards[armTo], top = DT + 1 + tval(c.z, now) + CH * 0.6;
    const sh = P(68, 21, DT + 9), el = P(66, 21, top + 3), hand = P(c.x + CW, CY + 0.8, top);
    const d = seg(sh, el) + seg(el, hand);
    if (d !== armLast) { arm.setAttribute("d", d); armLast = d; }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    drawArm(now);
    return moving;
  });
  bag.add(B.unregister);

  const mids = cards.map((c) => P(c.x + CW / 2, CY, DT + 4 + CH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, k) => {
      const d = Math.abs(k - a), z = a < 0 ? REST[k] : d === 0 ? LIFT : Math.max(0, 5 - 4 * d);
      tset(c.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    armTo = a < 0 ? FAV : a;
    read.textContent = a < 0 ? "rest" : "lesson " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aitutor",
  means: "A student at a desk and a robot tutor: the lesson card under the pointer rises from its rack and the robot reaches for it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[158, 113], [194, 131], [140, 104], null],
  mount,
});
