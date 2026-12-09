/**
 * Bombe: the code-breaking machine, a tall cabinet on a plinth with rows of
 * rotor drums on its face, each drum with one index dot. The pointer picks a
 * drum: its row turns, and the rows beside it turn less, the motion spreading
 * from the chosen drum. The top row is the fast one, the bottom the slow one,
 * as in the machine. At rest the dots stand at scattered angles and one drum
 * is lit. The slider is the stagger.
 *
 * The pattern: one of many on a face plane (depositboxes), picked by the
 * drums' rest centres, which never move.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 28, DY = 120, DZ = 88, RD = 8.5, H = 5, FAV = 2;
const YS = [16, 38, 60, 82, 104], ZS = [68, 46, 24], TURN = [0.75, 0.4, 0.15], RPM = ["120 rpm", "4.6 rpm", "0.2 rpm"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-2, -2, 0], [DX + H + 2, DY + 2, 0], [DX + H, -2, 0], [-2, DY + 2, 0], [0, 0, DZ], [DX, DY, DZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-2, -2, DX + 2, DY + 2, 4, 1.5, 0, 5);
  box(0, 0, DX, DY, 5, 2, 5, DZ);
  const ring = (x, y, z, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, y + r * Math.sin(t), z + r * Math.cos(t)); });
  const drums = [];
  YS.forEach((y, col) => ZS.forEach((z, row) => {
    const sil = mk("path", { class: "sil", d: poly(hull(ring(DX, y, z, RD).concat(ring(DX + H, y, z, RD)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(DX + H, y, z, RD - 1.6)) }, g);
    const dot = mk("circle", { class: "dot off", r: 1.7 }, g);
    drums.push({ col, row, y, z, sil, dot, a: tween(((col * 3 + row * 5) % 7) / 7), last: NaN, mid: P(DX + H, y, z) });
  }));
  drums.forEach((d, k) => { d.k = k; });

  function draw(d, a) {
    if (a === d.last) return;
    d.last = a;
    const t = a * 2 * Math.PI, q = P(DX + H + 0.2, d.y - 5.4 * Math.sin(t), d.z + 5.4 * Math.cos(t));
    d.dot.setAttribute("cx", q[0]); d.dot.setAttribute("cy", q[1]);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drums) { draw(d, tval(d.a, now)); if (!tdone(d.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (const d of drums) { const dd = Math.hypot(d.mid[0] - sx, d.mid[1] - sy); if (dd < bd) { bd = dd; best = d.k; } }
    return bd < 22 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const A = drums[a];
    for (const d of drums) {
      const base = ((d.col * 3 + d.row * 5) % 7) / 7, dr = A ? Math.abs(d.row - A.row) : 9;
      const turn = A ? TURN[A.row] * (dr === 0 ? 1 : dr === 1 ? 0.35 : 0.1) : 0;
      tset(d.a, base + turn, now, A ? (Math.abs(d.col - A.col) + dr) * stag : 0);
      const on = d.k === (a < 0 ? FAV : a);
      d.sil.classList.toggle("hi", on);
      d.dot.setAttribute("class", on ? "dot" : "dot off");
    }
    read.textContent = a < 0 ? "rest" : RPM[A.row];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bombe",
  means: "A code-breaking bombe: the drum under the pointer sets its row turning, fast on top, slow below, the turn spreading out from it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[270, 115], [220, 171], [170, 228], null],
  mount,
});
