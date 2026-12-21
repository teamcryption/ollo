/**
 * Banking kiosk: a freestanding kiosk, a plinth, a tall rounded column with
 * a card slot and a card half in it, a ledge on top and a screen hinged at
 * its front edge. The pointer's place across the figure tilts the screen,
 * from lying back to standing up, on a spring. At rest the screen leans back
 * at a reading angle, bright. The slider is how far it can stand.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's screen x, which the geometry never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 54, HY = 9, SW = 15, SH = 26, LO = 22, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-24, -22, 0], [24, 22, 0], [-24, 22, 0], [24, -22, 0], [0, HY - SH, HZ + SH], [-SW, HY, HZ + SH], [SW, HY, HZ + SH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // plinth, column, ledge
  box(-24, -22, 24, 22, 8, 1.8, 0, 4);
  const col = box(-11, -9, 11, 9, 5, 1.2, 4, HZ - 5);
  // the card slot on the column's front, with a card half in, and a small keypad
  const slot = [P(-6, 9, 36), P(6, 9, 36)];
  const card = [P(-4.5, 9, 36), P(-4.5, 9, 42), P(4.5, 9, 42), P(4.5, 9, 36)];
  mk("path", { class: "nf lo", d: seg(...slot) + seg(P(-6, 9, 34.6), P(6, 9, 34.6)) }, col.g);
  mk("path", { class: "", d: poly(card) }, col.g);
  const keys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = -4 + c * 4, z = 28 - r * 3.4;
    keys.push(poly([P(x - 1.2, 9, z - 1), P(x + 1.2, 9, z - 1), P(x + 1.2, 9, z + 1), P(x - 1.2, 9, z + 1)]));
  }
  mk("path", { class: "nf lo", d: keys.join("") }, col.g);
  mk("path", { class: "nf lo", d: seg(P(-6, 9, 12), P(6, 9, 12)) + seg(P(-6, 9, 10), P(6, 9, 10)) }, col.g);
  box(-17, -13, 17, 13, 5, 1.4, HZ - 5, HZ);

  // the screen: a slab hinged on the ledge's front edge
  const scr = mk("g", {}, g), ssil = mk("path", { class: "sil hi" }, scr), sface = mk("path", { class: "nf lo" }, scr);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const a = rad(lerp(LO, top, t)), c = Math.cos(a), s = Math.sin(a), d = 2.2;
    // u runs up the screen, from the hinge back; n is its face normal
    const pt = (x, u, n) => P(x, HY - u * c + n * s, HZ + u * s + n * c);
    const pts = [];
    for (const x of [-SW, SW]) for (const u of [0, SH]) for (const n of [0, d]) pts.push(pt(x, u, n));
    ssil.setAttribute("d", poly(hull(pts)));
    const b = 2.2;
    sface.setAttribute("d", poly([pt(-SW + b, b + 1.4, d), pt(SW - b, b + 1.4, d), pt(SW - b, SH - b, d), pt(-SW + b, SH - b, d)]));
  }

  const sp = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx]) {
    const t = clamp((sx - 95) / 105, 0, 1);
    sp.t = t;
    read.textContent = Math.round(lerp(LO, top, t)) + "°";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; last = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "bankingapp",
  means: "A freestanding banking kiosk with a card slot: its screen tilts up from lying back as the pointer moves across.",
  rules: [3, 5, 8],
  range: [50, 85, 90],
  tour: [[120, 150], [170, 120], [210, 95], null],
  mount,
});
