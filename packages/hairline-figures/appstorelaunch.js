/**
 * App launch: a giant phone standing in a desk dock, propped from behind,
 * with a small rocket on the dock's ledge in front of its screen. The
 * pointer's height is the rocket's: it climbs up the face of the screen on
 * its plume and past the top of the phone, and settles back on the ledge.
 * At rest it stands on the ledge, bright. The slider is how high it may go.
 *
 * The pattern: a continuous value (a spring on one height); the hit is the
 * pointer's screen height over the phone's fixed column.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 54, PT = 5, Z0 = 6, Z1 = 96, RX = 27, RY = 12, LZ = 9, MAX = 74, BR = 5;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-8, -16, 0], [62, 20, 0], [-8, 20, 0], [62, -16, 0], [0, 0, Z1], [W, 0, Z1], [RX, RY, LZ + MAX + 33]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  { const [r, i] = rings(-8, -16, 62, 20, 7, 1.4); put(solid(g), prism(P, front, r, i, 0, 4)); }
  { // the prop behind the phone, narrower at its top
    const foot = rrect(15, -13, 39, 0, 3, 4), top = rrect(18, -3, 36, 0, 1.5, 4), inner = rrect(18.8, -2.2, 35.2, -0.8, 0.8, 4);
    put(solid(g), { sil: poly(hull(ringAt(P, foot, 4).concat(ringAt(P, top, 52)))), crease: open(ringAt(P, inner, 52)) });
  }
  { // the phone: a slab rounded in its own face, a screen, an earpiece and a home bar
    const face = (r, ins, y) => rrect(ins, Z0 + ins, W - ins, Z1 - ins, r - ins, 8).map((q) => P(q.u, y, q.v));
    const ph = solid(g);
    put(ph, { sil: poly(hull(face(8, 0, 0).concat(face(8, 0, PT)))), crease: poly(face(8, 1, PT)) });
    mk("path", { class: "nf lo", d: poly(face(8, 3.6, PT)) + seg(P(W / 2 - 5, PT, Z1 - 2), P(W / 2 + 5, PT, Z1 - 2)) + seg(P(W / 2 - 7, PT, Z0 + 6.5), P(W / 2 + 7, PT, Z0 + 6.5)) }, ph.g);
  }
  { const [r, i] = rings(-3, PT, W + 3, 19, 3, 1); put(solid(g), prism(P, front, r, i, 4, LZ)); }

  const plume = mk("path", { class: "nf lo" }, g);
  const finL = mk("path", { class: "sil" }, g), body = solid(g), nose = solid(g), finR = mk("path", { class: "sil" }, g);
  const win = mk("path", { class: "nf lo" }, g);
  const lift = spring(0);
  let last = NaN;

  function draw(h) {
    if (h === last) return;
    last = h;
    const z = LZ + 1.2 + h, ring = disc(RX, RY, BR), inner = disc(RX, RY, BR - 0.8);
    put(body, prism(P, front, ring, inner, z, z + 20));
    put(nose, { sil: poly(hull(ringAt(P, ring, z + 20).concat(ringAt(P, disc(RX, RY, 0.6, 12), z + 31)))), crease: "" });
    const fin = (s) => poly([[BR - 0.6, z + 9], [BR + 4.6, z + 1.5], [BR + 4.6, z - 1.2], [BR - 0.6, z]].map(([d, zz]) => P(RX + s * d * 0.7071, RY - s * d * 0.7071, zz)));
    finL.setAttribute("d", fin(-1)); finR.setAttribute("d", fin(1));
    const c = P(RX + BR * 0.7, RY + BR * 0.7, z + 13), r = 2 * C.S, pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a) * 1.1]); }
    win.setAttribute("d", poly(pts));
    if (h < 2) { plume.setAttribute("d", ""); return; }
    const pl = [], n = 9;
    for (let i = 0; i <= n; i++) { const t = i / n, w = (i % 2 ? 1 : -1) * (1.2 + t * 2.4); pl.push(P(RX + w, RY, z - 1 - t * Math.min(h, 34))); }
    plume.setAttribute("d", open(pl));
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);

  const base = P(RX, RY, LZ)[1], top = P(RX, RY, LZ + MAX)[1], xl = P(-6, 0, 0)[0], xr = P(W + 6, 18, 0)[0];
  function aim(p) {
    if (!p || p[0] < Math.min(xl, xr) || p[0] > Math.max(xl, xr) || p[1] > base + 30) { lift.t = 0; read.textContent = "rest"; }
    else { lift.t = clamp((base - p[1]) / (base - top), 0, 1) * MAX * reach; read.textContent = Math.round(lift.t * 1.5) + " m"; }
    body.sil.classList.add("hi"); nose.sil.classList.add("hi");
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "appstorelaunch",
  means: "A giant phone in a dock with a rocket on its ledge: the pointer's height is the rocket's, climbing the screen on its plume.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[200, 200], [200, 120], [200, 60], null],
  mount,
});
