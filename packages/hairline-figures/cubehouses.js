/**
 * Cube houses: four cubes tipped onto a corner, each on a hexagonal stem, on
 * one paved deck. Every cube turns on its stem to bring a corner round to the
 * pointer, the nearest the whole way and the rest by less. At rest they stand
 * at uneven angles, one bright. The slider is how far the turn carries to
 * the neighbours.
 *
 * The pattern: a falloff over a small field, one angle spring per solid.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, A = 37, CZ = 55, FAV = 1, TURN = (2 * Math.PI) / 3;
const HOMES = [[32, 32, 0.45], [92, 32, 1.35], [32, 92, 0.1], [92, 92, 0.95]];
// the cube's three edges out of a corner, its long diagonal upright
const E = [0, 1, 2].map((k) => [Math.cos(k * TURN) * Math.sqrt(2 / 3), Math.sin(k * TURN) * Math.sqrt(2 / 3), Math.sqrt(1 / 3)]);
const VIEW = [0.6124, 0.6124, 0.5];
// windows on a face, as [u0, v0, u1, v1] of its side
const UP = [[0.16, 0.16, 0.46, 0.46], [0.56, 0.16, 0.84, 0.46], [0.16, 0.56, 0.46, 0.84]], DOWN = [[0.4, 0.4, 0.86, 0.6], [0.4, 0.69, 0.86, 0.86]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[0, W, -5], [W, 0, -5], [W, W, -5], [32, 32, CZ + 32]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(0, 0, W, W, -5, 0, 4, 1.6);
  line([31, 62, 93].map((k) => seg(P(k, 4, 0), P(k, W - 4, 0)) + seg(P(4, k, 0), P(W - 4, k, 0))).join(""));

  const homes = HOMES.map(([x, y, rest]) => {
    const grp = mk("g", {}, g), hex = [0, 1, 2, 3, 4, 5].map((k) => [x + 11.5 * Math.cos((k * Math.PI) / 3 + 0.26), y + 11.5 * Math.sin((k * Math.PI) / 3 + 0.26)]);
    const at = (z) => hex.map(([u, v]) => P(u, v, z));
    // the stem, its edges and its doorway
    line(poly(fillet(hull(at(0).concat(at(38))), Array(hull(at(0).concat(at(38))).length).fill(1.2), 3)), "sil", grp);
    for (const [u, v] of hex.filter(([u, v]) => u + v > x + y + 1)) line(seg(P(u, v, 1), P(u, v, 38)), "nf lo", grp);
    const s = [...hex].sort((a, b) => b[0] + b[1] - a[0] - a[1]).slice(0, 2), m = (t, z) => P(s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t, z);
    line(poly(fillet([m(0.25, 0), m(0.25, 15), m(0.75, 15), m(0.75, 0)], [0.4, 2, 2, 0.4], 3)), "", grp);
    const sil = line("", "sil", grp), faces = [0, 1, 2, 3, 4, 5].map(() => line("", "nf lo", grp)), glass = line("", "nf", grp);
    return { x, y, rest, sil, faces, glass, sp: P(x, y, CZ), a: spring(rest), last: NaN };
  });

  function draw(o, a) {
    const c = Math.cos(a), s = Math.sin(a), D = (A * Math.sqrt(3)) / 2;
    const ax = E.map(([u, v, w]) => [u * c - v * s, u * s + v * c, w]);
    const pt = (k) => P(o.x + A * (k[0] * ax[0][0] + k[1] * ax[1][0] + k[2] * ax[2][0]), o.y + A * (k[0] * ax[0][1] + k[1] * ax[1][1] + k[2] * ax[2][1]), CZ - D + A * (k[0] + k[1] + k[2]) * E[0][2]);
    const all = [];
    for (let k = 0; k < 8; k++) all.push(pt([k & 1, (k >> 1) & 1, k >> 2]));
    const h = hull(all);
    o.sil.setAttribute("d", poly(fillet(h, h.map(() => 2.2), 3)));
    let win = "";
    for (let k = 0; k < 6; k++) {
      const i = k % 3, up = k < 3, n = ax[i].map((v) => (up ? v : -v)), seen = n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2];
      // u and v run from the corner at the top for a roof face, from the foot for a wall face
      const q = (u, v) => { const r = [0, 0, 0]; r[i] = up ? 1 : 0; r[(i + 1) % 3] = up ? 1 - u : u; r[(i + 2) % 3] = up ? 1 - v : v; return pt(r); };
      const on = seen > 0.04;
      o.faces[k].setAttribute("d", on ? poly(fillet([q(0.035, 0.035), q(0.965, 0.035), q(0.965, 0.965), q(0.035, 0.965)], Array(4).fill(1.6), 3)) : "");
      if (on && seen > 0.16) for (const [a0, b0, a1, b1] of up ? UP : DOWN) win += poly(fillet([q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)], Array(4).fill(1.2), 3));
    }
    o.glass.setAttribute("d", win);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of homes) { if (stepS(o.a, dt)) m = true; if (o.a.x !== o.last) draw(o, (o.last = o.a.x)); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = -1;
    const far = (o) => Math.hypot(p[0] - o.sp[0], p[1] - o.sp[1]);
    if (p) homes.forEach((o, k) => { if (act < 0 || far(o) < far(homes[act])) act = k; });
    homes.forEach((o, k) => {
      let turn = 0;
      if (p) {
        // swing a corner toward the pointer, as if it lay on the plane through the cubes' middles
        const q = unproj(C, p[0], p[1], CZ), w = k === act ? 1 : clamp(1.5 - far(o) / reach, 0.2, 0.9);
        turn = w * (Math.PI / 3) * Math.sin(Math.atan2(q[1] - o.y, q[0] - o.x) - Math.PI / 4) + w * 0.5 * (k % 2 ? -1 : 1);
      }
      o.a.t = o.rest + turn;
      o.sil.classList.toggle("hi", k === (p ? act : FAV));
    });
    read.textContent = p ? Math.round(((homes[act].a.t - homes[act].rest) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cubehouses",
  means: "Four cube houses tipped on their corners: each turns on its stem toward the pointer, the nearest the farthest.",
  rules: [1, 3, 5, 8],
  range: [60, 150, 200],
  tour: [[110, 150], [200, 210], [290, 140], null],
  mount,
});
