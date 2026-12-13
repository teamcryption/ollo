/**
 * Mason banker: a stout square stand with a round turntable on top and a
 * dressed stone block on the turntable. The pointer is where the mason wants
 * the stone's face: the top turns to point the block's long side at it, on a
 * spring, and the read-out gives the bearing. At rest the block sits a little
 * turned, the rim's mark bright. The slider is how stiffly the top follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit
 * is on the turntable's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, flatDot, place, prism, proj, rad, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 46, RT = 30, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0], [-20, -20, TZ + 22], [20, 20, TZ + 22]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, ri, ii, z0, z1)); };
  box(-25, -25, 25, 25, 0, 5, 4, 1.6);
  box(-18, -18, 18, 18, 5, TZ - 6, 3, 1.4);
  box(-21, -21, 21, 21, TZ - 6, TZ - 3, 3, 1.4);
  put(solid(g), prism(P, front, circ(RT, 64), circ(RT - 2, 64), TZ - 3, TZ));
  const mark = flatDot(g, C, 2.2, "dot");
  const block = solid(g);
  const turn = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw(d) {
    if (d === last) return;
    last = d;
    const a = rad(d);
    put(block, prism(P, front, turn(rrect(-17, -11, 17, 11, 2.5), a), turn(rrect(-15.8, -9.8, 15.8, 9.8, 1.4), a), TZ, TZ + 18));
    place(mark, P(26 * Math.cos(a + 1.2), 26 * Math.sin(a + 1.2), TZ));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 100) / 100); return m; });
  bag.add(B.unregister);

  function setTarget(p) {
    let t = REST;
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x, y);
      if (r > 8 && r < 95) { over = true; t = (Math.atan2(y, x) * 180) / Math.PI; }
    }
    sp.t = sp.t + ((((t - sp.t) % 360) + 540) % 360) - 180;
    block.sil.classList.toggle("hi", over);
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? ((Math.round(sp.t) % 360) + 360) % 360 + "°" : "rest";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: setTarget, leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bankermason",
  means: "A mason's banker: the turntable top turns its stone block to face the pointer, and the read-out gives the bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[327, 190], [200, 253], [100, 175], null],
  mount,
});
