/**
 * Lead came vice: a bench vice grips one end of a strip of lead came, a pair
 * of pliers holds the other. The pointer is the pull: the pliers draw the came
 * out toward it, stretching it straight, and swing a little to follow. At rest
 * the came lies at a slight angle and the vice jaw is bright. The slider
 * is how much the came gives.
 *
 * The pattern: a continuous pull (two springs: length and angle); the hit is
 * on the came's resting plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VX = -44, L0 = 62, ZC = 16, REST = [L0 + 2, 8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[VX - 14, -16, 0], [VX + 4, 16, 0], [VX + L0 + 60, 22, ZC], [VX + L0 + 60, -22, ZC], [VX - 14, -16, 28]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, rrect(VX - 14, -16, VX + 2, 16, 4, 4), rrect(VX - 12.6, -14.6, VX + 0.6, 14.6, 2.6, 4), 0, 14));
  const jaw = solid(g);
  put(jaw, prism(P, front, rrect(VX - 6, -13, VX + 1, 13, 2.5, 4), rrect(VX - 5, -12, VX, 12, 1.5, 4), 14, 28));
  const came = solid(g), head = solid(g), h1 = solid(g), h2 = solid(g);
  const len = spring(REST[0]), ang = spring(REST[1]);
  let lastKey = "", over = null;

  const turn = (ring, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: VX + q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const bar = (sol, u0, v0, u1, v1, r, a, z0, z1) =>
    put(sol, prism(P, front, turn(rrect(u0, v0, u1, v1, r, 4), a), turn(rrect(u0 + 0.6, v0 + 0.6, u1 - 0.6, v1 - 0.6, Math.max(0.4, r - 0.6), 4), a), z0, z1));
  function draw() {
    const key = len.x.toFixed(2) + "," + ang.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const l = len.x, a = (ang.x * Math.PI) / 180;
    bar(came, -2, -2, l, 2, 1, a, ZC - 2, ZC + 2);
    bar(head, l - 4, -5, l + 8, 5, 2.5, a, ZC - 4, ZC + 4);
    bar(h1, l + 8, -8.5, l + 46, -4.5, 2, a, ZC - 1.5, ZC + 1.5);
    bar(h2, l + 8, 4.5, l + 46, 8.5, 2, a, ZC - 1.5, ZC + 1.5);
  }

  const B = register(stage, (dt) => { const m = stepS(len, dt) | stepS(ang, dt); draw(); return !!m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [x, y] = over, d = Math.hypot(x - VX, y);
      len.t = clamp(d - 24, L0, L0 + 14 * give);
      ang.t = clamp((Math.atan2(y, x - VX) * 180) / Math.PI, -18, 18);
    } else { len.t = REST[0]; ang.t = REST[1]; }
    [came, head, h1, h2].forEach((s) => s.sil.classList.toggle("hi", !!over));
    jaw.sil.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(((len.t - L0) / L0) * 100)}%` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZC);
      over = x > VX + 20 && x < VX + L0 + 80 && Math.abs(y) < 40 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { give = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "leadvice",
  means: "A lead came vice: the pliers pull the came out of the vice toward the pointer, stretching it straight.",
  rules: [1, 3, 4, 8],
  range: [0.4, 1, 1.4],
  tour: [[235, 226], [270, 200], [250, 255], null],
  mount,
});
