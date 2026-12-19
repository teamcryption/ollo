/**
 * Throwing gauge: a heavy foot, a tall post, and a collar on the post holding
 * a level arm with a pointer tine dropped from its tip, set beside a wheel to
 * mark the rim of each pot. The pointer swings the arm round the post to face
 * it, and its height slides the collar up or down to the rim height, both on
 * springs. At rest the arm stands half way up, turned toward the viewer,
 * bright. The slider is the arm's reach.
 *
 * The pattern: two continuous values (springs), an angle and a height, with
 * paint order swapped when the arm passes behind the post.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, place, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 82, Z0 = 26, Z1 = 74, RA = 1.6, REST = [-0.45, 0.45];
const ring = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-54, 0, Z0 - 10], [54, 0, Z0 - 10], [0, -54, Z0 - 10], [0, 54, Z0 - 10], [0, 0, PZ + 2], [-54, 0, Z1], [54, 0, Z1], [38, -38, Z1], [-38, 38, Z0 - 12]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-16, -12, 16, 12, 5, 1.6);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  const postG = mk("g", {}, g), armG = mk("g", {}, g);
  put(solid(postG), prism(P, front, circ(2.4, 20), circ(1.7, 20), 5, PZ));
  const collar = solid(postG), arm = mk("path", { class: "sil hi" }, armG), tine = mk("path", { class: "sil" }, armG);
  const tip = mk("circle", { r: 1.8, class: "dot m" }, armG);
  const an = spring(REST[0]), hz = spring(REST[1]);
  let key = "";

  function draw() {
    const a = an.x, z = lerp(Z0, Z1, hz.x), k = a.toFixed(3) + "," + z.toFixed(2) + "," + reach;
    if (k === key) return;
    key = k;
    const c = Math.cos(a), s = Math.sin(a), ex = c * reach, ey = s * reach;
    put(collar, prism(P, front, circ(5, 24), circ(4, 24), z - 4, z + 4));
    const pts = ringAt(P, ring(c * 4, s * 4, RA), z).concat(ringAt(P, ring(ex, ey, RA), z), [P(c * 4, s * 4, z + RA), P(ex, ey, z + RA), P(c * 4, s * 4, z - RA), P(ex, ey, z - RA)]);
    arm.setAttribute("d", poly(hull(pts)));
    tine.setAttribute("d", poly(hull(ringAt(P, ring(ex, ey, 0.9, 10), z).concat(ringAt(P, ring(ex, ey, 0.9, 10), z - 10)))));
    place(tip, P(ex, ey, z - 11));
    // the arm in front of the post when it points toward the viewer
    if (c + s > 0) postG.after(armG); else armG.after(postG);
  }
  const B = register(stage, (dt) => { const m1 = stepS(an, dt), m2 = stepS(hz, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  const yb = P(0, 0, Z0)[1], yt = P(0, 0, Z1)[1], cx = P(0, 0, 0)[0], zr = lerp(Z0, Z1, REST[1]);
  function aim(a, f, over) {
    const d = Math.atan2(Math.sin(a - an.t), Math.cos(a - an.t));
    an.t += d; hz.t = f;
    read.textContent = over ? Math.round(lerp(Z0, Z1, f) / 3) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, zr), over = Math.abs(sx - cx) < 150 && sy > yt - 60 && sy < yb + 90;
      if (!over) return aim(REST[0], REST[1], false);
      aim(Math.hypot(x, y) < 6 ? an.t : Math.atan2(y, x), clamp((yb + 30 - sy) / (yb - yt + 60), 0, 1), true);
    },
    leave: () => aim(REST[0], REST[1], false),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(REST[0], REST[1], false);
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "throwinggauge",
  means: "A potter's throwing gauge: the arm swings round its post to face the pointer and slides up or down to the rim height.",
  rules: [1, 3, 5, 6],
  range: [36, 46, 54],
  tour: [[300, 150], [120, 165], [230, 240], null],
  mount,
});
