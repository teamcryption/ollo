/**
 * Deployment pipeline: a roller conveyor through three gates, each with its
 * own machine on top: a gear for build, a flask for test, a rocket for ship.
 * The pointer pulls the package along. Four loose blocks close into one box
 * under the gear, the box is strapped under the flask, and the rocket lifts
 * off as it leaves; the gate it is in stands up to let it through. At rest
 * the package, bright, is coming out of test. The slider is how high a
 * gate rises.
 *
 * The pattern: one continuous number (a spring along the belt) that every
 * part reads; the hit is the pointer's place along the belt, at its height.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 186, W = 30, Z = 18, GX = [42, 94, 146], GW = 8, LZ = 49, B = 11, REST = 101;
const STAGE = ["build", "test", "ship"];
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-2, -10, 0], [L + 2, W + 10, -4], [L + 2, -10, -4], [-2, W + 10, -4], [42, 15, 92], [146, 15, 112]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const set = (s, x0, y0, z0, x1, y1, z1, r = 1.6, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const flat = (r, x, y, z, n = 32) => circ(r, n).map((q) => P(x + q.u, y + q.v, z));

  // the slab, the conveyor's legs, bed and rollers
  set(solid(g), -2, -10, -4, L + 2, W + 10, 0, 5, 1.6);
  for (const y of [2, W - 5]) for (const x of [6, 66, 118, L - 12]) set(solid(g), x, y, 0, x + 4, y + 3, Z - 5, 0.8, 0.5);
  set(solid(g), 0, 0, Z - 6, L, W, Z, 3, 1.3);
  let d = "";
  for (let x = 7; x < L - 3; x += 7) d += seg(P(x, 4, Z), P(x, W - 4, Z));
  mk("path", { class: "nf lo", d }, g);

  // three gates: the far post, then the near post, the beam and the machine on it
  const gates = GX.map(() => {
    const f = mk("g", {}, g), n = mk("g", {}, g);
    return { f, n, fp: solid(f), np: solid(n), beam: solid(n), top: mk("g", {}, n), last: "" };
  });
  const path = (i, cls) => mk("path", { class: cls }, gates[i].top);
  const gear = { back: path(0, "sil"), side: path(0, "fo"), edge: path(0, "nf"), face: path(0, "sil"), hub: path(0, "nf lo") };
  const flask = { body: path(1, "sil"), liq: path(1, "nf lo"), neck: path(1, "sil"), rim: path(1, "sil") };
  const rocket = { pad: path(2, "sil"), jet: path(2, "nf dash"), fa: path(2, "sil"), body: path(2, "sil"), fb: path(2, "sil"), eye: path(2, "nf lo") };

  function drawGear(z, a) {
    const pts = [], R = 13, r = 9.5;
    for (let k = 0; k < 8; k++) for (const [u, q] of [[-0.3, r], [-0.2, R], [0.2, R], [0.3, r]]) { const t = a + ((k + u) * Math.PI) / 4; pts.push([GX[0] + q * Math.cos(t), z + 13 + q * Math.sin(t)]); }
    const A = pts.map(([x, v]) => P(x, 11, v)), F = pts.map(([x, v]) => P(x, 19, v)), n = A.length;
    const e = [F[0][0] - A[0][0], F[0][1] - A[0][1]], side = A.map((p, i) => { const q = A[(i + 1) % n]; return (q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0] > 0; });
    gear.back.setAttribute("d", poly(A));
    gear.side.setAttribute("d", A.map((p, i) => { const j = (i + 1) % n, q = [p, A[j], F[j], F[i]]; return poly(side[i] ? q : q.reverse()); }).join(""));
    gear.edge.setAttribute("d", A.map((p, i) => (side[i] !== side[(i + n - 1) % n] ? seg(p, F[i]) : "")).join(""));
    gear.face.setAttribute("d", poly(F));
    gear.hub.setAttribute("d", [3.4, 6.6].map((q) => poly(circ(q, 24).map((c) => P(GX[0] + c.u, 19, z + 13 + c.v)))).join(""));
  }
  function drawFlask(z, fill) {
    const x = GX[1], y = W / 2, cone = (h) => lerp(12, 4, h / 17);
    flask.body.setAttribute("d", poly(hull(flat(12, x, y, z + 1.5).concat(flat(11, x, y, z), flat(4, x, y, z + 18)))));
    const h = 4 + 8 * fill;
    flask.liq.setAttribute("d", poly(flat(cone(h) - 0.6, x, y, z + h)));
    flask.neck.setAttribute("d", poly(hull(flat(4, x, y, z + 17).concat(flat(4, x, y, z + 25)))));
    flask.rim.setAttribute("d", poly(hull(flat(5.2, x, y, z + 25).concat(flat(5.2, x, y, z + 27)))));
  }
  function drawRocket(z, up) {
    const x = GX[2], y = W / 2, q = z + 5 + up, fin = (u, v) => poly([[0.7, 11], [1.95, 3], [1.95, -2], [0.8, 3]].map(([k, h]) => P(x + u * k * 6, y + v * k * 6, q + h)));
    rocket.pad.setAttribute("d", poly(hull(flat(9, x, y, z).concat(flat(9, x, y, z + 2)))));
    rocket.jet.setAttribute("d", up < 2 ? "" : [-3, 0, 3].map((u) => seg(P(x + u, y - u, q - 1), P(x + u * 1.5, y - u * 1.5, z + 2))).join(""));
    rocket.fa.setAttribute("d", fin(0.7, -0.7));
    rocket.body.setAttribute("d", poly(hull(flat(4, x, y, q).concat(flat(6.4, x, y, q + 8), flat(6.4, x, y, q + 15), flat(4, x, y, q + 23), flat(0.8, x, y, q + 29)))));
    rocket.fb.setAttribute("d", fin(-0.7, 0.7) + fin(0.75, 0.75));
    rocket.eye.setAttribute("d", poly(circ(2.6, 20).map((c) => { const [a, b] = P(x, y, q + 14); return [a + c.u * 1.5, b + c.v * 1.5 + 3]; })));
  }

  // the package: four blocks that close up, then a strap
  const pack = mk("g", {}, g), bits = [0, 1, 2, 3].map(() => solid(pack)), strap = mk("path", { class: "nf" }, pack);
  bits.forEach((s) => s.sil.classList.add("hi"));
  const sp = spring(REST);
  let last = NaN, lay = null;
  function draw(x) {
    if (x === last) return;
    last = x;
    GX.forEach((gx, i) => {
      const gt = gates[i], z = LZ + 2 + amp * Math.exp(-(((x - gx) / 19) ** 2));
      set(gt.fp, gx - 5, -7, 0, gx + 5, -1, z, 1.6, 0.9);
      set(gt.np, gx - 5, W + 1, 0, gx + 5, W + 7, z, 1.6, 0.9);
      set(gt.beam, gx - GW - 2, -9, z, gx + GW + 2, W + 9, z + 8, 2.4, 1.1);
      if (i === 0) drawGear(z + 8, x / 24); else if (i === 1) drawFlask(z + 8, ease(60, 94, x)); else drawRocket(z + 8, 20 * ease(128, 168, x));
    });
    const gap = 3.4 * (1 - ease(26, 46, x)), y = W / 2;
    bits.forEach((s, k) => {
      const u = k & 1, v = k >> 1;
      if (gap < 0.05) return k ? put(s, { sil: "", crease: "" }) : set(s, x - B, y - B, Z, x + B, y + B, Z + 20, 2, 1.2);
      set(s, u ? x + gap : x - B - gap * 0.4, v ? y + gap : y - B - gap * 0.4, Z, u ? x + B + gap * 0.4 : x - gap, v ? y + B + gap * 0.4 : y - gap, Z + 20 - gap * [0, 2, 1, 3][k] * 0.6, 1.6, 0.9);
    });
    strap.setAttribute("d", x < GX[1] ? "" : [-2.5, 2.5].map((k) => seg(P(x + k, y - B, Z + 20), P(x + k, y + B, Z + 20)) + seg(P(x + k, y + B, Z + 20), P(x + k, y + B, Z)) + seg(P(x - B, y + k, Z + 20), P(x + B, y + k, Z + 20)) + seg(P(x + B, y + k, Z + 20), P(x + B, y + k, Z))).join(""));
    // depth: behind a gate it has not reached, inside the one it is in, over those it has passed
    let to = null;
    for (let i = 0; i < 3 && !to; i++) { if (x + B + 1.5 < GX[i] - 5) to = gates[i].f; else if (x - B - 1.5 < GX[i] + 5) to = gates[i].n; }
    to ??= end;
    if (to !== lay) { lay = to; to.before(pack); }
  }
  const end = mk("g", {}, g);
  const loop = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(loop.unregister);
  let over = false;
  function leave() { over = false; sp.t = REST; read.textContent = "rest"; loop.wake(); }
  function move([px, py]) {
    over = true;
    sp.t = clamp(unproj(C, px, py, Z + 10)[0], 15, L - 14);
    const k = sp.t < 28 ? -1 : sp.t < 68 ? 0 : sp.t < 120 ? 1 : 2;
    read.textContent = k < 0 ? "code" : STAGE[k];
    loop.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; last = NaN; draw(sp.x); if (over) loop.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cicdpipeline",
  means: "A deployment pipeline: loose code is built under the gear, strapped under the flask, and shipped as the rocket lifts off.",
  rules: [1, 3, 6, 8],
  range: [5, 12, 18],
  tour: [[111, 121], [185, 158], [294, 213], null],
  mount,
});
