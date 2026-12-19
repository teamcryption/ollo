/**
 * Mansion: a wide symmetric house on its lawn, a hipped main block behind a
 * portico of four columns, a pediment and steps, with a lower wing on either
 * side. The pointer's place along the front says how far the wings run out:
 * the wing on its side goes furthest, the other follows part of the way, and
 * the double doors swing open. At rest the doors stand ajar, bright. The
 * slider is the furthest a wing may run.
 *
 * The pattern: a continuous place (terrain's spring, one per wing and one for
 * the doors); the hit is on a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = 28, FY = 12, MH = 38, WX = 47, WY = 10, WH = 25, POD = 4, COLTOP = 33, PX = 22, PY = 27, DW = 5.6;
const REST = [3, 7, 30];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-84, -17, 0], [84, -17, 0], [84, 38, 0], [-84, 38, 0], [-20, 0, 52]], 200, 168);
  const P = proj(C), front = facing(C);
  const box = (g, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.9) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b);
    put(g.g ? g : solid(g), prism(P, front, o, i, z0, z1));
  };
  const qy = (x0, x1, z0, z1, y) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const qx = (y0, y1, z0, z1, x) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);
  // a hipped roof: its foot, a ridge along x, and the two hips that face us
  const hip = (s, x0, y0, x1, y1, z0, z1) => {
    const m = (y0 + y1) / 2, d = Math.min((y1 - y0) / 2, (x1 - x0) / 2 - 1), [o] = rings(x0, y0, x1, y1, 0.8, 0.4);
    const a = P(x0 + d, m, z1), b = P(x1 - d, m, z1);
    put(s, {
      sil: poly(hull(ringAt(P, o, z0).concat(ringAt(P, o, z0 + 1.6), [a, b]))),
      crease: open([P(x0, y1, z0 + 1.6), a, b, P(x1, y1, z0 + 1.6)]) + open(ringAt(P, run(o, front), z0 + 1.6)),
    });
  };
  const g = mk("g", {}, svg);
  // the lawn keeps its border round the wings, so it runs out with them
  const lawn = solid(g);
  let lawnLast = "";
  function drawLawn(a, b) {
    if (a + "," + b === lawnLast) return;
    lawnLast = a + "," + b;
    box(lawn, -WX - a - 9, -17, WX + b + 9, 38, -2.5, 0, 5, 1.6);
  }

  // a wing grows out of the main block: its windows spread as it goes
  const wing = (side) => {
    const grp = mk("g", {}, g), w = { side, body: solid(grp), win: null, roof: null, sp: spring(REST[side < 0 ? 0 : 1]), last: NaN };
    w.win = mk("path", { class: "nf lo" }, grp);
    w.roof = solid(grp);
    return w;
  };
  function drawWing(w) {
    const e = w.sp.x;
    if (e === w.last) return;
    w.last = e;
    const x0 = w.side < 0 ? -WX - e : MX, x1 = w.side < 0 ? -MX : WX + e;
    box(w.body, x0, -WY, x1, WY, 0, WH);
    let d = "";
    for (let k = 0; k < 3; k++) {
      const x = lerp(x0, x1, (k + 0.5) / 3);
      d += qy(x - 2.4, x + 2.4, 3, 10, WY) + qy(x - 2.4, x + 2.4, 14, 21, WY);
    }
    if (w.side > 0) for (const y of [-4.5, 4.5]) d += qx(y - 2, y + 2, 3, 10, x1) + qx(y - 2, y + 2, 14, 21, x1);
    w.win.setAttribute("d", d);
    hip(w.roof, x0 - (w.side < 0 ? 1.5 : 0), -WY - 1.5, x1 + (w.side > 0 ? 1.5 : 0), WY + 1.5, WH, WH + 9);
  }

  const left = wing(-1);
  box(g, -MX, -FY, MX, FY, 0, MH);
  let wins = "";
  for (const x of [15, 23]) wins += qy(x - 2.6, x + 2.6, 6, 15, FY) + qy(x - 2.6, x + 2.6, 22, 31, FY);
  wins += qy(-15, -9.5, 8, 17, FY);
  mk("path", { class: "nf lo", d: wins }, g);
  hip(solid(g), -MX - 2, -FY - 2, MX + 2, FY + 2, MH, MH + 13);
  const right = wing(1), wings = [left, right];

  // the portico: podium, steps, the doorway behind, columns, pediment
  const por = mk("g", {}, g);
  box(por, -PX, FY, PX, PY, 0, POD);
  box(por, -PX + 4, PY, PX - 4, PY + 3, 0, POD * 0.66);
  box(por, -PX + 4, PY + 3, PX - 4, PY + 6, 0, POD * 0.33);
  const leaves = [mk("path", { class: "sil", d: qy(-DW, DW, POD, 23, FY) }, por), mk("path", {}, por), mk("path", {}, por)], door = spring(REST[2]);
  let doorLast = NaN;
  function drawDoor() {
    if (door.x === doorLast) return;
    doorLast = door.x;
    const a = (door.x * Math.PI) / 180, c = DW * Math.cos(a), y = FY + DW * Math.sin(a);
    leaves.slice(1).forEach((l, i) => {
      const h = i ? DW : -DW, t = i ? DW - c : c - DW;
      l.setAttribute("d", poly([P(h, FY, POD), P(t, y, POD), P(t, y, 22.6), P(h, FY, 22.6)]));
    });
  }
  for (const x of [-19, -6.4, 6.4, 19]) {
    const ring = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + PY - 3 }));
    put(solid(por), prism(P, front, ring(1.5), null, POD, COLTOP));
  }
  box(por, -PX, FY, PX, PY, COLTOP, COLTOP + 3);
  const tri = (y, i) => [P(-PX - 1 + i * 2.4, y, COLTOP + 3 + i), P(PX + 1 - i * 2.4, y, COLTOP + 3 + i), P(0, y, COLTOP + 13 - i * 1.1)];
  put(solid(por), { sil: poly(hull(tri(FY - 6, 0).concat(tri(PY + 1, 0)))), crease: poly(tri(PY + 1, 1.2)) });

  const B = register(stage, (dt) => {
    let m = stepS(door, dt);
    for (const w of wings) { if (stepS(w.sp, dt)) m = true; drawWing(w); }
    drawDoor();
    drawLawn(left.sp.x, right.sp.x);
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function aim() {
    const far = at === null ? 0 : lerp(0.35, 1, clamp((Math.abs(at) - 10) / 45, 0, 1)) * reach;
    wings.forEach((w, i) => { w.sp.t = at === null ? REST[i] : Math.abs(at) < 24 || at * w.side > 0 ? far : far * 0.5; });
    door.t = at === null ? REST[2] : Math.abs(at) < 24 ? 88 : 55;
    const on = at === null || Math.abs(at) < 24 ? 0 : Math.sign(at);
    leaves.forEach((l) => l.classList.toggle("hi", on === 0));
    for (const w of wings) { w.body.sil.classList.toggle("hi", on === w.side); w.roof.sil.classList.toggle("hi", on === w.side); }
    read.textContent = at === null ? "rest" : Math.round((2 * WX + left.sp.t + right.sp.t) / 3) + " m";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 14);
      at = Math.abs(x) > 92 || Math.abs(y) > 52 ? null : x;
      aim();
    },
    leave: () => { at = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "mansion",
  means: "A mansion with a columned portico: the wing on the pointer's side runs out over the lawn, the other follows, and the front doors open.",
  rules: [1, 3, 5, 8],
  range: [16, 26, 32],
  tour: [[125, 110], [200, 165], [286, 160], null],
  mount,
});
