/**
 * Bow drill: a fireboard with a notch, a spindle standing on it under a
 * bearing block, and a bow whose string is wrapped round the spindle. The
 * pointer's place along the board draws the bow on a spring, and the
 * spindle turns with it, as the string rolls it. At rest the bow is drawn
 * back a little and the ember in the notch is bright. The slider is the
 * length of the stroke.
 *
 * The pattern: one continuous value (a spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, flatDot, open, place, poly, prism, proj, rings, unproj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 44, BY = 15, BZ = 6, RS = 3.6, ZB = 32, ZT = 60, L = 44, YB = 9, BOW = 8, REST = -10, REACH = 22;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const cyl = (r, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { u: r * Math.cos(a), v: r * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-L - REACH, YB, ZB], [L + REACH, YB + BOW, ZB], [0, 0, ZT + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the fireboard, its notch on the near edge, and the ember in it
  const [br, bi] = rings(-BX, -BY, BX, BY, 4, 1.4);
  const board = solid(g);
  put(board, prism(P, front, br, bi, 0, BZ));
  mk("path", { class: "nf lo", d: open([P(-3, BY, BZ), P(0, 4, BZ), P(3, BY, BZ)]) + seg(P(0, 4, BZ), P(0, 0, BZ)) }, board.g);
  const ember = flatDot(g, C, 1.8, "dot");
  place(ember, P(0, BY - 2, BZ));
  // the spindle, its turning mark, and the bearing block
  put(solid(g), prism(P, front, cyl(RS, 24), null, BZ, ZT));
  const mark = mk("path", { class: "nf lo" }, g);
  const [kr, ki] = rings(-10, -7, 10, 7, 4, 1.2);
  put(solid(g), prism(P, front, kr, ki, ZT, ZT + 8));
  // the string and the bow, in front
  const str = mk("path", { class: "nf lo" }, g);
  const bow = mk("path", { class: "sil" }, g);

  const s = spring(REST);
  let last = NaN, over = null;

  function draw() {
    const o = Math.round(s.x * 50) / 50;
    if (o === last) return;
    last = o;
    const up = [], dn = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 12 - 1, x = o + t * L, y = YB + BOW * (1 - t * t), h = 1.3 + 1.1 * clamp((t - 0.45) * 4, 0, 1);
      up.push(P(x, y, ZB + h)); dn.unshift(P(x, y, ZB - h));
    }
    bow.setAttribute("d", poly(up.concat(dn)));
    const wrap = [];
    for (let i = 0; i <= 8; i++) { const a = Math.PI - (i / 8) * Math.PI; wrap.push(P(RS * Math.cos(a), RS * Math.sin(a), ZB)); }
    str.setAttribute("d", open([P(o - L, YB, ZB)].concat(wrap, [P(o + L, YB, ZB)])));
    let d = "";
    for (const k of [0, 1, 2]) {
      const a = o / RS + (k * Math.PI * 2) / 3, nx = Math.cos(a), ny = Math.sin(a);
      if (nx + ny > 0.2) d += seg(P(RS * nx, RS * ny, BZ + 2), P(RS * nx, RS * ny, ZB - 3)) + seg(P(RS * nx, RS * ny, ZB + 3), P(RS * nx, RS * ny, ZT - 2));
    }
    mark.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function setOver(x) {
    over = x;
    s.t = x === null ? REST : clamp(x * 0.6, -REACH, REACH) * len;
    bow.classList.toggle("hi", x !== null);
    ember.setAttribute("class", x === null ? "dot" : "dot off");
    read.textContent = x === null ? "rest" : Math.round(Math.abs(s.t) * 30) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      setOver(Math.abs(x) > BX + 30 || Math.abs(y) > BY + 30 ? null : x);
    },
    leave: () => setOver(null),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(null);
  draw();
  return { set: (v) => { len = v; if (over !== null) setOver(over); }, destroy: bag.dispose };
}

hairline({
  name: "bowdrill",
  means: "A bow drill: the pointer's place along the board draws the bow, and the string rolls the spindle round.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[117, 161], [260, 233], [308, 257], null],
  mount,
});
