/**
 * Saggar: three round fireclay boxes stacked by hand, each a little off the
 * one under it and each with a vent hole, and a flat lid on top. The
 * pointer's height along the stack lifts the lid on a spring, drifting it a
 * little aside as it rises, to open the top saggar. At rest the lid sits
 * just ajar, bright. The slider is how far the lid can go.
 *
 * The pattern: a continuous lift (a spring), picked from the rest pose.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 34, H = 16, LT = 3, PER = 2, REST = 0.14, STACK = [[0, 0, 34], [1.6, -1, 33], [-1.2, 0.8, 34]];
const TOP = STACK.length * (H + 0.6);
const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.45);
  const MAXZ = TOP + 18 * PER + LT + 2;
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, MAXZ], [R + 8, R, MAXZ]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  STACK.forEach(([x, y, r], k) => {
    const z0 = k * (H + 0.6), grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, y, r), disc(x, y, r - 2), z0, z0 + H));
    // a vent hole on the side facing the viewer
    const th = Math.PI / 4 + (k - 1) * 0.5, cx = x + r * Math.cos(th), cy = y + r * Math.sin(th), zc = z0 + H / 2;
    const hole = Array.from({ length: 16 }, (_, i) => {
      const t = (i / 16) * Math.PI * 2;
      return P(cx - 2.6 * Math.cos(t) * Math.sin(th), cy + 2.6 * Math.cos(t) * Math.cos(th), zc + 2.6 * Math.sin(t));
    });
    mk("path", { d: poly(hole), class: "nf lo" }, grp);
  });
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const lift = spring(REST);
  let last = NaN;

  function draw() {
    const t = Math.round(lift.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    const dx = t * 7, lr = disc(dx - 1.2, 0.8 + t * 2, R + 1), zz = TOP - 0.6 + t * max * PER;
    put(lid, prism(P, front, lr, disc(dx - 1.2, 0.8 + t * 2, R - 1), zz, zz + LT));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = P(0, 0, 0)[1], yt = P(0, 0, TOP)[1], cx = P(0, 0, 0)[0];
  function set(t, over) {
    lift.t = t;
    read.textContent = over ? Math.round(t * max) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const over = Math.abs(sx - cx) < 95 && sy < yb + 40 && sy > yt - 120;
      set(over ? clamp((yb - sy) / (yb - yt + 70), 0, 1) : REST, over);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST, false);
  return { set: (v) => { max = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "saggar",
  means: "A hand-stacked column of three saggars: the pointer's height along the stack lifts the lid off the top one.",
  rules: [1, 3, 5, 8],
  range: [10, 14, 18],
  tour: [[200, 230], [200, 175], [200, 110], null],
  mount,
});
