/**
 * Street cross-section: a length of street cut clean out of the ground. Its
 * road and pavements are one slab, with a car, a lamp and a tree on it; under
 * them lie the mains in their trench, water, gas, sewer and a duct of cables;
 * and under those a metro tunnel with a train in it. The pointer's height
 * lifts the road off, and the mains rise after it. At rest the street is shut
 * and the train's face is bright. The slider is how high the road goes.
 *
 * The pattern: one continuous value from the pointer (spring).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 126, D = 100, Z0 = 40, Z1 = 53, TOP = 59, TY = 50, TZ = 19;
// the mains: middle y, radius
const MAINS = [[17, 5.6], [33, 4], [51, 6.2], [67, 3.4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, D, 0], [L, 0, 0], [L, D, 0], [0, 0, TOP + 42], [30, 14, TOP + 66]], 200, 166);
  const P = proj(C), front = facing(C), O = P(0, 0, 0);
  const base = mk("g", {}, svg), mains = mk("g", {}, svg), road = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const lift = (el, z) => el.setAttribute("transform", `translate(0 ${(P(0, 0, z)[1] - O[1]).toFixed(2)})`);
  const ring = (x, y, z, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(a), z + r * Math.sin(a)); });

  // the ground: its block, the strata and stones on both cut faces
  box(base, 0, 0, L, D, 0, Z0, 1.4, 1.2);
  const wave = (z, f) => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const u = i / 24, w = z + 1.3 * Math.sin(u * 9 + f); a.push(P(1.2 + u * (L - 2.4), D, w)); b.push(P(L, D - 1.2 - u * (D - 2.4), z + 1.3 * Math.sin(-u * 9 + f))); } return [open(a), open(b)]; };
  for (const [z, f] of [[33, 1], [10, 2.4]]) line(base, wave(z, f).join(""));
  const stone = (x, z, a, b) => { const o = []; for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; o.push(P(x + a * Math.cos(t), D, z + b * Math.sin(t))); } return poly(o); };
  line(base, stone(18, 22, 5, 2.6) + stone(44, 18, 3.4, 2) + stone(68, 25, 5.4, 2.8) + stone(98, 17, 4.2, 2.3) + stone(30, 5, 3, 1.6) + stone(84, 5.4, 3.6, 1.8));

  // the metro: the tunnel's lining, its floor, and the train's face in it
  line(base, poly(ring(L, TY, TZ, 18, 48)), "sil");
  line(base, poly(ring(L, TY, TZ, 15.6, 48)), "");
  line(base, seg(P(L, TY - 12, 9), P(L, TY + 12, 9)), "nf");
  const pane = (y0, y1, z0, z1, r) => poly(rings(y0, z0, y1, z1, r, 0.5)[0].map((q) => P(L, q.u, q.v)));
  const train = line(base, pane(TY - 10, TY + 10, 10.5, 30, 4.5), "sil");
  line(base, pane(TY - 7.6, TY - 0.8, 19, 27, 1.5) + pane(TY + 0.8, TY + 7.6, 19, 27, 1.5) + poly(ring(L, TY - 6.5, 14.6, 1.5, 14)) + poly(ring(L, TY + 6.5, 14.6, 1.5, 14)), "nf");

  // the mains, far to near, each a tube with its collars and its bore, then the cable duct
  const tube = (y, r) => {
    const z = Z0 + r, a = ring(2, y, z, r), b = ring(L - 1, y, z, r);
    line(mains, poly(hull(a.concat(b))), "sil");
    for (const x of [36, 80]) line(mains, poly(hull(ring(x, y, z, r + 1).concat(ring(x + 5, y, z, r + 1)))), "sil");
    line(mains, poly(b), "sil"); line(mains, poly(ring(L - 1, y, z, r * 0.62)), "nf");
  };
  for (const [y, r] of MAINS) tube(y, r);
  box(mains, 1, 78, L - 1, 95, Z0, Z0 + 11.5, 1.2, 1);
  let duct = ""; for (const y of [82.3, 86.7, 91]) for (const z of [43.2, 48]) duct += poly(ring(L - 1, y, z, 1.5, 14));
  line(mains, duct, "nf");
  let joints = ""; for (const x of [32, 64, 96]) joints += seg(P(x, 95, Z0 + 1), P(x, 95, Z0 + 10.5));
  line(mains, joints);

  // the road slab: carriageway between two pavements, lane dashes, a manhole
  box(road, 0, 0, L, D, Z1, TOP - 2, 1.4, 1.2);
  box(road, 0, 0, L, 24, TOP - 2, TOP, 1.4, 1.1);
  let flags = ""; for (let x = 14; x < L; x += 14) flags += seg(P(x, 1.4, TOP), P(x, 22.6, TOP));
  line(road, flags);
  let dash = ""; for (let x = 6; x < L; x += 24) dash += seg(P(x, 50, TOP - 2), P(x + 13, 50, TOP - 2));
  line(road, dash, "nf sil");
  line(road, poly(circ(6, 28).map((q) => P(104 + q.u, 62 + q.v, TOP - 2))) + poly(circ(4.2, 28).map((q) => P(104 + q.u, 62 + q.v, TOP - 2))), "nf");
  const disc = (x, y, z, r) => { const p = P(x, y, z); return poly(circ(r, 30).map((c) => [p[0] + c.u, p[1] + c.v])); };
  box(road, 28.6, 11.6, 31.4, 14.4, TOP, TOP + 18, 1.4, 0.5);
  line(road, disc(30, 13, TOP + 27, 15), "sil");
  const curl = (r, a, b) => { const p = P(30, 13, TOP + 27); return open(circ(r, 30).slice(a, b).map((c) => [p[0] + c.u, p[1] + c.v])); };
  line(road, curl(11, 1, 8) + curl(6.5, 12, 19));
  box(road, 91, 17, 93, 19, TOP, TOP + 36, 1, 0.4);
  box(road, 89, 16, 95, 32, TOP + 36, TOP + 38.5, 1.5, 0.8);
  // the car: body, cabin, wheels
  box(road, 40, 56, 76, 74, TOP + 0.6, TOP + 8, 4, 1.1);
  box(road, 48, 57.6, 68, 72.4, TOP + 8, TOP + 14.6, 3.4, 1.1);
  const glass = (a, b) => poly([P(a, 72.4, TOP + 9), P(b, 72.4, TOP + 9), P(b, 72.4, TOP + 13.4), P(a, 72.4, TOP + 13.4)]);
  const wheel = (x, r) => poly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(x + r * Math.cos(a), 74, TOP + 1.8 + r * Math.sin(a)); }));
  line(road, glass(50.6, 57.2) + glass(58.8, 65.4) + poly([P(68, 60.4, TOP + 9), P(68, 69.6, TOP + 9), P(68, 69.6, TOP + 13.4), P(68, 60.4, TOP + 13.4)]));
  line(road, wheel(48, 3.8) + wheel(68, 3.8), "sil"); line(road, wheel(48, 1.6) + wheel(68, 1.6));
  box(road, 0, 80, L, D, TOP - 2, TOP, 1.4, 1.1);
  let flags2 = ""; for (let x = 14; x < L; x += 14) flags2 += seg(P(x, 81.4, TOP), P(x, D - 1.4, TOP));
  line(road, flags2);
  const slab = road.querySelector("path");

  const up = spring(0), mid = spring(0);
  let lu = NaN, lm = NaN;
  const B = register(stage, (dt) => {
    const a = stepS(up, dt), b = stepS(mid, dt);
    if (up.x !== lu) { lu = up.x; lift(road, lu); }
    if (mid.x !== lm) { lm = mid.x; lift(mains, lm); }
    return a || b;
  });
  bag.add(B.unregister);
  const lit = (on) => { slab.classList.toggle("hi", on); train.classList.toggle("hi", !on); };
  function move([, sy]) {
    const t = clamp((262 - sy) / 150, 0.12, 1);
    up.t = t * reach; mid.t = t * reach * 0.22;
    lit(true);
    read.textContent = Math.round(up.t * 10) + " cm";
    B.wake();
  }
  const leave = () => { up.t = 0; mid.t = 0; lit(false); read.textContent = "rest"; B.wake(); };
  bag.add(pointer(stage, { move, leave }));
  leave();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "streetsection",
  means: "A street cut out of the ground: the pointer's height lifts the road off the pipes and cables, over a metro tunnel with its train.",
  rules: [3, 6, 4, 8],
  range: [22, 33, 40],
  tour: [[200, 220], [170, 150], [230, 110], null],
  mount,
});
