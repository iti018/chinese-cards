// Home screen version 11: daily goal, no study limit
(() => {
  const GROUPS = [
    ["People & family", "person people man woman child children baby father mother dad mom parent brother sister son daughter husband wife grandfather grandmother uncle aunt friend neighbor family guest boy girl"],
    ["Food & drink", "food eat drink meal breakfast lunch dinner rice noodles bread meat beef pork chicken fish egg milk tea coffee water juice beer wine fruit apple vegetable soup sugar salt cook delicious restaurant dish hungry"],
    ["Shopping & money", "buy sell shop store market money price cheap expensive pay cost yuan dollar bill discount customer goods clothes clothing shoes shirt hat bank wallet purchase"],
    ["Travel & places", "travel trip car bus train airplane plane airport station ticket road street hotel city country map luggage drive taxi subway bicycle boat place park left right north south east west arrive depart"],
    ["Home & daily life", "home house room door window bed table chair kitchen bathroom furniture sleep wash clean key lamp light phone clock life rent apartment building"],
    ["School & study", "school study learn teach teacher student class lesson exam test book read write university college homework language grammar library knowledge education research science pen"],
    ["Work & business", "work job company office business boss manager employee colleague meeting career salary factory industry economy economic trade management project contract"],
    ["Health & body", "body head hand foot eye ear nose mouth tooth heart blood doctor hospital medicine sick ill illness disease pain health healthy tired fever nurse"],
    ["Nature & weather", "weather rain snow wind sun moon sky cloud hot cold warm cool mountain river sea lake tree flower grass animal dog cat bird horse forest nature environment season spring summer autumn winter earth fire"],
    ["Time & numbers", "time day week month year hour minute today tomorrow yesterday morning afternoon evening night early late now past future before after number one two three four five six seven eight nine ten hundred thousand half date"],
    ["Feelings & character", "happy sad angry afraid fear worry worried like love hate feel feeling emotion mood proud shy kind brave lazy patient character personality hope wish surprised nervous satisfied"],
    ["Technology & media", "computer internet online network website email television TV movie film news newspaper radio camera photo technology digital software machine electric media video"],
    ["Sports & hobbies", "sport play game ball football basketball swim run exercise music song sing dance draw painting art hobby holiday festival party competition"],
    ["Society & government", "government law police politics political society social nation national military army war peace policy culture history tradition religion public rights"]
  ].map(([name, words]) => [name, new RegExp("\\b(" + words.split(" ").join("|") + ")\\b", "i")]);

  function tag() {
    for (const e of edits.values()) if (e.topic === "") delete e.topic;
    for (const c of cards) {
      if (c.topic) continue;
      const first = String(c.english).split(";")[0];
      const match = GROUPS.find(g => g[1].test(first));
      c.topic = match ? match[0] : "Other";
    }
  }

  const old = $("pCategory") && $("pCategory").closest(".box");
  if (old) old.style.display = "none";
  $("start").insertAdjacentHTML("beforebegin", `
    <div class="box" style="display:flex;flex-direction:column;gap:10px">
      <label>Level <select id="hLevel"></select></label>
      <label>Category <select id="hCat"></select></label>
      <label>Words <select id="hKind">
        <option value="mix">Today's mix (reviews and new)</option>
        <option value="new">New words only</option>
        <option value="learned">Words I've studied</option>
        <option value="difficult">Difficult words</option>
        <option value="all">All words</option>
      </select></label>
      <p id="hNote"></p>
    </div>`);
  $("settings").append($("pause"));
  $("perDay").parentElement.firstChild.textContent = "Daily goal (new words) ";
  if (!$("mastery")) $("progress").querySelector("h1").insertAdjacentHTML("afterend",
    `<div id="mastery" style="display:flex;flex-direction:column;gap:12px"></div>`);

  const pick = () => (cfg.pick = { level:"", category:"", kind:"mix", ...cfg.pick });
  const pool = () => pick().level
    ? cards.filter(c => c.level === pick().level).map(word) : active();
  const newToday = () => [...progress.values()].filter(p => p.introduced === day()).length;

  function shuffle(list) {
    if (cfg.order === "random")
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    return list;
  }

  function selection() {
    const { category, kind } = pick();
    const list = pool().filter(c => !category || c.topic === category);
    const seen = c => progress.get(c.hanzi);
    const today = day();
    const fresh = () => shuffle(list.filter(c => !seen(c)));
    if (kind === "new") return fresh();
    if (kind === "learned") return shuffle(list.filter(seen));
    if (kind === "difficult") return shuffle(list.filter(c => status(c.hanzi) === "difficult"));
    if (kind === "all") return shuffle(list);
    const due = list.filter(c => seen(c) && !seen(c).known && seen(c).due <= today);
    return [...due, ...(cfg.paused ? [] : fresh())];
  }

  const option = (value, text) => `<option value="${safe(value)}">${safe(text)}</option>`;

  renderHome = () => {
    try {
      tag();
      const days = activity();
      let streak = 0, back = days[day()] ? 0 : -1;
      while (days[day(back)]) { streak++; back--; }
      const done = newToday();
      $("stats").innerHTML = `<section><div class="box">🔥 Streak: ${streak} day(s)</div>` +
        bar(done >= cfg.perDay ? "🎉 Daily goal reached" : "Daily goal", done, cfg.perDay) +
        `</section>`;

      const p = pick(), levels = unique("level");
      if (p.level && !levels.includes(p.level)) p.level = "";
      const counts = {};
      for (const c of pool()) counts[c.topic] = (counts[c.topic] || 0) + 1;
      if (p.category && !counts[p.category]) p.category = "";

      $("hLevel").innerHTML = option("", "All decks switched on") +
        levels.map(l => option(l, l)).join("");
      $("hCat").innerHTML = option("", "All categories") +
        Object.keys(counts).sort().map(t => option(t, t + " (" + counts[t] + ")")).join("");
      $("hLevel").value = p.level;
      $("hCat").value = p.category;
      $("hKind").value = p.kind;

      const count = selection().length;
      $("start").textContent = "Study (" + count + " cards)";
      $("start").disabled = count === 0;
      $("pause").textContent = cfg.paused ? "▶ Resume new words" : "⏸ Pause new words";
      $("hNote").textContent = "Version 11" +
        (count ? "" : " · No cards for this choice, try All words");
    } catch (e) {
      $("message").textContent = "Error: " + e.message;
    }
  };

  // Show the goal while studying
  const previousShow = show;
  show = (revealed = false) => {
    previousShow(revealed);
    if (queue.length) $("count").textContent =
      queue.length + " cards left · Goal " + newToday() + "/" + cfg.perDay;
  };

  const choose = changes => { Object.assign(pick(), changes); saveSettings(); renderHome(); };
  $("hLevel").onchange = () => choose({ level:$("hLevel").value, category:"" });
  $("hCat").onchange = () => choose({ category:$("hCat").value });
  $("hKind").onchange = () => choose({ kind:$("hKind").value });
  $("start").onclick = () => {
    queue = selection();
    last = null;
    if (queue.length) show();
  };

  const previousLibrary = renderLibrary;
  renderLibrary = () => { tag(); previousLibrary(); };

  const previousProgress = renderProgress;
  renderProgress = () => {
    previousProgress();
    const { due } = todaysCards();
    $("mastery").innerHTML =
      `<div class="box">Reviews due: ${due.length}<br>Daily goal: ${newToday()} of ${cfg.perDay}</div>` +
      unique("level").map(level => {
        const list = cards.filter(c => c.level === level);
        const n = list.filter(c => status(c.hanzi) === "mastered").length;
        return bar(level + " mastered", n, list.length);
      }).join("");
  };

  for (const delay of [0, 1000, 3000])
    setTimeout(() => { if (db && tab === "home") go("home"); }, delay);
})();
