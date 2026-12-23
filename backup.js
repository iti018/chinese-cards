// Backup, restore, weekly reminder and offline setup
(() => {
  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = "manifest.webmanifest";
  document.head.appendChild(link);

  if ($("message").textContent === "Stage 3 test") $("message").textContent = "Stage 4 test";

  $("settings").insertAdjacentHTML("beforeend", `
    <div class="box"><p id="offlineStatus">Preparing offline use…</p></div>
    <button class="main" id="backup">Save a backup</button>
    <button id="restore">Restore from backup</button>
    <input type="file" id="file" accept=".txt,.json,text/plain" hidden>
    <p id="backupInfo"></p>`);
  $("home").insertAdjacentHTML("beforeend",
    `<button id="reminder" hidden>💾 Time to back up your progress</button>`);

  const read = () => { try { return Number(localStorage.getItem("lastBackup")) || 0; } catch (e) { return 0; } };

  function refresh() {
    const time = read();
    $("backupInfo").textContent = time
      ? "Last backup: " + new Date(time).toLocaleDateString()
      : "No backup yet";
    $("reminder").hidden = progress.size === 0 || Date.now() - time < 7 * 86400000;
  }

  async function backup() {
    const data = { app:"hanzi-cards", version:1, settings:cfg,
                   progress:[...progress.values()], edits:[...edits.values()] };
    const name = "hanzi-backup-" + new Date().toISOString().slice(0, 10) + ".txt";
    const file = new File([JSON.stringify(data)], name, { type:"text/plain" });
    try {
      if (navigator.canShare && navigator.canShare({ files:[file] })) {
        await navigator.share({ files:[file] });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = name;
        a.click();
      }
      try { localStorage.setItem("lastBackup", Date.now()); } catch (e) {}
      refresh();
    } catch (e) {
      if (e.name !== "AbortError") alert("Backup failed. Please try again.");
    }
  }

  function replaceData(data) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["progress", "edits"], "readwrite");
      tx.oncomplete = resolve;
      tx.onerror = tx.onabort = () => reject(tx.error);
      try {
        for (const name of ["progress", "edits"]) {
          const s = tx.objectStore(name);
          s.clear();
          data[name].forEach(item => s.put(item));
        }
      } catch (e) { tx.abort(); }
    });
  }

  $("file").onchange = async () => {
    const file = $("file").files[0];
    $("file").value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const valid = list => Array.isArray(list) && list.every(x => x && typeof x.id === "string");
      if (data.app !== "hanzi-cards" || !valid(data.progress) || !valid(data.edits) ||
          !data.progress.every(p => Array.isArray(p.history))) throw new Error("wrong file");
      if (!confirm("Replace your current progress with this backup?")) return;
      await replaceData(data);
      progress.clear();
      edits.clear();
      data.progress.forEach(p => progress.set(p.id, p));
      data.edits.forEach(x => edits.set(x.id, x));
      Object.assign(cfg, data.settings);
      saveSettings();
      applyTheme();
      last = null;
      go("settings");
      alert("Backup restored.");
    } catch (e) {
      alert("Could not restore. Your current data was not changed, or the file is not a backup.");
    }
  };

  $("backup").onclick = $("reminder").onclick = backup;
  $("restore").onclick = () => $("file").click();

  // Check the reminder each time you change screens
  const originalGo = go;
  go = name => { originalGo(name); refresh(); };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js")
      .catch(() => $("offlineStatus").textContent = "Offline setup failed");
    navigator.serviceWorker.ready
      .then(() => $("offlineStatus").textContent = "Ready for offline use ✓");
  } else {
    $("offlineStatus").textContent = "Offline use is not supported here";
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
})();

