/**
 * Standing desk: a desk top on two telescoping columns, with a monitor, a
 * keyboard and a mug on it, a drawer cabinet under it and a stool drawn up.
 * The desk top follows the pointer's height: up to stand at, down to sit at,
 * the columns opening stage by stage, while the cabinet and the stool stay
 * on the floor. At rest it is set for sitting, the top bright. The slider is
 * how high the columns reach.
 *
 * The pattern: one continuous spring on a height; the hit is the pointer's
 * height in the frame, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, D = 52, LOW = 37, HIGH = 78, REST = 42, TH = 3.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[0, 0, HIGH], [0, D, 0], [W, 0, HIGH], [W, D, 0], [28, 8, HIGH + 48], [34, 84, 0], [50, 84, 0]], 200, 164);
  const P = proj(C), front = facing(C), o = P(0, 0, 0);
  const g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => {
    const s = solid(to), [q, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, q, i, z0, z1));
    return s;
  };
  const line = (to, d) => mk("path", { class: "nf lo", d }, to);
  const disc = (x, y, r) => circ(r, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const can = (to, x, y, r, z0, z1, b) => put(solid(to), prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));

  // a column: a foot, then three stages, the inner ones painted first
  function column(x) {
    const c = mk("g", {}, g);
    box(c, x, 3, x + 9, D - 3, 0, 3.5, 2, 1);
    return { x, inner: solid(c), mid: solid(c), outer: box(c, x, 17, x + 9, 33, 3.5, 25, 1.6, 1) };
  }
  const cols = [column(10)];
  // the cabinet: three drawers with their pulls
  const cab = mk("g", {}, g);
  box(cab, 60, 10, 88, 44, 2, 31, 2, 1.2);
  line(cab, [12, 21.5].map((z) => seg(P(61, 44, z), P(87, 44, z))).join(""));
  mk("path", { class: "nf", d: [8.5, 18, 27.5].map((z) => seg(P(70, 44, z), P(78, 44, z))).join("") }, cab);
  cols.push(column(97));

  // what rides up: the top, and everything standing on it
  const ride = mk("g", {}, g);
  const top = box(ride, 0, 0, W, D, -TH, 0, 4, 1.6);
  box(ride, 46, 5, 68, 17, 0, 1.6, 2.5, 1);
  box(ride, 54, 7, 60, 9.5, 1.6, 18, 0.8, 0.5);
  box(ride, 27, 9.5, 87, 12.5, 9, 45, 1.4, 0.8);
  line(ride, poly(rrect(29.5, 12, 84.5, 42.5, 1.5, 4).map((q) => P(q.u, 12.5, q.v))));
  line(ride, seg(P(36, 12.5, 35), P(58, 12.5, 35)) + seg(P(36, 12.5, 29), P(50, 12.5, 29)) + poly(rrect(64, 19, 79, 36, 1.5, 4).map((q) => P(q.u, 12.5, q.v))));
  box(ride, 34, 28, 68, 40, 0, 1.8, 2, 1.6);
  box(ride, 74, 30, 79, 38, 0, 2, 2.4, 1);
  can(ride, 100, 24, 5, 0, 10, 1.2);

  // the stool stays on the floor, in front
  can(g, 42, 72, 10, 0, 2, 1.4); can(g, 42, 72, 1.8, 2, 23); can(g, 42, 72, 11, 23, 27.5, 1.6);

  const sp = spring(REST);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const under = h - TH, mid = lerp(25, under, 0.5), p = P(0, 0, h);
    ride.setAttribute("transform", `translate(0 ${(p[1] - o[1]).toFixed(2)})`);
    for (const c of cols) {
      put(c.inner, prism(P, front, rings(c.x + 2.4, 19.4, c.x + 6.6, 30.6, 1, 0.5)[0], null, mid, under));
      put(c.mid, prism(P, front, ...rings(c.x + 1.2, 18.2, c.x + 7.8, 31.8, 1.2, 0.8), 25, mid));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : lerp(LOW, lerp(LOW, HIGH, reach), clamp((205 - over) / 85, 0, 1));
    top.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(sp.t * 1.62) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < 60 || p[0] > 345 ? null : p[1]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "sitstanddesk",
  means: "A sit-stand desk: its top follows the pointer's height on two telescoping columns, while the cabinet and stool stay on the floor.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.85, 1],
  tour: [[200, 115], [150, 195], [250, 140], null],
  mount,
});
