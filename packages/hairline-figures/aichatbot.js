/**
 * AI chatbot: a friendly robot head on a post, its eyes and antenna on top,
 * beside a stack of five chat slabs, bot and user turns offset in turn, each
 * with a short tail and a few dim lines. The pointer picks a slab by height:
 * it slides out toward the reader, its neighbours ease out after it. At rest
 * the newest reply is half out, bright. The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle); the pick is the slab whose
 * resting middle is nearest the pointer on screen.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, SH = 4.5, PITCH = 10, Z0 = 4, OUT = 16, FAV = 3;
const XS = [[34, 70], [42, 78], [34, 70], [42, 78], [34, 70]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-2, -2, -4], [84, 46, -4], [84, -2, -4], [-2, 46 + OUT, -4], [10, 18, 52], [60, 8, Z0 + N * PITCH], [60, 30 + OUT, Z0 + N * PITCH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the base, the robot's post and head with eyes, mouth and antenna
  block(-2, -2, 84, 46, 6, 1.6, -4, 0);
  block(4, 12, 18, 26, 6, 1, 0, 3);
  block(8, 16, 14, 22, 2.5, 0.8, 3, 18);
  const head = block(0, 6, 22, 30, 7, 1.6, 18, 40);
  const eye = (cx) => poly(circ(2.6, 16).map((q) => P(cx + q.u, 30, 30 + q.v)));
  mk("path", { class: "nf lo", d: eye(6) + eye(16) + seg(P(7, 30, 23.5), P(15, 30, 23.5)) + seg(P(11, 18, 40), P(11, 18, 47)) }, head.g);
  put(solid(g), prism(P, front, circ(2.4, 16).map((q) => ({ ...q, u: q.u + 11, v: q.v + 18 })), circ(1.4, 16).map((q) => ({ ...q, u: q.u + 11, v: q.v + 18 })), 47, 50));

  // the slabs, bottom to top: each a rounded slab with a tail and two dim lines
  const slabs = XS.map(([x0, x1], k) => {
    const el = solid(g), lines = mk("path", { class: "nf lo" }, el.g);
    return { k, x0, x1, z: Z0 + k * PITCH, el, lines, y: tween(k === FAV ? 8 : k === N - 1 ? 2 : 0), last: NaN };
  });
  function draw(s, y) {
    if (y === s.last) return;
    s.last = y;
    const [o, i] = rings(s.x0, 8 + y, s.x1, 32 + y, 7, 1.2);
    const bot = s.k % 2 === 0, tx = bot ? s.x0 + 2 : s.x1 - 2, z0 = s.z, z1 = s.z + SH;
    const tail = [[tx, 32 + y + 5], [tx + (bot ? 9 : -9), 32 + y - 2], [tx + (bot ? 1 : -1), 32 + y - 4]];
    const pts = ringAt(P, o, z0).concat(ringAt(P, o, z1));
    for (const [x, yy] of tail) pts.push(P(x, yy, z0), P(x, yy, z1));
    put(s.el, { sil: poly(HL.hull(pts)), crease: prism(P, front, o, i, z0, z1).crease });
    const L = (u0, u1, v) => seg(P(u0, v + y, z1), P(u1, v + y, z1));
    s.lines.setAttribute("d", L(s.x0 + 7, s.x1 - 7, 16) + L(s.x0 + 7, s.x1 - 15, 22));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of slabs) { draw(s, tval(s.y, now)); if (!tdone(s.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The slab whose resting middle is nearest the pointer on screen; -1 away from the stack. */
  const mids = slabs.map((s) => P((s.x0 + s.x1) / 2, 20, s.z + SH));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot((m[0] - sx) * 0.4, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][0] - sx) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    slabs.forEach((s, k) => {
      const d = Math.abs(k - a);
      const y = a < 0 ? (k === FAV ? 8 : k === N - 1 ? 2 : 0) : d === 0 ? OUT : d === 1 ? 5 : 1;
      tset(s.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " replies";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aichatbot",
  means: "A robot head beside a stack of chat slabs: the reply under the pointer slides out, its neighbours ease out after it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[238, 104], [253, 134], [253, 179], null],
  mount,
});
