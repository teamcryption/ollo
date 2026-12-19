/**
 * Watch pressure tester: a low housing with a round chamber holding a watch,
 * a domed lid on an arm that slides down a column, and a tall sight tube at
 * the front whose bright column shows the pressure. The pointer's place
 * across the tester lowers the dome onto the chamber and the column climbs.
 * At rest the dome hangs high and the column is low, bright. The slider is
 * the spring's stiffness.
 *
 * The pattern: one continuous value (spotlights' spring), hit on fixed screen bands.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 8, DR = 17, UP = 50, CH = 20, REST = 0.2;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const pts = [[-36, -26, 0], [34, 26, 0], [34, -26, 0], [-36, 26, 0], [-24, 0, 82], [DX, 0, UP + DR + 6], [-27, 18, 60]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(g, -36, -26, 34, 26, 0, 14, 6, 2);
  put(solid(g), prism(P, front, disc(-24, 0, 4, 24), disc(-24, 0, 3, 24), 14, 82));
  put(solid(g), prism(P, front, disc(-27, 18, 4.5, 24), disc(-27, 18, 3.4, 24), 14, 60));
  const level = solid(g);
  level.sil.classList.add("hi");
  put(solid(g), prism(P, front, disc(DX, 0, 18, 48), disc(DX, 0, 15.5, 48), 14, CH));
  put(solid(g), prism(P, front, disc(DX, 0, 9, 32), disc(DX, 0, 7.6, 32), CH, CH + 3));
  const arm = solid(g);
  const dome = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = sp.x;
    if (v === last) return;
    last = v;
    const base = UP - v * (UP - CH - 0.5), top = 16 + v * 41, hp = [];
    put(level, prism(P, front, disc(-27, 18, 2.4, 20), disc(-27, 18, 1.6, 20), 15, top));
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); hp.push(...ringAt(P, disc(DX, 0, DR * Math.cos(t), 28), base + DR * 0.85 * Math.sin(t))); }
    dome.setAttribute("d", poly(hull(hp)));
    rim.setAttribute("d", poly(ringAt(P, disc(DX, 0, DR, 40), base + 1.2)));
    const az = base + DR * 0.85 - 2, [a, i] = rings(-29, -4, DX + 3, 4, 3, 1);
    put(arm, prism(P, front, a, i, az, az + 6));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = pts.map((p) => P(...p)), X0 = Math.min(...sc.map((q) => q[0])), X1 = Math.max(...sc.map((q) => q[0]));
  const Y0 = Math.min(...sc.map((q) => q[1])), Y1 = Math.max(...sc.map((q) => q[1]));
  function aim(p) {
    const on = p && p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
    const t = on ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : REST;
    sp.t = t;
    read.textContent = on ? (t * 10).toFixed(1) + " bar" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "watertester",
  means: "A watch pressure tester: the dome lowers onto the chamber and the sight tube's column climbs as the pointer moves across.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[103, 224], [214, 121], [297, 238], null],
  mount,
});
