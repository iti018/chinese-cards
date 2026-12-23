// Study picker, house button and show/hide pinyin
(() => {
  // ---------- House button, top left ----------
  const house = $("back");
  $("study").prepend(house);
  house.setAttribute("aria-label", "Back to Home");
  house.style.cssText = "width:48px;height:48px;padding:10px;align-self:flex-start;flex:none";
  house.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg>`;

  // ---------- Show / hide pinyin ----------
  const originalShow = show;
  show = (revealed = false) => {
    const finished = !queue.length;
    originalShow(revealed);
    $("hint").textContent = "Show pinyin";
    if (finished) $("message").textContent = "Finished! 加油!";
  };
  $("hint").onclick = () => {
    const visible = $("pinyin").textContent !== "";
    $("pinyin").textContent = visible ? "" : word(queue[0]).pinyin;
    $("hint").textContent = visible ? "Show pinyin" : "Hide pinyin";
  };

  // ---------- Choose what to study ----------
  $("start").insertAdjacentHTML("beforebegin", `
    <div class="box" style="display:flex;flex-direction:column;gap:10px">
      <label>Level <select id="pLevel"></select></label>
      <label>Words <select id="pKind">
        <option value="mix">Today's mix (reviews and new)</option>
        <option value="new">New words only</option>
        <option value="learned">Words I've studied</option>
        <option value="difficult">Difficult words</option>
        <option value="all">All words</option>
      </select></label>
      <label id="pSetRow">Set <select id="pSet"></select></label>
    </div>`);

  const pick = () => cfg.pick || (cfg.pick = { level:"", kind:"mix", set:"" });

  function shuffle(list) {
    if (cfg.order !== "random") return list;
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function selection() {
    const { level, kind, set } = pick();
    let list = level ? cards.filter(c => c.level === level).map(word) : active();
    if (level && set !== "") list = list.slice(set * 50, set * 50 + 50);

    const seen = c => progress.get(c.hanzi);
    const today = day();
    const done = [...progress.values()].filter(p => p.introduced === today).length;
    const room = Math.max(0, cfg.perDay - done);
    const fresh = () => shuffle(list.filter(c => !seen(c)));

    if (kind === "new") return level && set !== "" ? fresh() : fresh().slice(0, room);
    if (kind === "learned") return shuffle(list.filter(seen));
    if (kind === "difficult") return shuffle(list.filter(c => status(c.hanzi) === "difficult"));
    if (kind === "all") return shuffle([...list]);
    const due = list.filter(c => seen(c) && !seen(c).known && seen(c).due <= today);
    return [...due, ...(cfg.paused ? [] : fresh().slice(0, room))];
  }

  function refreshPicker() {
    const p = pick(), levels = unique("level");
    if (p.level && !levels.includes(p.level)) p.level = "";
    $("pLevel").innerHTML = `<option value="">All decks switched on</option>` +
      levels.map(l => `<option>${safe(l)}</option>`).join("");
    $("pLevel").value = p.level;
    $("pKind").value = p.kind;

    const total = cards.filter(c => c.level === p.level).length;
    let sets = `<option value="">Whole level</option>`;
    for (let i = 0; i * 50 < total; i++)
      sets += `<option value="${i}">Set ${i + 1} (words ${i * 50 + 1}–${Math.min(total, i * 50 + 50)})</option>`;
    $("pSet").innerHTML = sets;
    $("pSet").value = p.set;
    $("pSetRow").hidden = !p.level;

    const count = selection().length;
    $("start").textContent = "Study (" + count + " cards)";
    $("start").disabled = count === 0;
  }

  $("pLevel").onchange = () => { pick().level = $("pLevel").value; pick().set = ""; saveSettings(); refreshPicker(); };
  $("pKind").onchange = () => { pick().kind = $("pKind").value; saveSettings(); refreshPicker(); };
  $("pSet").onchange = () => { pick().set = $("pSet").value; saveSettings(); refreshPicker(); };

  const originalRenderHome = renderHome;
  renderHome = () => { originalRenderHome(); refreshPicker(); };

  $("start").onclick = () => {
    queue = selection();
    last = null;
    if (queue.length) show();
  };

  // ---------- Saving answers, including early practice ----------
  answer = async rating => {
    if (busy || !queue.length) return;
    busy = true;
    const id = queue[0].hanzi, old = progress.get(id);
    const early = old && !old.relearn && (old.known || old.due > day());
    let next;
    if (rating === "known") {
      next = { ...old, id, known:true, knownDate:day(), history:old ? old.history : [] };
    } else if (early && rating !== "forgot") {
      next = { ...old, history:[...old.history, { date:day(), rating }] };
    } else {
      next = schedule(old && old.known
        ? { ...old, known:false, interval:old.interval || 0, ease:old.ease || 2.3 } : old, id, rating);
    }
    try {
      await store("progress", "readwrite", s => s.put(next));
      last = { id, old, queue:[...queue] };
      progress.set(id, next);
      if (rating === "forgot") queue.push(queue.shift()); else queue.shift();
      show();
    } catch (e) { alert("Could not save. Please try again."); }
    busy = false;
  };

  if (db && tab === "home") go("home");
})();
