/**
 * Pasta chitarra: a long wooden frame strung lengthwise with fine wires, a
 * sheet of dough laid over them and a rolling pin pressing it through. The
 * pointer is where the pin should be along the frame: it rolls there on a
 * spring; behind it the sheet is gone, cut into strands lying between the
 * wires, and ahead of it the sheet is still whole. At rest the pin is part
 * way along, bright. The slider is how stiffly the pin follows.
 *
 * The pattern: a continuous position (terrain's spring); the hit is on the
 * strings' plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -44, X1 = 44, Y0 = -18, Y1 = 18, H = 10, SY = 14, NW = 11, R = 5, REST = 8;
const WY = Array.from({ length: NW }, (_, i) => -SY + (i * 2 * SY) / (NW - 1));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [-36, -26, H + 2 * R], [36, 26, H + 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the frame: one rounded solid, the end bars as two creases, and the wires over its top
  const [outer, inner] = rings(X0, Y0, X1, Y1, 4, 1.4);
  const frame = solid(g);
  put(frame, prism(P, front, outer, inner, 0, H));
  mk("path", { class: "nf lo", d: seg(P(X0 + 6, Y0 + 2, H), P(X0 + 6, Y1 - 2, H)) + seg(P(X1 - 6, Y0 + 2, H), P(X1 - 6, Y1 - 2, H)) + WY.map((y) => seg(P(X0 + 6, y, H), P(X1 - 6, y, H))).join("") }, frame.g);
  // the dough ahead of the pin (a thin plate), then the pin, then the cut strands behind it
  const sheet = solid(g);
  const pinG = mk("g", {}, g);
  const handles = mk("path", { class: "sil" }, pinG);
  const pin = mk("path", { class: "sil hi" }, pinG);
  const cap = mk("path", { class: "nf lo" }, pinG);
  const strands = mk("path", { class: "nf lo" }, g);

  const px = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function cyl(x, y0, y1, r) {
    const ring = (y) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x + r * Math.cos(t), y, H + R + r * Math.sin(t)); });
    return [ring(y0), ring(y1)];
  }
  function draw() {
    const x = Math.round(px.x * 50) / 50;
    if (x === last) return;
    last = x;
    const xs = x - R * 0.9;
    if (xs > X0 + 8) {
      const [r, i] = rings(X0 + 7, -SY - 1, xs, SY + 1, 2, 0.8);
      put(sheet, prism(P, front, r, i, H, H + 1.6));
    } else put(sheet, { sil: "", crease: "" });
    const gaps = WY.slice(1).map((y, i) => (y + WY[i]) / 2);
    strands.setAttribute("d", x + R < X1 - 8 ? gaps.map((y) => seg(P(x + R * 0.9, y, H - 0.5), P(X1 - 7, y, H - 0.5))).join("") : "");
    const [hb, hf] = cyl(x, -30, 30, 2.2), [b, f] = cyl(x, -21, 21, R);
    handles.setAttribute("d", poly(hull(hb.concat(hf))));
    pin.setAttribute("d", poly(hull(b.concat(f))));
    cap.setAttribute("d", poly(f));
    read.textContent = over ? Math.round((X1 - 6 - x) * 3) + "mm" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(px, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, H);
      over = x > X0 - 8 && x < X1 + 8 && y > Y0 - 14 && y < Y1 + 14;
      px.t = over ? clamp(x, X0 + 12, X1 - 12) : REST;
      last = NaN; B.wake();
    },
    leave: () => { over = false; px.t = REST; last = NaN; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return {
    set: (v) => { px.k = 100 * v; px.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chitarra",
  means: "A pasta chitarra: the rolling pin rolls to where the pointer is, pressing the dough sheet through the wires into strands.",
  rules: [1, 3, 5, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 125], [241, 187], [200, 160], null],
  mount,
});
