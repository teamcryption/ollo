/**
 * Watch battery: a wristwatch lying open on a bench pad, straps out flat,
 * the caseback set down beside it, the movement showing with its coin cell
 * in a recess, and a pair of tweezers gripping the cell. The pointer's
 * distance from the watch sets how far the tweezers lift the cell out, on a
 * spring with a falloff to a floor. At rest the cell peeks out and the
 * tweezers are bright. The slider is the highest lift.
 *
 * The pattern: a continuous falloff from one centre; the hit is on a fixed
 * plane through the case top.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 38, WY = 32, WR = 16, CT = 11, CX = WX + 4, CY = WY + 2, CR = 6.5, LX = 82, LY = 30, REST = 5;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [104, 64, 0], [104, 0, 0], [0, 64, 0], [CX + 20, CY - 8, CT + 40 + 34]], 200, 172);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (x, y, r, z0, z1, b = 1.2) => { const s = solid(g); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };

  box(0, 0, 104, 64, 0, 3, 8, 2);
  box(WX - 8, 2, WX + 8, WY - 12, 3, 5, 3, 1);           // far strap
  box(WX + WR - 1, WY - 3, WX + WR + 3.5, WY + 3, 4, 9, 1.5, 0.6); // crown
  const cs = cyl(WX, WY, WR, 3, CT, 1.4);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(WX, WY, WR - 3.5, 40), CT)) + poly(ringAt(P, disc(WX - 6, WY - 5, 4, 20), CT)) + poly(ringAt(P, disc(WX - 3, WY + 7, 2.5, 16), CT)) + poly(ringAt(P, disc(CX, CY, CR + 1, 24), CT)) }, cs.g);
  box(WX - 8, WY + 14.6, WX + 8, 62, 3, 5, 3, 1);        // near strap
  const lid = cyl(LX, LY, 14, 3, 5.5, 1.6);             // the caseback, set down
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(LX, LY, 9, 32), 5.5)) }, lid.g);
  const cell = solid(g), armA = mk("path", { class: "sil" }, g), armB = mk("path", { class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    const z0 = CT - 1.5 + l, z1 = z0 + 2.5;
    put(cell, prism(P, front, disc(CX, CY, CR), disc(CX, CY, CR - 1), z0, z1));
    const zm = z0 + 1.2, jx = CX + 14, jy = CY - 10, jz = zm + 34;
    const arm = (sy) => poly(hull([[CX + sy * (CR + 0.2), CY, zm], [CX + sy * (CR + 1.4), CY, zm], [jx + sy * 1.2, jy, jz], [jx + sy * 3.2, jy, jz]].map((p) => P(...p))));
    armA.setAttribute("d", arm(-1));
    armB.setAttribute("d", arm(1));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let mode = "";
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    const on = m === "cell";
    cell.sil.classList.toggle("hi", on);
    armA.classList.toggle("hi", !on);
    armB.classList.toggle("hi", !on);
    read.textContent = on ? "3.0 V" : m === "lid" ? "lid" : "rest";
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CT);
    const d = Math.hypot(x - CX, y - CY);
    if (x < -4 || x > 108 || y < -4 || y > 68) return leave();
    const f = d < 8 ? 1 : Math.max(0.09, Math.exp(-((d - 8) ** 2) / 300));
    sp.t = clamp(top * f, REST, top);
    setMode(d < WR + 4 ? "cell" : Math.hypot(x - LX, y - LY) < 15 ? "lid" : "rest");
    B.wake();
  }
  function leave() { sp.t = REST; setMode("rest"); B.wake(); }
  leave();
  draw(REST);
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "watchbattery",
  means: "A watch open on a bench pad: tweezers lift the coin cell out of the case, higher the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [14, 26, 34],
  tour: [[183, 190], [245, 222], [150, 200], null],
  mount,
});
