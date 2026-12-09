/**
 * Indoor skydiving tunnel: a rounded fan housing, a tall glass flight
 * chamber standing on it with a net over the fan, a collar cap on top, and a
 * flyer inside, belly down with arms and legs spread. The pointer's height
 * along the chamber is the airflow: the flyer floats up toward it, turning a
 * little as it rises, and sinks back when the pointer leaves. At rest the
 * flyer hovers low over the net, bright. The slider is how much of the
 * chamber the airflow reaches.
 *
 * The pattern: one part on a track, following the pointer (spring); the hit
 * is the pointer's screen y against the chamber's fixed ends. The glass is
 * drawn unfilled on purpose: it is the one plate meant to be seen through.
 */
const {
  Cam, circ, facing, fit, open, prism, proj, rings, seg, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 21, ZB = 16, ZN = ZB + 3, ZT = 106, REST = 34, ZMAX = 76;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const LIMBS = [[[3, 3], [6, 10], [11, 12]], [[3, -3], [6, -10], [11, -12]], [[-6, 2], [-12, 6], [-17, 7]], [[-6, -2], [-12, -6], [-17, -7]]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-31, -31, 0], [31, 31, 0], [-26, -26, ZT + 6], [26, 26, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [b0, b1] = rings(-31, -31, 31, 31, 12, 2);
  put(solid(g), prism(P, front, b0, b1, 0, ZB));
  put(solid(g), prism(P, front, disc(0, 0, R + 5), disc(0, 0, R + 3.4), ZB - 0.5, ZN));
  // the net over the fan: a ring and spokes, dim, under the flyer
  let net = open(circ(R, 48).concat(circ(R, 48).slice(0, 1)).map((q) => P(q.u, q.v, ZN)));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; net += seg(P(R * Math.cos(a), R * Math.sin(a), ZN), P(-R * Math.cos(a), -R * Math.sin(a), ZN)); }
  mk("path", { class: "nf dash", d: net }, g);

  const fg = mk("g", {}, g);
  const limbs = mk("path", { class: "nf sil hi" }, fg);
  const torso = solid(fg), head = solid(fg);
  torso.sil.classList.add("hi");
  head.sil.classList.add("hi");

  // the glass: an unfilled silhouette and two mullions, then the collar cap
  const glass = prism(P, front, disc(0, 0, R), null, ZN, ZT);
  mk("path", { class: "nf sil", d: glass.sil }, g);
  let mull = "";
  for (const a of [Math.PI * 0.05, Math.PI * 0.45]) mull += seg(P(R * Math.cos(a), R * Math.sin(a), ZN), P(R * Math.cos(a), R * Math.sin(a), ZT));
  mk("path", { class: "nf lo", d: mull }, g);
  put(solid(g), prism(P, front, disc(0, 0, R + 5), disc(0, 0, R + 3.4), ZT, ZT + 6));

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const z = sp.x;
    if (Math.abs(z - drawn) < 0.01) return;
    drawn = z;
    const yaw = 0.5 + (z - REST) * 0.025, c = Math.cos(yaw), s = Math.sin(yaw);
    const W = ([u, v], h) => P(u * c - v * s, u * s + v * c, h);
    limbs.setAttribute("d", LIMBS.map((l) => open(l.map((p, i) => W(p, z + 1.4)))).join(""));
    const rot = (ring) => ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const [t0, t1] = rings(-7, -3.4, 5.5, 3.4, 3, 0.9);
    put(torso, prism(P, front, rot(t0), rot(t1), z, z + 2.6));
    put(head, prism(P, front, rot(disc(8.8, 0, 2.8, 16)), null, z + 0.4, z + 3));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, ZT), bot = P(0, 0, ZB);
  let last = null;
  function aim(p) {
    if (!p || Math.abs(p[0] - top[0]) > 75 || p[1] < top[1] - 30 || p[1] > bot[1] + 30) { sp.t = REST; read.textContent = "rest"; }
    else {
      const f = clamp((bot[1] - 20 - p[1]) / (bot[1] - top[1] - 40), 0, 1);
      sp.t = REST + f * reach * (ZMAX - REST);
      read.textContent = ((sp.t - ZB) * 0.08).toFixed(1) + " m";
    }
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => { last = p; aim(p); }, leave: () => { last = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (last) aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "skydivetunnel",
  means: "An indoor skydiving tunnel: the flyer in the glass chamber floats up toward the pointer and sinks back when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[200, 170], [200, 110], [200, 200], null],
  mount,
});
