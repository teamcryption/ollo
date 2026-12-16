/**
 * Ribbon loom: a long low frame with a beam at each end, a narrow warp of
 * threads running from the back beam to the woven ribbon, and the batten, a
 * reed hung on two swords from an axle between two posts. The pointer is where
 * the batten should beat: it swings along the warp toward it on a spring, and
 * its race bar is bright. At rest it leans back, and the woven ribbon is the
 * bright mark. The slider is how stiffly the batten follows.
 *
 * The pattern: a continuous aim on a spring (spotlights); the hit is on the
 * warp's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, W = 30, ZW = 15, XF = 60, XP = 44, ZP = 50, R = 32, RC = 15, S = 2.35, REST = -14;
const WARP = [10.5, 12, 13.5, 15, 16.5, 18, 19.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, -2, 0], [L, W + 2, 0], [L, -2, 0], [-4, W + 2, 0], [XP, -2, ZP + 4], [XP, W + 2, ZP + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cap = (a, b, r) => {
    const pa = P(...a), pb = P(...b), pts = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r * S, s = Math.sin(t) * r * S; pts.push([pa[0] + c, pa[1] + s], [pb[0] + c, pb[1] + s]); }
    return poly(hull(pts));
  };
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // the frame: two end beams and two rails, far to near
  box(-4, -2, 5, W + 2, 2.5, 0.9, 0, ZW - 1);
  box(5, -1, L - 8, 3, 1.5, 0.6, 0, 6);
  box(L - 8, -2, L, W + 2, 2.5, 0.9, 0, ZW - 1);
  box(5, W - 3, L - 8, W + 1, 1.5, 0.6, 0, 6);
  // far post and sword, then the warp and the ribbon, then the batten's reed, near sword and post
  box(XP - 2.5, -1.5, XP + 2.5, 3.5, 1.5, 0.6, 6, ZP + 3);
  const farArm = mk("path", { class: "sil" }, g);
  mk("path", { class: "nf lo", d: WARP.map((y) => seg(P(4, y, ZW), P(XF, y, ZW))).join("") }, g);
  const ribbon = box(XF, 9.5, L - 3, 20.5, 1, 0.6, ZW - 0.6, ZW + 0.6);
  const reed = mk("path", { class: "nf lo" }, g), capBar = mk("path", { class: "sil" }, g), race = mk("path", { class: "sil" }, g);
  const nearArm = mk("path", { class: "sil" }, g);
  box(XP - 2.5, W - 3.5, XP + 2.5, W + 1.5, 1.5, 0.6, 6, ZP + 3);
  mk("path", { class: "sil", d: cap([XP, -0.5, ZP], [XP, W + 0.5, ZP], 1.3) }, g);

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const a = Math.round(th.x * 20) / 20;
    if (a === last) return;
    last = a;
    const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180);
    const at = (r, y) => [XP + r * s, y, ZP - r * c];
    farArm.setAttribute("d", cap(at(0, 4.5), at(R + 1, 4.5), 1));
    nearArm.setAttribute("d", cap(at(0, W - 4.5), at(R + 1, W - 4.5), 1));
    capBar.setAttribute("d", cap(at(RC, 4.5), at(RC, W - 4.5), 1.1));
    race.setAttribute("d", cap(at(R, 4.5), at(R, W - 4.5), 1.7));
    let d = "";
    for (let y = 7; y <= W - 7; y += 2) d += seg(P(...at(RC + 1, y)), P(...at(R - 1.5, y)));
    reed.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    th.t = over ?? REST;
    race.classList.toggle("hi", over !== null);
    ribbon.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${Math.round(th.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZW);
      over = x < -6 || x > L + 4 || y < -6 || y > W + 6 ? null : Math.round(clamp((x - XP) * 0.9, -28, 18));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ribbonloom",
  means: "A ribbon loom: the batten, a reed hung on two swords, swings along the warp toward the pointer to beat in the weft.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 153], [243, 194], [202, 173], null],
  mount,
});
