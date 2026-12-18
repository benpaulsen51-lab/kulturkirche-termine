/* Bildbetrachter: Fotos groß ansehen und mit Pfeilen, Tastatur oder Wischen weiterblättern.
   Funktioniert für alle Elemente mit data-gross (Großbild) oder Links in einer Fotogruppe:
   .galerie, .zeit-bilder, .detail-galerie. Geblättert wird innerhalb derselben Gruppe. */
(function () {
  var GRUPPEN = ".galerie, .zeit-bilder, .detail-galerie";
  var dlg, bild, zaehler, liste = [], pos = 0, startX = null, startY = null;

  function bauen() {
    dlg = document.createElement("dialog");
    dlg.className = "leuchtkasten bildbetrachter";
    dlg.setAttribute("aria-label", "Foto-Ansicht");
    dlg.innerHTML =
      '<img alt="">' +
      '<button type="button" class="bb-pfeil bb-zurueck" aria-label="Vorheriges Foto">‹</button>' +
      '<button type="button" class="bb-pfeil bb-weiter" aria-label="Nächstes Foto">›</button>' +
      '<button type="button" class="schliessen x" aria-label="Bild schließen">✕</button>' +
      '<span class="bb-zaehler" aria-live="polite"></span>';
    document.body.appendChild(dlg);
    bild = dlg.querySelector("img");
    zaehler = dlg.querySelector(".bb-zaehler");
    dlg.querySelector(".bb-zurueck").addEventListener("click", function (e) { e.stopPropagation(); gehe(-1); });
    dlg.querySelector(".bb-weiter").addEventListener("click", function (e) { e.stopPropagation(); gehe(1); });
    dlg.querySelector(".schliessen").addEventListener("click", function (e) { e.stopPropagation(); dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); gehe(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); gehe(1); }
    });
    dlg.addEventListener("touchstart", function (e) { var t = e.changedTouches[0]; startX = t.clientX; startY = t.clientY; }, { passive: true });
    dlg.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var t = e.changedTouches[0], dx = t.clientX - startX, dy = t.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) gehe(dx < 0 ? 1 : -1);
    });
  }

  function quelle(el) { return el.dataset.gross || el.getAttribute("href"); }

  function zeige() {
    var el = liste[pos], kl = el.querySelector("img");
    bild.src = quelle(el);
    bild.alt = (kl && kl.alt) || "";
    zaehler.textContent = (pos + 1) + " / " + liste.length;
    var mehrere = liste.length > 1;
    dlg.querySelectorAll(".bb-pfeil").forEach(function (b) { b.hidden = !mehrere; });
    zaehler.hidden = !mehrere;
    // nächstes Foto schon laden
    if (mehrere) { var v = new Image(); v.src = quelle(liste[(pos + 1) % liste.length]); }
  }

  function gehe(r) { if (liste.length < 2) return; pos = (pos + r + liste.length) % liste.length; zeige(); }

  function oeffne(el) {
    if (!dlg) bauen();
    var gruppe = el.closest(GRUPPEN);
    liste = Array.prototype.slice.call(gruppe.querySelectorAll("[data-gross], a[href]")).filter(function (x) { return x.querySelector("img"); });
    pos = Math.max(0, liste.indexOf(el));
    zeige();
    if (!dlg.open) dlg.showModal();
  }

  document.addEventListener("click", function (e) {
    if (document.body.classList.contains("editor-an")) return;
    var el = e.target.closest && e.target.closest("[data-gross], a[href]");
    if (!el || !el.querySelector("img") || !el.closest(GRUPPEN) || el.closest(".bildbetrachter")) return;
    e.preventDefault();
    oeffne(el);
  });

  window.Bildbetrachter = { oeffne: oeffne };
})();
