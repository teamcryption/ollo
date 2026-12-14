/**
 * Horse gin: a flanged winding drum on a round plinth, a king post on top,
 * and the long sweep arm reaching from the post out and down to the hitch
 * bar where the horse is yoked; the horse walk is a dashed ring round it.
 * The pointer is where the horse is on the walk: the sweep arm turns round
 * the drum to face it, on a spring, and the read-out gives the drum's turns
 * a minute at that radius. At rest the arm points out to the front right,
 * bright. The slider is the horse's walking pace.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is on the ground plane, which never moves. Paint order follows the arm.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 72, ROOT = 42, TIP = 26, REST = 112;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pace = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-R - 6, 0, 0], [R + 6, 0, 0], [0, -R - 6, 0], [0, R + 6, 0], [0, 0, 50]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf dash", d: poly(ringAt(P, circ(R, 72), 0)) }, g);
  const armG = mk("g", {}, g);
  const armEl = mk("path", { class: "sil hi" }, armG), armCr = mk("path", { class: "nf lo" }, armG);
  const drum = mk("g", {}, g);
  const cyl = (r, z0, z1, b = 1.2) => put(solid(drum), prism(P, front, circ(r, 40), circ(r - b, 40), z0, z1));
  cyl(24, 0, 4);
  cyl(19, 4, 8);
  cyl(14, 8, 27);
  mk("path", { class: "nf lo", d: [12, 15, 18, 21, 24].map((z) => open(ringAt(P, run(circ(14, 40), front), z))).join("") }, drum);
  cyl(19, 27, 31);
  cyl(5, 31, 46, 1);
  cyl(6.5, 46, 49, 1);
  const th = spring(REST);
  let over = null, last = null, behind = null;

  function draw() {
    const deg = Math.round(th.x * 10) / 10;
    if (deg === last) return;
    last = deg;
    const t = (deg * Math.PI) / 180, d = [Math.cos(t), Math.sin(t)], u = [-d[1], d[0]];
    // the arm: a beam from the post out to the tip, dropping as it goes
    const pts = [], q = (s, w, h, z) => P(d[0] * s + u[0] * w, d[1] * s + u[1] * w, z + h);
    for (const [s, z] of [[0, ROOT], [R, TIP]]) for (const w of [-2.5, 2.5]) for (const h of [-2.5, 2.5]) pts.push(q(s, w, h, z));
    // the hitch bar across the tip
    for (const w of [-9, 9]) for (const h of [-2, 2]) for (const s of [R - 2.5, R + 2.5]) pts.push(q(s, w, h, TIP - 3));
    const arm = hull(pts.slice(0, 8)), bar = hull(pts.slice(8));
    armEl.setAttribute("d", poly(fillet(arm, arm.map(() => 1.5))) + poly(fillet(bar, bar.map(() => 1.5))));
    armCr.setAttribute("d", open([q(6, 0, 2.5, ROOT - (ROOT - TIP) * 6 / R), q(R - 3, 0, 2.5, TIP + 0.5)]));
    const b = d[0] + d[1] < 0;
    if (b !== behind) { behind = b; if (b) g.insertBefore(armG, drum); else g.appendChild(armG); }
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  function show() {
    read.textContent = over ? `${((60 * 1.1 * pace) / (2 * Math.PI * over.r / 10)).toFixed(1)} rpm` : "rest";
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > R + 30) { over = null; th.t = REST; } else {
        over = { r: clamp(r, 30, R + 10) };
        const a = (Math.atan2(y, x) * 180) / Math.PI;
        th.t = a + 360 * Math.round((th.t - a) / 360);
      }
      show(); B.wake();
    },
    leave: () => { over = null; th.t = REST + 360 * Math.round((th.t - REST) / 360); show(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); show();
  return { set: (v) => { pace = v; show(); }, destroy: bag.dispose };
}

hairline({
  name: "horsegin",
  means: "A horse gin: the sweep arm turns round the flanged drum to face the pointer, and reads the drum's turns a minute.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.6],
  tour: [[114, 225], [285, 225], [200, 95], null],
  mount,
});
