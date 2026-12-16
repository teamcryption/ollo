/**
 * Mellotron: a keyboard in its cabinet with the tape frame standing behind
 * it, a window showing one tape strip per key, each with its playback head.
 * The pointer presses a key and its strip runs: the further along the key,
 * the further the head has travelled down the tape, on a spring. At rest one
 * key is held part way through its tape, bright. The slider is the tape's
 * length in seconds.
 *
 * The pattern: one of many in a single row, picked on the keys' resting top
 * plane; a continuous value along the chosen key.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const NW = 12, WW = 9, GAP = 0.8, L = 34, KH = 6, DEP = 4.4, X1 = NW * WW, BACK = -36, PH = 44;
const BLK = [0, 1, 3, 4, 5], WZ0 = 13, WZ1 = 38, FAV = 2, RT = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let secs = value, act = -2, along = RT;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-8, BACK, -8], [X1 + 8, L + 4, -8], [X1 + 8, BACK, -8], [-8, L + 4, -8], [-8, BACK, PH], [X1 + 8, BACK, PH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  block(-8, BACK, X1 + 8, L + 4, 3, 1.3, -8, 0);
  const frame = block(-8, BACK, X1 + 8, -1.5, 3, 1.5, 0, PH);
  mk("path", { class: "lo", d: poly(rrect(4, WZ0, X1 - 4, WZ1, 2.5, 4).map((q) => P(q.u, -1.5, q.v))) }, frame.g);
  const strips = [];
  let tape = "";
  for (let k = 0; k < NW; k++) {
    const cx = (k + 0.5) * WW;
    tape += seg(P(cx, -1.5, WZ0 + 2.5), P(cx, -1.5, WZ1 - 2.5));
    strips.push({ cx, sp: spring(WZ1 - 3), head: null, drawn: NaN });
  }
  mk("path", { class: "nf lo", d: tape }, frame.g);
  for (const s of strips) s.head = mk("circle", { r: 1.9, class: "dot off" }, frame.g);
  block(-8, -1.5, -2, L + 4, 1.6, 0.6, 0, KH + 5);

  const keys = [];
  for (let k = 0; k < NW; k++) {
    const [o, i] = rings(k * WW + GAP / 2, 0, (k + 1) * WW - GAP / 2, L, 1.2, 0.8);
    keys.push({ o, i, el: solid(g), z: tween(k === FAV ? DEP * 0.8 : 0), last: NaN });
  }
  for (let k = 0; k < NW - 1; k++) if (BLK.includes(k % 7)) block((k + 1) * WW - 2.5, 0, (k + 1) * WW + 2.5, 21, 1.1, 0.7, KH - 0.5, KH + 5);
  block(X1 + 2, -1.5, X1 + 8, L + 4, 1.6, 0.6, 0, KH + 5);

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const key of keys) {
      const d = tval(key.z, now);
      if (!tdone(key.z, now)) m = true;
      if (d !== key.last) { key.last = d; put(key.el, prism(P, front, key.o, key.i, -d, KH - d)); }
    }
    for (const s of strips) {
      if (stepS(s.sp, dt)) m = true;
      const z = clamp(s.sp.x, WZ0 + 3, WZ1 - 3);
      if (z !== s.drawn) { s.drawn = z; place(s.head, P(s.cx, -1.5, z)); }
    }
    return m;
  });
  bag.add(B.unregister);

  function retarget(a) {
    const now = performance.now(), sel = a >= 0 ? a : FAV, t = a >= 0 ? along : RT;
    keys.forEach((key, k) => {
      tset(key.z, k === sel ? (a >= 0 ? DEP : DEP * 0.8) : 0, now, 0);
      key.el.sil.classList.toggle("hi", k === sel);
    });
    strips.forEach((s, k) => {
      s.sp.t = k === sel ? WZ1 - 3 - t * (WZ1 - WZ0 - 6) : WZ1 - 3;
      s.head.setAttribute("class", k === sel ? "dot" : "dot off");
    });
    act = a;
    read.textContent = a < 0 ? "rest" : (t * secs).toFixed(1) + " s";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], KH);
      const inside = x > -2 && x < X1 + 2 && y > -2 && y < L + 6;
      along = clamp(y / L, 0, 1);
      retarget(inside ? clamp(Math.floor(x / WW), 0, NW - 1) : -1);
    },
    leave: () => retarget(-1),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(-1);
  return { set: (v) => { secs = v; retarget(act); }, destroy: bag.dispose };
}

hairline({
  name: "mellotron",
  means: "A Mellotron: the key under the pointer goes down and its tape strip runs, further along the key, further down the tape.",
  rules: [1, 5, 8, 10],
  range: [4, 8, 12],
  tour: [[91, 172], [190, 221], [268, 221], null],
  mount,
});
