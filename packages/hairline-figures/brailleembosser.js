/**
 * Braille embosser: a low desktop embosser with a fanfold stack behind it
 * feeding up into the tractors on its top, an output slot on its front and a
 * tray before it. The embossed sheet, sprocket holes down both margins,
 * slides out over the tray toward the pointer on a spring, carrying rows of
 * braille cells, raised dots in six-dot cells. At rest a short sheet shows
 * its first row with one cell bright; reaching out, the leading row lights.
 * The slider is how far the sheet can reach.
 *
 * The pattern: one continuous value (a spring) read on the tray's fixed plane.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 40, H = 18, PZ = 3.4, LMIN = 13, LMAX = 54, TY = Y1 + LMAX + 4;
const PX0 = 9, PX1 = 55, ROWS = 5, CELLS = 6, FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, -26, 0], [X1, TY, 0], [X1, -26, 0], [0, TY, 0], [0, 0, H + 3], [X1, 0, H + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the fanfold stack behind, its folds, and the sheet rising from it into the top
  const [sr, si] = rings(PX0, -26, PX1, -6, 1.2, 0.6);
  put(solid(g), prism(P, front, sr, si, 0, 7));
  mk("path", { class: "nf lo", d: [2.4, 4.8].map((z) => seg(P(PX1, -26, z), P(PX1, -6, z)) + seg(P(PX0, -6, z), P(PX1, -6, z))).join("") }, g);
  mk("path", { d: poly([P(PX0, -8, 7), P(PX1, -8, 7), P(PX1, 2, H), P(PX0, 2, H)]) }, g);

  // the body, the sheet on its top between the two tractors, the keys and the output slot
  const [br, bi] = rings(0, 0, X1, Y1, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(PX0, 1, PX1, 28, 0.6, 2), H)) }, g);
  for (const x of [5, X1 - 11]) {
    const [r, i] = rings(x, 2, x + 6, 29, 2, 0.8);
    put(solid(g), prism(P, front, r, i, H, H + 2.6));
    mk("path", { class: "nf lo", d: [8, 14, 20].map((y) => seg(P(x + 3, y, H + 2.6), P(x + 3, y + 3, H + 2.6))).join("") }, g);
  }
  [0, 1, 2].forEach((k) => place(flatDot(g, C, 1.2, "dot off"), P(14 + k * 5, 34, H)));
  const slot = fillet([[PX0 - 1, PZ], [PX1 + 1, PZ], [PX1 + 1, PZ + 3], [PX0 - 1, PZ + 3]], [1, 1, 1, 1], 3).map(([x, z]) => P(x, Y1, z));
  mk("path", { class: "nf lo", d: poly(slot) }, g);

  // the tray, then the embossed sheet on it with its holes and cells
  const [tr, ti] = rings(4, Y1 - 2, X1 - 4, TY, 3, 1);
  put(solid(g), prism(P, front, tr, ti, 0, PZ - 0.4));
  const sheet = mk("path", { class: "sil" }, g), holes = mk("path", { class: "nf lo" }, g), dg = mk("g", {}, g);
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < CELLS; c++) {
    const mask = ((r * 7 + c * 13 + 5) * 37) % 63 + 1, dots = [];
    for (let j = 0; j < 6; j++) if (mask & (1 << j)) dots.push({ dx: j >= 3 ? 2.4 : 0, dy: (j % 3) * 2.4, j, el: flatDot(dg, C, 0.75, "dot off") });
    cells.push({ r, c, dots, on: true });
  }
  const sp = spring(LMIN, { eps: 0.02 });
  let last = NaN, count = 0, act = -2;
  function draw(L) {
    L = Math.round(L * 100) / 100;
    if (L === last) return;
    last = L;
    const yf = Y1 + L;
    sheet.setAttribute("d", poly(fillet([[PX0, Y1], [PX1, Y1], [PX1, yf], [PX0, yf]], [0, 0, 1.2, 1.2], 3).map(([x, y]) => P(x, y, PZ))));
    let d = "";
    for (let y = yf - 2.5; y > Y1 + 1; y -= 4) for (const x of [PX0 + 2.2, PX1 - 2.2]) d += poly(ringAt(P, rrect(x - 0.8, y - 0.8, x + 0.8, y + 0.8, 0.8, 2), PZ));
    holes.setAttribute("d", d);
    count = 0;
    for (const cl of cells) {
      const y0 = yf - 9.8 - cl.r * 10, x0 = 15 + cl.c * 6.6, vis = y0 > Y1 + 1;
      if (vis) count++;
      for (const t of cl.dots) {
        if (vis) { place(t.el, P(x0 + t.dx, y0 + t.dy, PZ)); if (!t.el.parentNode) dg.appendChild(t.el); }
        else if (t.el.parentNode) t.el.remove();
      }
    }
    read.textContent = act < 0 ? "rest" : "cells " + String(count).padStart(2, "0");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the sheet's plane; its distance out from the slot is the sheet's length
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ);
    if (x < -6 || x > X1 + 6 || y < Y1 - 14 || y > TY + 8) return -1;
    return y - Y1 + 2;
  }

  function setActive(a) {
    act = a;
    sp.t = a < 0 ? LMIN : clamp(a, LMIN, LMIN + (LMAX - LMIN) * (0.35 + 0.65 * reach));
    for (const cl of cells) for (const t of cl.dots)
      t.el.setAttribute("class", a < 0 ? (cl.r === 0 && cl.c === FAV ? "dot" : "dot off") : cl.r === 0 ? "dot" : cl.r === 1 ? "dot m" : "dot off");
    last = NaN;
    draw(sp.x);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; setActive(act); }, destroy: bag.dispose };
}

hairline({
  name: "brailleembosser",
  means: "A braille embosser: the embossed sheet, rows of raised six-dot cells, feeds out over the tray toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 0.5, 1],
  tour: [[183, 180], [138, 203], [124, 241], null],
  mount,
});
