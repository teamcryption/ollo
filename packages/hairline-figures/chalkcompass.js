/**
 * Chalk compass: a blackboard compass standing on a board, its point leg
 * pinned at the centre, the chalk leg in a holder, a hinge and a handle on
 * top. The pointer draws: the chalk leg swings round the pin toward it, on a
 * spring, and the chalk line follows from where it started. At rest an arc is
 * already drawn, the holder bright. The slider is how wide the compass opens.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BT = 3, HT = 60, ST = -0.7, REST = 1.15;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = 46 * value, over = null, drawn = NaN, dR = NaN;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-60, -60, 0], [60, 60, 0], [-60, 60, 0], [60, -60, 0], [-30, -30, HT + 14], [30, -30, HT + 14], [-30, 30, HT + 14]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-60, -60, 60, 60, 7, 2.2);
  put(solid(g), prism(P, front, bo, bi, 0, BT));
  const arc = mk("path", { class: "nf", d: "" }, g);
  place(flatDot(g, C, 1.4, "dot off"), P(0, 0, BT));
  const top = mk("g", {}, g);
  const legs = mk("path", { class: "nf sil", d: "" }, top);
  const hinge = solid(top), handle = solid(top);
  const holder = solid(g);
  const sp = spring(REST);
  let near = null;

  function draw() {
    const a = sp.x;
    if (a === drawn && R === dR) return;
    drawn = a; dR = R;
    const fx = R * Math.cos(a), fy = R * Math.sin(a), ax = fx / 2, ay = fy / 2;
    const lo = Math.min(ST, a), hi2 = Math.min(Math.max(ST, a), lo + Math.PI * 2), pts = [];
    for (let k = 0, n = Math.max(2, Math.ceil((hi2 - lo) * 20)); k <= n; k++) { const t = lo + ((hi2 - lo) * k) / n; pts.push(P(R * Math.cos(t), R * Math.sin(t), BT)); }
    arc.setAttribute("d", open(pts));
    legs.setAttribute("d", seg(P(0, 0, BT), P(ax, ay, HT)) + seg(P(fx, fy, BT + 11), P(ax, ay, HT)));
    put(hinge, prism(P, front, disc(ax, ay, 4.4), disc(ax, ay, 3.2), HT - 2.5, HT + 2.5));
    put(handle, prism(P, front, disc(ax, ay, 2.2, 16), null, HT + 2.5, HT + 13));
    put(holder, prism(P, front, disc(fx, fy, 4), disc(fx, fy, 2.8), BT, BT + 13));
    const nearer = Math.cos(a) + Math.sin(a) > 0;
    if (nearer !== near) { near = nearer; if (nearer) top.after(holder.g); else holder.g.after(top); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    if (p) { const aim = Math.atan2(p[1], p[0]); sp.t = clamp(sp.t + wrap(aim - sp.t), ST - Math.PI, ST + Math.PI * 2); }
    else sp.t = REST;
    holder.sil.classList.add("hi");
    const deg = Math.round(((((sp.t - ST) * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = p ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], BT); over = Math.abs(x) < 64 && Math.abs(y) < 64 && Math.hypot(x, y) > 4 ? [x, y] : null; retarget(over); },
    leave: () => { over = null; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget(null);
  return { set: (v) => { R = 46 * v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "chalkcompass",
  means: "A blackboard compass on its board: the chalk leg swings round the pin toward the pointer, drawing its arc.",
  rules: [1, 3, 5, 8],
  range: [0.7, 1, 1.15],
  tour: [[287, 209], [132, 181], [157, 237], null],
  mount,
});
