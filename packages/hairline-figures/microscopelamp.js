/**
 * Microscope lamp: a bench illuminator, a heavy base, a pillar with a clamp
 * collar and its screw, a ball joint on top, and a lamp housing with cooling
 * fins at the back and a lens bezel at the front. The pointer is where the
 * light should fall: the head turns and tilts toward it on springs, and the
 * lens is bright. At rest it leans down to the right.
 *
 * The pattern: a continuous aim on two springs; the hit is the ground plane.
 */
const {
  Cam, circ, fit, hull, poly, prism, proj, rings, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid, facing,
} = HL;

const PV = [-14, 0, 46], REST = [-24, 56];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const at = (c, d, s) => [c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-40, -24, 0], [30, 24, 0], [-40, 24, 0], [30, -24, 0], [-14, 0, 78], [24, 24, 40], [-44, -44, 50], [10, -30, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const V = nrm([1, 1, (P(1, 1, 0)[1] - P(0, 0, 0)[1]) / (P(0, 0, 0)[1] - P(0, 0, 1)[1])]);
  const disc = (c, d, r, n = 28) => {
    d = nrm(d); const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const tube = (a, b, r, rb = r) => poly(hull(disc(a, sub(b, a), r).concat(disc(b, sub(b, a), rb))));
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -24, 30, 24, 10, 2.2);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  const pil = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  put(solid(g), prism(P, front, pil(-14, 0, 6), pil(-14, 0, 4.8), 7, 9));
  put(solid(g), prism(P, front, pil(-14, 0, 3.6), null, 9, 42));
  put(solid(g), prism(P, front, pil(-14, 0, 6), pil(-14, 0, 4.8), 24, 31));
  mk("path", { class: "sil", d: tube([-14, 5, 27.5], [-14, 12, 27.5], 1.6) + tube([-14, 12, 27.5], [-14, 14, 27.5], 3) }, g);
  mk("path", { class: "sil", d: poly(disc(PV, V, 5.5)) }, g);
  const lamp = mk("g", {}, g);
  const parts = {
    rear: mk("path", { class: "sil" }, lamp), fins: [0, 1, 2].map(() => mk("path", { class: "sil" }, lamp)),
    body: mk("path", { class: "sil" }, lamp), bezel: mk("path", { class: "sil" }, lamp),
    lens: mk("path", { class: "hi" }, lamp), iris: mk("path", { class: "lo nf" }, lamp),
  };
  const az = spring(Math.atan2(REST[1] - PV[1], REST[0] - PV[0]), { k: 100 * value, c: 18 * Math.sqrt(value) });
  const el = spring(rad(40 - 32 * clamp(Math.hypot(REST[0] - PV[0], REST[1] - PV[1]) / 110, 0, 1)), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "";
  function draw() {
    const k = az.x.toFixed(3) + el.x.toFixed(3);
    if (k === key) return;
    key = k;
    const d = [Math.cos(el.x) * Math.cos(az.x), Math.cos(el.x) * Math.sin(az.x), -Math.sin(el.x)];
    const c = at(PV, [0, 0, 1], 9), facingUs = dot(d, V) > 0;
    parts.body.setAttribute("d", tube(at(c, d, -12), at(c, d, 14), 8.5));
    parts.fins.forEach((f, i) => f.setAttribute("d", tube(at(c, d, -11 + i * 4), at(c, d, -9.6 + i * 4), 10.8)));
    parts.rear.setAttribute("d", poly(disc(at(c, d, -12), d, 6)) );
    parts.bezel.setAttribute("d", tube(at(c, d, 12), at(c, d, 18), 10, 10.6));
    parts.lens.setAttribute("d", facingUs ? poly(disc(at(c, d, 18), d, 8.8)) : "");
    parts.iris.setAttribute("d", facingUs ? poly(disc(at(c, d, 18), d, 4.4)) : "");
    // paint the end nearer the viewer last
    const seq = facingUs
      ? [parts.rear, ...parts.fins, parts.body, parts.bezel, parts.lens, parts.iris]
      : [parts.bezel, parts.body, ...parts.fins.slice().reverse(), parts.rear, parts.lens, parts.iris];
    seq.forEach((n) => lamp.appendChild(n));
  }
  const B = register(stage, (dt) => { const a = stepS(az, dt), b = stepS(el, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function aim(p) {
    const [x, y] = p ?? REST, dx = x - PV[0], dy = y - PV[1];
    const e = rad(40 - 32 * clamp(Math.hypot(dx, dy) / 110, 0, 1));
    let a = Math.atan2(dy, dx);
    a = az.t + (((a - az.t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
    az.t = a; el.t = e;
    read.textContent = p ? `${Math.round((e * 180) / Math.PI)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); aim(Math.hypot(q[0] - PV[0], q[1]) > 150 ? null : q); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { az.k = el.k = 100 * v; az.c = el.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "microscopelamp",
  means: "A bench microscope lamp: the finned head turns and tilts its lens toward wherever the pointer asks for light.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[227, 279], [181, 179], [219, 283], null],
  mount,
});
