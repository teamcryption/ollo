/**
 * Sunshine recorder: a glass sphere on a short pedestal over a round base,
 * and behind it a curved card in its holder, ruled with hour marks. The sun
 * burns a trace along the card under the sphere. The pointer is the hour of
 * the day: moving it across the figure grows the burn trace along the card,
 * on a spring. At rest a short morning trace is burnt, bright. The slider is
 * how quickly the trace follows.
 *
 * The pattern: a continuous value on a spring (terrain), read from the
 * pointer's screen x against the card's fixed ends.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RC = 24, ZC = 30, RS = 12, A0 = 145, A1 = 305, HMAX = 12, REST_H = 3.5, HW = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, ZC + RS], [-18, -18, ZC + HW]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (r, a, z) => P(r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180), z);
  const arc = (r, z, a, b) => Array.from({ length: 41 }, (_, i) => at(r, a + ((b - a) * i) / 40, z));

  // the base: a round slab
  put(solid(g), prism(P, front, circ(30, 64), circ(28, 64), 0, 5));
  // the card holder's post, at the back
  const px = (RC + 2) * Math.cos((225 * Math.PI) / 180), py = px;
  const [pr, pi] = rings(px - 3, py - 3, px + 3, py + 3, 3, 0.8);
  put(solid(g), prism(P, front, pr, pi, 5, ZC - HW));
  // the card: a curved plate, its inner face toward us, ruled with hour marks
  const card = solid(g);
  card.sil.setAttribute("d", poly(arc(RC + 1.6, ZC + HW, A0, A1).concat(arc(RC, ZC - HW, A1, A0))));
  card.cr.setAttribute("d", open(arc(RC, ZC + HW, A0, A1)));
  let ticks = "";
  for (let k = 1; k < HMAX; k++) { const a = A0 + ((A1 - A0) * k) / HMAX; ticks += seg(at(RC - 0.2, a, ZC - HW), at(RC - 0.2, a, ZC - HW + 2.4)); }
  mk("path", { class: "nf lo", d: ticks }, card.g);
  const trace = mk("path", { class: "nf hi" }, card.g);
  // the pedestal and its cup
  put(solid(g), prism(P, front, circ(4, 32), circ(3, 32), 5, ZC - RS + 1));
  put(solid(g), prism(P, front, circ(7, 40), circ(6, 40), ZC - RS - 1, ZC - RS + 2));
  // the glass sphere
  const sph = solid(g), pts = [];
  for (let la = -80; la <= 80; la += 10) for (let lo = 0; lo < 360; lo += 10) {
    const c = Math.cos((la * Math.PI) / 180), s = Math.sin((la * Math.PI) / 180), o = (lo * Math.PI) / 180;
    pts.push(P(RS * c * Math.cos(o), RS * c * Math.sin(o), ZC + RS * s));
  }
  pts.push(P(0, 0, ZC + RS), P(0, 0, ZC - RS));
  sph.sil.setAttribute("d", poly(hull(pts)));
  sph.cr.setAttribute("d", open(ringAt(P, run(circ(RS - 1.4, 48), front), ZC)));

  const h = spring(REST_H, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(h.x * 100) / 100;
    if (v === last) return;
    last = v;
    trace.setAttribute("d", open(arc(RC - 0.3, ZC + 0.5, A0 + 3, A0 + 3 + ((A1 - A0 - 6) * clamp(v, 0.3, HMAX)) / HMAX)));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen x between the card's fixed ends
  const xL = at(RC, A0, ZC)[0], xR = at(RC, A1, ZC)[0];
  function aim(p) {
    let over = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], ZC); over = Math.hypot(x, y) < 50; }
    const t = over ? clamp((p[0] - xL) / (xR - xL), 0, 1) * HMAX : REST_H;
    h.t = t;
    read.textContent = over ? Math.round(t) + "h" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sunshinerecorder",
  means: "A sunshine recorder: the burn trace grows along the card under the glass sphere as the pointer moves across the day.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 110], [200, 118], [270, 112], null],
  mount,
});
