/**
 * Pasta drying rack: a turned pole on a round foot, seven arms stepping up it
 * like a spiral stair, each with strands of fresh pasta draped over it. The
 * pointer is where the rack opens to: the arms swing round the pole and fan
 * out toward it, wider the farther away it is, and the arm nearest it is
 * bright. At rest the arms are half fanned, the top arm bright. The slider is
 * how quickly the arms follow (a stiffer or softer spring).
 *
 * The pattern: a continuous fan (one spring per arm); the hit is on the
 * ground plane, which never moves; paint order follows each arm's side.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, L = 36, Z1 = 30, DZ = 5.5, TOP = 70, FAV = N - 1;
const REST_C = 225 * (Math.PI / 180), REST_S = 220 * (Math.PI / 180);
const DROP = [16, 21, 13, 19, 15, 22, 17, 12];
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(L + 3) * Math.cos(a), (L + 3) * Math.sin(a), Z1 + N * DZ], [(L + 3) * Math.cos(a), (L + 3) * Math.sin(a), 8], [22 * Math.cos(a), 22 * Math.sin(a), 0]); }
  ext.push([0, 0, TOP + 4]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(22, 64), circ(20.4, 64), 0, 3));
  put(solid(g), prism(P, front, circ(8, 40), circ(6.8, 40), 3, 5));
  const layer = mk("g", {}, g);
  const pole = mk("g", {}, layer);
  put(solid(pole), prism(P, front, circ(2.2, 24), null, 5, TOP));
  put(solid(pole), prism(P, front, circ(3.6, 24), circ(2.6, 24), TOP, TOP + 3.5));
  const [AR, AI] = rings(0, -1.4, L, 1.4, 1.3, 0.5);

  const arms = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, layer), z = Z1 + i * DZ;
    const a0 = REST_C + (i / (N - 1) - 0.5) * REST_S;
    arms.push({ i, z, grp, strands: mk("path", { class: "nf lo" }, grp), s: solid(grp), sp: spring(a0, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN });
  }

  function draw(arm) {
    const a = arm.sp.x;
    if (Math.abs(a - arm.drawn) < 1e-4) return false;
    arm.drawn = a;
    put(arm.s, prism(P, front, turn(AR, a), turn(AI, a), arm.z, arm.z + 2.2));
    const c = Math.cos(a), s = Math.sin(a);
    let d = "";
    for (let j = 0; j < 4; j++) {
      const t = 12 + j * 7.5, x = t * c, y = t * s, h = DROP[(arm.i + j) % 8];
      for (const o of [-1.6, 1.6]) d += seg(P(x - o * s, y + o * c, arm.z), P(x - o * s, y + o * c, arm.z - h - (o > 0 ? 2 : 0)));
    }
    arm.strands.setAttribute("d", d);
    return true;
  }

  let lastOrder = "";
  function order() {
    const depth = (arm) => Math.cos(arm.sp.x - Math.PI / 4);
    const back = arms.filter((m) => depth(m) < 0).sort((p, q) => depth(p) - depth(q) || p.z - q.z);
    const fore = arms.filter((m) => depth(m) >= 0).sort((p, q) => depth(p) - depth(q) || p.z - q.z);
    const seq = [...back, null, ...fore], key = seq.map((m) => (m ? m.i : "p")).join();
    if (key === lastOrder) return;
    lastOrder = key;
    for (const m of seq) layer.appendChild(m ? m.grp : pole);
  }

  const B = register(stage, (dt) => {
    let m = false, ch = false;
    for (const arm of arms) { if (stepS(arm.sp, dt)) m = true; if (draw(arm)) ch = true; }
    if (ch) order();
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const ctr = over ? Math.atan2(over[1], over[0]) : REST_C;
    const spread = over ? clamp(over[2] * 3.2, 50, 230) * (Math.PI / 180) : REST_S;
    let near = FAV, bd = Infinity;
    for (const arm of arms) {
      const tgt = ctr + (arm.i / (N - 1) - 0.5) * spread;
      arm.sp.t = arm.sp.t + wrap(tgt - arm.sp.t);
      const dd = Math.abs(wrap(tgt - ctr));
      if (over && dd < bd) { bd = dd; near = arm.i; }
    }
    arms.forEach((arm) => arm.s.sil.classList.toggle("hi", arm.i === near));
    read.textContent = over ? Math.round((spread * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 85 || r < 5 ? null : [x, y, r];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const arm of arms) { arm.sp.k = 100 * v; arm.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pastarack",
  means: "A pasta drying rack: its seven arms swing round the pole and fan out toward the pointer, wider the farther it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[61, 269], [339, 269], [200, 298], null],
  mount,
});
