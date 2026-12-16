/**
 * Effects door: the small slam door of a theatre's sound effects, a panelled
 * door hung in a freestanding frame on a sill. The pointer pushes it: the
 * door swings on its hinge to the pointer's angle round the hinge, shut when
 * the pointer reaches the frame. At rest it stands ajar, its knob bright. The
 * slider is how far the door may swing open.
 *
 * The pattern: a continuous aim (officechairs) on one part; the hit is on the
 * floor plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rad, unproj, spring, stepS, seg,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 30, H = 50, T = 1.2, REST = 38;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-8, -6, 0], [W + 8, 6, 0], [-8, -6, H + 6], [W + 8, 6, H + 6], [0, -W - 2, 0], [0, -W - 2, H + 2], [W * 0.7, -W * 0.7, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the sill, the hinge post, the door, the latch post and its strike plate
  block(-8, -6, W + 8, 6, 3, 1.2, 0, 2.5);
  const hinge = block(-6, -3, -1.4, 3, 1.4, 0.6, 2.5, H + 6);
  const [D0, D1] = rings(0.6, -T, W, T, 0.6, 0.4), [K0] = rings(-2, -2, 2, 2, 1, 0.4);
  const dg = mk("g", {}, g), door = solid(dg), panel = mk("path", { class: "nf lo", d: "" }, door.g);
  const knob = mk("g", {}, dg), kb = solid(knob), kdot = flatDot(knob, C, 1.2, "dot");
  block(W + 1.4, -3, W + 6, 3, 1.4, 0.6, 2.5, H + 6);

  const sp = spring(rad(REST));
  let drawn = NaN, behind = null;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(door, prism(P, front, turn(D0, -a), turn(D1, -a), 3.5, H));
    const b = a > Math.PI / 4;
    if (b !== behind) { behind = b; if (b) hinge.g.before(dg); else hinge.g.after(dg); }
    const c = Math.cos(-a), s = Math.sin(-a), at = (u, v, z) => P(u * c - v * s, u * s + v * c, z);
    panel.setAttribute("d", seg(at(5, T, 9), at(W - 5, T, 9)) + seg(at(W - 5, T, 9), at(W - 5, T, H - 6)) + seg(at(W - 5, T, H - 6), at(5, T, H - 6)) + seg(at(5, T, H - 6), at(5, T, 9)));
    const kx = (W - 3.5) * c - (T + 2) * s, ky = (W - 3.5) * s + (T + 2) * c;
    put(kb, prism(P, front, K0.map((q) => ({ ...q, u: q.u * 0.6 + kx, v: q.v * 0.6 + ky })), null, 24, 26.4));
    place(kdot, P(kx, ky, 26.4));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    const on = aim !== null;
    sp.t = on ? clamp(aim, 0, rad(MAX)) : rad(Math.min(REST, MAX));
    door.sil.classList.toggle("hi", on);
    kdot.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? Math.round((sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 26), r = Math.hypot(x, y), a = Math.atan2(-y, x);
      retarget(r < W + 18 && r > 4 && a > -0.5 && a < 2 ? a : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { MAX = v; retarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "effectsdoor",
  means: "A theatre effects door in its frame: the pointer pushes the door round its hinge, shut against the frame at the far end.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 90],
  tour: [[225, 120], [220, 163], [215, 186], null],
  mount,
});
