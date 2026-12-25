/**
 * Server down: a server cabinet on a floor plate with its big plug pulled
 * out of the socket in its side, the cable slack on the floor, the rack dark.
 * Moving the pointer towards the cabinet slides the plug home, and the rack
 * units step out and light one after another from the bottom. At rest the
 * plug lies short of the socket, bright. The slider is how far units step.
 *
 * The pattern: one continuous travel along x, read on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 48, H = 90, N = 5, R = 12, YC = 25, PULL = 44, HOME = A + 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-7, -7, -5], [132, -7, -5], [-7, 66, -5], [132, 66, -5], [0, 0, H]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, z0, z1, b = 1) => {
    const [a, c] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const ring = (x, r, y = YC, z = R, n = 36) => Array.from({ length: n }, (_, i) => P(x, y + r * Math.cos((i / n) * 6.2832), z + r * Math.sin((i / n) * 6.2832)));

  box(g, -7, -7, 132, 66, 9, -5, 0, 1.6);
  box(g, 0, 0, A, A, 4, 0, H, 1.6);
  // the roof fan
  const fan = (r) => poly(Array.from({ length: 36 }, (_, i) => P(A / 2 + r * Math.cos((i / 36) * 6.2832), A / 2 + r * Math.sin((i / 36) * 6.2832), H)));
  mk("path", { class: "nf lo", d: fan(14) + fan(4) + [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.0472, c = Math.cos(a), s = Math.sin(a); return seg(P(A / 2 + 4 * c, A / 2 + 4 * s, H), P(A / 2 + 14 * c, A / 2 + 14 * s, H)); }).join("") }, g);
  // vents high on the side, the socket low on it
  mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((i) => seg(P(A, 12, 78 - i * 6), P(A, 38, 78 - i * 6))).join("") }, g);
  mk("path", { d: poly(ring(A, R + 2.5, YC, R + 3)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(A, R - 1, YC, R + 1)) + poly(ring(A, 1.9, YC - 5, R, 14)) + poly(ring(A, 1.9, YC + 5, R, 14)) }, g);

  const units = [];
  for (let i = 0; i < N; i++) {
    const z = 10 + i * 16, u = { z, s: solid(g), m: mk("path", { class: "nf lo" }, g), l: [0, 1].map(() => mk("path", { class: "dot off" }, g)), last: NaN };
    units.push(u);
  }
  // the grommet the cable comes up through
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 30 }, (_, i) => P(100 + 6 * Math.cos((i / 30) * 6.2832), 54 + 6 * Math.sin((i / 30) * 6.2832), 0))) }, g);
  const pins = [-5, 5].map(() => mk("path", {}, g));
  const tail = mk("path", { class: "sil hi" }, g), tailc = mk("path", { class: "nf lo" }, g);
  const head = mk("path", { class: "sil hi" }, g), headc = mk("path", { class: "nf lo" }, g);
  const cord = mk("path", {}, g);

  function unit(u, v) {
    if (v === u.last) return;
    u.last = v;
    const y = A + 0.6 + step * v, f = (x, z) => P(x, y, u.z + z);
    const [a, c] = rings(4, A, A - 4, y, 0.3, 0.1);
    put(u.s, prism(P, front, a, c, u.z, u.z + 13));
    u.m.setAttribute("d", [0, 1, 2].map((i) => seg(f(21, 3.5 + i * 3), f(38, 3.5 + i * 3))).join(""));
    u.l.forEach((el, i) => {
      el.setAttribute("d", poly(Array.from({ length: 16 }, (_, j) => f(9 + i * 6 + 2 * Math.cos(j * 0.3927), 6.5 + 2 * Math.sin(j * 0.3927)))));
      el.setAttribute("class", v > 0.5 ? "dot" : "dot off");
    });
  }
  // the plug, slack: the cable is drawn over its tail, which faces us
  const t = spring(0);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const p = HOME + PULL * (1 - v);
    pins.forEach((el, i) => {
      const y = YC + (i ? 5 : -5), x0 = Math.max(A, p - 14);
      el.setAttribute("d", poly(hull(ring(x0, 1.9, y, R, 14).concat(ring(p, 1.9, y, R, 14)))));
    });
    tail.setAttribute("d", poly(hull(ring(p + 8, R - 2).concat(ring(p + 24, 5)))));
    tailc.setAttribute("d", poly(ring(p + 24, 4)) + [13, 17].map((o) => open(ring(p + o, R - 2 - (o - 8) * 0.31).filter((_, i) => i < 16 || i > 33))).join(""));
    head.setAttribute("d", poly(hull(ring(p, R).concat(ring(p + 8, R)))));
    headc.setAttribute("d", poly(ring(p + 8, R - 1.4)));
    head.after(headc); headc.after(tail); tail.after(tailc);
    // the cable: out of the tail, down to the floor, round to the grommet
    const a = [p + 24, YC, R], b = [p + 44 - 8 * (1 - v), YC, 0], c = [128, 62 - 8 * v, 0], d = [100, 54, 0], mid = [];
    for (let i = 0; i <= 26; i++) {
      const q = i / 26, r = 1 - q, k = [r * r * r, 3 * r * r * q, 3 * r * q * q, q * q * q];
      mid.push(P(...[0, 1, 2].map((j) => Math.max(j === 2 ? 1.5 : -99, k[0] * a[j] + k[1] * b[j] + k[2] * c[j] + k[3] * d[j]))));
    }
    const L = [], Rr = [];
    mid.forEach((m, i) => {
      const e = mid[Math.max(0, i - 1)], f = mid[Math.min(26, i + 1)], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, nx = -(f[1] - e[1]) / l * 2.6, ny = (f[0] - e[0]) / l * 2.6;
      L.push([m[0] + nx, m[1] + ny]); Rr.unshift([m[0] - nx, m[1] - ny]);
    });
    cord.setAttribute("d", poly(L.concat(Rr)));
    units.forEach((u, i) => unit(u, clamp((v - 0.3 - i * 0.12) / 0.2, 0, 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], R), on = q && q[0] > -70 && q[0] < 136 && q[1] > -70 && q[1] < 80;
    t.t = on ? clamp((112 - q[0]) / 58, 0, 1) : 0;
    read.textContent = on ? Math.round(PULL * (1 - t.t)) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { step = v; last = NaN; units.forEach((u) => { u.last = NaN; }); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "serverdown",
  means: "A server cabinet, unplugged: the big plug slides home and the rack units step out and light from the bottom.",
  rules: [3, 5, 6, 8],
  range: [3, 8, 12],
  tour: [[266, 240], [228, 221], [192, 204], null],
  mount,
});
