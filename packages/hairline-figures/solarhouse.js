/**
 * Solar roof house: a gabled house on its plot, with a chimney, a battery box
 * on the end wall and eight solar panels over the roof slope that faces us.
 * Every panel is hinged along its lower edge and stands up off the tiles on a
 * strut the closer the pointer is to it. At rest the array is a little
 * raised at one end, one panel bright. The slider is how far round the
 * pointer the panels answer.
 *
 * The pattern: a continuous falloff (terrain's springs, one angle per panel);
 * the hit is on each panel's resting middle.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 38, Y = 21, H = 22, OV = 4, PITCH = 36, CO = 4, RO = 2, MAX = 46;
const REST = [[4, 8, 16, 24], [2, 4, 9, 14]], FAV = 3;
const rad = (d) => (d * Math.PI) / 180, CP = Math.cos(rad(PITCH)), SP = Math.sin(rad(PITCH));
const RIDGE = H + Y * (SP / CP), LEN = (Y + OV) / CP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-X - 8, -Y - 6, 0], [X + 10, -Y - 6, 0], [X + 10, Y + 12, 0], [-X - 8, Y + 12, 0], [-20, -8, RIDGE + 11]], 200, 170);
  const P = proj(C), front = facing(C);
  const box = (g, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.9) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b);
    put(solid(g), prism(P, front, o, i, z0, z1));
  };
  const qy = (x0, x1, z0, z1) => poly([P(x0, Y, z0), P(x1, Y, z0), P(x1, Y, z1), P(x0, Y, z1)]);
  const qx = (y0, y1, z0, z1) => poly([P(X, y0, z0), P(X, y1, z0), P(X, y1, z1), P(X, y0, z1)]);
  const g = mk("g", {}, svg);
  box(g, -X - 8, -Y - 6, X + 10, Y + 12, -2.5, 0, 4, 1.6);

  // walls with their gable end, then the openings
  const end = (x) => [P(x, -Y, 0), P(x, Y, 0), P(x, Y, H), P(x, 0, RIDGE), P(x, -Y, H)];
  mk("path", { class: "sil", d: poly(hull(end(-X).concat(end(X)))) }, g);
  let d = qy(-31, -17, 7, 17) + seg(P(-24, Y, 7), P(-24, Y, 17)) + qy(-5, 4, 0, 17) + qy(15, 31, 7, 17) + seg(P(23, Y, 7), P(23, Y, 17));
  d += qx(-13, -3, 7, 17) + qx(-4, 4, 23, 30);
  mk("path", { class: "nf lo", d }, g);
  box(g, X, 6, X + 4, 15, 3, 16, 0.7, 0.8);
  box(g, -7, Y, 6, Y + 5, 0, 1.6, 0.7, 0.8);

  // the roof: the far slope, the chimney standing on it, then the slope we see
  const at = (x, s, up = 0) => P(x, Y + OV - s * CP - up * -SP, H - OV * (SP / CP) + s * SP + up * CP);
  const far = (x, y, z) => P(x, -y, z);
  const eave = H - OV * (SP / CP), RX = X + 3;
  mk("path", { class: "sil", d: poly(hull([-RX, RX].flatMap((x) => [far(x, 0, RIDGE), far(x, Y + OV, eave), far(x, Y + OV, eave + 2), far(x, 0, RIDGE + 2)]))) }, g);
  box(g, -25, -11, -16, -3, RIDGE - 9, RIDGE + 10, 0.8, 1);
  mk("path", { class: "sil", d: poly(hull([-RX, RX].flatMap((x) => [at(x, 0), at(x, LEN), at(x, LEN, 2), at(x, 0, 2)]))) }, g);
  mk("path", { class: "nf lo", d: open([at(-RX, 1.2, 2), at(RX - 1.2, 1.2, 2), at(RX - 1.2, LEN, 2)]) }, g);

  // the array, painted from the ridge down
  const PW = 17, GX = 1.6, PH = 13, S0 = [LEN - 1.5 - PH, LEN - 3.5 - 2 * PH], list = [];
  for (let r = 0; r < RO; r++) for (let c = 0; c < CO; c++) {
    const x = (c - (CO - 1) / 2) * (PW + GX), grp = mk("g", {}, g);
    list.push({
      r, c, x, s: S0[r], rest: REST[r][c], strut: mk("path", { class: "nf lo" }, grp), p: solid(grp),
      sp: spring(REST[r][c]), last: NaN, mid: at(x, S0[r] + PH / 2, 3),
    });
  }
  function draw(q) {
    const t = q.sp.x;
    if (t === q.last) return;
    q.last = t;
    const c = Math.cos(rad(t)), s = Math.sin(rad(t));
    const on = (u, v, w) => at(q.x + u, q.s + v * c - w * s, 3 + v * s + w * c), h = PW / 2;
    const sheet = (w) => [on(-h, 0, w), on(h, 0, w), on(h, PH, w), on(-h, PH, w)];
    q.p.sil.setAttribute("d", poly(hull(sheet(0).concat(sheet(1.1)))));
    let cells = "";
    for (const u of [-h / 3, h / 3]) cells += seg(on(u, 0.9, 1.1), on(u, PH - 0.9, 1.1));
    q.p.cr.setAttribute("d", cells + seg(on(-h + 0.9, PH / 2, 1.1), on(h - 0.9, PH / 2, 1.1)));
    q.strut.setAttribute("d", [-h + 2, h - 2].map((u) => seg(on(u, PH, 0), at(q.x + u, q.s + PH, 2))).join(""));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const q of list) { if (stepS(q.sp, dt)) m = true; draw(q); }
    return m;
  });
  bag.add(B.unregister);

  let pt = null;
  function aim() {
    let near = null, bd = Infinity;
    for (const q of list) {
      const dd = pt ? Math.hypot(pt[0] - q.mid[0], pt[1] - q.mid[1]) : 0;
      if (pt && dd < bd) { bd = dd; near = q; }
      const f = clamp(1 - dd / reach, 0, 1);
      q.sp.t = pt ? 3 + (MAX - 3) * f * (2 - f) : q.rest;
    }
    list.forEach((q, i) => q.p.sil.classList.toggle("hi", pt ? q === near : i === FAV));
    read.textContent = near ? Math.round(PITCH + near.sp.t) + "°" : "rest";
    B.wake();
  }
  aim();
  const mid = P(0, 0, H / 2);
  bag.add(pointer(stage, {
    move: (p) => { pt = Math.abs(p[0] - mid[0]) < 150 && Math.abs(p[1] - mid[1]) < 125 ? p : null; aim(); },
    leave: () => { pt = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "solarhouse",
  means: "A gabled house with solar panels on its roof: the panels stand up off the slope the nearer they are to the pointer.",
  rules: [1, 3, 5, 8],
  range: [80, 130, 190],
  tour: [[116, 110], [200, 148], [243, 182], null],
  mount,
});
