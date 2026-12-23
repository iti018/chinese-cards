// Downloads the HSK words once and keeps them on this iPhone
(() => {
  const SOURCE = "https://raw.githubusercontent.com/bezlant/hsk-3-vocabulary/main/hsk-3.0-vocabulary.json";

  if ($("message").textContent === "Stage 4 test") $("message").textContent = "Stage 5";
  $("skip").hidden = true;
  $("reset").hidden = true;
  $("home").insertAdjacentHTML("beforeend",
    `<button class="main" id="getWords" hidden>⬇ Download HSK words</button>`);
  $("settings").insertAdjacentHTML("beforeend",
    `<p>Word list: HSKStory and CC-CEDICT, CC BY-SA 4.0</p>`);

  function openWords() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("hanzi-words", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("list");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function wordStore(mode, action) {
    const database = await openWords();
    return new Promise((resolve, reject) => {
      const tx = database.transaction("list", mode);
      const request = action(tx.objectStore("list"));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }

  function use(list) {
    cards.length = 0;
    list.forEach(c => cards.push(c));
    if (db && ["home","library","settings"].includes(tab)) go(tab);
  }

  function convert(rows) {
    return rows.map(r => {
      const n = parseInt(String(r.level).replace(/^\D+/, ""), 10);
      const meanings = [].concat(r.definitions).filter(d => d && !d.startsWith("CL:"));
      if (!r.simplified || !n) throw new Error("unexpected format");
      return { hanzi:r.simplified, pinyin:r.pinyin, english:meanings.slice(0, 3).join("; "),
               topic:"", level:"HSK " + (n >= 7 ? "7-9" : n) };
    }).sort((a, b) => parseInt(a.level.slice(4)) - parseInt(b.level.slice(4)));
  }

  $("getWords").onclick = async () => {
    const button = $("getWords");
    button.disabled = true;
    button.textContent = "Downloading…";
    try {
      const response = await fetch(SOURCE);
      if (!response.ok) throw new Error("download failed");
      const list = convert(await response.json());
      if (list.length < 10000) throw new Error("list incomplete");
      await wordStore("readwrite", s => s.put(list, "hsk"));
      // Start with HSK 3 only, in mixed order
      cfg.off = [...new Set(list.map(c => c.level))].filter(l => l !== "HSK 3");
      cfg.order = "random";
      saveSettings();
      button.hidden = true;
      use(list);
      $("message").textContent = list.length + " words saved ✓";
    } catch (e) {
      button.disabled = false;
      button.textContent = "⬇ Download HSK words";
      alert("Could not get the words (" + e.message + "). Check your internet and try again.");
    }
  };

  // Show long lists 100 words at a time so the Library stays fast
  let limit = 100;
  renderList = () => {
    const q = plain($("search").value);
    const found = cards.map(word).filter(c =>
      plain(c.hanzi + "|" + c.pinyin + "|" + c.english).includes(q) &&
      (!$("fLevel").value || c.level === $("fLevel").value) &&
      (!$("fTopic").value || c.topic === $("fTopic").value) &&
      (!$("fStatus").value || status(c.hanzi) === $("fStatus").value));
    $("list").innerHTML = found.slice(0, limit).map(c =>
      `<button class="word" data-word="${safe(c.hanzi)}"><b>${safe(c.hanzi)}</b> ${safe(c.pinyin)}<br>
       ${safe(c.english)} · <i>${status(c.hanzi)}</i></button>`).join("") +
      (found.length > limit ? `<button id="more">Show more (${found.length - limit} left)</button>` : "") ||
      "<p>No words found</p>";
    const more = $("more");
    if (more) more.onclick = () => { limit += 100; renderList(); };
  };
  $("search").oninput = $("fLevel").onchange = $("fTopic").onchange = $("fStatus").onchange =
    () => { limit = 100; renderList(); };

  wordStore("readonly", s => s.get("hsk"))
    .then(list => { if (list) use(list); else $("getWords").hidden = false; })
    .catch(() => $("getWords").hidden = false);
})();

