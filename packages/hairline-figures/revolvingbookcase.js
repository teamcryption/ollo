/**
 * Revolving bookcase: a square case of shelves on a round foot, its four
 * faces lined with book spines of uneven heights under a capping board. The
 * pointer is the reader walking round it: the case turns on its foot so the
 * nearest face looks at the pointer. At rest it stands a little askew, its
 * cap bright. The slider is how quickly it turns.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is the
 * ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, open, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HW = 18, TOP = 84, SH = [6, 32, 58], REST = 0.38;
const SP = [[-13, 17], [-9, 21], [-5, 15], [-1, 19], [3, 22], [7, 16], [11, 20]];
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrapQ = (a) => a - (Math.PI / 2) * Math.round(a / (Math.PI / 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(24, 48), circ(22.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(5, 24), null, 3, SH[0]));
  const body = solid(g), lines = mk("path", { class: "nf lo" }, body.g);
  const cap = solid(g);
  const [BR, BI] = rings(-HW, -HW, HW, HW, 2.2, 1.2), [CR, CI] = rings(-HW - 2, -HW - 2, HW + 2, HW + 2, 3, 1.2);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const br = turn(BR, a);
    put(body, prism(P, front, br, null, SH[0], TOP));
    put(cap, prism(P, front, turn(CR, a), turn(CI, a), TOP, TOP + 3));
    let d = SH.slice(1).map((z) => open(ringAt(P, run(br, front), z))).join("");
    for (let f = 0; f < 4; f++) {
      const t = a + (f * Math.PI) / 2, nx = Math.cos(t), ny = Math.sin(t);
      if (nx + ny < 0.15) continue;
      const tx = -ny, ty = nx;
      for (let s = 0; s < 3; s++) {
        const z0 = SH[s] + 2;
        SP.forEach(([u, h], i) => {
          const hh = h - ((i + s + f) % 3) * 2, x = nx * HW + tx * u, y = ny * HW + ty * u;
          d += seg(P(x, y, z0), P(x, y, z0 + hh));
        });
      }
    }
    lines.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const t = p ? Math.atan2(p[1], p[0]) : REST;
    sp.t = sp.t + wrapQ(t - sp.t);
    body.sil.classList.toggle("hi", !!p);
    cap.sil.classList.toggle("hi", !p);
    const deg = Math.round((((sp.t * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = p ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y); aim(r > 8 && r < 90 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "revolvingbookcase",
  means: "A revolving bookcase: the case turns on its foot so its nearest face looks at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[255, 283], [110, 245], [300, 240], null],
  mount,
});
