/**
 * Stop cylinder press: a type bed on rails under an impression cylinder held
 * between two side frames, a gripper bar along the cylinder's face. The bed
 * slides along its rails toward the pointer and the cylinder rolls over it
 * without slipping, the gripper turning with it. At rest the bed is drawn
 * back and the gripper is up, bright. The slider is the bed's reach.
 *
 * The pattern: a continuous slide on a spring; the hit is the pointer on the
 * bed's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 11, Y = 22, BT = 13, CZ = BT + 2.5 + R, SMAX = 22, REST = -10, G0 = 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = false;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-54, -29, 0], [54, 29, 0], [54, -29, 0], [-54, 29, 0], [0, -Y, CZ + R], [0, Y, CZ + R]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2.5, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };

  // back to front: far frame, rails, bed and forme, cylinder, gripper, near frame
  box(solid(g), -7, -29, 7, -Y - 1, 0, CZ + 3, 3);
  box(solid(g), -54, -20, 54, 20, 0, 8, 4, 1.2);
  const bed = solid(g), forme = mk("path", { class: "nf lo" }, g);
  const cyl = mk("path", { class: "sil" }, g), end = mk("path", { class: "nf lo" }, g), grip = mk("path", { class: "nf" }, g);
  box(solid(g), -7, Y + 1, 7, 29, 0, CZ + 3, 3);
  // the cylinder's outline never changes; only the gripper turns on it
  const circle = (y) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return P(R * Math.cos(a), y, CZ + R * Math.sin(a)); });
  cyl.setAttribute("d", poly(hull(circle(-Y).concat(circle(Y)))));
  end.setAttribute("d", poly(circle(Y)));

  const s = spring(REST);
  let last = "";
  function draw() {
    const key = s.x.toFixed(2);
    if (key === last) return;
    last = key;
    const x = s.x, a = G0 - x / R;
    box(bed, -30 + x, -18, 30 + x, 18, 8, BT, 2.5, 0.9);
    const [fo] = rings(-20 + x, -13, 20 + x, 13, 1.5, 0.6);
    let f = poly(fo.map((q) => P(q.u, q.v, BT)));
    for (let k = 1; k < 5; k++) f += seg(P(-16 + x, -13 + k * 5.2, BT), P(16 + x, -13 + k * 5.2, BT));
    forme.setAttribute("d", f);
    const c = Math.cos(a), sn = Math.sin(a), shows = 0.61 * c + 0.5 * sn > 0.1;
    grip.setAttribute("d", shows ? seg(P(R * c, -Y + 2, CZ + R * sn), P(R * c, Y - 2, CZ + R * sn)) : "");
    read.textContent = over ? Math.round((x + SMAX) * 0.5) + " sheets" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function slide(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], BT);
      if (Math.abs(x) < 80 && Math.abs(y) < 50) over = true;
      s.t = over ? clamp(x, -SMAX, SMAX) * reach : REST;
    } else s.t = REST;
    grip.classList.toggle("hi", !over);
    bed.sil.classList.toggle("hi", over);
    last = "";
    B.wake();
  }
  slide(null);
  bag.add(pointer(stage, { move: slide, leave: () => slide(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "stopcylinder",
  means: "A stop cylinder press: the type bed slides toward the pointer and the impression cylinder rolls over it, gripper turning.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[233, 173], [180, 140], [255, 227], null],
  mount,
});
