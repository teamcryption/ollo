/**
 * Jib crane: a pillar jib crane bolted to the floor, a round pillar, a jib arm
 * slewing on its top with a brace under it, and a trolley carrying a hook
 * block on a cable. The pointer is where the load should go: the jib slews on
 * a spring to face it and the trolley runs out to its distance. At rest the
 * jib stands part-way round with the hook block bright. The slider is how
 * quickly the jib follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (an angle spring); the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 74, L = 64, HZ = 26, REST_A = 0.5, REST_T = 42;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(L + 3) * Math.cos(a), (L + 3) * Math.sin(a), H + 7], [16 * Math.cos(a), 16 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-15, -15, 15, 15, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) place(flatDot(g, C, 1.2, "dot off"), P(x, y, 3));
  const slotA = mk("g", {}, g);
  put(solid(g), prism(P, front, circ(5.5, 32), null, 3, H - 4));
  put(solid(g), prism(P, front, circ(7.5, 32), circ(6.5, 32), H - 6, H));
  const slotB = mk("g", {}, g);
  const armG = mk("g", {}, g);
  const arm = solid(armG), tip = solid(armG), cap = solid(armG);
  const hook = mk("g", {}, slotA);
  const brace = mk("path", { class: "nf sil" }, hook), trolley = solid(hook), cable = mk("path", { class: "nf lo" }, hook), block = solid(hook);
  const ARM = rings(-6, -3.2, L, 3.2, 1.6, 0.9), TIP = rings(L - 4, -4.2, L, 4.2, 1.2, 0.6), TR = rings(-4.5, -4, 4.5, 4, 1.4, 0.7);
  const sa = spring(REST_A, { k: 100 * value, c: 18 * Math.sqrt(value) }), st = spring(REST_T, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", far = null;

  function draw() {
    const key = sa.x.toFixed(4) + "," + st.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = sa.x, ca = Math.cos(a), sn = Math.sin(a), T = (r) => turn(r, a);
    put(arm, prism(P, front, T(ARM[0]), T(ARM[1]), H, H + 5));
    put(tip, prism(P, front, T(TIP[0]), T(TIP[1]), H + 5, H + 8));
    put(cap, prism(P, front, circ(3, 20), null, H + 5, H + 7));
    const hx = st.x * ca, hy = st.x * sn;
    brace.setAttribute("d", seg(P(6 * ca, 6 * sn, H - 26), P(0.5 * L * ca, 0.5 * L * sn, H)));
    put(trolley, prism(P, front, TR[0].map((q) => ({ ...q, u: q.u + hx, v: q.v + hy })), null, H - 4, H));
    cable.setAttribute("d", seg(P(hx, hy, H - 4), P(hx, hy, HZ + 7)));
    const [kr, ki] = rings(hx - 3.5, hy - 3.5, hx + 3.5, hy + 3.5, 1.5, 0.7);
    put(block, prism(P, front, kr, ki, HZ, HZ + 7));
    const isFar = Math.max(hx + hy, 0.5 * L * (ca + sn)) < 8;
    if (isFar !== far) { far = isFar; (isFar ? slotA : slotB).appendChild(hook); }
  }

  const B = register(stage, (dt) => { const m = stepS(sa, dt), n = stepS(st, dt); draw(); return m || n; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST_A;
    sa.t = sa.t + wrap(aim - sa.t);
    st.t = over ? Math.min(L - 6, Math.max(14, Math.hypot(over[0], over[1]))) : REST_T;
    block.sil.classList.toggle("hi", !over);
    arm.sil.classList.toggle("hi", !!over);
    const deg = Math.round(((aim * 180) / Math.PI + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > L + 24 || r < 4 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const s of [sa, st]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "jibcrane",
  means: "A pillar jib crane: the jib slews to face the pointer and the trolley runs out to its distance, carrying the hook.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 230], [140, 210], [290, 160], null],
  mount,
});
