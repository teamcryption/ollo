/**
 * Portative organ: a small case with a key bed along its front, a rank of
 * eight pipes standing on it from tall to short, and a wedge bellows hinged
 * to its left end, pleats fanning from the hinge. The bellows open toward the
 * pointer, rising as it rises, and the pipes sound. At rest the bellows are
 * half open, their top board bright. The slider is the widest opening.
 *
 * The pattern: a continuous reach (a spring on one number); the hit is the
 * figure's rest box on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CL = 72, CW = 30, CH = 14, BL = 34, HX = -2, HZ = 4, REST = 0.45;
const PX = [9, 17, 25, 33, 41, 49, 57, 65], PH = [74, 66, 58, 51, 45, 40, 35, 31];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-38, 0, 0], [CL, CW, 0], [CL, 0, 0], [-38, CW, 0], [9, 12, CH + 74], [-38, 2, 28]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, ri, ii, z0, z1)); return el; };

  // bellows first: they stand at the far end of the row
  box(HX - BL, 2, HX, CW - 2, 1.2, 0.5, 0, HZ);       // bottom board
  const skin = mk("path", {}, g), pleats = mk("path", { class: "nf lo" }, g);
  const top = solid(g);
  top.sil.classList.add("hi");

  box(0, 0, CL, CW, 3, 1.2, 0, CH);                   // the case
  let keys = "";
  for (let k = 0; k <= 12; k++) { const x = 6 + k * 5; keys += seg(P(x, CW - 7, CH), P(x, CW - 1.6, CH)); }
  keys += seg(P(6, CW - 7, CH), P(66, CW - 7, CH));
  mk("path", { class: "nf lo", d: keys }, g);
  const at = (r, x, y) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  PX.forEach((x, k) => {
    put(solid(g), prism(P, front, at(3, x, 12), at(2.2, x, 12), CH, CH + PH[k]));
    const m = (dz) => P(x + 3 * Math.SQRT1_2, 12 + 3 * Math.SQRT1_2, CH + 6 + dz);
    mk("path", { class: "nf lo", d: seg(m(0), m(2.5)) }, g);
  });

  const sp = spring(REST);
  let last = "";
  function draw() {
    const a = rad(4 + maxA * sp.x), key = a.toFixed(4);
    if (key === last) return;
    last = key;
    const c = Math.cos(a), s = Math.sin(a), nx = -s * 2, nz = c * 2;
    const A = [HX, HZ], E = [HX - BL * c, HZ + BL * s];
    const corners = [];
    for (const y of [2, CW - 2]) for (const [x, z] of [A, E, [A[0] + nx, A[1] + nz], [E[0] + nx, E[1] + nz]]) corners.push(P(x, y, z));
    put(top, { sil: poly(hull(corners)), crease: seg(P(A[0] + nx, 3.2, A[1] + nz), P(E[0] + nx, 3.2, E[1] + nz)) });
    const y = CW - 2;
    skin.setAttribute("d", poly([P(HX, y, HZ), P(HX - BL, y, HZ), P(E[0], y, E[1])]));
    let pl = "";
    for (let i = 1; i < 5; i++) { const t = i / 5; pl += seg(P(HX, y, HZ), P(HX - BL * (1 - t + t * c), y, HZ + BL * t * s)); }
    pleats.setAttribute("d", pl);
  }

  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(); return mv; });
  bag.add(B.unregister);

  const y0 = P(HX - BL / 2, CW / 2, HZ)[1], zs = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const xL = P(-38, CW, 0)[0] - 20, xR = P(CL, 0, 0)[0] + 20, yT = P(9, 12, CH + 74)[1] - 20, yB = P(CL, CW, 0)[1] + 30;
  function aim(p) {
    const on = p !== null;
    sp.t = on ? clamp((y0 - p[1]) / zs / 45, 0, 1) : REST;
    read.textContent = on ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(p[0] > xL && p[0] < xR && p[1] > yT && p[1] < yB ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { maxA = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "portativeorgan",
  means: "A portative organ: its wedge bellows open toward the pointer, rising as it rises, and the rank of pipes sounds.",
  rules: [1, 3, 5, 8],
  range: [20, 32, 44],
  tour: [[150, 150], [150, 95], [200, 60], null],
  mount,
});
