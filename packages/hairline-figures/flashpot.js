/**
 * Flash pot: a squat firing box with a round pot on top and its cable along
 * the floor. The pointer fires it: the nearer, the taller the flash puff that
 * rises from the pot, on a spring, in rolling balls. At rest a small
 * wisp sits in the pot and its mouth is the bright mark. The slider is the
 * puff's full height.
 *
 * The pattern: one continuous value (terrain's spring) from the pointer's
 * distance to the pot's rest point on screen, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 20, REST = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-60, -10, 0], [22, 18, 0], [22, -18, 0], [-22, 18, 0], [-22, -18, 0], [0, 0, TZ + 92], [-16, -16, TZ + 50], [16, 16, TZ + 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf lo", d: open([P(-22, -6, 2), P(-40, -12, 0), P(-56, -4, 0), P(-64, -10, 0)]) }, g);
  const [br, bi] = rings(-22, -18, 22, 18, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 12));
  put(solid(g), prism(P, front, circ(11, 40), circ(9.5, 40), 12, TZ));
  const mouth = mk("path", { class: "nf", d: poly(ringAt(P, circ(8, 40), TZ)) }, g);
  const balls = [0, 1, 2, 3].map(() => mk("path", { class: "sil" }, g));
  const h = spring(REST);
  let last = NaN;
  
  function draw() {
    const hh = Math.round(h.x * 20) / 20;
    if (hh === last) return;
    last = hh;
    balls.forEach((b, j) => {
      const t = (j + 1) / 4.6, r = 3 + (3 + 9 * Math.min(1, hh / 60)) * (0.55 + 0.45 * t), z = TZ + 1 + hh * t, x = j % 2 ? 1.5 : -1.5, pts = [];
      for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI; pts.push(...ringAt(P, circ(r * Math.cos(a) + 0.01, 24).map((q) => ({ ...q, u: q.u + x, v: q.v - x })), z + r * Math.sin(a))); }
      b.setAttribute("d", poly(hull(pts)));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, TZ + 30);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : Infinity, over = d < 160;
    h.t = over ? full * clamp(1 - (d - 30) / 160, 0.3, 1) : REST;
    balls.forEach((b) => b.classList.toggle("hi", over));
    mouth.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(h.t) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "flashpot",
  means: "A flash pot on the floor: the nearer the pointer, the taller the puff that fires up from the pot.",
  rules: [3, 4, 5, 8],
  range: [40, 70, 90],
  tour: [[210, 185], [245, 225], [180, 140], null],
  mount,
});
