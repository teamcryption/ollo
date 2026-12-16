/**
 * Clicker press: a cabinet with a cutting board on top, a cutting die lying
 * on the board, and a column at the back carrying a swing head, a hub with an
 * arm and a flat press plate at its end. The pointer is where the head should
 * go: the arm swings round the column to face it, on a spring, and when it
 * passes over the die the plate drops onto it. At rest the arm is swung aside,
 * the plate bright. The slider is how far the head may swing.
 *
 * The pattern: a continuous aim round one axis (officechairs' spring, on one
 * angle); the hit is on the board's plane, which never moves.
 */
const { Cam, circ, clamp, facing, fit, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid, rad } = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const CX = 12, CY = 30, ARM = 42, ZB = 28, UP = 46, DN = 33, REST = rad(-42), NEAR = rad(16);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  const ext = [[0, 0, 0], [74, 60, 0], [74, 0, 0], [0, 60, 0], [CX, CY, UP + 22]];
  for (const a of [-70, -35, 0, 35, 70]) { const t = rad(a); ext.push([CX + (ARM + 14) * Math.cos(t), CY + (ARM + 14) * Math.sin(t), UP + 14]); }
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [co, ci] = rings(0, 0, 74, 60, 6, 2);
  put(solid(g), prism(P, front, co, ci, 0, ZB - 4));
  const [bo, bi] = rings(-2, -2, 76, 62, 5, 1.6);
  put(solid(g), prism(P, front, bo, bi, ZB - 4, ZB));
  // the die: a thin steel outline, a rounded sole shape standing on the board
  const [d0, d1] = rings(CX + ARM - 9, CY - 6, CX + ARM + 9, CY + 6, 6, 0.8);
  put(solid(g), prism(P, front, d0, d1, ZB, ZB + 3));
  const column = solid(g);
  const head = mk("g", {}, g), hub = solid(head), arm = mk("g", {}, head), plate = solid(arm), beam = solid(arm);
  plate.sil.classList.add("hi");
  const [po, pi] = rings(ARM - 13, -10, ARM + 13, 10, 4, 1.4), [ao, ai] = rings(0, -4.5, ARM, 4.5, 3, 1);

  let last = "", first = null;
  function draw(a) {
    const f = clamp(1 - Math.abs(a) / NEAR, 0, 1), h = UP - (UP - DN) * f * f * (3 - 2 * f);
    const key = a.toFixed(4) + h.toFixed(3);
    if (key === last) return;
    last = key;
    put(column, prism(P, front, disc(CX, CY, 6, 24), disc(CX, CY, 5, 24), ZB, h + 8));
    put(hub, prism(P, front, disc(CX, CY, 9, 32), disc(CX, CY, 7.8, 32), h + 8, h + 20));
    put(plate, prism(P, front, turn(po, a, CX, CY), turn(pi, a, CX, CY), h, h + 6));
    put(beam, prism(P, front, turn(ao, a, CX, CY), turn(ai, a, CX, CY), h + 6, h + 14));
    // the arm is painted before the hub when it points away from the eye
    const armFirst = Math.cos(a) + Math.sin(a) < 0;
    if (armFirst !== first) { first = armFirst; if (armFirst) head.insertBefore(arm, hub.g); else head.appendChild(arm); }
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const lim = rad(70 * reach);
    sp.t = over ? clamp(Math.atan2(over[1] - CY, over[0] - CX), -lim, lim) : REST;
    read.textContent = over ? Math.round((sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB);
      over = x > -16 && x < 92 && y > -24 && y < 84 && Math.hypot(x - CX, y - CY) > 10 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "clickerpress",
  means: "A clicker press: the swing head arcs round its column toward the pointer and presses down when it passes over the cutting die.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[226, 183], [311, 165], [98, 180], null],
  mount,
});
