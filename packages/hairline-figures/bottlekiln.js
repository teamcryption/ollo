/**
 * Bottle kiln: the brick hovel of a pottery kiln, broad at the foot and
 * narrowing to a chimney neck with a lip, and an arched firing door on its
 * front. As the pointer nears the kiln the door swings open on its hinge, on
 * a spring, and smoke rises from the neck in growing puffs. At rest the door
 * stands ajar, bright, with a wisp at the neck. The read-out is the firing
 * temperature. The slider is how stiffly the kiln answers.
 *
 * The pattern: a continuous approach; the hit is the distance on the ground.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.22, R0 = 34, NZ = 96, c = Math.SQRT1_2;
const disc = (r, n = 40) => circ(r, n);
const DOOR = fillet([[-7, 0], [7, 0], [7, 12], [3.5, 17], [-3.5, 17], [-7, 12]], [0.5, 0.5, 3, 3, 3, 3], 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.1, C = Cam(45, 0.5, S);
  fit(C, [[-R0, -R0, 0], [R0 + 6, R0 + 6, 0], [R0, -R0, 0], [-R0, R0, 0], [0, 0, NZ + 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the hovel, then the neck with its lip
  const body = solid(g), prof = [[0, R0], [20, 33], [40, 29], [56, 22], [66, 15], [70, 12]];
  body.sil.setAttribute("d", poly(hull(prof.flatMap(([z, r]) => ringAt(P, disc(r), z)))));
  body.cr.setAttribute("d", open(ringAt(P, run(disc(10.5), front), 70)));
  const neck = solid(g);
  neck.sil.setAttribute("d", poly(hull([[68, 9], [NZ - 4, 8.5], [NZ - 4, 10.5], [NZ, 10.5]].flatMap(([z, r]) => ringAt(P, disc(r), z)))));
  neck.cr.setAttribute("d", poly(ringAt(P, disc(8.4), NZ)));

  // the doorway on the front face, and the door hinged at its left
  const B0 = [R0 * c, R0 * c], T = [c, -c], N = [c, c];
  const at = (u, z, o = 0.4) => P(B0[0] + u * T[0] + o * N[0], B0[1] + u * T[1] + o * N[1], z);
  mk("path", { class: "nf lo", d: poly(DOOR.map(([u, z]) => at(u, z))) }, body.g);
  const door = mk("path", { class: "sil hi" }, g);
  const puffs = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const t = sp.x, th = lerp(0.12, 1.25, t), dir = [T[0] * Math.cos(th) + N[0] * Math.sin(th), T[1] * Math.cos(th) + N[1] * Math.sin(th)];
    const pts = [];
    for (const [u, z] of DOOR) for (const o of [0.6, 1.8]) {
      const h = B0[0] - 7 * T[0] + o * N[0], k = B0[1] - 7 * T[1] + o * N[1];
      pts.push(P(h + (u + 7) * dir[0], k + (u + 7) * dir[1], z));
    }
    door.setAttribute("d", poly(hull(pts)));
    puffs.forEach((el, i) => {
      const s = clamp(t * 3 - i * 0.7, 0, 1);
      if (s <= 0) { el.setAttribute("d", ""); return; }
      const [cx, cy] = P(i * 4 * t, -i * 2 * t, NZ + 6 + i * 12 * t + s * 4), rr = (3 + i * 2.5) * s * S, q = [];
      for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2; q.push([cx + rr * Math.cos(a), cy + rr * 0.85 * Math.sin(a)]); }
      el.setAttribute("d", poly(q));
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
    const over = d < 95;
    sp.t = over ? clamp((92 - d) / 56, 0, 1) : REST;
    read.textContent = over ? Math.round(lerp(700, 1250, sp.t) / 10) * 10 + "°C" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bottlekiln",
  means: "A pottery bottle kiln: the firing door swings open and smoke rises from the neck as the pointer nears.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[200, 308], [230, 290], [200, 250], null],
  mount,
});
