// Study picker with categories, house button and pinyin switch
(() => {
  // ---------- Categories, guessed from the English meaning ----------
  const RULES = [
    ["People & family", "person|people|man|woman|child|children|baby|father|mother|dad|mom|parents?|brother|sister|son|daughter|husband|wife|grandfather|grandmother|uncle|aunt|friend|neighbou?r|family|guest|adult|boy|girl|relative|gentleman|lady|Mr|Miss|Mrs"],
    ["Food & drink", "food|eat|drink|meal|breakfast|lunch|dinner|rice|noodles?|bread|meat|beef|pork|chicken|fish|egg|milk|tea|coffee|water|juice|beer|wine|fruit|apple|banana|vegetables?|soup|sugar|salt|cook|delicious|restaurant|dish|hungry|thirsty|cake|chopsticks|taste|flavou?r"],
    ["Shopping & money", "buy|sell|shop|store|market|money|price|cheap|expensive|pay|cost|yuan|dollar|bill|discount|customer|goods|clothes|clothing|shoes|shirt|trousers|skirt|hat|bank|wallet|purchase|consume"],
    ["Travel & places", "travel|trip|tour|car|bus|train|airplane|plane|airport|station|ticket|road|street|hotel|city|country|map|passport|luggage|drive|taxi|subway|bicycle|boat|ship|place|park|left|right|north|south|east|west|arrive|depart"],
    ["Home & daily life", "home|house|room|door|window|bed|table|chair|kitchen|bathroom|furniture|sleep|wash|clean|get up|key|lamp|light|phone|clock|daily|life|rent|apartment|building"],
    ["School & study", "school|study|learn|teach|teacher|student|class|lesson|exam|test|book|read|write|university|college|homework|language|grammar|library|knowledge|education|research|science|paper|pen"],
    ["Work & business", "work|job|company|office|business|boss|manager|employee|colleague|meeting|career|salary|factory|industry|economy|economic|trade|market|management|profession|project|contract"],
    ["Health & body", "body|head|hand|foot|feet|eye|ear|nose|mouth|tooth|heart|blood|doctor|hospital|medicine|sick|ill|illness|disease|pain|health|healthy|tired|fever|nurse|treatment"],
    ["Nature & weather", "weather|rain|snow|wind|sun|moon|sky|cloud|hot|cold|warm|cool|mountain|river|sea|lake|tree|flower|grass|animal|dog|cat|bird|horse|forest|nature|environment|season|spring|summer|autumn|winter|earth|fire"],
    ["Time & numbers", "time|day|week|month|year|hour|minute|today|tomorrow|yesterday|morning|afternoon|evening|night|early|late|now|past|future|before|after|number|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|half|date|period|century"],
    ["Feelings & character", "happy|sad|angry|afraid|fear|worry|worried|like|love|hate|feel|feeling|emotion|mood|proud|shy|kind|brave|lazy|diligent|patient|character|personality|hope|wish|surprised|nervous|satisfied"],
    ["Technology & media", "computer|internet|online|network|website|email|television|TV|movie|film|news|newspaper|radio|camera|photo|technology|digital|software|machine|electric|media|video"],
    ["Sports & hobbies", "sport|sports|play|game|ball|football|basketball|swim|run|exercise|music|song|sing|dance|draw|painting|art|hobby|holiday|festival|party|competition"],
    ["Society & government", "government|law|legal|police|politics|political|society|social|nation|national|military|army|war|peace|policy|culture|history|tradition|religion|public|citizen|rights"]
  ].map(([name, words]) => [name, new RegExp("\\b(" + words + ")\\b", "i")]);

  function classify(c) {
    const first = c.english.split(";")[0];
    const match = RULES.find(r => r[1].test(first));
    if (match) return match[0];
    return first.startsWith("to ") ? "Other actions" : "Other";
  }
  function tag() {
    for (const e of edits.values()) if (e.topic === "") delete e.topic;
    for (const c of cards) if (!c.topic) c.topic = classify(c);
  }

  // ---------- House button and pinyin switch at the top ----------
  const house = $("back");
  house.setAttribute("aria-label", "Back to Home");
  house.style.cssText = "width:48px;height:48px;padding:10px;flex:none";
  house.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg>`;

  const top = document.createElement("div");
  top.style.cssText = "display:flex;justify-content:space-between;align-items:center";
  top.innerHTML = `<label style="flex-direction:row;align-items:center;gap:8px">Pinyin
    <input type="checkbox" role="switch" switch id="pinyinSwitch" style="width:auto"></label>`;
  top.prepend(house);
  $("study").prepend(top);
  $("hint").style.display = "none";

  const pinyinOn = () => cfg.pinyin || cfg.mode === "pinyin";

  const originalShow = show;
  show = (revealed = false) => {
    const finished = !queue.length;
    originalShow(revealed);
    if (finished) { $("message").textContent = "Finished! 加油!"; return; }
    $("pinyinSwitch").checked = pinyinOn();
    if (pinyinOn()) $("pinyin").textContent = word(queue[0]).pinyin;
  };

  $("pinyinSwitch").onchange = () => {
    cfg.pinyin = $("pinyinSwitch").checked;
    if (!cfg.pinyin && cfg.mode === "pinyin") cfg.mode = "hanzi";
    saveSettings();
    const answerShown = !$("ratings").hidden;
    $("pinyin").textContent = answerShown || cfg.pinyin ? word(queue[0]).pinyin : "";
  };

  // ---------- Choose what to study ----------
  $("start").insertAdjacentHTML("beforebegin", `
    <div class="box" style="display:flex;flex-direction:column;gap:10px">
      <label>Level <select id="pLevel"></select></label>
      <label>Category <select id="pCategory"></select></label>
      <label>Words <select id="pKind">
        <option value="mix">Today's mix (reviews and new)</option>
        <option value="new">New words only</option>
        <option value="learned">Words I've studied</option>
        <option value="difficult">Difficult words</option>
        <option value="all">All words</option>
      </select></label>
    </div>`);

  const pick = () => cfg.pick || (cfg.pick = { level:"", kind:"mix" });
  const inLevel = () => pick().level
    ? cards.filter(c => c.level === pick().level).map(word) : active();

  function shuffle(list) {
    if (cfg.order !== "random") return list;
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function selection() {
    const { kind, category } = pick();
    let list = inLevel();
    if (category) list = list.filter(c => c.topic === category);

    const seen = c => progress.get(c.hanzi);
    const today = day();
    const done = [...progress.values()].filter(p => p.introduced === today).length;
    const room = Math.max(0, cfg.perDay - done);
    const fresh = () => shuffle(list.filter(c => !seen(c))).slice(0, room);

    if (kind === "new") return fresh();
    if (kind === "learned") return shuffle(list.filter(seen));
    if (kind === "difficult") return shuffle(list.filter(c => status(c.hanzi) === "difficult"));
    if (kind === "all") return shuffle([...list]);
    const due = list.filter(c => seen(c) && !seen(c).known && seen(c).due <= today);
    return [...due, ...(cfg.paused ? [] : fresh())];
  }

  function refreshPicker() {
    tag();
    const p = pick(), levels = unique("level");
    if (p.level && !levels.includes(p.level)) p.level = "";
    $("pLevel").innerHTML = `<option value="">All decks switched on</option>` +
      levels.map(l => `<option>${safe(l)}</option>`).join("");
    $("pLevel").value = p.level;
    $("pKind").value = p.kind;

    const counts = {};
    for (const c of inLevel()) counts[c.topic] = (counts[c.topic] || 0) + 1;
    if (p.category && !counts[p.category]) p.category = "";
    $("pCategory").innerHTML = `<option value="">All categories</option>` +
      Object.keys(counts).sort().map(t =>
        `<option value="${safe(t)}">${safe(t)} (${counts[t]})</option>`).join("");
    $("pCategory").value = p.category || "";

    const count = selection().length;
    $("start").textContent = "Study (" + count + " cards)";
    $("start").disabled = count === 0;
  }

  for (const [id, key] of [["pLevel","level"], ["pCategory","category"], ["pKind","kind"]])
    $(id).onchange = () => { pick()[key] = $(id).value; saveSettings(); refreshPicker(); };

  const originalRenderHome = renderHome;
  renderHome

  })();
