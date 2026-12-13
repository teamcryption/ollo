/**
 * Rola bola: a balance board, a long rounded deck with two grip pads on top
 * and a stopper block under each end, lying across a fat roller on its side.
 * The pointer, moved along the board, is where the rider leans: the deck
 * tips toward it on the roller, the roller rolls under it and its end mark
 * turns. At rest the board sits a little tipped and the roller is bright.
 * The slider is the steepest tilt.
 *
 * The pattern: a continuous lean (a spring on one angle); the hit is the
 * pointer's screen x against the roller's fixed axis.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, rad, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HL2 = 42, HW = 13, T = 2.6, R = 7.5, RY = 15, REST = -4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-HL2 - 2, -HW, 0], [HL2 + 2, HW, 0], [-HL2 - 2, HW, 0], [HL2 + 2, -HW, 0], [-HL2, 0, 26], [HL2, 0, 26], [0, -RY, 2 * R + T]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const stopA = solid(g), roller = solid(g), stopB = solid(g), board = solid(g);
  const mark = mk("path", { class: "nf lo" }, roller.g), pads = mk("path", { class: "nf lo" }, board.g);
  const DECK = rrect(-HL2, -HW, HL2, HW, 6, 12), DECKI = rrect(-HL2 + 1.2, -HW + 1.2, HL2 - 1.2, HW - 1.2, 4.8, 12);
  const PADS = [rrect(-34, -9, -18, 9, 3, 4), rrect(18, -9, 34, 9, 3, 4)];
  const STOP = (s) => rrect(s * HL2 - 5.5 * (s > 0 ? 1 : -1) - 2.5, -10, s * HL2 - 5.5 * (s > 0 ? 1 : -1) + 2.5, 10, 1.2, 4);

  const sp = spring(rad(REST));
  let drawn = NaN;
  function draw(a) {
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const xr = R * a * 1.2, ca = Math.cos(a), sa = Math.sin(a);
    const cx = xr + R * sa, cz = R + R * ca, uc = R * a * 0.8;
    const W3 = (u, v, w) => P(cx + (u - uc) * ca + w * sa, v, cz - (u - uc) * sa + w * ca);
    const slab = (el, ring, inner, w0, w1) => {
      const pts = ring.map((q) => W3(q.u, q.v, w0)).concat(ring.map((q) => W3(q.u, q.v, w1)));
      put(el, { sil: poly(hull(pts)), crease: inner ? open(run(inner, front).map((q) => W3(q.u, q.v, w1))) : "" });
    };
    slab(stopA, STOP(-1), null, -3.2, 0);
    slab(stopB, STOP(1), null, -3.2, 0);
    slab(board, DECK, DECKI, 0, T);
    pads.setAttribute("d", PADS.map((r) => poly(r.map((q) => W3(q.u, q.v, T)))).join(""));
    // the roller: a cylinder on its side along y, its near end toward us
    const end = (y, r) => { const o = []; for (let i = 0; i < 32; i++) { const t = (i / 32) * Math.PI * 2; o.push(P(xr + r * Math.cos(t), y, R + r * Math.sin(t))); } return o; };
    put(roller, { sil: poly(hull(end(-RY, R).concat(end(RY, R)))), crease: poly(end(RY, R - 1.4)) });
    const roll = -xr / R + 0.6;
    mark.setAttribute("d", poly(end(RY, 1.6)) + seg(P(xr + 1.6 * Math.cos(roll), RY, R + 1.6 * Math.sin(roll)), P(xr + (R - 1.4) * Math.cos(roll), RY, R + (R - 1.4) * Math.sin(roll))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const c0 = P(0, 0, 2 * R)[0], hw = P(HL2, 0, 2 * R)[0] - c0, yT = P(-HL2, -HW, 30)[1] - 10, yB = P(HL2, HW, 0)[1] + 12;
  function setOver(p) {
    const on = !!p && p[1] > yT && p[1] < yB && Math.abs(p[0] - c0) < hw * 1.25;
    const deg = on ? clamp((p[0] - c0) / hw, -1, 1) * most : REST;
    sp.t = rad(deg);
    board.sil.classList.toggle("hi", on);
    roller.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  setOver(null);
  bag.add(pointer(stage, { move: (p) => setOver(p), leave: () => setOver(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "rolabola",
  means: "A rola bola balance board: lean the pointer along it and the deck tips that way on its roller, which rolls beneath it.",
  rules: [1, 3, 5, 8],
  range: [6, 10, 13],
  tour: [[130, 140], [200, 166], [254, 178], null],
  mount,
});
