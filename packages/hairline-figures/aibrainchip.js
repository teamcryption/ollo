/**
 * AI chip: a processor on gull-wing legs in its socket, under a stepped metal
 * lid. The cores inside are laid out like a brain seen from above, two
 * rounded halves with a cleft between. The pointer picks a core: the lid
 * lifts clear, that core stands up tallest, and the ones around it rise less
 * with distance, spreading out from it. At rest the lid floats a little off,
 * bright. The slider is the stagger.
 *
 * The pattern: a field with a falloff; tweens per core; the hit is on the
 * cores' resting plane, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, ringAt, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const A = 96, Z0 = 8, Z1 = 13, REST = 15, UP = 53, M = 48;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [A, 0, 0], [0, A, 0], [A, A, 0], [18, 18, Z1 + UP + 8], [18, 78, Z1 + UP + 8]], 200, 164);
  const P = proj(C), front = facing(C), o = P(0, 0, 0);
  const g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(to), [q, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, q, i, z0, z1));
    return s;
  };

  box(g, 0, 0, A, A, 0, Z0, 6, 2);                         // the socket
  for (const [x, y] of [[6, 6], [A - 6, 6], [6, A - 6], [A - 6, A - 6]]) place(flatDot(g, C, 1.7, "dot off"), P(x, y, Z0));
  // a leg: out of the package's side, down, and a flat foot on the socket
  const legs = (side) => {
    for (let k = 0; k < 8; k++) {
      const v = 17.5 + k * 8, prof = [[0, 11.5], [4, 11.5], [5.5, Z0 + 0.4], [8.5, Z0 + 0.4]];
      const pt = (d, w, z) => { const e = side > 0 ? 82 + d : 14 - d; return [e, w, z]; };
      for (const f of side > 0 ? [0, 1] : [0, 1]) {
        const q = (w) => prof.map(([d, z]) => { const p = pt(d, w, z); return f ? P(p[1], p[0], p[2]) : P(...p); });
        mk("path", { d: poly(q(v).concat(q(v + 4.5).reverse())) }, g);
      }
    }
  };
  legs(-1);
  box(g, 14, 14, 82, 82, Z0, Z1, 4, 1.4);
  legs(1);

  // the cores: two halves of three columns, each half rounded off at its ends
  const cores = [], ROWS = [[1, 5], [0, 6], [0, 6]];
  for (const s of [-1, 1]) for (let c = 0; c < 3; c++) {
    const [a, b] = ROWS[2 - c];
    for (let r = a; r <= b; r++) cores.push({ x: M + s * (6.2 + c * 8.6), y: M + (r - 3) * 8.2 });
  }
  cores.sort((p, q) => p.x + p.y - q.x - q.y);
  cores.forEach((c, i) => {
    c.n = i + 1; c.rest = 1.5 + 3 * Math.exp(-((c.x - 62) ** 2 + (c.y - 60) ** 2) / 260);
    c.el = solid(g); c.r = rings(c.x - 3.7, c.y - 3.5, c.x + 3.7, c.y + 3.5, 1.8, 1);
    c.h = tween(c.rest); c.last = NaN;
  });

  // the lid, with dashed drops behind it at its left and right corners
  const drops = mk("path", { class: "dash" }, g);
  const lid = mk("g", {}, g);
  const edge = box(lid, 18, 18, 78, 78, 0, 2.6, 4, 1.4);
  const crown = box(lid, 23, 23, 73, 73, 2.6, 7, 5, 1.6);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(34, 34, 62, 62, 4, 5), 7)) + poly(ringAt(P, circ(1.8, 16).map((q) => ({ ...q, u: q.u + 29, v: q.v + 67 })), 7)) }, lid);
  const lift = tween(REST);
  let lastL = NaN;

  const B = register(stage, (_dt, now) => {
    let m = !tdone(lift, now);
    const l = tval(lift, now);
    if (l !== lastL) {
      lastL = l;
      lid.setAttribute("transform", `translate(0 ${(P(0, 0, Z1 + l)[1] - o[1]).toFixed(2)})`);
      drops.setAttribute("d", [[19.5, 76.5], [76.5, 19.5]].map(([x, y]) => seg(P(x, y, Z1), P(x, y, Z1 + l))).join(""));
    }
    for (const c of cores) {
      const h = tval(c.h, now);
      if (!tdone(c.h, now)) m = true;
      if (h === c.last) continue;
      c.last = h;
      put(c.el, prism(P, front, c.r[0], c.r[1], Z1, Z1 + h));
    }
    return m;
  });
  bag.add(B.unregister);

  let act = undefined;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a || act;
    act = a;
    for (const c of cores) {
      const d = from ? Math.hypot(c.x - from.x, c.y - from.y) / 8.4 : 0;
      tset(c.h, a ? (c === a ? 15 : 1.5 + 9 * Math.exp(-d * d / 5)) : c.rest, now, d * stag);
      c.el.sil.classList.toggle("hi", c === a);
    }
    tset(lift, a ? UP : REST, now, 0);
    edge.sil.classList.toggle("hi", !a); crown.sil.classList.toggle("hi", !a);
    read.textContent = a ? "core " + a.n : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z1 + 2);
      if (Math.min(x, y) < -2 || Math.max(x, y) > A + 4) return setActive(null);
      setActive(cores.reduce((b, c) => (Math.hypot(c.x - x, c.y - y) < Math.hypot(b.x - x, b.y - y) ? c : b)));
    },
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aibrainchip",
  means: "An AI chip in its socket: the lid lifts off a two-lobed field of cores, like a brain, and the core under the pointer stands tallest.",
  rules: [1, 2, 3, 5],
  range: [0, 35, 60],
  tour: [[200, 190], [160, 205], [225, 215], null],
  mount,
});
