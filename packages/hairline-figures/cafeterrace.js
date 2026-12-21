/**
 * Café terrace: a shop front with a glazed door and a long window under a
 * cornice, a pavement with its kerb, three bistro tables with their chairs,
 * and a striped awning on a roller box over them. The pointer on the
 * pavement draws the awning out: its edge follows the pointer's distance
 * from the wall, on a spring, clamped to the slider's reach. At rest the
 * awning is half out and one table is bright. The slider is the reach.
 *
 * The pattern: one continuous value; the hit is on the ground plane, which
 * never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 112, Y1 = 64, WZ = 54, AZ = 40, AX0 = 30, AX1 = 106, Y0 = 8, MIN = 10, REST = 20, TY = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-2, 0, -3], [X1, Y1, -3], [X1, 0, WZ], [-2, Y1, -3], [-2, 0, WZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (x0, z0, x1, z1, r) => poly(rrect(x0, z0, x1, z1, r, 4).map((s) => P(s.u, 4, s.v)));

  box(-2, 0, X1, Y1, -3, 0, 3, 1.2);
  mk("path", { class: "nf lo", d: seg(P(0, Y1 - 6, 0), P(X1 - 2, Y1 - 6, 0)) }, g);
  const wall = box(0, 0, X1 - 2, 4, 0, WZ - 4, 1.5, 0.7);
  mk("path", { class: "nf lo", d: face(8, 0.5, 24, 30, 2) + face(11, 14, 21, 27, 1) + face(32, 8, 100, 32, 2) + seg(P(55, 4, 8), P(55, 4, 32)) + seg(P(78, 4, 8), P(78, 4, 32)) + face(8, 36, 24, 46, 1.5) }, wall.g);
  box(-1, 0, X1 - 1, 7, WZ - 5, WZ, 1.5, 0.7);
  box(AX0 - 1, 4, AX1 + 1, 8, AZ - 1, AZ + 3, 2, 0.6);

  // bistro tables, far to near: chair, table, chair
  const tops = [];
  for (const xc of [46, 68, 90]) {
    const chair = (x) => { box(x - 2.8, TY - 2.8, x + 2.8, TY + 2.8, 9, 10.2, 2.8, 0.6); box(x - 0.4, TY - 3, x + 0.4, TY + 3, 10.2, 17, 0.3, 0.1); };
    chair(xc - 9);
    box(xc - 3, TY - 3, xc + 3, TY + 3, 0, 0.8, 3, 0.6);
    mk("path", { class: "nf", d: seg(P(xc, TY, 0.8), P(xc, TY, 15)) }, g);
    tops.push(box(xc - 5.5, TY - 5.5, xc + 5.5, TY + 5.5, 15, 16.2, 5.5, 0.8));
    chair(xc + 9);
  }

  const aw = mk("g", {}, g);
  const sil = mk("path", { class: "sil" }, aw), cr = mk("path", { class: "nf lo" }, aw), val = mk("path", {}, aw);
  const ext = spring(REST);
  let last = NaN;

  function draw(e) {
    const er = Math.round(e * 100) / 100;
    if (er === last) return;
    last = er;
    const yf = Y0 + e, zf = AZ - e * 0.3, c = (x, y, z) => P(x, y, z);
    sil.setAttribute("d", poly(hull([c(AX0, Y0, AZ), c(AX1, Y0, AZ), c(AX0, yf, zf), c(AX1, yf, zf), c(AX0, Y0, AZ - 1.2), c(AX1, Y0, AZ - 1.2), c(AX0, yf, zf - 1.2), c(AX1, yf, zf - 1.2)])));
    let st = "";
    for (let i = 1; i < 8; i++) { const x = AX0 + (i * (AX1 - AX0)) / 8; st += seg(c(x, Y0 + 0.5, AZ), c(x, yf - 0.5, zf)); }
    cr.setAttribute("d", st);
    const v = [c(AX0, yf, zf - 1.2)];
    for (let i = 0; i <= 24; i++) v.push(c(AX0 + (i * (AX1 - AX0)) / 24, yf, zf - 1.2 - 3.5 * Math.abs(Math.sin((i * Math.PI) / 3))));
    v.push(c(AX1, yf, zf - 1.2));
    val.setAttribute("d", poly(v));
  }

  const B = register(stage, (dt) => {
    const m = stepS(ext, dt);
    draw(ext.x);
    return m;
  });
  bag.add(B.unregister);

  let on = null;
  function setTarget(t) {
    const act = t !== null;
    if (act !== on) {
      on = act;
      sil.classList.toggle("hi", act);
      tops[1].sil.classList.toggle("hi", !act);
    }
    ext.t = act ? t : REST;
    read.textContent = act ? Math.round(t * 5) + "cm" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -2 || x > X1 || y < 4 || y > Y1) return setTarget(null);
    setTarget(clamp(y - Y0, MIN, reach));
  }
  setTarget(null);
  bag.add(pointer(stage, { move, leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cafeterrace",
  means: "A café terrace: the awning over the bistro tables rolls out to follow the pointer's distance from the shop front.",
  rules: [1, 3, 5, 8],
  range: [26, 36, 46],
  tour: [[193, 230], [235, 215], [165, 205], null],
  mount,
});
