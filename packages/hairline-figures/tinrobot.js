/**
 * Tin robot: a wind-up toy robot on a tin floor plate, a boxy body on two
 * stubby legs, arms hanging, a head with two eyes and an antenna, and a big
 * key in its back. The pointer is where it wants to go: it walks along the
 * plate toward it on a spring, its feet lifting in turn and its key turning as
 * it goes. At rest it stands mid-stride, left of centre, the key bright. The
 * slider is how quickly it walks (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one position); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const XL = 30, REST = -14, BW = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let over = null;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-50, -16, -3], [50, 16, -3], [50, -16, -3], [-50, 16, -3], [-XL - 16, 0, 52], [XL + 6, 0, 52]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-50, -16, 50, 16, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, -3, 0));
  mk("path", { class: "nf lo", d: seg(P(-44, 0, 0), P(44, 0, 0)) }, g);

  // back to front: the key, far arm and leg, body, near leg and arm, head
  const stem = mk("path", { class: "nf sil" }, g), wing = mk("path", { class: "nf hi" }, g);
  const farArm = solid(g), farLeg = solid(g), farFoot = solid(g), body = solid(g);
  const nearLeg = solid(g), nearFoot = solid(g), nearArm = solid(g), head = solid(g);
  const ant = mk("path", { class: "nf sil" }, g);
  const eyes = [mk("ellipse", { rx: 1.4, ry: 1.4, class: "dot m" }, g), mk("ellipse", { rx: 1.4, ry: 1.4, class: "dot m" }, g)];
  const tip = mk("ellipse", { rx: 1.5, ry: 1.5, class: "dot off" }, g);
  const box = (el, x, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x + x0, y0, x + x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  const px = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value), eps: 0.01 });
  let drawn = NaN;
  function draw() {
    const x = clamp(px.x, -XL, XL);
    if (Math.abs(x - drawn) < 0.005) return;
    drawn = x;
    const ph = x * 0.32 + 1.1, lf = Math.max(0, Math.sin(ph)) * 2.6, ln = Math.max(0, -Math.sin(ph)) * 2.6, sw = Math.sin(ph) * 2;
    // the key: a stem out of the back and a two-lobed wing turning about it
    const kz = 27, kx = x - BW - 6, ka = x * 0.25 + 0.6;
    stem.setAttribute("d", seg(P(x - BW, 0, kz), P(kx, 0, kz)));
    const lobe = (s) => [[0, 0], [s * 5, 3.2], [s * 7, 0], [s * 5, -3.2]];
    const pts = lobe(1).concat(lobe(-1).slice(1).reverse()).map(([a, b]) => P(kx, a * Math.cos(ka) - b * Math.sin(ka) * 0.2, kz + a * Math.sin(ka) + b * Math.cos(ka)));
    wing.setAttribute("d", poly(fillet(pts, pts.map(() => 1.2), 3)));
    box(farArm, x - sw, -2, -11.5, 2, -8, 1.4, 0.5, 17, 32);
    box(farLeg, x, -2, -6, 2, -2, 1.2, 0.5, lf + 2.5, 15);
    box(farFoot, x + lf, -3.5, -6.5, 5, -1.5, 1.4, 0.6, lf, lf + 2.5);
    box(body, x, -BW, -8, BW, 8, 3, 1.2, 14, 34);
    box(nearLeg, x, -2, 2, 2, 6, 1.2, 0.5, ln + 2.5, 15);
    box(nearFoot, x + ln, -3.5, 1.5, 5, 6.5, 1.4, 0.6, ln, ln + 2.5);
    box(nearArm, x + sw, -2, 8, 2, 11.5, 1.4, 0.5, 17, 32);
    box(head, x, -5.5, -5.5, 5.5, 5.5, 2.4, 1, 35, 45);
    ant.setAttribute("d", seg(P(x, 0, 45), P(x, 0, 51)));
    place(tip, P(x, 0, 51.5));
    place(eyes[0], P(x + 5.5, -2.6, 41)); place(eyes[1], P(x + 5.5, 2.6, 41));
  }

  const B = register(stage, (dt) => { const m = stepS(px, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    px.t = over ? clamp(over[0], -XL, XL) : REST;
    wing.classList.toggle("hi", !over); wing.classList.toggle("sil", !!over);
    head.sil.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round((px.t + XL) / 2) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 56 && Math.abs(y) < 40 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { px.k = 100 * v; px.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tinrobot",
  means: "A wind-up tin robot on a floor plate: it walks toward the pointer, feet lifting in turn and its key turning.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[149, 185], [217, 219], [251, 236], null],
  mount,
});
