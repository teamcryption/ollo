/**
 * Roundhouse: a curved engine shed of five stalls wrapped round a turntable
 * pit, a steam engine standing on the bridge. The pointer turns the table:
 * the bridge swings round to face it, and the doors of the stall the engine
 * lines up with stand open. At rest the engine points past the shed to one
 * side, its boiler bright. The slider is how far round the table follows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is
 * on the ground plane, which never moves.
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

const DEG = Math.PI / 180, A0 = 150, STALL = 30, N = 5, R0 = 53, RM = 68, R1 = 88, ZI = 27, ZM = 38, ZO = 29, PIT = 38, REST = 118 * DEG;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const pol = (r, deg, z) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG), z];
  const arc = (r, a, b, z, n = 5) => { const m = Math.max(1, Math.round(Math.abs(b - a) / n)); return Array.from({ length: m + 1 }, (_, i) => pol(r, lerp(a, b, i / m), z)); };
  const E = A0 + STALL * N, mids = Array.from({ length: N }, (_, i) => A0 + STALL * (i + 0.5));
  const apron = [...arc(R1 + 5, A0 - 4, E + 4, 0), ...arc(PIT + 11, E + 20, A0 + 340, 0)];
  const { C, P, front, g, line, soft, flat, edge } = kit(svg, 1.66, [...apron.map((p) => [p[0], p[1], -4]), ...arc(RM, A0, E, ZM + 9)], 166);
  const W = (p) => P(p[0], p[1], p[2]);

  // the apron, the pit with its far wall, and the stub roads to the stalls
  line(g, poly(hull(apron.flatMap((p) => [W(p), P(p[0], p[1], -4)]))), "sil");
  edge(g, arc(PIT + 9, -40, 130, 0));
  for (const m of mids) for (const o of [-2.6, 2.6]) {
    const t = m * DEG, q = (r) => [r * Math.cos(t) - o * Math.sin(t), r * Math.sin(t) + o * Math.cos(t), 0];
    edge(g, [q(PIT + 1), q(R0 + 4)], "nf");
  }
  for (const o of [-2.6, 2.6]) edge(g, [[o, PIT + 1, 0], [o, PIT + 10, 0]], "nf");
  line(g, poly(arc(PIT, 0, 360, 0).map(W)), "sil");
  edge(g, arc(PIT - 1, 137, 313, -5)); edge(g, [...arc(PIT - 7, 0, 360, -5)]);

  // the shed: outer roof slope, end walls, stall fronts, inner roof slope, smoke vents
  const shed = mk("g", {}, g);
  flat(shed, [...arc(R1, A0, E, ZO), ...arc(RM, E, A0, ZM)], "", 0.6);
  for (const a of [E, A0]) flat(shed, [pol(R0, a, 0), pol(R1, a, 0), pol(R1, a, ZO), pol(RM, a, ZM), pol(R0, a, ZI)], "sil", 1);
  for (const a of [E, A0]) flat(shed, [pol(66, a, 9), pol(77, a, 9), pol(77, a, 22), pol(66, a, 22)], "lo");
  const order = mids.map((m, i) => [m, i]).sort((p, q) => Math.cos((p[0] - 45) * DEG) - Math.cos((q[0] - 45) * DEG));
  const stalls = [];
  for (const [m, i] of order) {
    const h = STALL / 2, r = R0 * Math.cos(h * DEG), t = m * DEG;
    const at = (w, z, dr = 0) => [(r - dr) * Math.cos(t) - w * Math.sin(t), (r - dr) * Math.sin(t) + w * Math.cos(t), z];
    const hw = R0 * Math.sin(h * DEG), dw = 9;
    flat(shed, [at(-hw, 0), at(hw, 0), at(hw, ZI), at(-hw, ZI)], "", 0.4);
    const arch = [at(-dw, 0), at(-dw, 16), at(-6.6, 20), at(0, 22), at(6.6, 20), at(dw, 16), at(dw, 0)];
    flat(shed, arch, "", 1.4);
    edge(shed, [at(-2.6, 0), at(-2.6, 7)]); edge(shed, [at(2.6, 0), at(2.6, 7)]);
    stalls[i] = { m, at, dw, g: mk("g", {}, shed), sp: spring(0), last: NaN };
    stalls[i].leaf = [-1, 1].map((s) => ({ s, p: line(stalls[i].g, "", ""), l: line(stalls[i].g, "") }));
  }
  const roof = mk("g", {}, g), RI = R0 - 2.4;
  flat(roof, [...arc(RI, A0 - 1, E + 1, ZI, STALL / 6), ...arc(RM, E + 1, A0 - 1, ZM)], "sil", 0.6);
  edge(roof, arc(RI + 1.6, A0, E, ZI + 1.2));
  for (let i = 1; i < N; i++) edge(roof, [pol(RI + 1.6, A0 + i * STALL, ZI + 1.2), pol(RM, A0 + i * STALL, ZM), pol(R1, A0 + i * STALL, ZO)]);
  for (const [m] of order) {
    const [x, y] = pol(RM - 1, m, 0), at = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(solid(roof), prism(P, front, at(2.6), null, ZM - 3, ZM + 5)); put(solid(roof), prism(P, front, at(3.8), at(3), ZM + 5, ZM + 7.4));
  }

  // the bridge and the engine: each part is written again as it turns
  const br = mk("g", {}, g), deck = solid(br), rails = line(br, ""), L = PIT - 1.4;
  const parts = {};
  for (const k of ["frame", "wheels", "tender", "coal", "cab", "roof", "boiler", "face", "dome", "stack"]) {
    const b = mk("g", {}, br), s = solid(b); parts[k] = { b, s };
  }
  parts.boiler.s.sil.classList.add("hi");
  const sp = spring(REST); let drawn = NaN, painted = "";
  function engine() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), at = (u, w, z) => P(u * c - w * s, u * s + w * c, z);
    const turn = (r) => r.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const slab = (el, u0, u1, w, z0, z1, r = 1) => { const [o, i] = rings(u0, -w, u1, w, r, 0.7); put(el, prism(P, front, turn(o), turn(i), z0, z1)); };
    const post = (el, u, r, z0, z1) => { const o = (R) => turn(circ(R, 20).map((q) => ({ ...q, u: q.u + u }))); put(el, prism(P, front, o(r), o(r * 0.7), z0, z1)); };
    slab(deck, -L, L, 7.4, -2.4, 0.6, 1.4);
    rails.setAttribute("d", [-3, 3].map((w) => seg(at(-L + 2, w, 0.6), at(L - 2, w, 0.6))).join(""));
    slab(parts.frame.s, -32, 32, 5.6, 4.4, 6.6);
    const side = c > s ? 1 : -1; // the flank that faces the reader
    const wheel = (u, r) => poly(circ(r, 20).map((q) => at(u + q.u, 5.8 * side, 0.8 + r + q.v)));
    parts.wheels.s.sil.setAttribute("d", [[-27, 2.8], [-18, 2.8], [-3, 4.4], [7, 4.4], [17, 4.4], [27, 2.6]].map(([u, r]) => wheel(u, r)).join(""));
    parts.wheels.s.cr.setAttribute("d", seg(at(-3, 5.8 * side, 4.6), at(17, 5.8 * side, 4.6)));
    slab(parts.tender.s, -33, -15, 6.4, 6.6, 15, 1.2);
    slab(parts.coal.s, -30, -18, 4, 15, 17.4, 3);
    slab(parts.cab.s, -13, -2, 6.6, 6.6, 22, 1);
    slab(parts.roof.s, -15, 0, 7.6, 22, 24, 1.4);
    const cap = (u, r) => circ(r, 28).map((q) => at(u, q.u, 13.4 + q.v)), nose = c + s > 0;
    parts.boiler.s.sil.setAttribute("d", poly(hull(cap(-2, 6).concat(cap(30, 6)))));
    parts.boiler.s.cr.setAttribute("d", [8, 18].map((u) => open(circ(6, 28).map((q) => [q, at(u, q.u, 13.4 + q.v)]).filter(([q]) => q.u * side * 0.6 + q.v * 0.5 > 0.2).sort((p, q) => p[0].u - q[0].u).map((q) => q[1]))).join(""));
    parts.face.s.sil.setAttribute("d", nose ? poly(cap(30, 4.8)) : "");
    parts.face.s.cr.setAttribute("d", nose ? poly(cap(30, 1.2)) : "");
    post(parts.dome.s, 10, 2.6, 18.4, 22); post(parts.stack.s, 24, 2.5, 18, 28);
    const fwd = nose ? ["tender", "coal", "cab", "roof", "boiler", "face", "dome", "stack"] : ["boiler", "face", "stack", "dome", "cab", "roof", "tender", "coal"];
    const key = fwd[0];
    if (key !== painted) { painted = key; for (const k of ["frame", "wheels", ...fwd]) br.appendChild(parts[k].b); }
  }
  function doors(d) {
    if (Math.abs(d.sp.x - d.last) < 0.003) return;
    d.last = d.sp.x;
    const a = d.sp.x * 100 * DEG, w = d.dw;
    for (const f of d.leaf) {
      const at = (u, z) => W(d.at(f.s * (w - u * Math.cos(a)), z, 0.3 + u * Math.sin(a)));
      f.p.setAttribute("d", soft([at(0, 0), at(w, 0), at(w, 22), at(w * 0.3, 20), at(0, 16)], 0.8));
      f.l.setAttribute("d", seg(at(1.4, 10), at(w - 1.4, 10)) + seg(at(1.4, 10), at(w - 1.4, 1.6)));
    }
  }
  const loop = register(stage, (dt) => {
    let m = stepS(sp, dt);
    engine();
    for (const d of stalls) { if (stepS(d.sp, dt)) m = true; doors(d); }
    return m;
  });
  bag.add(loop.unregister);

  let aim = null;
  function retarget() {
    const goal = aim == null ? REST : REST + reach * wrap(aim - REST);
    sp.t += wrap(goal - sp.t);
    stalls.forEach((d, i) => { const off = Math.abs(wrap(goal - d.m * DEG)) / DEG; d.sp.t = aim == null ? [0.55, 0, 0, 0.3, 0][i] : clamp(1.35 - off / 22, 0, 1); });
    read.textContent = aim == null ? "rest" : ((Math.round(goal / DEG) % 360) + 360) % 360 + "°";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y); aim = r > 150 ? null : r < 6 ? aim : Math.atan2(y, x); retarget(); },
    leave: () => { aim = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  engine(); for (const d of stalls) doors(d);
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "locoroundhouse",
  means: "An engine roundhouse: the turntable swings the steam engine to face the pointer, and the stall it lines up with opens.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[106, 181], [233, 165], [223, 240], null],
  mount,
});
