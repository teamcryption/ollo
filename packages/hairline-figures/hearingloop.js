/**
 * Hearing loop: a service counter with a glass screen and a loop amplifier on
 * its top, the loop's rings spread over the floor in front of it, and a
 * visitor standing in them. The rings pulse out toward the pointer, each on
 * its own spring, the outermost reaching it, bright. At rest the rings lie
 * uneven and the middle one is bright. The slider is the loop's reach.
 *
 * The pattern: a continuous field (one radius per ring on a spring); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 70, CY = 22, NR = 4, REST = [13, 25, 39, 52], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[16, -2, 0], [124, -2, 0], [16, -2, 64], [124, 4, 64], [CX - 82, CY, 0], [CX + 82, CY, 0], [CX, CY + 82, 0], [96, 52, 42]], 200, 160);
  const P = proj(C), front = facing(C);
  const rg = mk("g", {}, svg), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the loop's rings on the floor, in front of the counter
  const loops = REST.map((r) => ({ sp: spring(r), el: mk("path", { class: "nf" }, rg), drawn: NaN }));

  // the counter: body, an overhanging top, a glass screen, the amplifier
  const body = block(20, 0, 120, 18, 2.5, 1, 0, 36);
  mk("path", { class: "nf lo", d: seg(P(24, 18, 6), P(116, 18, 6)) }, body.g);
  block(16, -2, 124, 22, 2, 1, 36, 39);
  mk("path", { class: "nf", d: open([P(32, 4, 39), P(32, 4, 62), P(108, 4, 62), P(108, 4, 39)]) }, g);
  mk("path", { class: "nf lo", d: seg(P(36, 4, 58), P(104, 4, 58)) }, g);
  const amp = block(94, 8, 106, 16, 1.5, 0.6, 39, 43);
  mk("path", { class: "nf lo", d: seg(P(97, 16, 41), P(103, 16, 41)) }, amp.g);

  // the visitor: a body and a head
  for (const dx of [-3, 3]) block(96 + dx - 1.8, 50.2, 96 + dx + 1.8, 53.8, 1.6, 0.5, 0, 15);
  block(89, 49, 103, 55, 2.8, 1, 14, 31);
  put(solid(g), prism(P, front, at(circ(3.6, 24), 96, 52), at(circ(2.6, 24), 96, 52), 32.5, 41));

  function draw(L) {
    const r = Math.max(L.sp.x, 4);
    if (r === L.drawn) return;
    L.drawn = r;
    const pts = [];
    for (let k = 0; k <= 36; k++) { const t = (Math.PI * k) / 36; pts.push(P(CX + Math.cos(t) * r * 1.2, CY + Math.sin(t) * r, 0)); }
    L.el.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => { let m = false; for (const L of loops) { if (stepS(L.sp, dt)) m = true; draw(L); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let d = 0;
    if (over) {
      d = clamp(Math.hypot((over[0] - CX) / 1.2, over[1] - CY), 16, reach);
      loops.forEach((L, i) => { L.sp.t = d * (0.3 + 0.7 * (i / (NR - 1))) ; });
    } else loops.forEach((L, i) => { L.sp.t = REST[i]; });
    loops.forEach((L, i) => L.el.classList.toggle("hi", over ? i === NR - 1 : i === FAV));
    read.textContent = over ? (d / 25).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = y > CY - 4 && y < CY + 90 && Math.abs(x - CX) < 100 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hearingloop",
  means: "A service counter with a hearing loop: its rings pulse out over the floor toward the pointer and the visitor.",
  rules: [1, 3, 5, 8],
  range: [40, 62, 80],
  tour: [[149, 237], [210, 250], [270, 255], null],
  mount,
});
