/**
 * Email newsletter: a mailing machine with a stack of letters on its feed
 * tray, and a row of five post boxes on legs beside it, each with a top slot,
 * a front door and a side flag. The pointer picks a box by where it is along
 * the row: every letter up to it drops into its slot and those flags rise,
 * staggered out from the pick; the rest wait standing in their slots. At rest
 * two are sent and the third is halfway in, its box bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row; the hit is the box whose rest
 * centre is nearest the pointer's screen x.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 24, X0 = 6, ZB = 16, ZT = 36, SY = 13, IN = 0.8, OUT = 18, REST = [IN, IN, 7, OUT, OUT], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  const X1 = X0 + (N - 1) * STEP + 10;
  fit(C, [[-44, -6, -4], [X1, 30, -4], [X1, -6, -4], [-44, 30, -4], [X0, SY, ZT + OUT], [-40, -2, 32]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the base and the mailing machine: body, feed rollers, a letter stack and the out lip
  block(-46, -8, X1, 30, 4, 1.6, -4, 0);
  const mach = block(-40, -2, -8, 26, 4, 1.4, 0, 24);
  mk("path", { class: "nf lo", d: seg(P(-36, 26, 8), P(-12, 26, 8)) + seg(P(-36, 26, 11), P(-12, 26, 11)) + poly([P(-34, 26, 15), P(-26, 26, 15), P(-26, 26, 20), P(-34, 26, 20)]) }, mach.g);
  [[-35, 2, -13, 22], [-34, 3, -14, 21], [-35, 2.5, -13, 21.5]].forEach(([a, b, c, d], k) => block(a, b, c, d, 1.2, 0.5, 24 + k * 2.4, 26.4 + k * 2.4));
  block(-8, 6, -1, 18, 1.4, 0.6, 9, 11);

  const boxes = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP;
    block(x - 2, SY - 2, x + 2, SY + 2, 1.4, 0.6, 0, ZB);
    const body = block(x - 7.5, 4, x + 7.5, 22, 3.5, 1.2, ZB, ZT);
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x - 5, SY - 0.9, x + 5, SY + 0.9, 0.9, 2), ZT)) + poly([P(x - 5, 22, ZB + 3), P(x + 5, 22, ZB + 3), P(x + 5, 22, ZT - 4), P(x - 5, 22, ZT - 4)]) }, body.g);
    const lg = mk("g", {}, g), fg = mk("g", {}, g);
    boxes.push({ k, x, body, env: mk("path", { class: "sil" }, lg), flap: mk("path", { class: "nf lo" }, lg), flag: mk("path", {}, fg), v: tween(REST[k]), last: NaN });
  }

  function draw(b, v) {
    if (v === b.last) return;
    b.last = v;
    const x = b.x, zt = ZT + v, c = [];
    for (const y of [SY - 0.7, SY + 0.7]) c.push(P(x - 5, y, ZT), P(x + 5, y, ZT), P(x + 5, y, zt), P(x - 5, y, zt));
    b.env.setAttribute("d", poly(hull(c)));
    b.flap.setAttribute("d", v > 5 ? open([P(x - 5, SY + 0.7, zt), P(x, SY + 0.7, zt - 4), P(x + 5, SY + 0.7, zt)]) : "");
    const th = (1 - clamp((v - IN) / (OUT - IN), 0, 1)) * Math.PI / 2, dy = -Math.cos(th), dz = Math.sin(th), py = Math.sin(th), pz = Math.cos(th);
    const F = (t, w) => P(x + 7.9, 16 + t * dy + w * py, 25 + t * dz + w * pz);
    b.flag.setAttribute("d", poly([F(-1, -0.9), F(7, -0.9), F(7, -1.6), F(12, -1.6), F(12, 3.6), F(7, 3.6), F(7, 0.9), F(-1, 0.9)]));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    boxes.forEach((b) => { draw(b, tval(b.v, now)); if (!tdone(b.v, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT);
    if (x < X0 - 16 || x > X1 + 12 || y < -16 || y > 40) return -1;
    let best = 0, d = Infinity;
    boxes.forEach((b, k) => { const e = Math.abs(P(b.x, SY, ZT)[0] - sx); if (e < d) { d = e; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    boxes.forEach((b, k) => {
      tset(b.v, a < 0 ? REST[k] : k <= a ? IN : OUT, now, a < 0 ? 0 : Math.abs(k - a) * stag);
      b.body.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " sent";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "emailnewsletter",
  means: "A mailing machine beside a row of post boxes: letters drop into every box up to the pointer and their flags rise.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[160, 107], [226, 140], [292, 174], null],
  mount,
});
