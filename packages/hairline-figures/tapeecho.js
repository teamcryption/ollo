/**
 * Tape echo: a low deck with a loop of tape standing on its top, run round two
 * guide posts at the back and past a row of heads at the front, the record
 * head first, then three playback heads. The pointer picks a playback head:
 * it turns bright and the tape runs on from the record head to it on a
 * spring, its splice marks travelling round the loop. At rest the record
 * head is bright. The slider is the tape speed.
 *
 * The pattern: a single row, picked by the rest screen x of each head (rule
 * 01); the tape's travel is a spring.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, rrect, ringAt, seg, circ, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const ZD = 14, ZT = 20, HX = [-20, -4, 10, 24], HY = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let speed = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-40, -30, 0], [40, 30, 0], [40, -30, 0], [-40, 30, 0], [0, 0, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-40, -30, 40, 30, 6, 1.6);
  put(solid(g), prism(P, front, dr, di, 0, ZD));
  // the guide posts at the back, then the tape loop round them
  for (const [x, y] of [[-26, -18], [26, -18]]) put(solid(g), prism(P, front, circ(3.4, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, ZD, ZT + 3));
  const loop = rrect(-30, -22, 30, HY - 1, 7, 10);
  mk("path", { class: "nf sil", d: poly(ringAt(P, loop, ZD + 1)) + poly(ringAt(P, loop, ZT)) }, g);
  const marks = mk("path", { class: "nf sil" }, g);
  const len = [0];
  for (let i = 1; i <= loop.length; i++) { const a = loop[i - 1], b = loop[i % loop.length]; len.push(len[i - 1] + Math.hypot(b.u - a.u, b.v - a.v)); }
  const L = len[loop.length];
  const at = (s) => {
    s = ((s % L) + L) % L;
    let i = 0; while (len[i + 1] < s) i++;
    const a = loop[i], b = loop[(i + 1) % loop.length], t = (s - len[i]) / (len[i + 1] - len[i]);
    return [a.u + (b.u - a.u) * t, a.v + (b.v - a.v) * t];
  };
  // the heads in front of the tape, record head first, and the capstan
  const heads = HX.map((x) => { const s = solid(g), [r, i] = rings(x - 3.5, HY, x + 3.5, HY + 5, 1.6, 0.6); put(s, prism(P, front, r, i, ZD, ZT + 2)); return s; });
  put(solid(g), prism(P, front, circ(2.4, 16).map((q) => ({ ...q, u: q.u + 33, v: q.v + HY - 2 })), null, ZD, ZT + 4));
  const sx = HX.map((x) => P(x, HY + 2.5, ZT)[0]);
  const sp = spring(0);
  let last = NaN, pick = -1;
  function draw() {
    const s = Math.round(sp.x * 100) / 100;
    if (s === last) return;
    last = s;
    const d = [];
    for (let k = 0; k < 4; k++) {
      const [x0, y0] = at(s + (k * L) / 4), [x1, y1] = at(s + (k * L) / 4 + 7);
      d.push(poly([P(x0, y0, ZD + 2.5), P(x1, y1, ZD + 2.5), P(x1, y1, ZT - 1.5), P(x0, y0, ZT - 1.5)]));
    }
    marks.setAttribute("d", d.join(""));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function choose(k) {
    pick = k;
    sp.t = k > 0 ? (HX[k] - HX[0]) * 1.3 : 0;
    heads.forEach((h, i) => h.sil.classList.toggle("hi", i === (k > 0 ? k : 0)));
    read.textContent = k > 0 ? Math.round(((HX[k] - HX[0]) * 6) / speed) + " ms" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZD);
      if (Math.abs(x) > 46 || Math.abs(y) > 36) return choose(-1);
      let best = 1;
      for (let i = 1; i < HX.length; i++) if (Math.abs(sx[i] - p[0]) < Math.abs(sx[best] - p[0])) best = i;
      choose(best);
    },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  choose(-1);
  return { set: (v) => { speed = v; if (pick > 0) choose(pick); }, destroy: bag.dispose };
}

hairline({
  name: "tapeecho",
  means: "A tape echo: the pointer picks a playback head, and the tape loop runs on from the record head past it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 2],
  tour: [[88, 126], [218, 156], [312, 144], null],
  mount,
});
