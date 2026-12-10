/**
 * Giant stride: the old playground pole with a turning cap on top and six
 * ropes hanging from it, each ending in a hand bar. The pointer is where the
 * runner pulls: the cap spins on a spring until the nearest rope faces it,
 * and every rope fans outward, further the farther the pointer is from the
 * pole. At rest the ropes hang a little askew and one bar is bright. The
 * slider is the reach.
 *
 * The pattern: a continuous spin and fan (springs on an angle and a swing);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PH = 120, EZ = 113, ER = 8, L = 86, N = 6, MAXB = 0.9, FAV = 2, REST = 0.3;
const JIT = [0.06, 0.11, 0.04, 0.13, 0.08, 0.05], TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 80 * value;
  const C = Cam(45, 0.5, 1.9);
  const ext = [[0, 0, PH + 2]];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ext.push([82 * Math.cos(a), 82 * Math.sin(a), 66], [22 * Math.cos(a), 22 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(16, 40), circ(14.4, 40), 0, 2.5));
  const back = mk("path", { class: "nf sil" }, g), hb = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(3, 20), null, 2.5, EZ - 2));
  put(solid(g), prism(P, front, circ(ER + 1, 36), circ(ER, 36), EZ - 2, PH));
  const fore = mk("path", { class: "nf sil" }, g), hf = mk("path", { class: "nf hi" }, g);

  const spin = spring(0.3), fan = spring(REST);
  let over = null, chosen = -1, key = "";
  function draw() {
    const hiK = over ? chosen : FAV, k2 = spin.x.toFixed(4) + "," + fan.x.toFixed(4) + "," + hiK;
    if (k2 === key) return;
    key = k2;
    let b = "", f = "", hB = "", hF = "";
    for (let k = 0; k < N; k++) {
      const a = spin.x + (k / N) * TAU, be = fan.x + JIT[k], c = Math.cos(a), s = Math.sin(a);
      const eye = [ER * c, ER * s, EZ], end = [eye[0] + L * Math.sin(be) * c, eye[1] + L * Math.sin(be) * s, EZ - L * Math.cos(be)];
      const rope = seg(P(...eye), P(...end));
      const bar = seg(P(end[0] - 5 * s, end[1] + 5 * c, end[2]), P(end[0] + 5 * s, end[1] - 5 * c, end[2]));
      const isFront = (eye[0] + end[0] + eye[1] + end[1]) / 2 > 0;
      if (k === hiK) { if (isFront) hF += rope + bar; else hB += rope + bar; } else if (isFront) f += rope + bar; else b += rope + bar;
    }
    back.setAttribute("d", b); fore.setAttribute("d", f);
    hb.setAttribute("d", hB); hf.setAttribute("d", hF);
  }

  const B = register(stage, (dt) => { const a = stepS(spin, dt), b = stepS(fan, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const phi = Math.atan2(over[1], over[0]), r = Math.hypot(over[0], over[1]);
      let bd = Infinity, best = 0;
      for (let k = 0; k < N; k++) { const d = wrap(phi - (spin.t + (k / N) * TAU)); if (Math.abs(d) < Math.abs(bd)) { bd = d; best = k; } }
      chosen = best;
      spin.t += bd;
      fan.t = REST + clamp(r / reach, 0, 1) * (MAXB - REST);
      const be = fan.t + JIT[best], rm = (ER + L * Math.sin(be)) * 0.03;
      read.textContent = Math.round(Math.sqrt(9.8 * Math.tan(be) / rm) * 60 / TAU) + " rpm";
    } else { fan.t = REST; read.textContent = "rest"; }
    key = "";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      over = r > 110 || r < 3 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { reach = 80 * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "giantstride",
  means: "A giant stride: the cap spins until the nearest rope faces the pointer, and every rope fans outward toward it.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[93, 256], [213, 316], [307, 256], null],
  mount,
});
