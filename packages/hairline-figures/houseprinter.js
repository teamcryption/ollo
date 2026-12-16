/**
 * House printer: a gantry printer standing on its slab over a half-printed
 * house, a round-cornered wall with a doorway and a window gap, built up in
 * courses. The pointer picks a place along the wall: the portal rolls there,
 * its nozzle comes down on the wall, and the courses grow under it, less the
 * farther round the wall they are. At rest the back of the house is tall and
 * the front still low. The slider is the stagger.
 *
 * The pattern: one of many along a closed line; the hit is the wall's rest top.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 60, N = 52, T = 2.8, CH = 3, MAX = 12, ZT = 54, YA = -15, YB = 75;
const FAVP = [84, 18];

// the wall's centre line, walked in N equal steps
function walk() {
  const r = rrect(0, 0, W, D, 22, 10), pts = [...r, r[0]], acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].u - pts[i - 1].u, pts[i].v - pts[i - 1].v));
  const L = acc[acc.length - 1], out = [];
  for (let k = 0, i = 1; k < N; k++) {
    const s = (k / N) * L;
    while (acc[i] < s) i++;
    const t = (s - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), a = pts[i - 1], b = pts[i];
    const nu = a.nu + (b.nu - a.nu) * t, nv = a.nv + (b.nv - a.nv) * t, m = Math.hypot(nu, nv) || 1;
    out.push({ u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, nu: nu / m, nv: nv / m });
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-14, -22, -4], [98, 82, -4], [98, -22, -4], [-14, 82, -4], [0, YA, ZT + 8], [0, YB, ZT + 8], [W, YA, ZT + 8]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  box(solid(g), -14, -22, 98, 82, -4, 0, 7, 2);
  mk("path", { class: "nf lo", d: [YA - 1.5, YA + 1.5, YB - 1.5, YB + 1.5].map((y) => seg(P(-9, y, 0), P(93, y, 0))).join("") }, g);
  const postA = solid(g), footA = solid(g), wallG = mk("g", {}, g);

  const R = walk(), cells = [];
  for (let k = 0; k < N; k++) {
    const a = R[k], b = R[(k + 1) % N], u = (a.u + b.u) / 2, v = (a.v + b.v) / 2;
    const door = v > D - 1 && u > 38 && u < 52, win = v < 1 && u > 34 && u < 50;
    const rest = win ? 5 : Math.round(3 + 7 * Math.max(0, 1 - (u / W + v / D) / 1.5));
    cells.push({ k, a, b, u, v, door, rest, cap: win ? 5 : MAX, h: tween(rest * CH) });
  }
  const at = (q, s, z) => P(q.u + q.nu * T * s, q.v + q.nv * T * s, z);
  for (const c of cells.filter((q) => !q.door).sort((p, q) => p.u + p.v - q.u - q.v)) {
    c.fill = mk("path", { class: "fo" }, wallG);
    c.cr = mk("path", { class: "nf lo" }, wallG);
    c.ft = mk("path", { class: "nf sil" }, wallG);
    c.sil = mk("path", { class: "nf sil" }, wallG);
    c.vis = c.a.nu + c.a.nv + c.b.nu + c.b.nv > 0 ? 1 : -1;
  }
  const postB = solid(g), footB = solid(g), tube = solid(g), beam = solid(g), head = solid(g);

  let last = "";
  function drawWall(now) {
    const hs = cells.map((c) => (c.door ? 0 : tval(c.h, now))), key = hs.join();
    if (key === last) return;
    last = key;
    for (const c of cells) {
      if (c.door) continue;
      const h = hs[c.k], f = c.vis, pts = [];
      for (const q of [c.a, c.b]) for (const s of [-1, 1]) pts.push(at(q, s, 0), at(q, s, h));
      c.fill.setAttribute("d", poly(hull(pts)));
      let d = "";
      for (let z = CH; z < h - 0.8; z += CH) d += seg(at(c.a, f, z), at(c.b, f, z));
      c.cr.setAttribute("d", d);
      d = seg(at(c.a, 1, h), at(c.b, 1, h)) + seg(at(c.a, -1, h), at(c.b, -1, h)) ;
      let foot = seg(at(c.a, f, 0), at(c.b, f, 0));
      for (const [q, j, o] of [[c.a, (c.k + N - 1) % N, c.b], [c.b, (c.k + 1) % N, c.a]]) {
        // a step down to the next cell shows its end; where the wall turns away, its outline
        const end = q.u + q.v > o.u + o.v;
        if (hs[j] < h - 0.3) d += open([at(q, f, hs[j]), at(q, f, h), at(q, -f, h), ...(end ? [at(q, -f, hs[j])] : [])]);
        if (f > 0 && cells[j].vis < 0) foot += seg(at(q, 1, 0), at(q, 1, h));
      }
      c.ft.setAttribute("d", foot);
      c.sil.setAttribute("d", d);
    }
  }

  const gx = tween(0), gy = tween(0), gz = tween(0);
  let gl = "";
  const disc = (x, y, r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  function drawGantry(x, y, z) {
    const key = x + "," + y + "," + z;
    if (key === gl) return;
    gl = key;
    for (const [po, fo, yy] of [[postA, footA, YA], [postB, footB, YB]]) {
      box(po, x - 3, yy - 3, x + 3, yy + 3, 4, ZT, 1.2, 0.8);
      box(fo, x - 10, yy - 4, x + 10, yy + 4, 0.5, 6, 2, 1);
    }
    const tip = ringAt(P, disc(x, y, 1.2), z + 1.5), sh = ringAt(P, disc(x, y, 4), z + 9);
    put(tube, { sil: poly(hull([...tip, ...sh, ...ringAt(P, disc(x, y, 4), ZT)])), crease: open(ringAt(P, disc(x, y, 4).filter(front), z + 9)) });
    box(beam, x - 3.5, YA - 4, x + 3.5, YB + 4, ZT, ZT + 7, 1.2, 1);
    box(head, x - 6, y - 8, x + 6, y + 8, ZT - 4, ZT + 9, 2, 1.2);
  }

  const B = register(stage, (_dt, now) => {
    drawWall(now);
    drawGantry(tval(gx, now), tval(gy, now), tval(gz, now));
    return [gx, gy, gz, ...cells.map((c) => c.h)].some((t) => !tdone(t, now));
  });
  bag.add(B.unregister);

  const live = cells.filter((c) => !c.door), tops = live.map((c) => P(c.u, c.v, c.rest * CH));
  const near = (d) => live.reduce((m, c, i) => (d(c, i) < d(live[m], m) ? i : m), 0);
  const FAV = live[near((c) => Math.hypot(c.u - FAVP[0], c.v - FAVP[1]))].k;
  function hit([sx, sy]) {
    const d = (_c, i) => Math.hypot(tops[i][0] - sx, tops[i][1] - sy), i = near(d);
    return d(0, i) < 48 ? live[i].k : -1;
  }
  const gap = (a, b) => Math.min((a - b + N) % N, (b - a + N) % N);
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), on = a < 0 ? FAV : a, c0 = cells[on];
    act = a;
    for (const c of live) {
      const d = gap(c.k, on), grow = a < 0 ? (d < 3 ? 1 : 0) : Math.round(8 * Math.exp(-d * d / 70));
      c.n = Math.min(c.cap, c.rest + grow);
      tset(c.h, c.n * CH, now, d * stag);
      c.sil.classList.toggle("hi", d < 2);
    }
    tset(gx, c0.u, now, 0); tset(gy, c0.v, now, 0); tset(gz, c0.n * CH, now, 0);
    read.textContent = a < 0 ? "rest" : c0.n + " layers";
    B.wake();
  }
  tube.sil.classList.add("hi");
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "houseprinter",
  means: "A gantry printing a house: the nozzle rolls to the wall under the pointer and the courses grow beneath it.",
  rules: [1, 2, 5, 6],
  range: [0, 25, 50],
  tour: [[101, 181], [266, 214], [299, 184], null],
  mount,
});
