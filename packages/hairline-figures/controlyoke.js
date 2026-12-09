/**
 * Control yoke: a column housing on a floor plate, a shaft running out of it,
 * and a ram's-horn yoke on the shaft's end with a hub. The pointer is the
 * pilot's hand: the yoke turns toward the side the pointer is on and slides
 * in or out along its shaft toward it, both on springs. At rest the yoke
 * sits a little turned and half out, and the hub is bright. The slider is
 * how quickly the yoke follows (a stiffer or softer spring).
 *
 * The pattern: two springs, one angle and one slide (spotlights); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 36, F0 = 14, REST = [rad(12), 10], MAX = rad(70), SL = [0, 20];
// the yoke's outline in its own plane: p across, q up, the hub at the origin
const U = [[-21, 15], [-15, 15], [-15, 3], [15, 3], [15, 15], [21, 15], [21, -4], [-21, -4]];
const UR = [3, 3, 2, 2, 3, 3, 6, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  const ext = [[-34, -18, 0], [-34, 18, 0], [-6, 18, 0], [-6, -18, 0], [-34, 0, H + 14], [F0 + 26, 22, H + 22], [F0 + 26, -22, H + 22], [F0 + 26, 22, H - 22], [F0 + 26, -22, H - 22]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -20, -4, 20, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  const [hr, hi] = rings(-30, -12, -10, 12, 5, 1.6);
  put(solid(g), prism(P, front, hr, hi, 3, H + 7));
  const shaft = solid(g), back = mk("path", { class: "sil" }, g), face = mk("path", { class: "sil" }, g);
  const hub = solid(g);
  const outline = fillet(U.map(([p, q]) => [p * 1.25, q * 1.25]), UR, 4);

  const ang = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) });
  const sl = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = "";
  const tube = (f0, f1, r, a) => {
    const pts = [];
    for (const f of [f0, f1]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2 + a; pts.push(P(f, r * Math.cos(t), H + r * Math.sin(t))); }
    return pts;
  };
  function draw() {
    const a = ang.x, s = sl.x, key = a.toFixed(4) + "," + s.toFixed(3);
    if (key === drawn) return;
    drawn = key;
    const f = F0 + s, c = Math.cos(a), sn = Math.sin(a);
    const plate = (ff) => outline.map(([p, q]) => P(ff, p * c - q * sn, H + p * sn + q * c));
    shaft.sil.setAttribute("d", poly(hull(tube(-10, f - 3, 3.2, 0))));
    shaft.cr.setAttribute("d", poly(tube(-10, -10, 4.4, 0).slice(0, 24)));
    back.setAttribute("d", poly(plate(f - 3)));
    face.setAttribute("d", poly(plate(f)));
    hub.sil.setAttribute("d", poly(hull(tube(f, f + 3, 5, a))));
    hub.cr.setAttribute("d", poly(tube(f + 3, f + 3, 3.6, a).slice(24)));
  }

  const B = register(stage, (dt) => { const m1 = stepS(ang, dt), m2 = stepS(sl, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget(over) {
    const on = !!over;
    ang.t = on ? clamp(over[1] / 50, -1, 1) * MAX : REST[0];
    sl.t = on ? clamp(SL[0] + (over[0] - 0) * 0.4, SL[0], SL[1]) : REST[1];
    face.classList.toggle("hi", on);
    hub.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(Math.abs(ang.t) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x - 10, y);
      retarget(r > 100 ? null : [x, y]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { for (const sp of [ang, sl]) { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "controlyoke",
  means: "An aircraft control yoke on its column: it turns toward the side the pointer is on and slides along its shaft toward it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[168, 277], [300, 240], [230, 285], null],
  mount,
});
