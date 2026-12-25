/**
 * Hammam: a square stone bath house with a great dome pierced by star vents,
 * a low wing beside it with two small domes, and an arched door open onto the
 * hot room, where a marble slab stands in a sunken pool. The pointer's height
 * over the building lifts the domes off their drums, the great one most, and
 * the pool fills round the slab. At rest the domes sit down, the great one
 * bright. The slider is how quickly they follow.
 *
 * The pattern: one continuous value on a spring per dome; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const M = 70, HM = 38, WX = 108, HW = 22, RD = 27, LIFT = 30;
const DOMES = [[35, 35, HM, RD, 1], [89, 19, HW, 11, 0.55], [89, 47, HW, 11, 0.4]];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-6, 84, -5], [WX + 4, -6, -5], [WX + 4, 84, -5], [-6, -6, 0], [35, 35, HM + 4 + RD + LIFT + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, p = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(p), prism(P, front, a, i, z0, z1)); };
  const drum = (x, y, r, z0, z1, b = 1, p = g) => put(solid(p), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const line = (d, cls = "nf", p = g) => mk("path", { d, class: cls }, p);
  const arch = (face, a0, a1, zs, n = 12) => { const c = (a0 + a1) / 2, r = (a1 - a0) / 2; return [face(a0, 0), ...Array.from({ length: n + 1 }, (_, i) => face(c - r * Math.cos(i * Math.PI / n), zs + r * Math.sin(i * Math.PI / n))), face(a1, 0)]; };

  box(-6, -6, WX + 4, 84, 6, 2, -5, 0);
  box(24, 70, 46, 78, 1.6, 0.8, 0, 2);
  // the hot room, seen through the door: floor, sunken pool, water, the slab
  line(poly([P(3, 3, 0), P(67, 3, 0), P(67, 69, 0), P(3, 69, 0)]), "");
  line(poly(fillet([P(12, 34, 0), P(58, 34, 0), P(58, 66, 0), P(12, 66, 0)], [4, 4, 4, 4])), "nf lo");
  const water = line("", ""), ripple = line("", "nf lo");
  const slab = disc(35, 50, 9, 8).map((q, i) => ({ ...q, u: 35 + 10 * Math.cos(i * Math.PI / 4 + Math.PI / 8), v: 50 + 10 * Math.sin(i * Math.PI / 4 + Math.PI / 8) }));
  put(solid(g), prism(P, front, slab, slab.map((q) => ({ ...q, u: 35 + (q.u - 35) * 0.88, v: 50 + (q.v - 50) * 0.88 })), 0, 9));
  for (const x of [16, 54]) { drum(x, 6, 4, 0, 10, 0.8); drum(x, 6, 4.6, 10, 11.4, 1); }

  // the main block, its door left open as a notch, and the wing beside it
  const fy = (x, z) => P(x, M, z), wy = (x, z) => P(x, 64, z), wx = (y, z) => P(WX, y, z);
  line(poly([P(0, M, 0), ...arch(fy, 22, 48, 20, 14), P(M, M, 0), P(M, 0, 0), P(M, 0, HM), P(0, 0, HM), P(0, M, HM)]), "sil");
  line(open(arch(fy, 24, 46, 20, 14)) + open([P(2, M, HM - 2), P(M - 2, M, HM - 2), P(M - 2, 2, HM - 2)]), "nf lo");
  for (const x of [8, 56]) line(poly(arch(fy, x, x + 7, 22, 8).map((q) => [q[0], q[1] - 16])));
  box(M, 6, WX, 64, 2, 1.2, 0, HW);
  line(open(arch(wy, 80, 94, 12, 10)), "");
  for (const y of [14, 40]) line(poly(arch(wx, y, y + 10, 9, 8).map((q) => [q[0], q[1] - 6])));
  // the roof: drums the domes sit on
  drum(35, 35, RD + 2, HM, HM + 4, 1.6);
  line(poly(ringAt(P, disc(35, 35, RD - 1), HM + 4)), "");
  line(open(disc(35, 35, RD - 2.6).filter((q) => !front(q)).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => P(q.u, q.v, HM + 1))), "nf lo");
  for (const [x, y, z, r] of DOMES.slice(1)) { drum(x, y, r + 1.5, z, z + 2.5, 1); line(poly(ringAt(P, disc(x, y, r - 1), z + 2.5)), ""); }

  const domes = DOMES.map(([x, y, z, r, k], i) => {
    const grp = mk("g", {}, g), s = solid(grp), vents = line("", "nf", grp), fin = line("", "", grp);
    return { i, x, y, z: z + (i ? 2.5 : 4), r, k, s, vents, fin, sp: spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN };
  });
  // the wing's domes stand nearer the eye than the great one
  domes[0].s.g.parentNode.after(domes[1].s.g.parentNode);

  const view = [Math.SQRT1_2 * 0.866, Math.SQRT1_2 * 0.866, 0.5];
  function draw(d) {
    const lift = d.sp.x;
    if (Math.abs(lift - d.last) < 0.01) return;
    d.last = lift;
    const z0 = d.z + lift, pts = [], H = d.r * 0.95;
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; pts.push(...ringAt(P, disc(d.x, d.y, d.r * Math.cos(t)), z0 + H * Math.sin(t))); }
    put(d.s, { sil: poly(hull(pts)), crease: open(disc(d.x, d.y, d.r - 1).filter(front).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => P(q.u, q.v, z0 + 1.4))) });
    let v = "";
    if (d.i === 0) for (const el of [0.35, 0.75]) for (let a = -60; a <= 150; a += el > 0.5 ? 50 : 30) {
      const az = a * Math.PI / 180, n = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
      if (n[0] * view[0] + n[1] * view[1] + n[2] * view[2] < 0.25) continue;
      v += poly(Array.from({ length: 16 }, (_, j) => {
        const rr = j % 2 ? 1.1 : 2.6, b = j * Math.PI / 8, e = el + rr * Math.sin(b) / d.r, w = az + rr * Math.cos(b) / (d.r * Math.cos(el));
        return P(d.x + d.r * Math.cos(e) * Math.cos(w), d.y + d.r * Math.cos(e) * Math.sin(w), z0 + H * Math.sin(e));
      }));
    }
    d.vents.setAttribute("d", v);
    const top = z0 + H, fr = d.i ? 1.2 : 2;
    d.fin.setAttribute("d", poly(hull(ringAt(P, disc(d.x, d.y, fr, 16), top - 0.5).concat(ringAt(P, disc(d.x, d.y, fr * 0.5, 12), top + fr * 3)))));
  }
  let level = NaN;
  function fill(f) {
    if (f === level) return;
    level = f;
    const z = lerp(0.4, 6.5, f), wob = (i) => 0.5 * Math.sin(i * 1.7);
    water.setAttribute("d", poly(fillet([P(12, 34, z), P(58, 34, z), P(58, 66, z), P(12, 66, z)], [4, 4, 4, 4])));
    ripple.setAttribute("d", [0, 1, 2].map((k) => open(Array.from({ length: 9 }, (_, i) => P(16 + i * 2.6 + k * 4, 62 - k * 3.5 + wob(i + k), z)))).join("") + seg(P(46, 40, z), P(55, 40, z)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const d of domes) { if (stepS(d.sp, dt)) m = true; draw(d); }
    fill(clamp(domes[0].sp.x / LIFT, 0, 1));
    return m;
  });
  bag.add(B.unregister);
  function aim(t) {
    for (const d of domes) d.sp.t = t === null ? 0 : t * d.k;
    domes[0].s.sil.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(lerp(4, 65, t / LIFT)) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(x < -30 || y < -60 || x > WX + 25 || y > 105 ? null : clamp(lerp(0, LIFT, (105 - (x + y) / 2 + 20 - 60) / 70 + 0.15), 0, LIFT));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { for (const d of domes) { d.sp.k = 100 * v; d.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "bathhouse",
  means: "A hammam: the star-vented domes lift off their drums as the pointer climbs over the building, and the pool round the slab fills.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[181, 159], [208, 118], [170, 230], null],
  mount,
});
