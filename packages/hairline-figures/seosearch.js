/**
 * Search results: a browser window as a slab, with its bar of dots, a search
 * field, five results standing below it in order of rank, the first the tallest,
 * and a magnifying glass lying beside them. The pointer picks a result:
 * it lifts over the others to first place and grows, and those it passed step
 * down one, staggered from it. At rest the first result is bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on each
 * place's own resting top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, hull, lerp, open, place, poly, prism, proj, rings, ringAt, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, Y1 = -11, STEP = 13, HT = [15, 11.5, 8.5, 5.5, 3], LEN = [58, 46, 52, 38, 45], X0 = -37, D = 4.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-43, -50, -5], [43, -50, -5], [43, 50, -5], [-43, 50, -5], [-43, -50, 2]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-43, -50, 43, 50, 7, 1.6);
  const slab = solid(g);
  put(slab, prism(P, front, sr, si, -5, 0));
  // the window's bar: three dots, and the rule under it
  mk("path", { class: "nf lo", d: seg(P(-42, -39, 0), P(42, -39, 0)) }, slab.g);
  [-36, -30, -24].forEach((x) => place(flatDot(slab.g, C, 1.5, "dot m"), P(x, -44.5, 0)));
  // the search field, with its typed line and its button
  const field = rings(-37, -35, 37, -24, 5.5, 1);
  put(solid(g), prism(P, front, field[0], field[1], 0, 3));
  mk("path", { class: "nf lo", d: seg(P(-30, -29.5, 3), P(2, -29.5, 3)) + seg(P(24, -33.8, 3), P(24, -25.2, 3)) }, g);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const row = mk("g", {}, g);
  const bars = LEN.map((len, k) => {
    const s = solid(row);
    return { k, len, s, marks: mk("path", { class: "nf lo" }, s.g), place: tween(k), grow: tween(0), from: k, to: k, key: "" };
  });
  // the glass, lying in front of the results: handle, rim, lens and its glint
  const gx = 30.5, gy = 17, ZG = 4, cap = (y, z) => ringAt(P, at(circ(2.7, 20), gx, y), z);
  const bar = (z) => cap(gy + 12, z).concat(cap(gy + 27, z));
  put(solid(g), { sil: poly(hull(bar(0).concat(bar(ZG)))), crease: "" });
  put(solid(g), prism(P, front, at(circ(11, 56), gx, gy), null, 0, ZG));
  mk("path", { class: "", d: poly(ringAt(P, at(circ(8, 48), gx, gy), ZG)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, at(circ(5.4, 48).slice(22, 34), gx, gy), ZG)) }, g);
  const height = (p) => { const i = clamp(Math.floor(p), 0, N - 2); return lerp(HT[i], HT[i + 1], clamp(p - i, 0, 1)); };
  let act = -2, order = "";

  function draw(b, now) {
    const p = tval(b.place, now), gr = tval(b.grow, now), key = p.toFixed(3) + "," + gr.toFixed(3);
    if (key === b.key) return;
    b.key = key;
    b.y = Y1 + p * STEP;
    // the result that changes places most goes over the others
    const far = Math.abs(b.to - b.from), z = far > 1 ? 24 * Math.sin(Math.PI * clamp((p - b.from) / (b.to - b.from), 0, 1)) : 0;
    const x1 = X0 + b.len + 8 * gr, top = z + height(p) + 10 * gr;
    const [r, i] = rings(X0, b.y - D, x1, b.y + D, 2.4, 1);
    put(b.s, prism(P, front, r, i, z, top));
    b.marks.setAttribute("d", poly(ringAt(P, at(circ(2.2, 20), X0 + 6, b.y), top)) + seg(P(X0 + 12, b.y - 1.4, top), P(x1 - 8, b.y - 1.4, top)) + seg(P(X0 + 12, b.y + 1.6, top), P(x1 - 20, b.y + 1.6, top)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bars) { draw(b, now); if (!tdone(b.place, now) || !tdone(b.grow, now)) m = true; }
    const ord = [...bars].sort((p, q) => p.y - q.y), key = ord.map((b) => b.k).join("");
    if (key !== order) { order = key; ord.forEach((b) => row.append(b.s.g)); }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = STEP * 0.9;
    for (let s = 0; s < N; s++) {
      const [x, y] = unproj(C, sx, sy, HT[s]), d = Math.abs(y - (Y1 + s * STEP));
      if (x > -48 && x < 46 && d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    bars.forEach((b, k) => {
      const to = a < 0 || k > a ? k : k === a ? 0 : k + 1, delay = Math.abs(k - from) * stag;
      if (to !== b.to) { b.from = tval(b.place, now); b.to = to; }
      tset(b.place, to, now, delay);
      tset(b.grow, k === a ? 1 : 0, now, delay);
      b.s.sil.classList.toggle("hi", k === Math.max(a, 0));
    });
    read.textContent = a < 0 ? "rest" : "rank " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "seosearch",
  means: "A page of search results in order of rank: the one under the pointer goes over the others to first place.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[181, 140], [140, 172], [119, 188], null],
  mount,
});
