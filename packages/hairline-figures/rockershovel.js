/**
 * Rocker shovel: an overshot mucking loader on four wheels, its bucket on two
 * rocker arms pivoting on top of the chassis, a mine car coupled behind. The
 * pointer is how far the arms swing: over the front the bucket digs low, and
 * drawn back it rolls up and over the machine to dump into the car. At rest
 * the bucket is lifted, bright. The slider is how far over the arms may go.
 *
 * The pattern: a continuous swing on one spring; the hit is on the ground.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [-4, 22], R = 40, LO = -22, HI = 165, REST = 38;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

function blk(P, c, a1, a2, a3, h1, h2, h3, r) {
  const ring = rrect(-h1, -h2, h1, h2, Math.min(r, h1, h2), 3), pts = [];
  for (const s of [-h3, h3]) for (const q of ring) pts.push(P(...[0, 1, 2].map((j) => c[j] + q.u * a1[j] + q.v * a2[j] + s * a3[j])));
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxB = lerp(LO, HI, value);
  const C = Cam(45, 0.5, 2.5);
  const fp = [[-70, -24, 0], [-70, 24, 0], [48, -24, 0], [48, 24, 0], [-70, 0, 24]];
  for (let b = LO; b <= HI; b += 15) fp.push([PV[0] + Math.cos(rad(b)) * (R + 8), 14, PV[1] + Math.sin(rad(b)) * (R + 8)], [PV[0] + Math.cos(rad(b)) * (R + 8), -14, PV[1] + Math.sin(rad(b)) * (R + 8)]);
  fit(C, fp, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the mine car behind: a tub on a low frame
  const [cr, ci] = rings(-68, -13, -44, 13, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 3, 22));
  const wheel = (x, y) => mk("path", { class: "sil", d: blk(P, [x, y, 7], X, Z, Y, 7, 7, 2.2, 7) }, g);
  wheel(-20, -19); wheel(20, -19);
  const farArm = mk("path", { class: "sil" }, g);
  const [hr, hi] = rings(-30, -16, 30, 16, 6, 2);
  put(solid(g), prism(P, front, hr, hi, 6, PV[1] - 2));
  // the operator's step and control post on the near side
  mk("path", { class: "sil", d: blk(P, [22, 18, 9], X, Z, Y, 6, 3, 2, 1.5) }, g);
  const bucket = mk("path", { class: "sil" }, g), lip = mk("path", { class: "nf lo" }, g);
  const nearArm = mk("path", { class: "sil" }, g);
  wheel(-20, 19); wheel(20, 19);
  const beta = spring(REST);
  let over = null, last = NaN;

  function draw() {
    const b = Math.round(beta.x * 100) / 100;
    if (b === last) return;
    last = b;
    const d = [Math.cos(rad(b)), 0, Math.sin(rad(b))], n = [-d[2], 0, d[0]];
    const E = [PV[0] + d[0] * R, 0, PV[1] + d[2] * R];
    for (const [el, y] of [[farArm, -15], [nearArm, 15]]) {
      const c = [PV[0] + d[0] * (R / 2 - 3), y, PV[1] + d[2] * (R / 2 - 3)];
      el.setAttribute("d", blk(P, c, d, n, Y, R / 2 + 3, 2.4, 1.4, 1.2));
    }
    const bc = [E[0] + d[0] * 2 - n[0] * 3, 0, E[2] + d[2] * 2 - n[2] * 3];
    bucket.setAttribute("d", blk(P, bc, d, n, Y, 8, 6.5, 13, 3));
    // the bucket's open mouth: the cutting lip, at the arm's far side
    const m = (y) => P(bc[0] + d[0] * 6 - n[0] * 6.5, y, bc[2] + d[2] * 6 - n[2] * 6.5);
    lip.setAttribute("d", poly([m(-12), m(12)]));
  }

  const B = register(stage, (dt) => { const mv = stepS(beta, dt); draw(); return mv; });
  bag.add(B.unregister);

  function retarget() {
    beta.t = over == null ? REST : clamp(over, LO, maxB);
    bucket.classList.toggle("hi", true);
    read.textContent = over == null ? "rest" : `${Math.round(beta.t - LO)}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -90 || x > 70 || Math.abs(y) > 60 ? null : lerp(HI, LO, clamp((x + 60) / 100, 0, 1));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { maxB = lerp(LO, HI, v); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "rockershovel",
  means: "A rocker shovel loader: its bucket swings on rocker arms from digging at the front up and over to dump into the car.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[219, 200], [140, 150], [290, 255], null],
  mount,
});
