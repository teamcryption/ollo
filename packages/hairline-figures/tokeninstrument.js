/**
 * Token instrument: a single-line token cabinet, a rounded case with a
 * release knob on its top, three slots in its front and a shelf under them,
 * and a round token in each slot. The pointer picks a slot by where it is
 * along the cabinet: that token slides far out onto the shelf, its neighbours
 * a little, staggered from it. At rest one token sits half out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of a single row, picked by the rest centres' screen x;
 * tokens reorder by depth as they slide.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, D = 24, H = 44, ZS = 12, R = 6.5, TH = 2, XS = [12, 29, 46], REST = [2, 10, 4], FAV = 1, OUT = 19;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  const ext = [[0, 0, 0], [W, D + 30, 0], [W, 0, 0], [0, D + 30, 0], [0, 0, H + 6], [W, D, H + 6]];
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sb = ext.map((p) => P(...p)), bx = sb.map((p) => p[0]), by = sb.map((p) => p[1]);
  const X0 = Math.min(...bx) - 10, X1 = Math.max(...bx) + 10, Y0 = Math.min(...by) - 10, Y1 = Math.max(...by) + 10;

  // the case, its release knob, the slots in its front and the shelf
  const [r, i] = rings(0, 0, W, D, 6, 1.4);
  put(solid(g), prism(P, front, r, i, 0, H));
  const [kr, ki] = rings(W / 2 - 4, D / 2 - 4, W / 2 + 4, D / 2 + 4, 4, 0.8);
  put(solid(g), prism(P, front, kr, ki, H, H + 6));
  const slots = XS.map((x) => poly(rrect(x - R - 1.5, ZS + 0.5, x + R + 1.5, ZS + TH + 3.5, 1.5, 4).map((q) => P(q.u, D, q.v))));
  mk("path", { class: "nf lo", d: slots.join("") }, g);
  const [sr, si] = rings(3, D, W - 3, D + 30, 3, 1);
  put(solid(g), prism(P, front, sr, si, ZS - 2.5, ZS));

  const tg = mk("g", {}, g);
  const toks = XS.map((x, k) => ({ k, x, s: solid(tg), o: tween(REST[k]), y: NaN }));
  let order = "";
  function draw(t, o) {
    const y = D + R + 0.5 + o;
    if (y === t.y) return false;
    t.y = y;
    const [a, b] = rings(t.x - R, y - R, t.x + R, y + R, R, 1);
    put(t.s, prism(P, front, a, b, ZS, ZS + TH));
    return true;
  }
  const B = register(stage, (_dt, now) => {
    let moving = false, changed = false;
    toks.forEach((t) => { if (draw(t, tval(t.o, now))) changed = true; if (!tdone(t.o, now)) moving = true; });
    if (changed) {
      const s = toks.slice().sort((p, q) => p.x + p.y - (q.x + q.y)), key = s.map((t) => t.k).join("");
      if (key !== order) { order = key; s.forEach((t) => tg.appendChild(t.s.g)); }
    }
    return moving;
  });
  bag.add(B.unregister);

  const cx = XS.map((x) => P(x, D + R, ZS)[0]);
  function hit(p) {
    if (!p || p[0] < X0 || p[0] > X1 || p[1] < Y0 || p[1] > Y1) return -1;
    let best = 0;
    cx.forEach((c, k) => { if (Math.abs(c - p[0]) < Math.abs(cx[best] - p[0])) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    toks.forEach((t, k) => {
      const o = a < 0 ? REST[k] : k === a ? OUT : Math.max(1, 7 - 4 * Math.abs(k - a));
      tset(t.o, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tok " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tokeninstrument",
  means: "A token instrument: the token in the slot under the pointer slides out onto the shelf, its neighbours a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[159, 176], [221, 215], [188, 231], null],
  mount,
});
