// Decks page with switches, opened from Home
(() => {
  $("decks").hidden = true;   // hide the old Library buttons

  $("start").insertAdjacentHTML("afterend",
    `<button id="openDecks">🗂 Decks</button>`);

  document.querySelector("main").insertAdjacentHTML("beforeend", `
    <section id="decksPage" hidden>
      <h1>Decks</h1>
      <p>Switched-on decks are included in "All decks switched on"</p>
      <div class="box" id="deckList"></div>
      <button class="main" id="decksDone">Done</button>
    </section>`);

  function drawDecks() {
    const levels = unique("level");
    $("deckList").innerHTML = levels.map((level, i) => {
      const count = cards.filter(c => c.level === level).length;
      return `<label style="flex-direction:row;justify-content:space-between;align-items:center;
          min-height:52px;color:var(--text);${i ? "border-top:1px solid var(--line)" : ""}">
        <span>${safe(level)}<br><small style="color:var(--muted)">${count} cards</small></span>
        <input type="checkbox" role="switch" switch data-level="${safe(level)}"
          ${cfg.off.includes(level) ? "" : "checked"} style="width:auto;flex:none">
      </label>`;
    }).join("");
  }

  $("deckList").onchange = e => {
    const level = e.target.dataset.level;
    cfg.off = e.target.checked
      ? cfg.off.filter(l => l !== level)
      : [...new Set([...cfg.off, level])];
    saveSettings();
  };

  const previousGo = go;
  go = name => {
    previousGo(name);
    $("decksPage").hidden = name !== "decks";
    if (name === "decks") drawDecks();
  };

  $("openDecks").onclick = () => go("decks");
  $("decksDone").onclick = () => go("home");
})();
