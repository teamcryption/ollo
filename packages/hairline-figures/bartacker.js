/**
 * Bar tacker: an industrial sewing machine, a long bed with a pillar at one
 * end, an arm across to the head, the needle bar under the head and a hand
 * wheel on the arm's end, and the work clamp, a slotted foot, on the bed under
 * the needle. The pointer over the bed drops the clamp onto the work and
 * shuttles it side to side under the needle, following the pointer along the
 * bed on a spring, and the clamp is bright. At rest the clamp is raised and
 * the needle bar is the bright mark. The slider is the tack length, in mm.
 *
 * The pattern: one discrete drop (a tween) and one continuous shift (a spring);
 * the hit is on the bed's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, W = 32, BED = 9, NX = 16, NY = 16, GAP = 7, S = 2.7, REST_DX = -3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let mm = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [L + 4, W, 0], [L + 4, 0, 0], [0, W, 0], [4, 6, 58], [L + 4, NY, 57]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cap = (a, b, r) => {
    const pa = P(...a), pb = P(...b), pts = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r * S, s = Math.sin(t) * r * S; pts.push([pa[0] + c, pa[1] + s], [pb[0] + c, pb[1] + s]); }
    return poly(hull(pts));
  };
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // the bed, with the needle plate under the needle
  const bed = box(0, 0, L, W, 5, 1.4, 0, BED);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(NX - 7, NY - 6, NX + 7, NY + 6, 2, 4), BED)) }, bed.g);
  const clampS = solid(g), slot = mk("path", { class: "nf lo" }, clampS.g);
  // pillar, arm, head, needle bar, hand wheel
  box(68, 6, 86, 26, 4, 1.2, BED, 42);
  box(8, 9, 88, 23, 6, 1.4, 40, 53);
  box(4, 6, 26, 26, 4, 1.2, 28, 57);
  const needle = mk("path", { class: "sil", d: cap([NX, NY, 28], [NX, NY, 19], 1.1) }, g);
  mk("path", { class: "nf lo", d: cap([NX, NY, 19], [NX, NY, 14.5], 0.3) }, g);
  const wheel = (x, R) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return P(x, NY + R * Math.cos(t), 46 + R * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(wheel(88, 10).concat(wheel(93, 10)))) }, g);
  mk("path", { class: "nf lo", d: poly(wheel(93, 7.5)) + poly(wheel(93, 2.5)) }, g);

  const dx = spring(REST_DX), drop = tween(GAP);
  let last = "", over = null;
  function draw(now) {
    const x = Math.round((NX + dx.x) * 20) / 20, z = Math.round((BED + tval(drop, now)) * 20) / 20, key = x + "," + z;
    if (key === last) return;
    last = key;
    const [o, i] = rings(x - 9, NY - 8, x + 9, NY + 8, 3, 1.1);
    put(clampS, prism(P, front, o, i, z, z + 1.8));
    slot.setAttribute("d", poly(ringAt(P, rrect(x - 6, NY - 1.5, x + 6, NY + 1.5, 1.5, 4), z + 1.8)));
  }
  const B = register(stage, (dt, now) => { const m = stepS(dx, dt); draw(now); return m || !tdone(drop, now); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    dx.t = over === null ? REST_DX : over * mm * 2;
    tset(drop, over === null ? GAP : 0.2, now, 0);
    clampS.sil.classList.toggle("hi", over !== null);
    needle.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${(over * mm).toFixed(1)}mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BED);
      over = x < -3 || x > L + 3 || y < -3 || y > W + 3 ? null : Math.round(clamp((x - 40) / 36, -1, 1) * 10) / 10;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { mm = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bartacker",
  means: "A bar tacker: over the bed, the work clamp drops under the needle and shuttles side to side with the pointer.",
  rules: [1, 3, 5, 8],
  range: [1, 2.5, 4],
  tour: [[147, 181], [200, 207], [242, 229], null],
  mount,
});
