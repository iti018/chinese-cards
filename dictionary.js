// Stage 7: idiom, slang and business decks from CC-CEDICT
(() => {
  const DECKS = ["Idioms","Slang","Colloquial","Proverbs","Business"];
  let extra = [];

  $("settings").insertAdjacentHTML("beforeend", `
    <div class="box" style="display:flex;flex-direction:column;gap:10px">
      <p>Extra decks</p>
      <a href="https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.zip">1. Download dictionary</a>
      <button id="dictButton">2. Import cedict_ts.u8</button>
      <input type="file" id="dictFile" hidden>
      <p id="dictInfo">Not imported yet</p>
    </div>`);

  function wordStore(mode, action) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("hanzi-words", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("list");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction("list", mode);
        const request = action(tx.objectStore("list"));
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
      };
    });
  }

  // Turns "zhong1" into "zhōng"
  function tone(s) {
    s = s.replace(/u:/g, "ü").replace(/U:/g, "Ü");
    const m = s.match(/^(.*?)([1-5])$/);
    if (!m) return s;
    const base = m[1], low = base.toLowerCase(), n = +m[2];
    if (n === 5) return base;
    let i = low.indexOf("a");
    if (i < 0) i = low.indexOf("e");
    if (i < 0) i = low.indexOf("ou");
    if (i < 0) for (let k = low.length - 1; k >= 0; k--)
      if ("iouü".includes(low[k])) { i = k; break; }
    if (i < 0) return base;
    const mark = ["\u0304","\u0301","\u030C","\u0300"][n - 1];
    return (base.slice(0, i + 1) + mark + base.slice(i + 1)).normalize("NFC");
  }

  function build(text) {
    const groups = { Slang:[], Colloquial:[], Proverbs:[], Business:[], Idioms:[] };
    const used = new Set();
    let total = 0;
    for (const line of text.split("\n")) {
      const m = line.match(/^\S+ (\S+) \[([^\]]+)\] \/(.*)\/\s*$/);
      if (!m) continue;
      total++;
      const [, hanzi, pinyin, meaning] = m;
      if (hanzi.length < 2 || used.has(hanzi) || !/^[\u3400-\u9fff，]+$/.test(hanzi)) continue;
      if (/vulgar|\(old\)|archaic|\(dialect\)|variant of|surname /i.test(meaning)) continue;
      const level =
        /\((Internet )?slang\)|\(neologism/i.test(meaning) ? "Slang" :
        /\(coll\.\)/.test(meaning) ? "Colloquial" :
        /\((proverb|saying)\)|^proverb/i.test(meaning) ? "Proverbs" :
        /\(idiom\)/.test(meaning) ? "Idioms" :
        hanzi.length <= 6 && /\b(business|commerce|commercial|finance|financial|investment|investor|enterprise|corporate|shareholder|marketing|accounting|invoice|contract|profit|revenue|management)\b/i.test(meaning)
          ? "Business" : "";
      if (!level) continue;
      used.add(hanzi);
      groups[level].push({ hanzi, level, topic:"",
        pinyin:pinyin.split(" ").map(tone).join(" "),
        english:meaning.split("/").filter(d => !d.startsWith("CL:")).slice(0, 3).join("; ") });
    }
    if (total < 50000) throw new Error("this is not the full dictionary file");
    groups.Business = groups.Business.slice(0, 2000);
    const first = [...groups.Slang, ...groups.Colloquial, ...groups.Proverbs, ...groups.Business];
    return [...first, ...groups.Idioms.slice(0, Math.max(0, 10000 - first.length))].slice(0, 10000);
  }

  function add() {
    const have = new Set(cards.map(c => c.hanzi));
    extra.forEach(c => { if (!have.has(c.hanzi)) cards.push(c); });
    if (extra.length) $("dictInfo").textContent = extra.length + " extra entries saved ✓";
  }

  $("dictButton").onclick = () => $("dictFile").click();
  $("dictFile").onchange = async () => {
    const file = $("dictFile").files[0];
    $("dictFile").value = "";
    if (!file) return;
    $("dictInfo").textContent = "Importing…";
    try {
      const list = build(await file.text());
      await wordStore("readwrite", s => s.put(list, "extra"));
      for (let i = cards.length - 1; i >= 0; i--)
        if (DECKS.includes(cards[i].level)) cards.splice(i, 1);
      extra = list;
      cfg.off = [...new Set([...cfg.off, ...DECKS])];  // keeps them out of the daily mix
      saveSettings();
      add();
    } catch (e) {
      $("dictInfo").textContent = "Import failed: " + e.message;
    }
  };

  const previousHome = renderHome;
  renderHome = () => { add(); previousHome(); };
  const previousLibrary = renderLibrary;
  renderLibrary = () => { add(); previousLibrary(); };

  wordStore("readonly", s => s.get("extra"))
    .then(list => { if (list) { extra = list; add(); if (db && tab === "home") go(tab); } })
    .catch(() => {});
})();
