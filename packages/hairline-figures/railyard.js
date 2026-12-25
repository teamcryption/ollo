/**
 * Rail yard: one lead over the hump fans out into four sidings, with cuts of
 * vans, tanks and hoppers standing part way down and a signal box at the
 * throat. The pointer picks a siding: its wagons roll down to the buffers one
 * after another, and the sidings beside it ease a little way, staggered from
 * it. At rest the cuts stand at uneven places, one bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a row (riffle); the siding is the one nearest
 * the pointer on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put,
  register, rings, seg, solid, spring, stepS, tdone, tset, tval, tween, unproj,
} = HL;

/** The camera and a few builders: boxes, rounds, flat marks, and a convex profile pushed along x. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = (q) => P(q[0], q[1], q[2]);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7, n = 24) => {
    const s = solid(p), at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const soft = (ps, r = 1.6) => poly(fillet(ps, Array(ps.length).fill(r), 3));
  const flat = (p, ps, cls = "lo", r = 1.2) => line(p, soft(ps.map(W), r), cls);
  const edge = (p, ps, cls = "nf lo") => line(p, open(ps.map(W)), cls);
  const fy = (p, y, x0, z0, x1, z1, cls = "lo") => flat(p, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const fx = (p, x, y0, z0, y1, z1, cls = "lo") => flat(p, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const wheel = (p, x, y, z, r, cls = "") => {
    line(p, poly(circ(r, 24).map((q) => P(x, y + q.u, z + q.v))), cls);
    line(p, poly(circ(r * 0.45, 16).map((q) => P(x, y + q.u, z + q.v))));
  };
  // a convex profile [y, z], listed up the back and down the nose, from x0 to x1
  const ext = (prof, x0, x1) => {
    const n = prof.length, vis = prof.map((a, i) => { const b = prof[(i + 1) % n]; return -(b[1] - a[1]) * 0.612 + (b[0] - a[0]) * 0.5 > 1.6; });
    let cr = "";
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % n];
      if (vis[i]) cr += seg(P(x1, ...a), P(x1, ...b));
      if (vis[i] && vis[(i + n - 1) % n]) cr += seg(P(x0, ...a), P(x1, ...a));
    });
    return { sil: soft(hull(prof.flatMap((a) => [P(x0, ...a), P(x1, ...a)]))), crease: cr };
  };
  return { C, P, front, g, line, box, cyl, soft, flat, edge, fy, fx, wheel, ext };
}

const TX = [4, 32, 60, 88], LEAD = 46, Y0 = -4, Y1 = 46, END = 106, WL = 19, WW = 11, GAP = 22, FAV = 2;
// each siding's wagons, lead one first, and where the lead one stands at rest
const CUT = [["van", "tank"], ["hopper", "van"], ["tank", "hopper"], ["van", "hopper", "tank"]];
const REST = [78, 84, 68, 95], NEAR = 6;

const roadX = (k, y) => { const t = clamp((y - Y0) / (Y1 - Y0), 0, 1); return lerp(LEAD, TX[k], t * t * (3 - 2 * t)); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { C, P, front, g, line, box, soft, flat, edge, fy, fx } = kit(svg, 1.72, [[-14, 116, -4], [106, 40, -4], [104, 116, -4], [30, -16, -4], [92, -14, 46]], 168);
  // the ground: a fan-shaped slab, narrow at the throat
  const G = [[18, -16], [106, -16], [106, 116], [-14, 116], [-14, 22]], at = (z) => G.map(([x, y]) => P(x, y, z));
  line(g, soft(hull(at(-4).concat(at(0))), 7), "sil");
  edge(g, [[104.6, -12, 0], [104.6, 112, 0], [102, 114.6, 0], [-10, 114.6, 0]]);

  // sleepers, then rails, siding by siding; the buffer stops come last
  for (const k of [0, 1, 2, 3]) {
    let d = "";
    for (let y = k ? 22 : -10; y < END; y += 7) { const x = roadX(k, y); d += seg(P(x - 5, y, 0), P(x + 5, y, 0)); }
    line(g, d);
  }
  for (const k of [0, 1, 2, 3]) for (const o of [-3, 3]) {
    const ps = []; for (let y = -14; y <= END; y += 4) ps.push(P(roadX(k, y) + o, y, 0.6));
    line(g, open(ps), "nf");
  }

  const yard = mk("g", {}, g), wagons = [];
  CUT.forEach((cut, k) => cut.forEach((kind, i) => {
    const b = mk("g", {}, yard), w = { k, i, kind, b, y: tween(REST[k] - i * GAP), last: NaN, under: solid(b) };
    w.body = kind === "tank" ? { sil: line(b, "", "sil"), cr: line(b, "") } : solid(b);
    w.marks = line(b, ""); w.wheels = line(b, "", "");
    wagons.push(w);
  }));
  const stops = TX.map((x) => { const b = mk("g", {}, g); box(b, x - 5.5, END, x + 5.5, END + 3, 3, 7, 0.8); for (const o of [-3.6, 3.6]) line(b, seg(P(x + o, END + 3, 3), P(x + o, END + 3, 0)), "nf"); return b; });
  stops.forEach((b) => g.appendChild(b));

  // the signal box at the throat: brick foot, a glazed cabin, a hipped roof
  box(g, 78, -8, 100, 16, 0, 18, 0.8);
  fx(g, 100, -2, 4, 6, 12);
  box(g, 76, -10, 102, 18, 18, 33, 0.8);
  for (const y of [-8, 0.6, 9.2]) fx(g, 102, y, 21, y + 7.2, 31);
  for (const x of [78, 86.4, 94.6]) fy(g, 18, x, 21, x + 6.4, 31);
  { const e = [[73, 21], [105, 21], [105, -13], [73, -13]].map(([x, y]) => P(x, y, 33)), a = P(89, -1, 46), c = P(89, 9, 46), lip = e.map((q) => [q[0], q[1] + 3]);
    line(g, soft(hull([...e, ...lip, a, c])), "sil"); line(g, open([e[0], e[1], e[2]]) + seg(e[1], c) + seg(e[0], c) + seg(a, c) + seg(a, e[2])); }

  function draw(w, y) {
    if (Math.abs(y - w.last) < 0.01) return;
    w.last = y;
    // the wagon lies along its road: the angle comes from a point at either bogie
    const x = (roadX(w.k, y - 6) + roadX(w.k, y + 6)) / 2, a = Math.atan2(roadX(w.k, y + 6) - roadX(w.k, y - 6), 12), c = Math.cos(a), s = Math.sin(a);
    const T = (u, v, z) => P(x + u * c + v * s, y - u * s + v * c, z);
    const ring = (r) => r && r.map((q) => ({ u: x + q.u * c + q.v * s, v: y - q.u * s + q.v * c, nu: q.nu * c + q.nv * s, nv: -q.nu * s + q.nv * c }));
    const H = WL / 2, B = WW / 2, [r, i] = rings(-B, -H, B, H, 1.2, 0.8), [ur] = rings(-B + 1.4, -H + 2, B - 1.4, H - 2, 0.8, 0.4);
    let d = "";
    if (w.kind === "tank") {
      const cap = (v, R = 5.6) => circ(R, 24).map((q) => T(q.u, v, 11 + q.v)), [dr, di] = rings(-B, -H, B, H, 1, 0.6);
      put(w.under, prism(P, front, ring(dr), ring(di), 3.4, 5.4));
      w.body.sil.setAttribute("d", poly(hull(cap(-H + 1).concat(cap(H - 1)))));
      w.body.cr.setAttribute("d", poly(cap(H - 1, 4.8)));
      d = poly(circ(2, 16).map((q) => T(q.u, q.v, 16.6)));
    } else {
      const top = w.kind === "van" ? 16 : 11.6;
      put(w.under, prism(P, front, ring(ur), null, 2.4, 4.6));
      put(w.body, prism(P, front, ring(r), ring(i), 4.6, top));
      if (w.kind === "van") d += [-2.6, 2.6].map((u) => seg(T(u, -H + 1.6, top), T(u, H - 1.6, top))).join("");
      if (w.kind === "van") for (const v of [-3.4, 3.4]) d += seg(T(B, v, 5.8), T(B, v, top - 1.4));
      else {
        for (const v of [-4.6, 0, 4.6]) d += seg(T(B, v, 5.6), T(B, v, top - 1));
        d += poly(rings(-B + 1.6, -H + 1.6, B - 1.6, H - 1.6, 1, 0.4)[0].map((q) => T(q.u, q.v, top)));
        d += open([T(-B + 2, 3, top), T(-1, 5, top + 2.6), T(2, 0, top + 2), T(0, -5, top + 2.6), T(B - 2, -7, top)]);
      }
    }
    w.wheels.setAttribute("d", [-5.4, 5.4].map((v) => poly(circ(2.5, 16).map((q) => T(B - 0.6, v + q.u, 3 + q.v)))).join(""));
    w.marks.setAttribute("d", d);
  }
  let painted = "";
  const loop = register(stage, (_dt, now) => {
    let m = false;
    for (const w of wagons) { draw(w, tval(w.y, now)); if (!tdone(w.y, now)) m = true; }
    const order = wagons.slice().sort((p, q) => p.last + roadX(p.k, p.last) - q.last - roadX(q.k, q.last)), key = order.map((w) => w.k + "" + w.i).join();
    if (key !== painted) { painted = key; for (const w of order) yard.appendChild(w.b); }
    return m;
  });
  bag.add(loop.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    for (const w of wagons) {
      const d = Math.abs(w.k - a), foot = END - 1 - WL / 2;
      const lead = a < 0 ? REST[w.k] : d === 0 ? foot : REST[w.k] + (d === 1 ? -NEAR : -NEAR * 1.6);
      const to = lead - w.i * (a === w.k ? WL + 1.4 : GAP), n = CUT[w.k].length;
      const turn = to > w.y.to || a === w.k ? w.i : n - 1 - w.i; // the end that leads goes first
      tset(w.y, to, now, (Math.abs(w.k - from) + turn) * stag);
      w.body.sil.classList.toggle("hi", w.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : CUT[a].length + " wagons";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 4);
      setActive(x < -24 || x > 112 || y < 6 || y > 124 ? -1 : [0, 1, 2, 3].reduce((b, k) => (Math.abs(roadX(k, y) - x) < Math.abs(roadX(b, y) - x) ? k : b), 0));
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  for (const w of wagons) draw(w, tval(w.y, 0));
  setActive(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "railyard",
  means: "A rail yard: the wagons on the siding under the pointer roll down the fan of tracks to the buffers, one after another.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[109, 160], [189, 188], [210, 214], null],
  mount,
});
