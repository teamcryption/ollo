/**
 * Nixie tube: a glass tube with a domed top on a round socket, and inside it
 * a stack of ten wire cathodes, one behind the other. The pointer's height
 * along the tube counts: the cathode for that count lights, bright, and
 * steps forward in the stack while its neighbours shift a little after it,
 * staggered from it. At rest the fourth cathode glows. The slider is the
 * stagger.
 *
 * The pattern: one of many (riffle) picked by the pointer's screen height
 * against the tube's fixed ends; the glass is drawn without fill.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rrect, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, RT = 12, Z0 = 9, Z1 = 50, REST = 3, FWD = 3.2, Q = Math.SQRT1_2;
const SHAPE = [[4, 21, 44], [2.5, 23, 42], [5.5, 20, 45], [3.2, 22, 41], [6, 24, 43], [2, 20, 44], [4.6, 23, 45], [3.6, 21, 42], [5, 22, 44], [2.8, 24, 43]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 4.4);
  fit(C, [[-15, -15, 0], [15, 15, 0], [15, -15, 0], [-15, 15, 0], [0, 0, Z1 + RT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the socket
  put(solid(g), prism(P, front, circ(15, 48), circ(13.5, 48), 0, Z0));
  // the glass: a tube and its dome, outlined only, with the dome's seam as crease
  const glass = solid(g), pts = [];
  glass.sil.classList.add("nf");
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * (Math.PI / 2);
    pts.push(...ringAt(P, circ(RT * Math.cos(a) + 0.01, 40), Z1 + RT * 0.8 * Math.sin(a)));
  }
  pts.push(...ringAt(P, circ(RT, 40), Z0));
  glass.sil.setAttribute("d", poly(hull(pts)));
  glass.cr.setAttribute("d", open(ringAt(P, run(circ(RT - 1, 40), front), Z1)));
  // the two lead wires
  mk("path", { class: "nf lo", d: seg(P(-4 * Q, 4 * Q, Z0), P(-4 * Q, 4 * Q, 20)) + seg(P(4 * Q, -4 * Q, Z0), P(4 * Q, -4 * Q, 20)) }, g);

  // the cathodes: loops in the plane across the view, stacked toward us
  const cath = SHAPE.map(([w, z0, z1], i) => ({ i, w, z0, z1, d: -4.5 + i, el: mk("path", { class: "nf lo" }, g), tw: tween(0), last: NaN }));
  function draw(c, f) {
    if (f === c.last) return;
    c.last = f;
    const dep = c.d + f;
    c.el.setAttribute("d", poly(rrect(-c.w, c.z0, c.w, c.z1, Math.min(c.w, 3), 4).map((q) => P((q.u + dep) * Q, (-q.u + dep) * Q, q.v))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cath.forEach((c) => { draw(c, tval(c.tw, now)); if (!tdone(c.tw, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen height between the stack's fixed ends
  const top = P(0, 0, 44), bot = P(0, 0, 21);
  function hit([sx, sy]) {
    if (Math.abs(sx - top[0]) > 46 || sy < top[1] - 40 || sy > bot[1] + 50) return -1;
    return clamp(Math.round(((bot[1] - sy) / (bot[1] - top[1])) * (N - 1)), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, lit = a < 0 ? REST : a;
    act = a;
    cath.forEach((c) => {
      const f = c.i === lit ? FWD : Math.max(0, 1.4 - 0.5 * Math.abs(c.i - lit));
      tset(c.tw, f, now, from < 0 ? 0 : Math.abs(c.i - from) * stag);
      c.el.classList.toggle("hi", c.i === lit);
      c.el.classList.toggle("lo", c.i !== lit);
    });
    read.textContent = a < 0 ? "rest" : String(a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "nixietube",
  means: "A nixie tube: the pointer's height along the glass counts, and that cathode lights and steps forward in the stack.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[200, 185], [200, 130], [200, 95], null],
  mount,
});
