/**
 * Claude glass: a flat travelling case with a hinged lid, and in its tray a
 * dark convex mirror. The pointer is how close the hand is: the lid swings up
 * on a spring, wider the nearer the pointer comes, and the dark mirror takes
 * the bright. At rest the lid stands a little ajar and its edge is bright.
 * The slider is how quickly the lid follows (a stiffer or softer spring).
 *
 * The pattern: a continuous lean (a spring on the hinge angle); the hit is on
 * the case's top plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 40, Y = 28, H = 8, LT = 2.2, REST = 24, MAX = 104;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [-X, -Y, H + 2 * Y + 2], [X, -Y - 14, H + 2 * Y], [-X, -Y - 14, H + 2 * Y]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const base = solid(g);
  put(base, prism(P, front, ...rings(-X, -Y, X, Y, 4, 1.6), 0, H));
  const tray = mk("g", {}, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-X + 4, -Y + 4, X - 4, Y - 4, 3, 4), H)) }, tray);
  const mirror = mk("path", { class: "nf sil", d: poly(ringAt(P, rrect(-30, -19, 30, 19, 18, 10), H + 0.2)) }, tray);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-22, -13, 8, 5, 9, 8), H + 0.2)) }, tray);
  const lidG = mk("g", {}, g);
  const lid = mk("path", { class: "sil" }, lidG), lidCr = mk("path", { class: "nf lo" }, lidG);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, behind = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.01) return;
    drawn = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), L = 2 * Y;
    // the lid's inner face runs from the hinge at the far edge; the outer face sits LT above it
    const face = (o) => [[-X, -Y, H], [X, -Y, H], [X, -Y + L * c, H + L * s], [-X, -Y + L * c, H + L * s]]
      .map(([x, y, z]) => P(x, y - s * o, z + c * o));
    const pts = face(0).concat(face(LT)), hl = hull(pts);
    lid.setAttribute("d", poly(fillet(hl, hl.map(() => 3))));
    const top = face(LT), m = (q, r, t) => [lerp(q[0], r[0], t), lerp(q[1], r[1], t)];
    const inset = [m(top[0], top[2], 0.05), m(top[1], top[3], 0.05), m(top[2], top[0], 0.05), m(top[3], top[1], 0.05)];
    lidCr.setAttribute("d", poly(fillet(inset, [2, 2, 2, 2])));
    const back = a > 90;
    if (back !== behind) {
      behind = back;
      if (back) g.insertBefore(lidG, base.g); else tray.after(lidG);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const open = over == null ? 0 : clamp(1 - (over - 18) / 70, 0, 1);
    sp.t = over == null ? REST : lerp(REST + 14, MAX, open);
    lid.classList.toggle("hi", over == null);
    mirror.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(x / 1.3, y);
      over = d > 80 ? null : d;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "claudeglass",
  means: "A Claude glass in its case: the hinged lid swings open as the pointer nears, revealing the dark convex mirror.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[187, 224], [169, 179], [230, 250], null],
  mount,
});
