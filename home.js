// Simple Home screen with level and category buttons; mastery on Progress
(() => {
  $("settings").append($("pause"));
  $("progress").querySelector("h1").insertAdjacentHTML("afterend",
    `<div id="mastery" style="display:flex;flex-direction:column;gap:12px"></div>`);

  if ($("pCategory")) {
    $("pLevel").parentElement.style.display = "none";
    $("pCategory").parentElement.style.display = "none";
    const group = (title, id) =>
      `<div><p>${title}</p><div id="${id}" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"></div></div>`;
    $("pCategory").parentElement.insertAdjacentHTML("beforebegin",
      group("Level", "levelChips") + group("Category", "chips"));
    $("pKind").parentElement.insertAdjacentHTML("afterend", `<p id="pNote"></p>`);
  }

  const chip = (type, value, text, on) =>
    `<button data-${type}="${safe(value)}" class="${on ? "main" : ""}"
      style="width:auto;padding:8px 12px;font-size:14px">${safe(text)}</button>`;

  function drawChips() {
    const chosen = (cfg.pick && cfg.pick.level) || "";
    $("levelChips").innerHTML = chip("level", "", "All on", !chosen) +
      unique("level").map(l => chip("level", l, l, l === chosen)).join("");
    const select = $("pCategory");
    $("chips").innerHTML = [...select.options]
      .map(o => chip("cat", o.value, o.text, o.value === select.value)).join("");
    $("pNote").textContent = cards.length + " words loaded" +
      ($("start").disabled ? ". No cards for this choice, try Words: All words." : "");
  }

  const previousHome = renderHome;
  renderHome = () => {
    try {
      previousHome();
      const days = activity();
      let streak = 0, back = days[day()] ? 0 : -1;
      while (days[day(back)]) { streak++; back--; }
      $("stats").innerHTML = `<div class="box">🔥 Streak: ${streak} day(s)</div>`;
      if ($("levelChips")) drawChips();
      else $("message").textContent = "study.js is missing or is an old version.";
    } catch (e) {
      $("message").textContent = "Error: " + e.message;
    }
  };

  if ($("levelChips")) {
    const choose = changes => {
      cfg.pick = { kind:"mix", level:"", ...cfg.pick, ...changes };
      saveSettings();
      renderHome();
    };
    $("levelChips").onclick = e => {
      const button = e.target.closest("[data-level]");
      if (button) choose({ level:button.dataset.level, category:"" });
    };
    $("chips").onclick = e => {
      const button = e.target.closest("[data-cat]");
      if (button) choose({ category:button.dataset.cat });
    };
    const change = $("pKind").onchange;
    $("pKind").onchange = () => { change(); drawChips(); };
  }

  const previousProgress = renderProgress;
  renderProgress = () => {
    previousProgress();
    const { due, done } = todaysCards();
    $("mastery").innerHTML =
      `<div class="box">Reviews due: ${due.length}<br>New words today: ${done} of ${cfg.perDay}</div>` +
      unique("level").map(level => {
        const list = cards.filter(c => c.level === level);
        const n = list.filter(c => status(c.hanzi) === "mastered").length;
        return bar(level + " mastered", n, list.length);
      }).join("");
  };

  // Draw again once everything has had time to load
  for (const delay of [0, 1000, 3000])
    setTimeout(() => { if (db && tab === "home") go("home"); }, delay);
})();

