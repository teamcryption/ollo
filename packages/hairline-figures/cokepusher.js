/**
 * Coke oven pusher: a battery of coke ovens, a row of tall door frames on its
 * face, and the pusher machine on its rails in front of it. The pusher ram
 * runs out of the machine toward the open oven as far as the pointer reaches,
 * its head bright. At rest the ram is part way out. The slider is how stiffly
 * it follows.
 *
 * The pattern: one continuous reach (benchvice); the hit is the pointer on a
 * fixed plane at the ram's height, read along the ram's axis.
 */
const { Cam, clamp, fit, facing, lerp, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const OV = [-50, -40, 50, -10, 0, 44], MACH = [-16, 20, 16, 42, 3, 30], CAB = [-12, 24, 2, 36, 30, 40];
const RAILF = [-40, 16, 40, 18.5, 0, 3], RAILN = [-40, 44, 40, 46.5, 0, 3];
const Y0 = 14, Y1 = -9, REST = 0.3, DOORS = [-40, -28, -16, 16, 28, 40];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-50, -40, 44], [50, -40, 0], [-40, 46.5, 0], [40, 46.5, 0], [50, -10, 0], [-50, -10, 0], [-12, 24, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (b) => { const c = Math.min(1.4, Math.min(b[2] - b[0], b[3] - b[1]) / 4); return prism(P, front, ...rings(b[0], b[1], b[2], b[3], c * 1.4, c), b[4], b[5]); };

  // the battery: one block, door frames on its face, charging lids on its top
  const oven = solid(g);
  put(oven, box(OV));
  const marks = DOORS.map((x) => poly([[x - 3, 4], [x + 3, 4], [x + 3, 38], [x - 3, 38]].map(([u, z]) => P(u, -10, z))));
  marks.push(poly([[-9.5, 6], [9.5, 6], [9.5, 32], [-9.5, 32]].map(([u, z]) => P(u, -10, z))));
  for (const x of [-40, -28, -16, 0, 16, 28, 40]) marks.push(poly(ringAt(P, rrect(x - 2.5, -29, x + 2.5, -23, 2.4, 4), 44)));
  mk("path", { class: "nf lo", d: marks.join("") }, oven.g);

  put(solid(g), box(RAILF));
  const head = solid(g), beam = solid(g);
  head.sil.classList.add("hi");
  put(solid(g), box(MACH));
  put(solid(g), box(CAB));
  put(solid(g), box(RAILN));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const y = lerp(Y0, Y1, clamp(sp.x, 0, 1));
    put(head, box([-8, y, 8, y + 3.5, 9, 29]));
    put(beam, box([-3.5, y + 3.5, 3.5, 20, 15, 23]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const set = (u, rest) => { sp.t = u; read.textContent = rest ? "rest" : (u * 16).toFixed(1) + " m"; B.wake(); };
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 19);
      if (Math.abs(x) > 60 || y > 60 || y < -50) return set(REST, 1);
      set(clamp((Y0 + 6 - y) / (Y0 + 6 - Y1), 0, 1));
    },
    leave: () => set(REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(REST, 1);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cokepusher",
  means: "A coke oven pusher on its rails: the ram runs out toward the open oven as far as the pointer reaches, its head bright.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[180, 182], [200, 172], [211, 166], null],
  mount,
});
