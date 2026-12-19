/**
 * Glue spreader: a bench gluing machine, a glue roller turning in its pan and
 * a pressure roller above it, both held between two cheeks, with a crank on
 * the near cheek and a sheet feeding through the nip. The pointer's place
 * across the machine is how far the sheet has fed: it slides in on a spring,
 * the rollers turn with it and the crank goes round. At rest the sheet is
 * part way in and the crank is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous value (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 28, CX = 30, LZ = 13, LR = 8, UZ = 29.5, UR = 7, SZ = 21.4, SL = 34, CR = 11, REST = 0.35;

function cap(a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push([a[0] + c, a[1] + s], [b[0] + c, b[1] + s]); }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-CX - 4, -18, 0], [CX + 12, 18, 0], [-CX - 4, 18, 0], [CX + 4, -18, 0], [0, 30, SZ], [0, -54, SZ], [CX + 8, 0, LZ + CR + 3], [-CX, 0, 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cheek = (x0) => { const [r, i] = rings(x0, -17, x0 + 4, 17, 2, 0.8); return prism(P, front, r, i, 0, 38); };
  put(solid(g), cheek(-CX - 4));
  const [pn, pni] = rings(-RX, -12, RX, 12, 4, 1.2);
  put(solid(g), prism(P, front, pn, pni, 0, 9));
  const disc = (x, cz, r, a0 = 0) => Array.from({ length: 28 }, (_, i) => { const t = a0 + (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), cz + r * Math.sin(t)); });
  const roll = (cz, r) => { const s = solid(g); put(s, { sil: poly(hull(disc(-RX, cz, r).concat(disc(RX, cz, r)))), crease: "" }); return { s, ribs: mk("path", { class: "nf lo" }, s.g), cz, r }; };
  const low = roll(LZ, LR);
  const sheet = mk("path", { class: "sil" }, g);
  const up = roll(UZ, UR);
  put(solid(g), cheek(CX));
  const crank = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = NaN;

  // grooves along a roller at its turning angle, the ones that face us
  function ribs(rl, ang) {
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = ang + (k * Math.PI) / 3, y = rl.r * Math.cos(a), z = rl.r * Math.sin(a);
      if (y * 0.7 + z * 0.6 < 0.25 * rl.r) continue;
      d += seg(P(-RX + 2, y, rl.cz + z), P(RX - 2, y, rl.cz + z));
    }
    rl.ribs.setAttribute("d", d);
  }
  function draw(f) {
    if (f === last) return;
    last = f;
    const lead = lerp(-18, 30, f), ang = (lead * 1.0) / LR;
    sheet.setAttribute("d", poly(rrect(-24, lead - SL, 24, lead, 1.5, 3).map((q) => P(q.u, q.v, SZ))));
    ribs(low, ang);
    ribs(up, -ang * LR / UR);
    const hub = P(CX + 5, 0, LZ), end = [CX + 5, CR * Math.cos(-ang), LZ + CR * Math.sin(-ang)];
    crank.setAttribute("d", cap(hub, P(...end), 1.6 * C.S));
    knob.setAttribute("d", cap(P(...end), P(end[0] + 7, end[1], end[2]), 1.9 * C.S));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    crank.classList.toggle("hi", over === null);
    knob.classList.toggle("hi", over === null);
    sheet.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(10 + 50 * over) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 48 || Math.abs(y) > 48 ? null : clamp((y + 30) / 60, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "gluespreader",
  means: "A glue spreader: the sheet feeds through the nip toward the pointer while the glue roller and its crank turn.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[247, 167], [205, 190], [160, 212], null],
  mount,
});
