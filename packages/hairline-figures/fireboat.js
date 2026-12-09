/**
 * Fireboat: a harbour fireboat, a broad hull with a pointed bow, a deckhouse
 * and a wheelhouse on it, and three water monitors, one on the wheelhouse
 * roof and two on the foredeck. The pointer is where the fire is: every
 * monitor turns its nozzle to it, and an arc of spray reaches out from each,
 * the nearest first. At rest the nozzles are trained off the starboard bow,
 * dry, the roof monitor bright. The slider is how high the jets arc.
 *
 * The pattern: a continuous aim (spring) plus a discrete jet per monitor
 * (tween, staggered by distance); the hit is on the water's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, prism, rings, run, seg, spring, stepS, tween, tset, tval, tdone, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MON = [[-18, 0, 32], [20, -7, 12], [20, 7, 12]], REST = [40, 38], EL = 0.6;
function plan(us, ub, w, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(c >= 0 ? [ub * c, w * s * Math.pow(Math.abs(s), c * 0.8)] : [us * Math.pow(-c, 0.35), w * Math.sign(s) * Math.pow(Math.abs(s), 0.4)]);
  }
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1;
    return { u: p[0], v: p[1], nu: dv / l, nv: -du / l };
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-42, -18, 0], [54, 0, 0], [-42, 18, 0], [0, -58, 0], [0, 58, 0], [62, 0, 0], [-26, 0, 52], [40, 40, 0]], 200, 158);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const foot = plan(-36, 42, 10), deck = plan(-40, 52, 17), inner = plan(-38.5, 50, 15.4);
  put(solid(g), {
    sil: poly(hull(foot.map((q) => P(q.u, q.v, 0)).concat(deck.map((q) => P(q.u, q.v, 12))))),
    crease: open(run(inner, front).map((q) => P(q.u, q.v, 12))),
  });
  const [dr, di] = rings(-34, -12, -4, 12, 3, 1.2);
  put(solid(g), prism(P, front, dr, di, 12, 24));
  const [wr, wi] = rings(-27, -8, -9, 8, 2.5, 1);
  put(solid(g), prism(P, front, wr, wi, 24, 32));
  mk("path", { class: "nf lo", d: [-3, 1, 5].map((x) => seg(P(-9, -6, 26 + x), P(-9, 6, 26 + x))).join("") }, g);
  const mons = MON.map(([x, y, z], i) => {
    const grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, circ(2.4, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, z, z + 5));
    return { i, c: [x, y, z + 6], body: mk("path", { class: "sil" }, grp), lip: mk("path", { class: "nf" }, grp), jet: mk("path", { class: "nf lo" }, g), tw: tween(0) };
  });
  for (const m of mons) g.append(m.jet);
  const tx = spring(REST[0]), ty = spring(REST[1]);
  let key = "", over = null;

  function draw(now) {
    const k = [tx.x, ty.x, lift, ...mons.map((m) => tval(m.tw, now))].map((v) => v.toFixed(3)).join();
    if (k === key) return;
    key = k;
    for (const m of mons) {
      const [cx, cy, cz] = m.c, h = Math.atan2(ty.x - cy, tx.x - cx);
      const d = [Math.cos(h) * Math.cos(EL), Math.sin(h) * Math.cos(EL), Math.sin(EL)];
      let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
      const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
      const ring = (off, r) => Array.from({ length: 20 }, (_, i) => {
        const t = (i / 20) * Math.PI * 2, q = (j) => m.c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
        return P(q(0), q(1), q(2));
      });
      const tip = ring(9, 1.1);
      m.body.setAttribute("d", poly(hull(ring(-2, 2.2).concat(tip))));
      m.lip.setAttribute("d", poly(tip));
      // the jet: a parabola from the nozzle to the target on the water, drawn out as far as its tween
      const s = tval(m.tw, now), o = [cx + d[0] * 9, cy + d[1] * 9, cz + d[2] * 9], pts = [];
      const top = Math.max(o[2], 0) + 6 + 16 * lift;
      for (let i = 0; i <= 24 * s; i++) {
        const t = i / 24, z = (1 - t) * o[2] + 4 * t * (1 - t) * (top - o[2] * 0.5);
        pts.push(P(o[0] + (tx.x - o[0]) * t, o[1] + (ty.x - o[1]) * t, Math.max(0, z)));
      }
      m.jet.setAttribute("d", pts.length > 1 ? open(pts) : "");
    }
  }

  const B = register(stage, (dt, now) => {
    const a = stepS(tx, dt), b = stepS(ty, dt);
    draw(now);
    return a || b || mons.some((m) => !tdone(m.tw, now));
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now(), [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    let near = 0, bd = Infinity;
    mons.forEach((m, i) => { const dd = Math.hypot(m.c[0] - x, m.c[1] - y); if (dd < bd) { bd = dd; near = i; } });
    mons.forEach((m, i) => {
      tset(m.tw, over ? 1 : 0, now, over ? Math.abs(i - near) * 50 : 0);
      const on = i === near && (!!over || i === 0);
      m.body.classList.toggle("hi", over ? on : i === 0);
      m.jet.classList.toggle("hi", !!over && on);
      m.jet.classList.toggle("lo", !(over && on));
    });
    read.textContent = over ? "brg " + String(Math.round(((Math.atan2(y, x) * 180) / Math.PI + 450) % 360)).padStart(3, "0") : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x - 4, y), k = clamp(r, 40, 58) / (r || 1);
      over = r > 110 ? null : [4 + (x - 4) * k, y * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { lift = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fireboat",
  means: "A harbour fireboat: its three water monitors turn to the pointer and arcs of spray reach out to it, nearest first.",
  rules: [1, 2, 3, 5, 8],
  range: [0, 0.6, 1],
  tour: [[95, 247], [311, 252], [239, 93], null],
  mount,
});
