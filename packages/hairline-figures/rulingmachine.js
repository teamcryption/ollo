/**
 * Ruling machine: a long table with a sheet on it, and a bank of five pens
 * hung from a bar on two posts across the table. The pointer picks the pen
 * nearest it across the sheet: the pens lower, spreading out from that one,
 * and the sheet travels under them toward the pointer, each lowered pen
 * drawing its line as it goes. At rest one pen is down on a short line,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a row (riffle) plus a continuous travel on a
 * spring; the hit is the pointer on the table's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, YS = [-16, -8, 0, 8, 16], PX = 8, TOP = 6, UP = [12, 15, 0.4, 14, 11], FAV = 2, BAR = 30, TRMAX = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value, act = -2;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-48, -32, 0], [48, 32, 0], [48, -32, 0], [-48, 32, 0], [PX, -32, BAR + 4], [PX, 32, BAR + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };

  // back to front: far post, table, sheet, lines, pens, near post, bar
  box(solid(g), PX - 3, -32, PX + 3, -26, 0, BAR, 2);
  box(solid(g), -48, -24, 48, 24, 0, TOP, 4, 1.2);
  const sheet = solid(g), lines = mk("path", { class: "nf" }, g);
  const pens = YS.map((y, k) => ({ k, y, s: solid(g), z: tween(UP[k]) }));
  box(solid(g), PX - 3, 26, PX + 3, 32, 0, BAR, 2);
  box(solid(g), PX - 4, -32, PX + 4, 32, BAR, BAR + 4, 2);

  const tr = spring(6);
  let last = "";
  function draw(now) {
    const zs = pens.map((p) => tval(p.z, now)), key = tr.x.toFixed(2) + zs.map((z) => z.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = tr.x;
    box(sheet, -38 + x, -21, 12 + x, 21, TOP, TOP + 0.6, 1.5, 0.6);
    let d = "", n = 0;
    pens.forEach((p, k) => {
      const down = clamp(1 - zs[k] / 6, 0, 1);
      if (down > 0.5) n++;
      if (down > 0.02) d += seg(P(PX, p.y, TOP + 0.7), P(PX + Math.min(x, 12 + x - PX) * down, p.y, TOP + 0.7));
      box(p.s, PX - 1.6, p.y - 1.6, PX + 1.6, p.y + 1.6, TOP + 0.7 + zs[k], BAR, 1.6, 0.5);
    });
    lines.setAttribute("d", d);
    read.textContent = act < 0 ? "rest" : n + " lines";
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(tr, dt);
    draw(now);
    return m || pens.some((p) => !tdone(p.z, now));
  });
  bag.add(B.unregister);

  function setActive(a, x) {
    tr.t = a < 0 ? 6 : clamp(x - PX + 14, 8, TRMAX);
    if (a !== act) {
      const now = performance.now(), from = a >= 0 ? a : act;
      act = a;
      pens.forEach((p, k) => {
        tset(p.z, a < 0 ? UP[k] : 0.4, now, from < 0 ? 0 : Math.abs(k - from) * stag);
        p.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
      });
    }
    last = "";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -60 || x > 70 || Math.abs(y) > 34) return setActive(-1);
    setActive(clamp(Math.round((y - YS[0]) / 8), 0, N - 1), x);
  }
  setActive(-1);
  bag.add(pointer(stage, { move, leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rulingmachine",
  means: "A ruling machine: the pens lower, spreading from the one nearest the pointer, and the sheet travels under them drawing lines.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[220, 190], [180, 160], [240, 227], null],
  mount,
});
