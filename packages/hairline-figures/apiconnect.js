/**
 * API connection: two app blocks on one base, each with a window drawn on its
 * side, the far one carrying a round socket, the near one a plug with two
 * pins. The nearer the pointer comes to the gap, the closer the blocks slide,
 * until the pins go home and the plug is docked. At rest they stand a little
 * apart, the plug bright. The slider is the reach.
 *
 * The pattern: one continuous number (a spring on the gap); the hit is on a
 * level plane through the plug, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const BW = 40, BD = 48, BH = 47, CY = 27, CZ = 24, MID = 92, RS = 17, RP = 13, PL = 18, PIN = 13, NK = 13;
const GMAX = 42, GREST = 22, SOCK = 5;
const ring = (r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value, over = null;
  const C = Cam(45, 0.5, 2.05), E0 = MID - 84, E1 = MID + 88;
  fit(C, [[E0, -6, -6], [E1, BD + 6, -6], [E1, -6, -6], [E0, BD + 6, -6], [14, 0, BH], [E1 - 8, 0, BH]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  // a round bar lying along x: its hull, and the rim of the end that faces the viewer
  const bar = (el, x0, x1, r, cy, rim) => {
    const at = (x, q) => ring(q).map(([a, b]) => P(x, cy + a, CZ + b));
    put(el, { sil: poly(hull(at(x0, r).concat(at(x1, r)))), crease: poly(at(x1, rim)) });
  };
  block(E0, -6, E1, BD + 6, 8, 2, -6, 0);
  // the two rails the blocks slide on
  for (const y of [12, BD - 12]) mk("path", { class: "nf lo", d: seg(P(E0 + 6, y - 1.5, 0), P(E1 - 6, y - 1.5, 0)) + seg(P(E0 + 6, y + 1.5, 0), P(E1 - 6, y + 1.5, 0)) }, g);

  const app = () => ({ el: solid(g), win: mk("path", { class: "nf lo" }, g), ins: mk("path", { class: "nf" }, g), dots: [0, 1, 2].map(() => mk("circle", { r: 1.5, class: "dot m" }, g)) });
  const A = app(), sock = solid(g), holes = mk("path", {}, g);
  const pins = [solid(g), solid(g)], plug = solid(g), neck = solid(g), Z = app();

  let drawn = NaN;
  function draw(gap) {
    if (gap === drawn) return;
    drawn = gap;
    const a1 = MID - 16 - gap / 2, p0 = a1 + SOCK + gap, p1 = p0 + PL, b0 = p1 + NK;
    for (const [x, a] of [[a1 - BW, A], [b0, Z]]) {
      block(x, 0, x + BW, BD, 6, 2, 0, BH, a.el);
      const box = (u0, v0, u1, v1, r) => poly(rrect(u0, v0, u1, v1, r, 4).map((q) => P(x + q.u, BD, q.v)));
      a.win.setAttribute("d", box(6, 7, BW - 6, BH - 6, 3) + seg(P(x + 6, BD, BH - 14), P(x + BW - 6, BD, BH - 14)));
      a.dots.forEach((d, i) => place(d, P(x + 10.5 + i * 4.5, BD, BH - 10)));
      // one app is a list of rows, the other a grid of tiles
      a.ins.setAttribute("d", a === Z ? box(9, 22, 18.5, 30, 1.5) + box(21.5, 22, 31, 30, 1.5) + box(9, 11, 18.5, 19, 1.5) + box(21.5, 11, 31, 19, 1.5)
        : box(9.5, 26, 30.5, 29.6, 1.5) + box(9.5, 18.8, 25, 22.4, 1.5) + box(9.5, 11.6, 28.5, 15.2, 1.5));
    }
    bar(sock, a1 - 0.5, a1 + SOCK, RS, CY, RS - 3);
    holes.setAttribute("d", [-6, 6].map((o) => poly(ring(3.1, 20).map(([u, v]) => P(a1 + SOCK, CY + o + u, CZ + v)))).join(""));
    // only the part of a pin outside the socket is drawn
    pins.forEach((s, i) => (gap > 0.3 ? bar(s, Math.max(a1 + SOCK, p0 - PIN), p0, 2.5, CY + (i ? 6 : -6), 2.3) : put(s, { sil: "", crease: "" })));
    bar(plug, p0, p1, RP, CY, RP - 2);
    bar(neck, p1, b0 + 1, 6, CY, 5);
  }
  const sp = spring(GREST, { eps: 0.02 });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, GMAX)); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ? clamp(((Math.hypot(over[0] - MID, (over[1] - CY) * 0.6) - 8) / RAD) * GMAX, 0, GMAX) : GREST;
    const far = over && sp.t >= 1 && over[0] < MID;
    plug.sil.classList.toggle("hi", !far);
    sock.sil.classList.toggle("hi", !!far);
    read.textContent = over ? Math.round(12 + sp.t * 4) + " ms" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], CZ); over = x > E0 - 24 && x < E1 + 24 && y > -34 && y < BD + 40 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "apiconnect",
  means: "Two app blocks with a plug and a socket: bring the pointer to the gap and they slide together until they dock.",
  rules: [1, 3, 5, 8],
  range: [45, 65, 90],
  tour: [[110, 120], [200, 165], [290, 215], null],
  mount,
});
