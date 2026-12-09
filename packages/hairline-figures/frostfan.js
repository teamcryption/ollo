/**
 * Frost fan: an orchard wind machine, a tall mast on a footing with a gearbox
 * on top and a two-blade rotor on its nose. The pointer is where the cold air
 * pools: the head turns on a spring to face it, and the rotor rolls round as
 * it turns. At rest the head looks off to one side, the hub bright. The read-out
 * is the rotor speed, faster the nearer the pointer. The slider is how quickly
 * the head follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the ground's plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rings, clamp, lerp, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 86, L = 44, REACH = 120, REST = 1.2, ROLL = 2.4;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-L - 12, -L - 12, 0], [L + 12, L + 12, 0], [L + 12, -L - 12, H + L], [-L - 12, L + 12, H + L]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rotor = mk("g", {}, g), mast = mk("g", {}, g);
  const [pr, pi] = rings(-13, -13, 13, 13, 4, 1.2);
  put(solid(mast), prism(P, front, pr, pi, 0, 3));
  put(solid(mast), prism(P, front, circ(3.2, 24), null, 3, H - 4));
  const head = solid(mast);
  const blades = mk("path", { class: "sil" }, rotor), hub = mk("path", {}, rotor);
  const BOX = rings(-7, -4.5, 9, 4.5, 2.5, 1);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, near = null, over = null;

  function draw() {
    const a = yaw.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const T = (r) => turn(r, a);
    put(head, prism(P, front, T(BOX[0]), T(BOX[1]), H - 5, H + 4));
    const dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, hx = dx * 12, hy = dy * 12, hz = H;
    const W = (b, w) => P(hx + b[0] * px + w[0] * px, hy + b[0] * py + w[0] * py, hz + b[1] + w[1]);
    const s = a * ROLL;
    let d = "";
    for (const ph of [s, s + Math.PI]) {
      const bu = [Math.cos(ph), Math.sin(ph)], wu = [-Math.sin(ph), Math.cos(ph)];
      const at = (r, w) => W([bu[0] * r, bu[1] * r], [wu[0] * w, wu[1] * w]);
      d += poly(fillet([at(3, -2.4), at(L * 0.45, -4.6), at(L, -2.2), at(L, 1.2), at(3, 2.4)], [1, 2, 1.2, 1.2, 1], 3));
    }
    blades.setAttribute("d", d);
    hub.setAttribute("d", poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return W([Math.cos(t) * 4, Math.sin(t) * 4], [0, 0]); })));
    // the rotor is painted behind the mast while it faces away
    const far = dx + dy < 0;
    if (far && rotor.nextSibling !== mast) mast.before(rotor);
    if (!far && mast.nextSibling !== rotor) mast.after(rotor);
  }

  const B = register(stage, (dt) => { const m = stepS(yaw, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    yaw.t = yaw.t + wrap(aim - yaw.t);
    const on = !!over;
    blades.classList.toggle("hi", on);
    hub.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(590, 320, clamp(Math.hypot(...over) / REACH, 0, 1))) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > REACH || r < 4 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "frostfan",
  means: "An orchard frost fan on its mast: the head turns to face the pointer and the rotor rolls round as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 248], [200, 297], [275, 240], null],
  mount,
});
