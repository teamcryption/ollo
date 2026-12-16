/**
 * Coolship: a wide, shallow brewer's tray on short legs, the hot wort open to
 * the air and steaming. The pointer lays cool air over the tray: the steam
 * under it sinks, falling off with distance, and the read-out gives the wort's
 * temperature there. At rest the steam rises unevenly, tallest left of centre.
 * The slider is how deep the cooling goes.
 *
 * The pattern: a field answering with a falloff (terrain), picked on the wort's
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -80, X1 = 80, Y0 = -40, Y1 = 40, ZL = 10, ZT = 19, ZW = 16, NX = 7, NY = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 1.48);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [-30, -12, ZW + 40], [X1, Y1, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // legs, far to near, then the tray over them
  for (const [x, y] of [[X0 + 10, Y0 + 8], [X1 - 10, Y0 + 8], [X0 + 10, Y1 - 8], [X1 - 10, Y1 - 8]]) {
    const [lr, li] = rings(x - 3, y - 3, x + 3, y + 3, 1.5, 0.6);
    put(solid(g), prism(P, front, lr, li, 0, ZL));
  }
  const [tr, ti] = rings(X0, Y0, X1, Y1, 7, 2.2);
  put(solid(g), prism(P, front, tr, ti, ZL, ZT));
  mk("path", { d: poly(ringAt(P, rrect(X0 + 5, Y0 + 5, X1 - 5, Y1 - 5, 4, 4), ZW)), class: "nf lo" }, g);

  const gauss = (x, y, cx, cy, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  const wisps = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const x = lerpX(i), y = -24 + j * 24, h0 = 9 + 26 * gauss(x, y, -30, -10, 32) + 13 * gauss(x, y, 46, 18, 24);
    wisps.push({ i, j, x, y, h0, h: spring(h0), el: null, last: NaN });
  }
  function lerpX(i) { return X0 + 16 + (i * (X1 - X0 - 32)) / (NX - 1); }
  wisps.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const w of wisps) w.el = mk("path", { class: "nf lo" }, g);
  const tallest = wisps.reduce((a, b) => (b.h0 > a.h0 ? b : a));
  let over = null, near = null;

  function shape(w) {
    const pts = [];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      pts.push(P(w.x + 2.6 * Math.sin(t * Math.PI * 1.6 + w.i), w.y, ZW + 0.5 + w.h.x * t));
    }
    return open(pts);
  }
  function draw() {
    for (const w of wisps) {
      if (Math.abs(w.h.x - w.last) < 0.02) continue;
      w.last = w.h.x;
      w.el.setAttribute("d", shape(w));
    }
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const w of wisps) moving = stepS(w.h, dt) || moving;
    draw();
    return moving;
  });
  bag.add(B.unregister);

  function retarget() {
    near = null;
    let bd = Infinity;
    for (const w of wisps) {
      let f = 0;
      if (over) {
        const d = Math.hypot(w.x - over[0], w.y - over[1]);
        f = d < 40 ? 1 - 0.69 * (d / 40) : Math.max(0.09, 0.31 * Math.exp(-(d - 40) / 30));
        if (d < bd) { bd = d; near = w; }
      }
      w.h.t = clamp(w.h0 * (1 - 0.9 * depth * f), 2, 40);
    }
    const mark = over ? near : tallest;
    for (const w of wisps) w.el.setAttribute("class", w === mark ? "nf hi" : "nf lo");
    read.textContent = over ? Math.round(18 + 1.9 * near.h.t) + "°C" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZW);
      over = x > X0 - 6 && x < X1 + 6 && y > Y0 - 6 && y < Y1 + 6 ? [clamp(x, X0, X1), clamp(y, Y0, Y1)] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { depth = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "coolship",
  means: "A shallow coolship of steaming wort: the steam sinks where the pointer cools it, and the read-out gives the temperature.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1],
  tour: [[172, 140], [221, 182], [246, 206], null],
  mount,
});
