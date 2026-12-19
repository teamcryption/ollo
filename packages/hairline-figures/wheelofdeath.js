/**
 * Wheel of death: the circus apparatus, a long arm on an axle at the top of
 * two A-frames, a running hoop at each end. The pointer is where the lead
 * hoop should be: the arm swings round its axle on a spring, the shortest way,
 * and the lead hoop is bright. At rest the arm stands a little off level and
 * the axle's hub is bright. The read-out is the arm's angle. The slider is
 * how quickly the arm follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * arm's own vertical plane, which never moves.
 */
const {
  Cam, circ, fillet, fit, facing, hull, poly, prism, proj, rad, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, register, put, solid,
} = HL;

const H = 84, L = 58, RH = 22, TB = 2.8, HW = 4.5, A0 = rad(28), E = L + RH;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  const ext = [[-36, -36, -5], [36, 36, -5], [36, -36, -5], [-36, 36, -5]];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; ext.push([E * Math.cos(a), 0, H + E * Math.sin(a)]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(36, 48), circ(34.4, 48), -5, 0));
  const aframe = (y, y2) => mk("path", { class: "nf sil", d: seg(P(-26, y, 0), P(0, y2, H)) + seg(P(26, y, 0), P(0, y2, H)) + seg(P(-17, y * 0.62 + y2 * 0.38, 31), P(17, y * 0.62 + y2 * 0.38, 31)) }, g);
  aframe(-28, -6);
  mk("path", { class: "nf sil", d: seg(P(0, -6, H), P(0, 6, H)) }, g);
  const backs = [0, 1].map(() => mk("path", { class: "nf lo" }, g));
  const arm = mk("path", { class: "sil" }, g);
  const fronts = [0, 1].map(() => mk("path", { class: "sil" }, g));
  const hub = flatDot(g, C, 2.4, "dot");
  place(hub, P(0, 2.5, H));
  aframe(28, 6);
  const ph = spring(A0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = NaN;

  const ring = (cx, cz, r, y) => Array.from({ length: 56 }, (_, i) => { const t = (i / 56) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });

  function draw() {
    const f = ph.x;
    if (Math.abs(f - last) < 1e-4) return;
    last = f;
    const c = Math.cos(f), s = Math.sin(f), a2 = L - RH + 1, w = 2, pts = [];
    for (const a of [-a2, a2]) for (const b of [-w, w]) for (const y of [-w, w]) pts.push(P(a * c - b * s, y, H + a * s + b * c));
    const h = hull(pts);
    arm.setAttribute("d", poly(fillet(h, h.map(() => 1.5))));
    [1, -1].forEach((e, i) => {
      const cx = e * L * c, cz = H + e * L * s;
      backs[i].setAttribute("d", poly(ring(cx, cz, RH - TB / 2, -HW)));
      fronts[i].setAttribute("d", poly(ring(cx, cz, RH, HW)) + poly(ring(cx, cz, RH - TB, HW).reverse()));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  const h0 = P(0, 0, H), ex = P(1, 0, H), ez = P(0, 0, H + 1);
  const ax = ex[0] - h0[0], ay = ex[1] - h0[1], bx = ez[0] - h0[0], by = ez[1] - h0[1], det = ax * by - ay * bx;

  function retarget() {
    if (over && Math.hypot(over[0], over[1]) > 6) ph.t += wrap(Math.atan2(over[1], over[0]) - ph.t);
    else if (!over) ph.t += wrap(A0 - ph.t);
    fronts[0].classList.toggle("hi", !!over);
    hub.setAttribute("class", over ? "dot off" : "dot");
    const deg = Math.round((ph.t * 180) / Math.PI);
    read.textContent = over ? (((deg % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - h0[0], dy = p[1] - h0[1], u = (dx * by - dy * bx) / det, v = (ax * dy - ay * dx) / det;
      over = Math.hypot(u, v) > E + 26 ? null : [u, v];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { ph.k = 100 * v; ph.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wheelofdeath",
  means: "A wheel of death: the long arm swings round its axle to put the lead hoop where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[124, 76], [200, 36], [289, 252], null],
  mount,
});
