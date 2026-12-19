/**
 * Cheese mould: a tall perforated mould of curd standing on a two-bar rack
 * across a draining tray. The pointer is time: the nearer it comes, the more
 * the curd has drained, its top sinking in the mould while the whey line
 * climbs the back wall of the tray. At rest a little whey stands in the
 * tray, its line bright. The slider is how quickly it drains.
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on the
 * tray's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, open, place, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TH = 9, RB = 11, MZ = 32, R = 14, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-32, -24, 0], [32, 24, 0], [32, -24, 0], [-32, 24, 0], [0, 0, MZ + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const back = (q) => !front(q);
  const g = mk("g", {}, svg);
  const [to, ti] = rings(-32, -24, 32, 24, 7, 1.6);
  put(solid(g), prism(P, front, to, ti, 0, TH));
  const whey = mk("path", { class: "nf hi" }, g);
  const wring = rrect(-30, -22, 30, 22, 5, 12);
  for (const x of [-13, 13]) { const [o, i] = rings(x - 2, -25, x + 2, 25, 1.6, 0.6); put(solid(g), prism(P, front, o, i, TH, RB)); }
  const mould = solid(g);
  put(mould, prism(P, front, circ(R, 44), circ(R - 1.4, 44), RB, MZ));
  const curd = mk("path", { class: "nf lo" }, mould.g);
  // perforations on the faces we see
  const holes = circ(R, 18).filter(front);
  for (const z of [15, 20.5, 26]) holes.forEach((q, k) => { if ((k + (z > 20 ? 1 : 0)) % 2) return; place(flatDot(mould.g, C, 0.8, "dot off"), P(q.u, q.v, z)); });

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(h.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    whey.setAttribute("d", open(ringAt(P, run(wring, back), 1 + v * (TH - 2.2))));
    curd.setAttribute("d", open(ringAt(P, run(circ(R - 2.6, 40), back), MZ - 2 - v * 9)));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(s) {
    h.t = s == null ? REST : 0.3 + s * 0.7;
    read.textContent = s == null ? "rest" : `${Math.round((100 + s * 700) / 10) * 10} ml`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RB), d = Math.hypot(x, y);
      set(d > 70 ? null : clamp(1 - d / 56, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cheesemold",
  means: "A perforated cheese mould on a draining tray: the nearer the pointer, the further the curd sinks and the higher the whey rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 180], [200, 129], [260, 170], null],
  mount,
});
