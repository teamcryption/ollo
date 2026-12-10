/**
 * Contactor: a coil block with a terminal ledge in front, three fixed contact
 * posts on the ledge, and the armature above the coil carrying three moving
 * fingers out over the posts. The pointer is the coil current: as it nears,
 * the armature pulls in, the gap closes and the fingers come down on the
 * posts. At rest the armature hangs open over a clear gap and the coil's
 * indicator dot is bright. The slider is how quickly it follows (the spring).
 *
 * The pattern: a continuous pull on one number, from the pointer's distance
 * on the ground plane, which never moves; clamped at both ends.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HC = 16, GO = 7, XS = [-9, 0, 9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.3);
  fit(C, [[-16, -12, 0], [16, -12, 0], [-16, 19, 0], [16, 19, 0], [-16, -12, HC + GO + 7], [16, 8, HC + GO + 7]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rb = (x0, y0, x1, y1, r, b) => rings(x0, y0, x1, y1, r, b);
  const [cr, ci] = rb(-16, -12, 16, 8, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, 0, HC));
  const [lr, li] = rb(-16, 8, 16, 19, 2.5, 1);
  put(solid(g), prism(P, front, lr, li, 0, 9));
  // the coil's indicator on the near face: the rest mark
  const c = P(12, 8.2, 6);
  const dot = mk("path", { class: "dot", d: "M" + (c[0] - 1.6) + " " + c[1] + "a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z" }, g);
  const arm = solid(g);
  const posts = XS.map((x) => { const [a, b] = rb(x - 2.2, 11, x + 2.2, 15.5, 1, 0.6); return [a, b]; });
  for (const [a, b] of posts) put(solid(g), prism(P, front, a, b, 9, HC));
  const fingers = XS.map(() => solid(g));
  const [ar, ai] = rb(-14, -10, 14, 6, 2.5, 1.1);
  const fr = XS.map((x) => rb(x - 2.6, 5, x + 2.6, 16.5, 1, 0.6));

  const sp = spring(GO, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, t = 0;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const z = HC + sp.x;
    put(arm, prism(P, front, ar, ai, z, z + 5));
    fingers.forEach((f, k) => put(f, prism(P, front, fr[k][0], fr[k][1], z, z + 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(on) {
    sp.t = on ? GO * (1 - t) : GO;
    arm.sil.classList.toggle("hi", on);
    for (const f of fingers) f.sil.classList.toggle("hi", on);
    dot.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round(t * 40) + " A" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y - 3);
      if (d > 70) { t = 0; retarget(false); return; }
      t = clamp((64 - d) / 40, 0.1, 1);
      retarget(true);
    },
    leave: () => { t = 0; retarget(false); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "contactor",
  means: "A contactor: as the pointer nears, the armature pulls in and its three fingers close on the contact posts.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[104, 221], [180, 146], [202, 270], null],
  mount,
});
