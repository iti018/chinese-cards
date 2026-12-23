// Simpler Home screen, category buttons, mastery on Progress
(() => {
  $("settings").append($("pause"));
  $("progress").querySelector("h1").insertAdjacentHTML("afterend",
    `<div id="mastery" style="display:flex;flex-direction:column;gap:12px"></div>`);

  if ($("pCategory")) {
    $("pCategory").parentElement.style.display = "none";
    $("pCategory").parentElement.insertAdjacentHTML("afterend",
      `<div><p>Category</p><div id="chips" style="display:flex;flex-wrap:wrap;gap:8px"></div></div>
       <p id="pNote"></p>`);
  }

  function drawChips() {
    if (!$("chips")) return;
    const select = $("pCategory");
    $("chips").innerHTML = [...select.options].map(o => {
      const on = o.value === select.value;
      return `<button data-cat="${safe(o.value)}" class="${on ? "main" : ""}"
        style="width:auto;padding:8px 12px;font-size:14px">${safe(o.text)}</button>`;
    }).join("");
    $("pNote").textContent = $("start").disabled
      ? "No cards for this choice. Try Words: All words." : "";
  }

  const previousHome = renderHome;
  renderHome = () => {
    previousHome();
    const days = activity();
    let streak = 0, back = days[day()] ? 0 : -1;
    while (days[day(back)]) { streak++; back--; }
    $("stats").innerHTML = `<div class="box">🔥 Streak: ${streak} day(s)</div>`;
    if ($("chips")) drawChips();
    else $("message").textContent = "study.js did not load. Check index.html.";
  };

  if ($("chips")) {
    $("chips").onclick = e => {
      const button = e.target.closest("[data-cat]");
      if (!button) return;
      $("pCategory").value = button.dataset.cat;
      $("pCategory").onchange();
      drawChips();
    };
    for (const id of ["pLevel", "pKind"]) {
      const change = $(id).onchange;
      $(id).onchange = () => { change(); drawChips(); };
    }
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

  if (db && ["home", "progress"].includes(tab)) go(tab);
})();
 
