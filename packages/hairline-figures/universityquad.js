/**
 * University campus: a domed hall on its steps at the head of a lawn, and two
 * arcaded wings that run out along the lawn's sides, each closed by a roofed
 * pavilion. Each wing builds out to where the pointer stands along it, bay by
 * bay, and the dome stands up on its drum as they grow. At rest the wings are
 * part of the way out and the dome is bright. The slider is how quickly the
 * wings follow.
 *
 * The pattern: two continuous lengths (a spring per wing); the hit is on the
 * lawn's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, mk, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const W = 116, H0 = 22, WA = 7, WB = 25, X0 = 34, MIN = 68, MAX = 112, REST = [94, 86], PAV = 17, BAY = 8.5, HALL = 32;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const arch = (c, w, z0, zs, h) => {
  const p = [[c - w, z0]];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); p.push([c + w * Math.cos(a), zs + h * Math.sin(a)]); }
  return [...p, [c + w, z0]];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[H0, H0, 92], [W, 0, 0], [0, W, 0], [W, W, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  // the hall stands square to the viewer: d runs out of its front, v along it
  const D = (d, v, z) => P(H0 + (d - v) * Math.SQRT1_2, H0 + (d + v) * Math.SQRT1_2, z);
  const hall = (p, d0, v0, d1, v1, z0, z1, b = 0.8) => { const s = solid(p), [a, i] = rings(d0, v0, d1, v1, 1, b).map((r) => turn(r, Math.PI / 4, H0, H0)); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(g, 0, 0, W, W, -4, 0, 5, 1.4);
  // the lawn: its edge, the walk down the middle, a round pool
  line(g, poly(ringAt(P, rings(40, 40, 108, 108, 8, 1)[0], 0)));
  line(g, seg(D(44, 5, 0), D(112, 5, 0)) + seg(D(44, -5, 0), D(112, -5, 0)));
  put(solid(g), prism(P, front, disc(76, 76, 11), disc(76, 76, 9.4), 0, 2.5));
  put(solid(g), prism(P, front, disc(76, 76, 2), null, 2.5, 8));
  put(solid(g), prism(P, front, disc(76, 76, 4.6), disc(76, 76, 3.6), 8, 9.6));

  // a wing: the arcade under its ridge, and the pavilion at its end; k 1 is the mirror of k 0
  const wings = REST.map((rest, k) => {
    const grp = mk("g", {}, g);
    return { k, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN, body: solid(grp), roof: line(grp, "", "sil"), arches: line(grp, "", ""), pav: solid(grp), hat: line(grp, "", "sil"), hips: line(grp, ""), door: line(grp, "", "") };
  });
  function wing(w) {
    const e = w.sp.x;
    if (Math.abs(e - w.drawn) < 0.01) return;
    w.drawn = e;
    const Q = (a, b, z) => (w.k ? P(b, a, z) : P(a, b, z)), m = e - PAV;
    const R = (a0, b0, a1, b1, b) => (w.k ? rings(b0, a0, b1, a1, 1, b) : rings(a0, b0, a1, b1, 1, b));
    let [a, i] = R(X0, WA, m + 1, WB, 0.6);
    put(w.body, prism(P, front, a, i, 0, 17));
    w.roof.setAttribute("d", poly(hull([Q(X0, WA - 1, 17), Q(X0, WB + 1.2, 17), Q(m + 1, WB + 1.2, 17), Q(m + 1, WA - 1, 17), Q(X0, 16, 25), Q(m + 1, 16, 25)])));
    let d = "";
    for (let c = m - BAY / 2; c > X0 + 10; c -= BAY) d += poly(arch(c, 2.9, 0, 8, 3.4).map(([x, z]) => Q(x, WB, z)));
    w.arches.setAttribute("d", d);
    [a, i] = R(m, WA - 2.5, e, WB + 2.5, 0.8);
    put(w.pav, prism(P, front, a, i, 0, 22));
    const t = Q((m + e) / 2, 16, 35), c = [Q(m - 1, WA - 3.5, 22), Q(m - 1, WB + 3.5, 22), Q(e + 1, WB + 3.5, 22), Q(e + 1, WA - 3.5, 22)];
    w.hat.setAttribute("d", poly(hull([...c, t])));
    w.hips.setAttribute("d", seg(t, c[2]));
    w.door.setAttribute("d", poly(arch((m + e) / 2, 4, 0, 11, 4.5).map(([x, z]) => Q(x, WB + 2.5, z))) + poly(arch(16, 5, 5, 11, 5).map(([y, z]) => Q(e, y, z))));
  }

  // the hall: block, drum and dome, then the portico on its steps
  const top = mk("g", {}, g), block = mk("g", {}, g);
  hall(block, -20, -23, 20, 23, 0, HALL);
  block.after(top);
  const drum = solid(top), ribs = line(top, ""), cap = line(top, "", "sil"), seams = line(top, ""), lamp = solid(top), knob = line(top, "", "sil");
  for (const v of [-18, 18]) line(g, poly(arch(v, 2.6, 8, 18, 3).map(([a, z]) => D(20, a, z))), "");
  hall(g, 20, -17, 35, 17, 0, 2);
  hall(g, 20, -15, 32, 15, 2, 4);
  line(g, poly(arch(0, 3.6, 4, 14, 3.6).map(([a, z]) => D(20, a, z))), "");
  for (const v of [-11.5, -5.8, 5.8, 11.5]) put(solid(g), prism(P, front, disc(H0 + (28 - v) * Math.SQRT1_2, H0 + (28 + v) * Math.SQRT1_2, 1.5, 16), null, 4, 23));
  hall(g, 20, -14.5, 30, 14.5, 23, 26);
  line(g, poly(hull([D(20, -15.5, 26), D(20, 15.5, 26), D(30, 15.5, 26), D(30, -15.5, 26), D(30, 0, 34), D(20, 0, 34)])), "sil");
  line(g, poly([D(30, -10.5, 27.2), D(30, 10.5, 27.2), D(30, 0, 32.4)]));

  let up = NaN;
  function dome(h) {
    if (Math.abs(h - up) < 0.01) return;
    up = h;
    const z = HALL + h, pts = [], R = 16;
    put(drum, prism(P, front, disc(H0, H0, R), null, HALL, z));
    let d = "";
    for (let k = -3; k <= 3; k++) { const a = Math.PI / 4 + k * 0.42; d += seg(P(H0 + R * Math.cos(a), H0 + R * Math.sin(a), HALL + 1.5), P(H0 + R * Math.cos(a), H0 + R * Math.sin(a), z - 1.5)); }
    ribs.setAttribute("d", d);
    d = "";
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push(...ringAt(P, disc(H0, H0, Math.max(0.1, (R + 1.5) * Math.cos(a))), z + 17 * Math.sin(a))); }
    cap.setAttribute("d", poly(hull(pts)));
    for (const k of [-0.95, -0.32, 0.32, 0.95]) d += open(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 1.35, r = (R + 1.5) * Math.cos(a); return P(H0 + r * Math.cos(Math.PI / 4 + k), H0 + r * Math.sin(Math.PI / 4 + k), z + 17 * Math.sin(a)); }));
    seams.setAttribute("d", d);
    put(lamp, prism(P, front, disc(H0, H0, 3.4, 24), disc(H0, H0, 2.6, 24), z + 16, z + 22));
    knob.setAttribute("d", poly(hull([...ringAt(P, disc(H0, H0, 3.4, 24), z + 22), P(H0, H0, z + 29)])));
  }

  const draw = () => { wings.forEach(wing); dome(2 + 16 * clamp((wings[0].sp.x + wings[1].sp.x - 2 * MIN) / (2 * (MAX - MIN)), 0, 1)); };
  const B = register(stage, (dt) => { let m = false; for (const w of wings) if (stepS(w.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const at = p && unproj(C, p[0], p[1], 0);
    wings.forEach((w, k) => {
      w.sp.t = at ? clamp(at[k] + 12, MIN, MAX) : REST[k];
      w.pav.sil.classList.toggle("hi", !!at && at[k] >= at[1 - k]);
      w.hat.classList.toggle("hi", !!at && at[k] >= at[1 - k]);
    });
    cap.classList.toggle("hi", !at);
    read.textContent = at ? Math.round(wings[0].sp.t + wings[1].sp.t - 2 * X0) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { for (const w of wings) { w.sp.k = 100 * v; w.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "universityquad",
  means: "A university quad: the arcaded wings run out to the pointer along the lawn and the hall's dome stands up with them.",
  rules: [1, 3, 5, 9],
  range: [0.5, 1, 1.6],
  tour: [[200, 276], [290, 215], [115, 215], null],
  mount,
});
