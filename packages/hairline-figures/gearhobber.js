/**
 * Gear hobber: a gear blank on a round table, and behind it a column holding
 * the hob, a fluted cylinder between two bearings, cutting at the blank's rim.
 * The pointer turns the blank to face it, on a spring, and the hob's threads
 * run along it in step, one tooth per turn. At rest the blank is bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous turn (an angle on a spring); the hit is the plane
 * of the blank's top, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 24, RG = 24, DEP = 3, ZB = 16, TH = 3, HY = -(RG + 6), HZ = 17.5, HR = 6, HL2 = 16, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-34, -56, 0], [34, 34, 0], [34, -56, 0], [-34, 34, 0], [-24, -54, 60], [24, -54, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(-34, -56, 34, 34, 0, 8, 5, 2);
  box(-24, -54, 24, -42, 8, 60, 4, 1.6);
  box(-24, -42, -HL2, -22, 8, 26, 2.5, 1.2);
  const hob = mk("path", { class: "sil" }, g), flutes = mk("path", { class: "nf lo" }, g);
  box(HL2, -42, 24, -22, 8, 26, 2.5, 1.2);
  put(solid(g), prism(P, front, circ(RG - 2, 48), circ(RG - 4, 48), 8, ZB));
  const under = mk("path", {}, g), blank = mk("path", { class: "sil hi" }, g);
  put(solid(g), prism(P, front, circ(5, 24), circ(3.6, 24), ZB + TH, ZB + TH + 8));

  const hpts = [];
  for (const x of [-HL2, HL2]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; hpts.push([x, HY + HR * Math.cos(t), HZ + HR * Math.sin(t)]); }
  hob.setAttribute("d", poly(hull(hpts.map((q) => P(...q)))));

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  const gear = (al, z) => {
    const out = [], p = (2 * Math.PI) / Z;
    for (let i = 0; i < Z; i++) {
      const c = al + i * p;
      for (const [o, r] of [[-0.32, RG - DEP], [-0.16, RG], [0.16, RG], [0.32, RG - DEP]]) out.push(P(r * Math.cos(c + o * p), r * Math.sin(c + o * p), z));
    }
    return poly(out);
  };
  function draw() {
    const al = Math.round(a.x * 1000) / 1000;
    if (al === last) return;
    last = al;
    under.setAttribute("d", gear(al, ZB));
    blank.setAttribute("d", gear(al, ZB + TH));
    const ph = (((al * Z) / (2 * Math.PI)) % 1 + 1) % 1, pitch = 5;
    let d = "";
    for (let k = -1; k < 2 * HL2 / pitch + 1; k++) {
      const pts = [];
      for (let j = 0; j <= 10; j++) {
        const t = -0.4 + (j / 10) * 2.4, x = -HL2 + (k + ph) * pitch + (pitch * t) / (2 * Math.PI);
        if (x > -HL2 + 1 && x < HL2 - 1) pts.push(P(x, HY + HR * Math.cos(t), HZ + HR * Math.sin(t)));
      }
      if (pts.length > 1) d += "M" + pts.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join("L");
    }
    flutes.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(v) {
    const p = (2 * Math.PI) / Z;
    a.t = a.t + Math.atan2(Math.sin(v - a.t), Math.cos(v - a.t));
    const n = ((Math.round((-Math.PI / 2 - a.t) / p) % Z) + Z) % Z + 1;
    read.textContent = over ? "t " + String(n).padStart(2, "0") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, ZB + TH); over = true; aim(Math.atan2(y, x)); },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "gearhobber",
  means: "A gear hobber: the blank turns to face the pointer and the hob's threads run along in step with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 200], [192, 213], [140, 200], null],
  mount,
});
