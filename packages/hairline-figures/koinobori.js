/**
 * Koinobori: carp streamers on a pole, three cloth carp of falling size tied
 * by the mouth one above the other, a ball on the pole's top and a round foot.
 * The pointer is where the wind blows to: every carp swings round on its
 * spring to fly toward it, filling and rising the further away it is. At rest
 * they hang half full, drooping to the right, the top carp bright. The slider
 * is how hard the wind blows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle and a fill);
 * the hit is on a fixed plane through the carp, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rad, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 128, HZ = 90, REST = rad(-45), F0 = 0.3;
const CARP = [{ z: 116, L: 54, R: 11 }, { z: 90, L: 46, R: 9.5 }, { z: 64, L: 38, R: 8 }];
const V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.85);
  const ext = [[0, 0, TOP + 8]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([70 * Math.cos(a), 70 * Math.sin(a), 120], [52 * Math.cos(a), 52 * Math.sin(a), 26], [14 * Math.cos(a), 14 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(12, 32), circ(10.6, 32), 0, 4));
  const back = mk("g", {}, g);
  put(solid(g), prism(P, front, circ(2, 16), circ(1.2, 16), 4, TOP));
  const ball = [];
  for (const [r, z] of [[1.5, 0], [3.6, 1.5], [4.2, 4], [3.6, 6.5], [1.5, 8]]) ball.push(...ringAt(P, circ(r, 18), TOP + z));
  mk("path", { d: poly(hull(ball)), class: "sil" }, g);
  const fore = mk("g", {}, g);

  const carps = CARP.map((c, k) => {
    const grp = mk("g", {}, fore);
    return { ...c, k, grp, side: 1, body: mk("path", { class: "sil" }, grp), tail: mk("path", { class: "sil" }, grp),
      gill: mk("path", { class: "nf lo" }, grp), mouth: mk("path", { class: "nf lo" }, grp),
      eye: mk("circle", { class: "dot off", r: 1.3 }, grp), f: spring(F0), th: spring(REST), last: "" };
  });
  // lower carp first: the higher a carp, the nearer the eye
  for (const c of carps.slice().reverse()) fore.appendChild(c.grp);

  function draw(c) {
    const key = c.f.x.toFixed(3) + c.th.x.toFixed(3);
    if (key === c.last) return;
    c.last = key;
    const f = clamp(c.f.x, 0, 1.2), dx = Math.cos(c.th.x), dy = Math.sin(c.th.x), el = rad(-50 + 46 * Math.min(f, 1));
    const a = [dx * Math.cos(el), dy * Math.cos(el), Math.sin(el)], u = [-dy, dx, 0];
    const v = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
    const r0 = c.R * (0.6 + 0.4 * Math.min(f, 1)), o = [dx * (c.R + 2), dy * (c.R + 2), c.z];
    const at = (s, p, q) => [0, 1, 2].map((j) => o[j] + a[j] * s + u[j] * p + v[j] * q);
    const ring = (s, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return at(s, r * Math.cos(t), r * Math.sin(t)); });
    const pr = (pts) => pts.map((p) => P(...p));
    c.body.setAttribute("d", poly(hull(pr(ring(0, r0).concat(ring(c.L * 0.55, r0 * 0.85), ring(c.L * 0.86, r0 * 0.42))))));
    const e = c.L * 0.86;
    c.tail.setAttribute("d", poly(fillet(pr([at(e, 0, r0 * 0.4), at(e + c.L * 0.2, 0, r0 * 1.1), at(e + c.L * 0.1, 0, 0), at(e + c.L * 0.2, 0, -r0 * 1.1), at(e, 0, -r0 * 0.4)]), [0.5, 1, 1, 1, 0.5])));
    const gill = ring(c.L * 0.2, r0 * 0.96, 32).filter((p) => dot3([p[0] - o[0], p[1] - o[1], p[2] - o[2]].map((x, j) => x - a[j] * c.L * 0.2), V) > 0);
    c.gill.setAttribute("d", gill.length > 2 ? open(pr(gill)) : "");
    c.mouth.setAttribute("d", -dot3(a, V) > 0 ? poly(pr(ring(0, r0))) : "");
    const sd = dot3(u, V) >= 0 ? 1 : -1, ep = P(...at(c.L * 0.1, sd * r0 * 0.6, r0 * 0.45));
    c.eye.setAttribute("cx", ep[0]); c.eye.setAttribute("cy", ep[1]);
    const side = dx + dy < -0.1 ? -1 : 1;
    if (side !== c.side) { c.side = side; (side > 0 ? fore : back).appendChild(c.grp); for (const q of carps.slice().reverse()) if (q.side === side) q.grp.parentNode.appendChild(q.grp); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of carps) { if (stepS(c.f, dt)) m = true; if (stepS(c.th, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  const mids = CARP.map((c) => P(0, 0, c.z)[1]);
  function blow(p, sy) {
    let hi = 0;
    if (p) {
      const [x, y] = p, s = clamp(Math.hypot(x, y) / 60, 0.35, 1), th = Math.atan2(y, x);
      for (const c of carps) { c.th.t = c.th.t + wrap(th - c.th.t); c.f.t = s * amp; }
      let bd = Infinity;
      mids.forEach((m, k) => { const d = Math.abs(m - sy); if (d < bd) { bd = d; hi = k; } });
      read.textContent = (s * 12 * amp).toFixed(1) + " m/s";
    } else {
      for (const c of carps) { c.th.t = c.th.t + wrap(REST - c.th.t); c.f.t = F0; }
      read.textContent = "rest";
    }
    carps.forEach((c) => { c.body.classList.toggle("hi", c.k === hi); c.tail.classList.toggle("hi", c.k === hi); });
    B.wake();
  }
  let over = null, oy = 0;
  blow(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], HZ); over = Math.hypot(x, y) > 110 ? null : [x, y]; oy = p[1]; blow(over, oy); },
    leave: () => { over = null; blow(null); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; blow(over, oy); }, destroy: bag.dispose };
}

hairline({
  name: "koinobori",
  means: "Carp streamers on a pole: the carp swing round to fly toward the pointer, filling and rising as the wind grows.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[115, 172], [278, 182], [200, 91], null],
  mount,
});
