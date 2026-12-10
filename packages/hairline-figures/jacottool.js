/**
 * Jacot tool: a watchmaker's pivot-burnishing lathe. A low bed carries two
 * headstocks, the near one with its runner, a disc of graded holes; an arbor
 * lies between them with a ferrule, and a bow's string is wrapped round the
 * ferrule. The pointer's place along the bed draws the bow on a spring, and
 * the ferrule turns as the string rolls it. At rest the bow is drawn back a
 * little and the hole in use on the runner is bright. The slider is the
 * length of the stroke.
 *
 * The pattern: one continuous value (a spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 18, BY = 34, ZA = 26, RF = 4.5, YF = 2, L = 30, ARC = 8, REST = -9, REACH = 20, RR = 11;
const yring = (P, x, y, z, r, n = 24) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x + r * Math.cos(a), y, z + r * Math.sin(a)); });
const ycyl = (P, x, z, y0, y1, r) => poly(hull(yring(P, x, y0, z, r).concat(yring(P, x, y1, z, r))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 3);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-L - REACH, YF, ZA + RF + 4 + ARC + 2], [L + REACH, YF, ZA], [0, BY, ZA + RR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bed, and the far headstock
  const [br, bi] = rings(-BX, -BY, BX, BY, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  const [fr, fi] = rings(-7, -BY + 3, 7, -BY + 11, 2.4, 1);
  put(solid(g), prism(P, front, fr, fi, 7, ZA + 7));
  // the arbor, its ferrule, and the ferrule's turning mark
  mk("path", { class: "sil", d: ycyl(P, 0, ZA, -BY + 8, BY - 8, 1.2) }, g);
  mk("path", { class: "sil", d: ycyl(P, 0, ZA, YF - 3, YF + 3, RF) }, g);
  mk("path", { class: "nf lo", d: poly(yring(P, 0, YF + 3, ZA, RF)) }, g);
  const mark = mk("path", { class: "nf lo" }, g);
  // the string and the bow
  const str = mk("path", { class: "nf lo" }, g);
  const bow = mk("path", { class: "sil" }, g);
  // the near headstock, and its runner with the graded holes
  const [nr, ni] = rings(-7, BY - 11, 7, BY - 3, 2.4, 1);
  put(solid(g), prism(P, front, nr, ni, 7, ZA + 7));
  mk("path", { class: "sil", d: ycyl(P, 0, ZA, BY - 3, BY - 1, RR) }, g);
  const holes = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.4, r = 0.7 + k * 0.12;
    holes.push(mk("path", { class: "nf lo", d: poly(yring(P, 7 * Math.cos(a), BY - 1, ZA + 7 * Math.sin(a), r, 10)) }, g));
  }
  const used = holes[3];

  const s = spring(REST);
  let last = NaN, over = null;

  function draw() {
    const o = Math.round(s.x * 50) / 50;
    if (o === last) return;
    last = o;
    const up = [], dn = [], zb = ZA + RF + 4;
    for (let i = 0; i <= 24; i++) {
      const t = i / 12 - 1, x = o + t * L, z = zb + ARC * (1 - t * t), h = 1.2 + 1 * clamp((t - 0.45) * 4, 0, 1);
      up.push(P(x, YF, z + h)); dn.unshift(P(x, YF, z - h));
    }
    bow.setAttribute("d", poly(up.concat(dn)));
    const wrap = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; wrap.push(P(RF * Math.cos(a), YF, ZA + RF * Math.sin(a))); }
    str.setAttribute("d", open([P(o - L, YF, zb)].concat(wrap, [P(o + L, YF, zb)])));
    const a = o / RF;
    mark.setAttribute("d", seg(P(0, YF + 3, ZA), P(RF * 0.8 * Math.cos(a), YF + 3, ZA + RF * 0.8 * Math.sin(a))));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function setOver(x) {
    over = x;
    s.t = x === null ? REST : clamp(x * 0.8, -REACH, REACH) * len;
    bow.classList.toggle("hi", x !== null);
    used.setAttribute("class", x === null ? "nf hi" : "nf lo");
    read.textContent = x === null ? "rest" : Math.round(Math.abs(s.t) * 40) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      setOver(Math.abs(x) > BX + 40 || Math.abs(y) > BY + 16 ? null : x);
    },
    leave: () => setOver(null),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(null);
  draw();
  return { set: (v) => { len = v; if (over !== null) setOver(over); }, destroy: bag.dispose };
}

hairline({
  name: "jacottool",
  means: "A Jacot tool: the pointer's place along the bed draws the bow, and the string spins the arbor in its runner.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[204, 245], [130, 185], [290, 265], null],
  mount,
});
