/**
 * Investor pitch: a stage with a wide screen at the back and five chart bars
 * standing on its ledge, a presenter beside it, and in front a long panel
 * table with three investors seen from behind. The pointer picks a bar: it
 * climbs and the bars beside it climb less, staggered from it, the presenter
 * raises an arm to its height, and the panel stand with their paddles one by one
 * the better the number. At rest the chart is already rising, one bar
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the bar whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, X0 = 41, PITCH = 16, BW = 12, LZ = 16, HMAX = 64, REST = [10, 18, 14, 28, 22], FAV = 3, W = 128, D = 104;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [34, 0, 90], [W - 4, 0, 90]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const at = (x, y, a, b = a) => circ(1, 24).map((q) => ({ ...q, u: x + q.u * a, v: y + q.v * b }));
  const disc = (p, r) => poly(circ(r * C.S, 28).map((q) => [p[0] + q.u, p[1] + q.v]));

  // the floor, the raised stage, the screen and the chart's ledge
  box(0, 0, W, D, 0, 4, 5, 1.4);
  box(4, 4, W - 4, 46, 4, 11, 4, 1.4);
  const scr = box(34, 6, W - 6, 10, 11, 90, 2, 1);
  mk("path", { class: "nf lo", d: poly(rrect(38, 16, W - 10, 86, 2, 4).map((q) => P(q.u, 10, q.v))) }, scr.g);
  box(37, 10, W - 9, 22, 11, LZ, 1.5, 0.9);
  const trend = mk("path", { class: "nf" }, scr.g), bars = [];
  for (let k = 0; k < N; k++) bars.push({ el: solid(g), h: tween(REST[k]), last: NaN, x: X0 + k * PITCH });

  /** A person: a body tapering up to the shoulders, and a round head. */
  function person(x, y, z, h, w, parent) {
    const pg = mk("g", {}, parent), s = solid(pg), head = mk("path", { class: "sil" }, pg), foot = at(x, y, w * 0.62, w * 0.5), sh = at(x, y, w, w * 0.62);
    s.set = (z) => {
      s.sil.setAttribute("d", poly(hull([...ringAt(P, foot, z), ...ringAt(P, sh, z + h - 3), ...ringAt(P, at(x, y, w * 0.55, w * 0.36), z + h)])));
      s.cr.setAttribute("d", open([P(x - 2.2, y + w * 0.6, z + h - 2), P(x, y + w * 0.62, z + h - 8), P(x + 2.2, y + w * 0.6, z + h - 2)]));
      head.setAttribute("d", disc(P(x, y, z + h + 5.2), 4.8));
    };
    s.set(z);
    return s;
  }
  // the presenter, left of the screen, with the pointing arm
  const MX = 19, MY = 26, speaker = person(MX, MY, 11, 34, 7.4, g);
  const arm = mk("path", { class: "sil" }, g), armA = tween(-0.5);
  let armLast = NaN, topLast = "";
  mk("path", { class: "nf lo", d: seg(P(MX, MY + 4, 12), P(MX, MY + 4, 25)) }, speaker.g);

  // the panel table, far side to near: table, then the three investors' chairs with their backs to us
  const tbl = box(22, 62, W - 6, 78, 4, 25, 3, 1.2);
  mk("path", { class: "nf lo", d: [42, 74, 106].map((x) => poly(ringAt(P, rrect(x - 5, 65, x + 5, 73, 0.8, 3), 25))).join("") }, tbl.g);
  const panel = [42, 74, 106].map((x, j) => {
    const pg = mk("g", {}, g), pad = mk("g", {}, pg), o = { x, j, z: tween(0), last: NaN, rod: mk("path", {}, pad), disc: mk("path", { class: "sil" }, pad), in: mk("path", { class: "nf lo" }, pad) };
    const p = person(x, 88, 14, 24, 7.6, pg);
    o.p = p; p.cr.remove();
    const chair = solid(pg), back = rrect(x - 9, 12, x + 9, 31, 5, 5);
    const f = (y) => (q) => P(q.u, y, q.v);
    mk("path", { d: poly(hull([...at(x, 92, 1.6).map((q) => P(q.u, q.v, 4)), ...at(x, 92, 1.6).map((q) => P(q.u, q.v, 14))])) }, pg);
    put(chair, { sil: poly(hull([...back.map(f(93)), ...back.map(f(96))])), crease: poly(rrect(x - 7.6, 13.4, x + 7.6, 29.6, 4, 5).map(f(96))) });
    pg.appendChild(chair.g);
    return o;
  });

  function drawBar(b, h) {
    const [r, i] = rings(b.x, 11.5, b.x + BW, 20, 1.5, 0.9);
    put(b.el, prism(P, front, r, i, LZ, LZ + h));
  }
  function drawArm(a) {
    const s = [MX + 6, MY + 3, 40], e = [s[0] + 17 * Math.cos(a), s[1], s[2] + 16 * Math.sin(a)];
    const cap = (p, r) => circ(r * C.S, 14).map((q) => { const [x, y] = P(...p); return [x + q.u, y + q.v]; });
    arm.setAttribute("d", poly(hull([...cap(s, 2), ...cap(e, 1.5)])));
  }
  // a paddle held up from beside the head
  function drawPad(o, t) {
    o.p.set(14 + t * 14);
    const x = o.x + 10, y = 84, z = 22 + t * 38;
    o.rod.setAttribute("d", poly(hull([P(x - 0.7, y, 20), P(x + 0.7, y, 20), P(x + 0.7, y, z + 2), P(x - 0.7, y, z + 2)])));
    const f = (r, yy) => circ(r, 24).map((q) => P(x + q.u, yy, z + 6 + q.v));
    o.disc.setAttribute("d", poly(hull([...f(6.6, y), ...f(6.6, y + 1.4)])));
    o.in.setAttribute("d", poly(f(5.2, y + 1.4)));
    o.rod.parentNode.setAttribute("display", t < 0.02 ? "none" : "inline");
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(armA, now);
    for (const b of bars) { const h = tval(b.h, now); if (h !== b.last) { drawBar(b, h); b.last = h; } if (!tdone(b.h, now)) moving = true; }
    for (const o of panel) { const t = tval(o.z, now); if (t !== o.last) { drawPad(o, t); o.last = t; } if (!tdone(o.z, now)) moving = true; }
    const a = tval(armA, now), top = bars.map((b) => P(b.x + BW / 2, 10, LZ + b.last * 0.8 + 18)), tk = top.join();
    if (tk !== topLast) { topLast = tk; trend.setAttribute("d", open(top) + top.map((p) => disc(p, 1.5)).join("")); }
    if (a !== armLast) { drawArm(a); armLast = a; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bars.map((b, k) => P(b.x + BW / 2, 16, LZ + REST[k] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 14;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return best >= 0 && sy > mids[best][1] - 85 && sy < mids[best][1] + 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, to = (k) => [1, 0.74, 0.5, 0.28, 0.1][Math.abs(k - a)];
    act = a;
    bars.forEach((b, k) => {
      const peak = HMAX - (N - 1 - Math.max(a, 0)) * 4;
      tset(b.h, a < 0 ? REST[k] : 8 + (peak - 8) * to(k), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    panel.forEach((o) => tset(o.z, a >= 0 && a >= o.j * 2 - 1 ? 1 : 0, now, o.j * stag * 2));
    tset(armA, a < 0 ? -0.5 : 0.1 + a * 0.17, now, 0);
    read.textContent = a < 0 ? "rest" : "+" + (40 + a * 25) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "investorpitch",
  means: "A pitch on a stage: the chart bar under the pointer climbs with its neighbours after it, and the panel stand up with their paddles.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[223, 161], [261, 165], [300, 187], null],
  mount,
});
