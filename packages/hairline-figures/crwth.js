/**
 * Crwth: the old Welsh bowed lyre, a flat oblong body whose upper end is an
 * open frame, two hand holes either side of a fingerboard, with two round
 * sound holes, a flat bridge, a tailpiece and six strings, two of them drones
 * off the board. A bow lies across the strings. The pointer says where to
 * draw it: the bow sweeps along its length toward the pointer on a spring,
 * and the string under its stroke is bright. At rest the bow is parked to
 * one side, one string bright. The slider is how far the bow can travel.
 *
 * The pattern: a continuous position (spotlights' spring, on one number); the
 * pointer is read on the strings' plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, rrect, ringAt, circ, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-11, -8, -4.5, -1.5, 1.5, 4.5], HZ = [392, 196, 262, 523, 294, 587], FAV = 3, REST = -10, BL = 40;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-34, -58, 0], [34, 58, 0], [34, -58, 0], [-34, 58, 0], [-68, 4, 20], [68, 12, 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-34, -58, 34, 58, 12, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 9));
  for (const [x0, x1] of [[-27, -8], [8, 27]]) {
    mk("path", { class: "nf", d: poly(ringAt(P, rrect(x0, -49, x1, -19, 5, 6), 9)) }, g);
    mk("path", { class: "nf lo", d: open(ringAt(P, rrect(x0, -49, x1, -19, 5, 6), 9).slice(13, 25)) }, g);
  }
  for (const x of [-16, 16]) mk("path", { class: "nf lo", d: poly(circ(4.5, 24).map((q) => P(x + q.u, 15 + q.v, 9))) }, g);
  const part = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  part(-6.5, -52, 6.5, -5, 1.6, 0.6, 9, 11.5);
  part(-8, 42, 8, 50, 2.5, 0.8, 9, 11);
  part(-13.5, 24, 13.5, 27, 0.8, 0.4, 9, 13);
  const strings = XS.map((x) => {
    const peg = P(x, -54, 9.2);
    mk("circle", { class: "dot off", r: 1.3, cx: peg[0], cy: peg[1] }, g);
    return mk("path", { class: "nf lo", d: open([P(x, -54, 10.5), P(x, 25.5, 13.2), P(x, 46, 11)]) }, g);
  });

  // the bow, above everything: hair, stick, the head at its tip and the frog at its heel
  const hair = mk("path", { class: "nf lo" }, g), stick = mk("path", { class: "nf sil" }, g), frog = solid(g);
  const bx = spring(REST);
  let last = "", over = null;
  function draw() {
    const key = bx.x.toFixed(2);
    if (key === last) return;
    last = key;
    const at = (t, z) => P(bx.x - BL + 2 * BL * t, 4 + 8 * t, z);
    hair.setAttribute("d", open([at(0.04, 15), at(1, 15)]));
    const sk = Array.from({ length: 17 }, (_, i) => at(i / 16, 20 - 3 * Math.sin((Math.PI * i) / 16)));
    stick.setAttribute("d", open(sk.concat([at(0.99, 15)])));
    const [fr, fi] = rings(bx.x - BL - 3, 2.5, bx.x - BL + 5, 6.5, 1, 0.4);
    put(frog, prism(P, front, fr, fi, 14.5, 19.5));
  }
  const B = register(stage, (dt) => { const a = stepS(bx, dt); draw(); return a; });
  bag.add(B.unregister);

  function retarget() {
    bx.t = over === null ? REST : clamp(over, -24, 24) * reach;
    const s = over === null ? FAV : clamp(Math.round(((bx.t + 24) / 48) * 5), 0, 5);
    strings.forEach((el, k) => el.setAttribute("class", k === s ? "nf hi" : "nf lo"));
    read.textContent = over === null ? "rest" : HZ[s] + " Hz";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 10); over = Math.abs(x) < 60 && Math.abs(y) < 70 ? x : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(); draw();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "crwth",
  means: "A crwth, the Welsh bowed lyre: its bow sweeps across the six strings toward the pointer, and the string under the stroke lights.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[140, 130], [290, 200], [220, 177], null],
  mount,
});
