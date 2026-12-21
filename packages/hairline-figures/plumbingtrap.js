/**
 * Plumbing trap: a wall-hung basin with its tap and plug hole, the tailpiece
 * running down to a U-bend trap held by two slip nuts, the waste arm turning
 * back into the tiled wall, and a bowl waiting on the floor beneath. The
 * pointer is how far the nuts are undone: toward the right they turn, and the
 * U-bend comes free and drops into the bowl; toward the left it rises back
 * and seats, on a spring. At rest the trap is fitted, its nuts bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous value (terrain's spring, on one drop); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.8, YP = 18, DROP = 21, R = 2.4;

function tube(pts, r) {
  const n = pts.length, L = [], Rt = [], nr = [], dr = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dr.push(d); nr.push([-d[1], d[0]]);
    L.push([pts[i][0] + nr[i][0] * r, pts[i][1] + nr[i][1] * r]); Rt.push([pts[i][0] - nr[i][0] * r, pts[i][1] - nr[i][1] * r]);
  }
  const cap = (p, nn, d) => { const o = []; for (let k = 1; k < 8; k++) { const t = (k / 8) * Math.PI; o.push([p[0] + r * (Math.cos(t) * nn[0] + Math.sin(t) * d[0]), p[1] + r * (Math.cos(t) * nn[1] + Math.sin(t) * d[1])]); } return o; };
  const e = n - 1;
  return poly(L.concat(cap(pts[e], nr[e], dr[e]), Rt.reverse(), cap(pts[0], [-nr[0][0], -nr[0][1]], [-dr[0][0], -dr[0][1]])));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = 60 + value * 1.4;
  const C = Cam(45, 0.5, S);
  fit(C, [[-10, -8, -4], [90, 50, -4], [90, -8, -4], [-10, 50, -4], [-10, -8, 104], [90, -8, 104]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const path = (cls, d) => mk("path", { class: cls, d }, g);

  box(-10, -8, 90, 50, -4, 0, 5, 1.4);
  box(-10, -8, 90, -3, 0, 104, 2, 0.8);
  let tiles = "";
  for (let z = 20; z < 100; z += 20) tiles += seg(P(-8, -3, z), P(88, -3, z));
  for (let x = 10; x < 90; x += 20) tiles += seg(P(x, -3, 2), P(x, -3, 102));
  path("nf lo", tiles);
  box(8, -3, 72, 38, 70, 86, 9, 2.2);
  const hole = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; hole.push(P(40 + 4 * Math.cos(a), YP + 4 * Math.sin(a), 86)); }
  path("nf lo", poly(hole));
  path("sil", tube([P(40, 2, 86), P(40, 2, 95), P(40, 12, 95)], 1.6 * S));
  path("sil", tube([P(40, YP, 70), P(40, YP, 50)], R * S));
  path("sil", tube([P(54, YP, 47), P(54, YP, 54), P(54, 10, 54), P(54, -3, 54)], R * S));
  const [bo, bi] = rings(28, 4, 66, 34, 12, 1.8);
  const bowl = solid(g);
  put(bowl, prism(P, front, bo, bi, 0, 12));

  const uG = mk("g", {}, g), U = mk("path", { class: "sil" }, uG), nuts = mk("path", { class: "sil" }, uG), knurl = mk("path", { class: "nf lo" }, uG);
  const f = spring(0);
  let last = NaN, act = false;
  function draw(v) {
    if (v === last) return;
    last = v;
    const d = clamp((v - 0.25) / 0.75, 0, 1) * DROP, tilt = clamp((v - 0.25) / 0.75, 0, 1) * 4;
    const c = [];
    c.push([40, 50], [40, 41]);
    for (let j = 1; j < 12; j++) { const t = Math.PI + (j / 12) * Math.PI; c.push([47 + 7 * Math.cos(t), 41 + 7 * Math.sin(-t) * -1]); }
    c.push([54, 41], [54, 47]);
    const pts = c.map(([x, z]) => P(x, YP, z - d + (x - 47) * tilt * 0.08));
    U.setAttribute("d", tube(pts, R * S));
    const nz = (x, z) => z - d + (x - 47) * tilt * 0.08;
    nuts.setAttribute("d", tube([P(40, YP, nz(40, 46)), P(40, YP, nz(40, 50))], 3.4 * S) + tube([P(54, YP, nz(54, 43)), P(54, YP, nz(54, 47))], 3.4 * S));
    const th = v * Math.PI * 8;
    knurl.setAttribute("d", [40, 54].map((x) => { const z0 = x === 40 ? 46 : 43, s = 3.4 * Math.cos(th); return seg(P(x + s, YP + 3.4 * Math.sin(th) * 0.3, nz(x, z0)), P(x + s, YP + 3.4 * Math.sin(th) * 0.3, nz(x, z0 + 4))); }).join(""));
    read.textContent = act ? (Math.round(v * 8) / 2) + " turns" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(f.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const on = x > -10 && x < 90 && y > -8 && y < 50;
    if (on !== act) { act = on; U.classList.toggle("hi", on); nuts.classList.toggle("hi", !on); }
    f.k = k;
    f.t = on ? clamp((x + 4) / 84, 0, 1) : 0;
    last = NaN;
    B.wake();
  }
  nuts.classList.add("hi");
  draw(0);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { k = 60 + v * 1.4; }, destroy: bag.dispose };
}

hairline({
  name: "plumbingtrap",
  means: "A basin's U-bend trap: toward the right its slip nuts turn and the bend drops into the bowl below; to the left it seats again.",
  rules: [1, 3, 5, 8],
  range: [0, 50, 100],
  tour: [[163, 224], [195, 240], [259, 272], null],
  mount,
});
