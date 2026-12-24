/* EffizienzPlan  Lastgang-Check für die Website
   Einbauen:  <div id="effizienzplan-check" data-api="…" data-schluessel="…" data-app="…"></div>
              <script src="lastgang-check.js" defer></script>
   data-api        Adresse des Backends
   data-schluessel Publishable Key von Supabase (darf öffentlich sein)
   data-app        Adresse der Anwendung. Leer lassen, solange es sie noch nicht gibt. */
(function () {
  'use strict';
  var STIL = '.epc{--p:#0c5c63;--o:#d3451c;--t:#14191a;--n:#4f5b5c;--l:#c9d7d8;background:#fff;color:var(--t);font-family:Inter,system-ui,sans-serif;font-size:16px;line-height:1.5;text-align:left;padding:24px;box-sizing:border-box;container-type:inline-size}.epc *{box-sizing:border-box}.epc p{margin:0 0 12px}.epc [hidden]{display:none!important}' +
    '.epc-ablage{display:block;border:2px dashed #9db5b6;border-radius:8px;padding:26px 16px;text-align:center;cursor:pointer}.epc-ablage:hover,.epc-ablage.drueber{background:#f2f7f7;border-color:var(--p)}.epc-ablage b{display:block;font-size:18px}.epc-ablage span{color:var(--n);overflow-wrap:anywhere}.epc-ablage.da{border-style:solid;border-color:var(--p);background:#f2f7f7}.epc input[type=file]{position:absolute;opacity:0;width:1px;height:1px}.epc input[type=file]:focus-visible+.epc-ablage{outline:3px solid var(--p);outline-offset:2px}' +
    '.epc-felder{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin:14px 0}@container (max-width:460px){.epc-felder,.epc-kacheln{grid-template-columns:1fr!important}}.epc label.f{font-weight:600;font-size:14px}.epc input[type=text],.epc input[type=time],.epc input[type=email]{display:block;width:100%;margin-top:4px;font:inherit;font-weight:400;padding:9px 11px;border:1px solid var(--l);border-radius:6px;background:#fff;color:var(--t)}.epc fieldset{border:0;padding:0;margin:16px 0 0}.epc legend{font-weight:600;font-size:14px;padding:0;margin-bottom:6px}.epc-tage{display:flex;gap:6px;flex-wrap:wrap}.epc-tage label{cursor:pointer}.epc-tage input{position:absolute;opacity:0}.epc-tage span{display:inline-block;min-width:44px;padding:8px 10px;border:1px solid var(--l);border-radius:6px;text-align:center}.epc-tage input:checked+span{background:var(--p);border-color:var(--p);color:#fff;font-weight:600}.epc-tage input:focus-visible+span,.epc input:focus-visible,.epc button:focus-visible,.epc a:focus-visible{outline:3px solid var(--p);outline-offset:2px}' +
    '.epc-knopf{display:inline-block;font:inherit;font-weight:600;background:var(--p);color:#fff!important;border:1px solid var(--p);border-radius:6px;padding:11px 20px;cursor:pointer;text-decoration:none}.epc-knopf:disabled{opacity:.55;cursor:wait}.epc-knopf.leise{background:#fff;color:var(--p)!important}.epc-fehler{background:#fdecea;border-left:4px solid #b3261e;color:#7a1711;padding:10px 14px;border-radius:4px;margin:12px 0}.epc-klein{font-size:14px;color:var(--n)}' +
    '.epc-summe{font-size:40px;line-height:1.1;font-weight:700;color:var(--p);margin:0;font-variant-numeric:tabular-nums}.epc-kacheln{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}.epc-kachel{background:#eef2f3;border-radius:8px;padding:14px 16px}.epc-kachel b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.epc-kachel.spitze b{color:var(--o)}.epc svg{display:block;width:100%;height:auto;margin:6px 0 2px}.epc-reihe{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}.epc-bericht{border-top:1px solid var(--l);padding-top:16px;margin-top:6px}.epc-ja{display:flex;gap:8px;align-items:flex-start;font-size:14px;margin:10px 0}.epc-ja input{margin-top:4px;accent-color:var(--p)}';

  var zahl = function (x) { return Math.round(x).toLocaleString('de-DE'); };
  var euro = function (x) { return zahl(x) + ' €'; };
  function sicher(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function starte(ziel) {
    if (!ziel || ziel.dataset.bereit) return;
    ziel.dataset.bereit = '1';
    if (!document.getElementById('epc-stil')) { var st = document.createElement('style'); st.id = 'epc-stil'; st.textContent = STIL; document.head.appendChild(st); }
    var app = (ziel.dataset.app || '').replace(/\/+$/, ''), datei = null;
    ziel.classList.add('epc');
    var $ = function (s) { return ziel.querySelector(s); };

    async function rufe(aktion, daten) {
      var r;
      try { r = await fetch(ziel.dataset.api, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ziel.dataset.schluessel || '' }, body: JSON.stringify({ aktion: aktion, daten: daten }) }); }
      catch (e) { throw new Error('Keine Verbindung zum Server. Bitte versuchen Sie es gleich noch einmal.'); }
      var j = await r.json().catch(function () { return {}; });
      if (!j.ok) throw new Error((j.fehler && j.fehler.meldung) || 'Der Server hat nicht richtig geantwortet.');
      return j.daten;
    }
    async function alsText(d) { var b = new Uint8Array(await d.arrayBuffer()); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
    function fehler(t) { var f = $('.epc-fehler'); f.textContent = t; f.hidden = !t; }

    function formular() {
      datei = null;
      ziel.innerHTML = '<form novalidate><input type="file" id="epc-datei" accept=".csv,.txt,text/csv"><label class="epc-ablage" for="epc-datei"><b>Lastgang-Datei hier ablegen</b><span>CSV mit Viertelstundenwerten, wie Sie sie vom Netzbetreiber erhalten</span></label>' +
        '<fieldset><legend>An welchen Tagen wird gearbeitet?</legend><div class="epc-tage">' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(function (t, i) { return '<label><input type="checkbox" value="' + (i + 1) + '"' + (i < 5 ? ' checked' : '') + '><span>' + t + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<div class="epc-felder"><label class="f">Arbeitsbeginn<input type="time" name="von" value="06:00"></label><label class="f">Arbeitsende<input type="time" name="bis" value="18:00"></label><label class="f">Strompreis in ct/kWh<input type="text" inputmode="decimal" name="preis" placeholder="17,18"></label></div>' +
        '<div class="epc-fehler" role="alert" hidden></div><button class="epc-knopf" type="submit">Kosten berechnen</button></form>';
      var ablage = $('.epc-ablage'), wahl = $('#epc-datei');
      function nimm(d) { if (!d) return; datei = d; fehler(''); ablage.classList.add('da'); ablage.innerHTML = '<b>' + sicher(d.name) + '</b><span>Andere Datei wählen</span>'; }
      wahl.onchange = function () { nimm(wahl.files[0]); };
      ['dragenter', 'dragover'].forEach(function (e) { ablage.addEventListener(e, function (x) { x.preventDefault(); ablage.classList.add('drueber'); }); });
      ['dragleave', 'drop'].forEach(function (e) { ablage.addEventListener(e, function (x) { x.preventDefault(); ablage.classList.remove('drueber'); }); });
      ablage.addEventListener('drop', function (x) { nimm(x.dataTransfer.files[0]); });
      $('form').onsubmit = async function (x) {
        x.preventDefault();
        var k = $('.epc-knopf');
        if (!datei) return fehler('Bitte wählen Sie zuerst Ihre Lastgang-Datei aus.');
        fehler(''); k.disabled = true; k.textContent = 'Wird berechnet …';
        try {
          var tage = [].map.call(ziel.querySelectorAll('.epc-tage input:checked'), function (c) { return Number(c.value); });
          ergebnis(await rufe('check.berechnen', { csv: await alsText(datei), dateiname: datei.name, betriebszeit: { tage: tage, von: $('[name=von]').value, bis: $('[name=bis]').value }, strompreis_ct: $('[name=preis]').value }));
        } catch (e) { fehler(e.message); k.disabled = false; k.textContent = 'Kosten berechnen'; }
      };
    }

    function diagramm(v) {
      var max = 0; v.forEach(function (p) { max = Math.max(max, p.betriebstag || 0, p.ruhetag || 0); });
      var stufe = Math.pow(10, Math.floor(Math.log10(max || 1))), ob = Math.ceil(max / stufe * 2) / 2 * stufe, B = Math.max(300, Math.min(640, (ziel.clientWidth || 640) - 48)), H = 200, L = 58, U = 26;
      var x = function (i) { return L + i / (v.length - 1) * (B - L - 8); }, y = function (w) { return H - U - w / ob * (H - U - 14); };
      var linie = function (f) { return v.map(function (p, i) { return p[f] == null ? '' : (i && v[i - 1][f] != null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[f]).toFixed(1); }).join(''); };
      var hatRuhe = v.some(function (p) { return p.ruhetag != null; });
      return '<svg viewBox="0 0 ' + B + ' ' + H + '" role="img" aria-label="Mittlere Leistung im Tagesverlauf, Betriebstage und Ruhetage">' + [0, ob / 2, ob].map(function (w) { return '<line x1="' + L + '" x2="' + (B - 8) + '" y1="' + y(w) + '" y2="' + y(w) + '" stroke="#dfe5e5"/><text x="' + (L - 8) + '" y="' + (y(w) + 4) + '" text-anchor="end" font-size="12" fill="#4f5b5c">' + zahl(w) + ' kW</text>'; }).join('') + [0, 6, 12, 18, 24].map(function (s) { return '<text x="' + x(s / 24 * (v.length - 1)) + '" y="' + (H - 6) + '" text-anchor="' + (s === 0 ? 'start' : s === 24 ? 'end' : 'middle') + '" font-size="12" fill="#4f5b5c">' + s + ' Uhr</text>'; }).join('') +
        '<path d="' + linie('betriebstag') + 'L' + x(v.length - 1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z" fill="#d7e5e6"/><path d="' + linie('betriebstag') + '" fill="none" stroke="#0c5c63" stroke-width="2"/>' + (hatRuhe ? '<path d="' + linie('ruhetag') + '" fill="none" stroke="#14191a" stroke-width="1.5" stroke-dasharray="5 4"/>' : '') + '</svg><p class="epc-klein">Mittlere Leistung am Betriebstag (Fläche)' + (hatRuhe ? ' und am Ruhetag (gestrichelt)' : '') + '</p>';
    }

    function ergebnis(c) {
      var k = c.kennzahlen, o = c.kosten, d = c.loeschen_am.slice(0, 10).split('-').reverse().join('.');
      ziel.innerHTML = '<div role="status"><p style="margin:0">Leerlauf und Lastspitzen kosten Ihren Betrieb</p><p class="epc-summe" tabindex="-1">' + euro(o.summe_euro) + ' pro Jahr</p></div>' +
        '<div class="epc-kacheln"><div class="epc-kachel"><b>' + euro(o.leerlauf_euro) + '</b>Leerlauf. ' + Math.round(k.anteil_ausserhalb * 100) + ' % Ihres Stroms fließen außerhalb der Betriebszeit.</div><div class="epc-kachel spitze"><b>' + euro(o.lastspitzen_euro) + '</b>Lastspitzen. Ihre Spitze liegt bei ' + zahl(k.spitzenlast_kw) + ' kW, üblich sind ' + zahl(k.uebliche_last_kw) + ' kW.</div></div>' +
        (o.vermeidbar_text ? '<p class="epc-klein">' + sicher(o.vermeidbar_text) + '</p>' : '') +
        (c.warnungen || []).map(function (w) { return '<p class="epc-klein">' + sicher(w) + '</p>'; }).join('') + diagramm(c.diagramme.tagesverlauf) +
        '<p style="margin-top:16px"><b>Welche Maßnahmen sich dagegen lohnen, zeigt der kostenlose Probemonat.</b> 30 Tage, ohne Zahlungsdaten, endet ohne Kündigung.</p><div class="epc-reihe">' + (app ? '<a class="epc-knopf" href="' + sicher(app) + '/#/registrieren/' + encodeURIComponent(c.check_id) + '">Probemonat starten</a>' : '') + '<button type="button" class="epc-knopf leise" data-b>Bericht für die Geschäftsführung</button><button type="button" class="epc-knopf leise" data-n>Andere Datei</button></div>' +
        '<form class="epc-bericht" novalidate hidden><label class="f">Ihre E-Mail-Adresse<input type="email" name="mail" autocomplete="email"></label><label class="epc-ja"><input type="checkbox" name="ja"><span>Ich bin einverstanden, dass EffizienzPlan mir den Bericht schickt und mich dazu kontaktiert.</span></label><button class="epc-knopf" type="submit">Bericht anfordern</button><p class="epc-gut" role="status" style="margin-top:12px"></p></form><div class="epc-fehler" role="alert" hidden></div><p class="epc-klein">Ihre Daten werden am ' + d + ' automatisch gelöscht.</p>';
      $('.epc-summe').focus({ preventScroll: true });
      $('[data-n]').onclick = formular;
      $('[data-b]').onclick = function () { var f = $('.epc-bericht'); f.hidden = !f.hidden; if (!f.hidden) $('[name=mail]').focus(); };
      $('.epc-bericht').onsubmit = async function (x) {
        x.preventDefault(); fehler('');
        var b = $('.epc-bericht .epc-knopf'); b.disabled = true;
        try {
          var r = await rufe('check.bericht', { check_id: c.check_id, email: $('[name=mail]').value, einwilligung: $('[name=ja]').checked });
          var roh = atob(r.pdf.base64), by = new Uint8Array(roh.length); for (var i = 0; i < roh.length; i++) by[i] = roh.charCodeAt(i);
          var u = URL.createObjectURL(new Blob([by], { type: 'application/pdf' }));
          $('.epc-gut').innerHTML = sicher(r.meldung) + ' <a href="' + u + '" download="' + sicher(r.pdf.dateiname) + '" style="color:#0c5c63;font-weight:600">PDF herunterladen</a>';
        } catch (e) { fehler(e.message); }
        b.disabled = false;
      };
    }
    formular();
  }
  function los() { starte(document.getElementById('effizienzplan-check')); }
  window.effizienzplanCheck = starte;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
