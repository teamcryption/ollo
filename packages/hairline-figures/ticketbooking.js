/**
 * Ticket booking: a phone lying flat with a small raked auditorium standing
 * on its screen, seats facing a stage, and a ticket feeding out of its end.
 * The pointer picks a seat: it rises on its block, the seats round it rise
 * less, and the ticket slides out. At rest the rows are raked, one seat a
 * little proud and bright. The slider is the stagger.
 *
 * The pattern: one of many on a stepped grid; the hit unprojects onto each
 * seat's own resting top.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 108, PY = 68, H = 6, TX = [8, 33, 58], TH = [14, 7, 0.1], CY = [7, 27, 47], W = 14, LIFT = 20, FAV = 4, T0 = 22, T1 = 46;
const restOf = (k) => (k === FAV ? 7 : 0), floor = (r) => H + TH[r];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, PY, 0], [0, 0, 0], [PX + T1, 14, 0], [PX + T1, 54, 0], [TX[0] + 4, CY[0], H + TH[0] + LIFT + 15]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the ticket: a strip with a notched tear line, drawn only as far as it is out
  const tk = mk("g", {}, g), under = mk("path", { class: "sil" }, tk), face = mk("path", { class: "sil" }, tk);
  const tear = mk("path", { class: "nf dash" }, tk), bars = mk("path", { class: "nf lo" }, tk);
  const out = tween(T0);
  let tLast = NaN;
  function drawTicket(t) {
    if (t === tLast) return;
    tLast = t;
    const e = PX + t, n = e - 12, a = 14, b = 54, pts = [[PX - 1, a]];
    for (let i = 0; i <= 8; i++) { const q = Math.PI - (i / 8) * Math.PI; pts.push([n + 3 * Math.cos(q), a + 3 * Math.sin(q)]); }
    pts.push([e - 1.5, a], [e, a + 1.5], [e, b - 1.5], [e - 1.5, b]);
    for (let i = 0; i <= 8; i++) { const q = (i / 8) * Math.PI; pts.push([n + 3 * Math.cos(q), b - 3 * Math.sin(q)]); }
    pts.push([PX - 1, b]);
    under.setAttribute("d", poly(pts.map(([x, y]) => P(x, y, 0))));
    face.setAttribute("d", poly(pts.map(([x, y]) => P(x, y, 2.4))));
    tear.setAttribute("d", seg(P(n, a + 5, 2.4), P(n, b - 5, 2.4)));
    let d = "";
    for (const y of [22, 26, 29, 35, 38, 43, 46]) d += seg(P(n + 4, y, 2.4), P(e - 3, y, 2.4));
    for (const [k, y] of [[6, 46], [11, 34]]) if (n - k > PX + 2) d += seg(P(n - k, 22, 2.4), P(n - k, y, 2.4));
    bars.setAttribute("d", d);
  }

  // the phone, its glass, the stage at the near end
  box(g, 0, 0, PX, PY, 0, H, 10, 1.4);
  mk("path", { class: "nf lo", d: poly(rings(3.5, 3.5, PX - 3.5, PY - 3.5, 7, 1)[0].map((q) => P(q.u, q.v, H))) }, g);
  box(g, 89, 12, 101, 56, H, H + 3.5, 5, 1.2);

  // the seats, far row first: a raked step per row, then seats on posts
  const seats = [], parts = [[0, 0, 4.6, W, 16, 2.2], [4, 0.4, 17, W - 0.4, 5.5, 3]];
  for (let r = 0; r < 3; r++) {
    if (r < 2) box(g, TX[r], 3.5, TX[r] + 25, PY - 3.5, H, floor(r), 3, 1.2);
    for (let c = 0; c < 3; c++) {
      const sg = mk("g", {}, g), k = r * 3 + c;
      seats.push({ k, r, c, x: TX[r] + 4, y: CY[c], post: solid(sg), up: parts.map(() => solid(sg)), z: tween(restOf(k)), last: NaN });
    }
  }
  function draw(s, z) {
    if (z === s.last) return;
    s.last = z;
    const f = floor(s.r), [po, pi] = rings(s.x + 4, s.y + 3, s.x + 14, s.y + W - 3, 3, 1);
    put(s.post, prism(P, front, po, pi, f, f + z + 0.1));
    parts.forEach(([x0, y0, x1, y1, h, r], i) => {
      const [o, n] = rings(s.x + x0, s.y + y0, s.x + x1, s.y + y1, r, 0.9);
      put(s.up[i], prism(P, front, o, n, f + z, f + z + h));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(out, now);
    drawTicket(tval(out, now));
    for (const s of seats) { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 17;
    for (const s of seats) {
      const [x, y] = unproj(C, sx, sy, floor(s.r) + restOf(s.k) + 8), d = Math.hypot(x - s.x - 9, y - s.y - W / 2);
      if (d < bd) { bd = d; best = s.k; }
    }
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const dist = (s, j) => Math.hypot(s.r - seats[j].r, s.c - seats[j].c);
    for (const s of seats) {
      const d = a < 0 ? 0 : dist(s, a);
      tset(s.z, a < 0 ? restOf(s.k) : d === 0 ? LIFT : d < 1.1 ? 7 : d < 1.6 ? 3 : 0, now, from < 0 ? 0 : dist(s, from) * stag);
      const on = s.k === (a < 0 ? FAV : a);
      for (const u of s.up) u.sil.classList.toggle("hi", on);
    }
    tset(out, a < 0 ? T0 : T1, now, 0);
    read.textContent = a < 0 ? "rest" : "seat " + (seats[a].r + 1) + "·" + (seats[a].c + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ticketbooking",
  means: "A seat map standing on a phone: the seat under the pointer rises, its neighbours rise less, and the ticket slides out.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[162, 111], [169, 144], [175, 199], null],
  mount,
});
