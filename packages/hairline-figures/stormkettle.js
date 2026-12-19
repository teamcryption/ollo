/**
 * Storm kettle: a tall tapered chimney kettle standing on its fire base, a
 * corked spout on its side and a wire bail over the top. The pointer is the
 * fire: the nearer it is to the kettle, the hotter the water, and the steam
 * puffs rise higher and swell from the spout on a spring. At rest the water
 * is warm and one small puff hangs over the cork, bright. The slider is how
 * high the steam climbs.
 *
 * The pattern: a continuous value (terrain's spring) read from the pointer on
 * a fixed plane through the kettle's middle.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 10, ZT = 64, RF = 16, RT = 8, TIP = [0, 23, 46], REST = 0.42;

function ringAround(P, c, d, r, n) {
  let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
}
function tube(P, a, b, r0, r1) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
  return poly(hull(ringAround(P, a, e, r0, 24).concat(ringAround(P, b, e, r1, 24))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let climb = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-17, -17, 0], [17, 17, 0], [17, -17, 0], [-17, 17, 0], [0, 34, 100], [0, 0, ZT + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the fire base, with its draught opening on the near side
  put(solid(g), prism(P, front, circ(15, 40), circ(13.6, 40), 0, ZB));
  const vent = [];
  for (let i = 0; i <= 8; i++) { const a = (25 + i * 5) * Math.PI / 180; vent.push(P(15 * Math.cos(a), 15 * Math.sin(a), 7.5)); }
  for (let i = 8; i >= 0; i--) { const a = (25 + i * 5) * Math.PI / 180; vent.push(P(15 * Math.cos(a), 15 * Math.sin(a), 2)); }
  mk("path", { class: "nf lo", d: poly(vent) }, g);

  // the chimney body: a taper from a wide foot to a narrow top, with its flue hole
  const body = solid(g), inner = circ(RT - 1.4, 40);
  put(body, { sil: poly(hull(ringAt(P, circ(RF, 40), ZB).concat(ringAt(P, circ(RT, 40), ZT)))), crease: open(ringAt(P, run(inner, front), ZT)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(4, 24), ZT)) }, body.g);

  // the spout and its cork, then the wire bail over the top
  mk("path", { d: tube(P, [0, 9, 32], TIP, 3.6, 2.2) }, g);
  mk("path", { d: tube(P, TIP, [0, 25, 48.5], 2.6, 2.2) }, g);
  const bail = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI; bail.push(P(8.2 * Math.cos(a), -8.2 * Math.cos(a), ZT - 2 + 13 * Math.sin(a))); }
  mk("path", { class: "nf", d: open([P(7.2, -7.2, 50)].concat(bail, [P(-7.2, 7.2, 50)])) }, g);

  // the steam: four puffs over the cork
  const puffs = [0, 1, 2, 3].map(() => mk("path", { class: "nf hi" }, g));
  const heat = spring(REST);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    puffs.forEach((el, i) => {
      const r = (2.4 + i * 1.9) * clamp(h * 1.4 - i * 0.25, 0, 1), c = P(0, 25 + i * 1.8, 51 + h * climb * (5 + i * 9));
      if (r < 0.5) { el.setAttribute("d", ""); return; }
      const pts = Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * Math.PI * 2; return [c[0] + r * C.S * Math.cos(a), c[1] + r * C.S * Math.sin(a)]; });
      el.setAttribute("d", poly(pts));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(heat, dt); draw(heat.x); return m; });
  bag.add(B.unregister);

  function set(h) {
    heat.t = h;
    read.textContent = h === REST ? "rest" : Math.round(20 + 80 * h) + " °C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 40), d = Math.hypot(x, y);
      set(d > 70 ? REST : lerp(1, 0.4, clamp((d - 8) / 55, 0, 1)));
    },
    leave: () => set(REST),
  }));
  draw(REST);
  set(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { climb = v; last = NaN; draw(heat.x); }, destroy: bag.dispose };
}

hairline({
  name: "stormkettle",
  means: "A storm kettle on its fire base: the nearer the pointer, the hotter the water, and the steam rises higher from the spout.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.3],
  tour: [[172, 169], [230, 130], [200, 250], null],
  mount,
});
