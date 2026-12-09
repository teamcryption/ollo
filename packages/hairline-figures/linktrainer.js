/**
 * Link trainer: the early flight simulator, a stubby cockpit with clipped
 * wings and a tail, on a bellows and a column over a square base. The pointer
 * is where the student pushes the stick: the cockpit banks toward the side the
 * pointer is on and pitches its nose toward it, both on springs. At rest it
 * sits in a slight bank, nose a touch up, and the cockpit rim is bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: two springs on two angles (spotlights); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 34, REST = [rad(4), rad(-8)], MP = rad(16), MR = rad(26);
const STA = [[-27, 2.4], [-16, 6.5], [-2, 9.5], [12, 9.5], [21, 6], [25, 2.5]];
const WING = fillet([[-4, 0], [9, 0], [6, 31], [-3, 31]], [0.5, 0.5, 3, 3], 4);
const STAB = fillet([[-26, 0], [-19, 0], [-22, 12], [-26, 12]], [0.5, 0.5, 2, 2], 4);
const FIN = fillet([[-28, 2], [-28.5, 14], [-24, 14], [-17, 5]], [1, 2, 2, 1], 4);
const RIM = fillet([[-4, -5.5], [10, -5.5], [10, 5.5], [-4, 5.5]], [5, 5, 5, 5], 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 34, PZ + 16], [0, -34, PZ + 16], [28, 0, PZ + 14], [-28, 0, PZ + 22], [0, 34, PZ - 16]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -30, 30, 30, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, circ(12, 40), circ(10.6, 40), 4, 12));
  put(solid(g), prism(P, front, circ(9, 40), circ(7.8, 40), 12, 18));
  put(solid(g), prism(P, front, circ(3.5, 24), null, 18, PZ - 6));
  const mkp = () => mk("path", { class: "sil" }, g);
  const stab = mkp(), fin = mkp(), farW = [mkp(), mkp()], body = solid(g), nearW = [mkp(), mkp()];
  const rim = mk("path", { class: "nf lo" }, g);

  const sp = [spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) })];
  let drawn = "";
  function draw() {
    const th = sp[0].x, ph = sp[1].x, key = th.toFixed(4) + "," + ph.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), spp = Math.sin(ph);
    const at = (f, p, q) => {
      const p1 = p * cp - q * spp, q1 = p * spp + q * cp;
      return P(f * ct - q1 * st, p1, PZ + f * st + q1 * ct);
    };
    const flat = (pts, q, sgn = 1) => poly(pts.map(([f, p]) => at(f, p * sgn, q)));
    const pts = [];
    for (const [f, r] of STA) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(at(f, r * Math.cos(t), r * Math.sin(t))); }
    body.sil.setAttribute("d", poly(hull(pts)));
    stab.setAttribute("d", flat(STAB, 1.5, -1) + flat(STAB, 1.5, 1));
    fin.setAttribute("d", poly(FIN.map(([f, q]) => at(f, 0, q + 4))));
    farW[0].setAttribute("d", flat(WING, -4.5, -1)); farW[1].setAttribute("d", flat(WING, -3, -1));
    nearW[0].setAttribute("d", flat(WING, -4.5, 1)); nearW[1].setAttribute("d", flat(WING, -3, 1));
    rim.setAttribute("d", poly(RIM.map(([f, p]) => at(f, p, 9.2))));
  }

  const B = register(stage, (dt) => { const a = stepS(sp[0], dt), b = stepS(sp[1], dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget(over) {
    const on = !!over;
    sp[0].t = on ? -clamp(over[0] / 45, -1, 1) * MP : REST[0];
    sp[1].t = on ? -clamp(over[1] / 45, -1, 1) * MR : REST[1];
    body.sil.classList.toggle("hi", on);
    rim.setAttribute("class", on ? "nf lo" : "nf hi");
    read.textContent = on ? Math.round(Math.abs(sp[1].t) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      retarget(Math.hypot(x, y) > 100 ? null : [x, y]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { for (const s of sp) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "linktrainer",
  means: "A Link trainer, the early flight simulator: the stubby cockpit banks and pitches its nose toward wherever the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[190, 261], [300, 220], [110, 220], null],
  mount,
});
