/**
 * Gas table: the gas table of a gaslit stage, a low cabinet with a row of
 * branch jets along its back and the master valve on its top, a handwheel
 * on a threaded stem. The pointer opens the valve: its place along the table
 * sets the opening, the wheel turns and rises on its thread, and the jets
 * nearest the valve light first. At rest the valve is a quarter open and the
 * pilot is bright. The slider is the wheel's turns from shut to full.
 *
 * The pattern: a continuous value on a spring; the hit is on the table's
 * top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -44, X1 = 44, Y0 = -26, Y1 = 26, ZT = 20, WX = 22, WY = 8, WR = 13, REST = 0.25;
const JETS = [-34, -20, -6, 8, 22, 34], SPOKES = 5;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let TURNS = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, ZT + 12], [WX, WY, ZT + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [o, i] = rings(X0, Y0, X1, Y1, 5, 1.6);
  put(solid(g), prism(P, front, o, i, 0, ZT));

  // the jets along the back, far to near, each a stem with its burner dot
  const jets = JETS.map((x) => {
    put(solid(g), prism(P, front, disc(x, Y0 + 7, 1.6, 16), null, ZT, ZT + 9));
    put(solid(g), prism(P, front, disc(x, Y0 + 7, 2.6, 20), disc(x, Y0 + 7, 1.8, 20), ZT + 9, ZT + 10.5));
    const d = flatDot(g, C, 1.3, "dot off");
    place(d, P(x, Y0 + 7, ZT + 12));
    return { x, d, at: Math.abs(x - WX) };
  });
  const far = Math.max(...jets.map((j) => j.at));
  const pilot = flatDot(g, C, 1.5, "dot");
  place(pilot, P(X0 + 8, Y1 - 8, ZT));

  // the valve: a body, a threaded stem, then the wheel's rim, spokes and hub
  put(solid(g), prism(P, front, disc(WX, WY, 6, 32), disc(WX, WY, 5, 32), ZT, ZT + 5));
  const stem = solid(g), rim = solid(g), spokes = mk("path", { class: "nf sil", d: "" }, g), hub = solid(g);
  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN, over = false;

  function draw() {
    const v = clamp(sp.x, 0, 1);
    if (Math.abs(v - drawn) < 1e-4) return;
    drawn = v;
    const z = ZT + 12 + v * 6, a = v * TURNS * Math.PI * 2;
    put(stem, prism(P, front, disc(WX, WY, 1.4, 16), null, ZT + 5, z + 2));
    put(rim, prism(P, front, disc(WX, WY, WR, 64), disc(WX, WY, WR - 2.2, 64), z, z + 2));
    let d = "";
    for (let k = 0; k < SPOKES; k++) {
      const b = a + (k / SPOKES) * Math.PI * 2;
      d += seg(P(WX + 2.4 * Math.cos(b), WY + 2.4 * Math.sin(b), z + 1.4), P(WX + (WR - 1.6) * Math.cos(b), WY + (WR - 1.6) * Math.sin(b), z + 1.4));
    }
    spokes.setAttribute("d", d);
    put(hub, prism(P, front, disc(WX, WY, 2.6, 20), disc(WX, WY, 1.8, 20), z, z + 3));
    for (const j of jets) j.d.setAttribute("class", v > 0.08 + (j.at / far) * 0.84 ? "dot m" : "dot off");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(v) {
    over = v !== null;
    sp.t = over ? v : REST;
    rim.sil.classList.toggle("hi", over);
    pilot.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(v * 100) + "%" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      retarget(x > X0 - 6 && x < X1 + 6 && y > Y0 - 30 && y < Y1 + 8 ? clamp((x - X0 - 4) / (X1 - X0 - 8), 0, 1) : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { TURNS = v; drawn = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "gastable",
  means: "A stage gas table: the pointer opens the master valve, its wheel turning up its stem as the nearest jets light first.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.5],
  tour: [[135, 126], [244, 163], [265, 191], null],
  mount,
});
