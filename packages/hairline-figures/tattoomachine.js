/**
 * Tattoo machine: a coil machine seen side on, two coils standing on the
 * frame, the armature bar across their tops hung from a spring on the rear
 * post, the contact screw over it, and the needle bar running down through
 * the grip and tube to the tip. The pointer runs it: the armature dips, the
 * needle drives out, and every move strikes the bar so it buzzes and
 * settles; where the pointer holds along the frame sets the speed. At rest
 * the needle tip is bright. The slider is how far the needle drives.
 *
 * The pattern: a continuous drive on one spring, plus a struck spring; the
 * hit is the rest pose's box.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, put, seg, solid, spring, stepS, disposer, mk, pointer, register } = HL;

const R2 = Math.SQRT1_2, T = 7, UF = -20, UR = 12;
const W = (u, v, z) => [(u + v) * R2, (v - u) * R2, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 3.35);
  fit(C, [W(-30, 0, 76), W(22, 0, 76), W(-30, -T, -6), W(22, 0, -6)], 200, 166);
  const P = proj(C), front = facing(C), Q = (u, v, z) => P(...W(u, v, z));
  const g = mk("g", {}, svg);
  const cap = (a, b, w, n = 10) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push([a[0] + w * Math.cos(t), a[1] + w * Math.sin(t)], [b[0] + w * Math.cos(t), b[1] + w * Math.sin(t)]); }
    return hull(pts);
  };
  // a plate in the u–z plane: a back copy for its thickness, then the face
  function plate(cls) { const grp = mk("g", {}, g); return { b: mk("path", { class: "lo" }, grp), f: mk("path", { class: cls }, grp) }; }
  function setPlate(p, pts) {
    p.b.setAttribute("d", poly(pts.map(([u, z]) => Q(u, -T, z))));
    p.f.setAttribute("d", poly(pts.map(([u, z]) => Q(u, 0, z))));
  }
  const cyl = (u, r, z0, z1) => {
    const [x, y] = W(u, -T / 2, 0), d = circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    const di = circ(r - 1, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(solid(g), prism(P, front, d, di, z0, z1));
  };

  setPlate(plate("sil"), cap([-22, 39], [12, 39], 3));
  setPlate(plate("sil"), cap([14, 39], [14, 72], 3));
  cyl(-13, 6, 42, 62);
  cyl(1, 6, 42, 62);
  const arm = plate("sil"), spr = plate("sil");
  setPlate(plate("sil"), cap([-4, 74], [14, 74], 1.2));
  const nb = mk("path", { class: "nf" }, g);
  cyl(UF, 3, 4, 36);
  cyl(UF, 5, 12, 28);
  setPlate(plate("sil"), cap([-25, 37], [-15, 37], 2.6));
  const tip = mk("path", { class: "nf hi" }, g);

  const dv = spring(0), buzz = spring(0, { k: 900, c: 8 }); // a struck bar rings before it settles: light damping, stiff
  let last = NaN;
  function draw() {
    const d = clamp(dv.x + buzz.x, -1, 13);
    if (d === last) return;
    last = d;
    const a = Math.atan2(d, UR - UF), ca = Math.cos(a), sa = Math.sin(a);
    const R = ([u, z]) => [UR + (u - UR) * ca, 65.5 + (u - UR) * sa];
    setPlate(arm, cap(R([UF - 2, 65.5]), [UR, 65.5], 1.8));
    setPlate(spr, cap([UR, 65.5], [14, 70], 1));
    const fz = R([UF, 65.5])[1];
    nb.setAttribute("d", seg(Q(UF, -T / 2, fz), Q(UF, -T / 2, 4 - d)));
    tip.setAttribute("d", seg(Q(UF, -T / 2, 4), Q(UF, -T / 2, -1 - d)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(dv, dt) | stepS(buzz, dt); draw(); return !!m; });
  bag.add(B.unregister);

  // the hit: the rest pose's box on screen, which never moves
  const l = Q(-30, 0, 76), r = Q(22, 0, -6);
  function setAt(p) {
    const on = p && p[0] > l[0] && p[0] < r[0] && p[1] > l[1] && p[1] < r[1];
    dv.t = on ? depth : 0;
    if (on) buzz.v -= 60;
    read.textContent = on ? Math.round(80 + 60 * clamp((p[0] - l[0]) / (r[0] - l[0]), 0, 1)) + " Hz" : "rest";
    B.wake();
  }
  setAt(null);
  bag.add(pointer(stage, { move: setAt, leave: () => setAt(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "tattoomachine",
  means: "A coil tattoo machine: under the pointer the armature dips, the needle drives out and the bar buzzes, then settles.",
  rules: [1, 3, 5, 8],
  range: [5, 8, 11],
  tour: [[146, 175], [210, 140], [270, 160], null],
  mount,
});
