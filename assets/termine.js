/* Kulturkirche Beuthen e.V. – Veranstaltungen laden und darstellen.
   Die Daten kommen aus daten/veranstaltungen.json auf der Termine-Seite
   und werden dort über Pages CMS gepflegt. Ob ein Termin "aktuell" oder
   "vergangen" ist, ergibt sich automatisch aus dem Datum. */
(function () {
  const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const WOCHENTAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function sichereUrl(u) {
    u = String(u || "").trim();
    return /^(https?:|mailto:|tel:|\/|\.\/|[\w-]+\/)/i.test(u) && !/^javascript:/i.test(u) ? u : "#";
  }
  // Kleiner Markdown-Umsetzer für die Beschreibung (fett, kursiv, Links, Listen, Absätze)
  function markdown(text) {
    const inline = (t) => esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${esc(sichereUrl(u.replace(/&amp;/g, "&")))}" target="_blank" rel="noopener">${t}</a>`);
    return String(text || "").trim().split(/\n\s*\n/).map((block) => {
      const zeilen = block.split("\n");
      if (zeilen.every((z) => /^\s*[-*]\s+/.test(z))) {
        return "<ul>" + zeilen.map((z) => "<li>" + inline(z.replace(/^\s*[-*]\s+/, "")) + "</li>").join("") + "</ul>";
      }
      return "<p>" + zeilen.map(inline).join("<br>") + "</p>";
    }).join("");
  }

  function datumAus(s) {
    if (!s) return null;
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function vorbereiten(liste) {
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    return (Array.isArray(liste) ? liste : [])
      .filter((e) => e && e.titel && datumAus(e.datum) && e.veroeffentlicht !== false)
      .map((e, i) => {
        const start = datumAus(e.datum);
        const ende = datumAus(e.enddatum) || start;
        return Object.assign({}, e, { _id: i, _start: start, _ende: ende, _vergangen: ende < heute });
      });
  }
  function aufteilen(liste) {
    const alle = vorbereiten(liste);
    return {
      aktuell: alle.filter((e) => !e._vergangen).sort((a, b) => a._start - b._start),
      vergangen: alle.filter((e) => e._vergangen).sort((a, b) => b._start - a._start),
    };
  }
  function datumText(e, lang) {
    const f = (d) => lang
      ? `${WOCHENTAGE[d.getDay()]}, ${d.getDate()}. ${d.toLocaleString("de-DE", { month: "long" })} ${d.getFullYear()}`
      : `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
    let t = f(e._start);
    if (e._ende - e._start > 0) t += " – " + f(e._ende);
    if (e.uhrzeit) t += ", " + e.uhrzeit + " Uhr";
    return t;
  }
  function bildUrl(e, basis) {
    if (!e.bild) return "";
    if (/^https?:/i.test(e.bild)) return e.bild;
    return (basis || "").replace(/\/$/, "") + "/" + String(e.bild).replace(/^\//, "");
  }

  async function laden(url) {
    const antwort = await fetch(url, { cache: "no-cache" });
    if (!antwort.ok) throw new Error("HTTP " + antwort.status);
    return aufteilen(await antwort.json());
  }

  function karte(e, basis) {
    const b = bildUrl(e, basis);
    return `<article class="karte${e._vergangen ? " vergangen" : ""}">
      <div class="bild">${b ? `<img src="${esc(b)}" alt="" loading="lazy">` : ""}</div>
      <div class="inhalt">
        <div class="datum">${esc(datumText(e, true))}</div>
        <h3>${esc(e.titel)}</h3>
        ${e.ort ? `<div class="ort">${esc(e.ort)}</div>` : ""}
        ${e.kurztext ? `<p>${esc(e.kurztext)}</p>` : ""}
        <div class="fuss">
          ${e.kategorie ? `<span class="etikett">${esc(e.kategorie)}</span>` : ""}
          ${e.eintritt ? `<span class="etikett">${esc(e.eintritt)}</span>` : ""}
          <p style="margin:.9rem 0 0"><a href="#" data-detail="${e._id}">Mehr erfahren</a></p>
        </div>
      </div>
    </article>`;
  }

  function listenEintrag(e, link) {
    return `<li>
      <div class="kalenderblatt"><b>${e._start.getDate()}</b><small>${MONATE[e._start.getMonth()]} ${e._start.getFullYear()}</small></div>
      <div><h3>${esc(e.titel)}</h3><div class="meta">${esc(datumText(e, true))}${e.ort ? " · " + esc(e.ort) : ""}</div></div>
      <a class="knopf" href="${esc(link)}">Details</a>
    </li>`;
  }

  function detail(e, basis) {
    const b = bildUrl(e, basis);
    return `<button class="schliessen" type="button" data-schliessen>Schließen ✕</button>
      ${b ? `<div class="kopfbild"><img src="${esc(b)}" alt=""></div>` : ""}
      <div class="text">
        <span class="ueberschrift-klein">${e._vergangen ? "Vergangene Veranstaltung" : esc(e.kategorie || "Veranstaltung")}</span>
        <h2>${esc(e.titel)}</h2>
        <p><strong>${esc(datumText(e, true))}</strong>${e.ort ? "<br>" + esc(e.ort) : ""}${e.eintritt ? "<br>Eintritt: " + esc(e.eintritt) : ""}</p>
        ${markdown(e.beschreibung || e.kurztext || "")}
        ${e.video ? `<div class="detail-video"><video controls playsinline preload="metadata" src="${esc(bildUrl({ bild: e.video }, basis))}#t=0.5">Ihr Browser kann dieses Video nicht abspielen.</video></div>` : ""}
        ${Array.isArray(e.galerie) && e.galerie.length ? `<div class="detail-galerie">${e.galerie.filter(Boolean).map((g) => { const u = bildUrl({ bild: g }, basis); return `<a href="${esc(u)}" data-gross="${esc(u)}"><img src="${esc(u)}" alt="Foto: ${esc(e.titel)}" loading="lazy"></a>`; }).join("")}</div>` : ""}
        ${e.link ? `<p><a class="knopf voll" href="${esc(sichereUrl(e.link))}" target="_blank" rel="noopener">${esc(e.link_text || "Weitere Informationen")}</a></p>` : ""}
      </div>`;
  }

  window.Termine = { laden, karte, listenEintrag, detail, datumText, esc, markdown };
})();
