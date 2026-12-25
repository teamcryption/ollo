/**
 * Sterilisation room: an open-top cutaway, two back walls on one slab, a
 * pass-through hatch in the left wall, a large autoclave with a round door,
 * a control strip and a locking wheel, and a wire rack of instrument trays.
 * The pointer's distance into the room swings the autoclave door open about
 * its hinge, showing the chamber and its tray rail. At rest the door stands
 * ajar, bright. The slider is the widest swing.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AX0 = 30, AX1 = 84, AY = 46, CX = 57, CZ = 24, R = 19, HX = CX - R, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, -4], [112, 0, -4], [0, 84, -4], [112, 84, -4], [0, 0, 58], [112, 0, 58], [0, 84, 58]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const circle = (cx, y, cz, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });

  box(g, 0, 0, 112, 84, -4, 0, 4, 1.6); // the slab
  box(g, 0, 0, 112, 5, 0, 58, 2, 1);
  const wb = box(g, 0, 5, 5, 84, 0, 58, 2, 1);
  // the pass-through hatch in the left wall
  const hatch = (y0, y1, z0, z1) => poly([P(5, y0, z0), P(5, y1, z0), P(5, y1, z1), P(5, y0, z1)]);
  mk("path", { class: "nf lo", d: hatch(42, 66, 24, 44) + hatch(45, 63, 27, 41) }, wb.g);

  // the autoclave: body, control strip, chamber mouth
  const ac = box(g, AX0, 5, AX1, AY, 0, 50, 4, 1.4);
  const strip = poly([P(AX0 + 4, AY, 44), P(AX1 - 4, AY, 44), P(AX1 - 4, AY, 47), P(AX0 + 4, AY, 47)]);
  mk("path", { class: "nf lo", d: strip }, ac.g);
  for (let i = 0; i < 3; i++) { const [sx, sy] = P(AX1 - 8 - i * 4, AY, 45.5); mk("circle", { class: "dot off", cx: sx, cy: sy, r: 1 }, ac.g); }
  mk("path", { d: poly(circle(CX, AY, CZ, R - 1)) }, ac.g);
  mk("path", { class: "nf lo", d: poly(circle(CX + 3, AY - 10, CZ + 2, R - 4)) + seg(P(CX - 10, AY, CZ - 6), P(CX - 7, AY - 10, CZ - 4)) + seg(P(CX + 10, AY, CZ - 6), P(CX + 13, AY - 10, CZ - 4)) }, ac.g);

  // the tray rack: posts, shelves and trays
  const trays = [];
  const rack = (x0, y0, x1, y1) => {
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1]]) box(g, x - 1, y - 1, x + 1, y + 1, 0, 50, 0.8, 0.3);
    for (const z of [10, 24, 38]) { box(g, x0, y0, x1, y1, z, z + 1.5, 1.5, 0.6); trays.push({ s: solid(g), z, x0, y0, x1, y1 }); }
    box(g, x1 - 1, y1 - 1, x1 + 1, y1 + 1, 0, 50, 0.8, 0.3);
  };
  rack(88, 8, 108, 30);

  // the door: a thick round leaf on its hinge, with a locking wheel
  const door = solid(g), wheel = mk("path", { class: "nf lo" }, g);
  door.sil.classList.add("hi");
  const A = spring(REST);
  let last = NaN, on = false;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), W = (u, z, d = 0) => P(HX + u * c - d * s, AY + 0.5 + u * s + d * c, z);
    const ring = (d, r = R) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return W(R + r * Math.cos(t), CZ + r * Math.sin(t), d); });
    door.sil.setAttribute("d", poly(hull(ring(0).concat(ring(3)))));
    door.cr.setAttribute("d", poly(ring(3, R - 2)));
    let w = poly(ring(3.2, 5));
    for (let k = 0; k < 3; k++) { const t = (k / 3) * Math.PI * 2; w += seg(W(R, CZ, 3.2), W(R + 5 * Math.cos(t), CZ + 5 * Math.sin(t), 3.2)); }
    wheel.setAttribute("d", w);
    trays.forEach((t, i) => { const dy = 16 * clamp(a / 100 * 1.4 - i * 0.2, 0, 1), [r, n] = rings(t.x0 + 3, t.y0 + 3 + dy, t.x1 - 3, t.y1 - 3 + dy, 1.5, 0.8); put(t.s, prism(P, front, r, n, t.z + 1.5, t.z + 5)); });
    if (on) read.textContent = Math.round(a) + "°";
  }

  const B = register(stage, (dt) => { const m = stepS(A, dt); draw(A.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > 116 || y < -4 || y > 88) return leave();
    on = true;
    A.t = clamp((y - 20) / 60, 0, 1) * maxA;
    B.wake();
  }
  function leave() { on = false; A.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; A.t = Math.min(A.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "sterilisation",
  means: "A sterilisation room cutaway: the pointer's distance into the room swings the autoclave's round door open on its hinge.",
  rules: [1, 3, 5, 8],
  range: [45, 100, 110],
  tour: [[228, 202], [181, 225], [152, 240], null],
  mount,
});
