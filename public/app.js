/* ---------- Dark Mode: Umschalter oben rechts, gilt auf jeder Seite ---------- */
(function(){
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const istDunkel = () => document.documentElement.getAttribute('data-theme') === 'dark';
  function setzen(dunkel){
    if (dunkel) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('theme', dunkel ? 'dark' : 'light'); } catch(e){}
    btn.textContent = dunkel ? '☀️' : '🌙';
  }
  setzen(istDunkel());
  btn.addEventListener('click', () => setzen(!istDunkel()));
})();

/* ---------- Seitenleiste einklappen: «-Button in der Brand-Zeile, Status in
   localStorage gemerkt (wird schon im <head>-Script von index.html vor dem ersten
   Rendern gesetzt, damit sie nicht kurz breit aufblitzt - siehe dort). Colin wollte
   mehr Platz fuer Tabellen/Charts, ohne die Navigation ganz zu verlieren. ---------- */
(function(){
  const btn = document.getElementById('sidebarToggle');
  if (!btn) return;
  const istEingeklappt = () => document.documentElement.getAttribute('data-sidebar') === 'collapsed';
  function setzen(eingeklappt){
    if (eingeklappt) document.documentElement.setAttribute('data-sidebar', 'collapsed');
    else document.documentElement.removeAttribute('data-sidebar');
    try { localStorage.setItem('sidebarCollapsed', eingeklappt ? '1' : '0'); } catch(e){}
    btn.title = eingeklappt ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen';
  }
  setzen(istEingeklappt());
  btn.addEventListener('click', () => setzen(!istEingeklappt()));
})();

const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));

/* ---------- Schlaues Datum: erkennt ein Datum aus moeglichst vielen frei getippten
   Schreibweisen, statt eines umstaendlichen Datepickers. Wird sowohl fuer "Zu Datum
   springen" (Trading-Log & Bottom Events, dort auch Monat/Jahr oder nur Jahr erlaubt) als
   auch fuer normale Datumsfelder (neues Signal, Signal bearbeiten - dort wird ein
   vollstaendiges Datum verlangt) verwendet. ---------- */

// Deutsche Monatsnamen (voll + gaengige Abkuerzungen, auch ohne Umlaut getippt/erkannt) ->
// Monatszahl. monatAusWort() normalisiert (Kleinschreibung, Umlaute -> ae/oe/ue, Punkt am
// Ende weg) bevor nachgeschlagen wird, damit "März", "Marz", "MÄRZ" und "Mär." alle treffen.
const MONAT_NAMEN = {
  jan:1, januar:1,
  feb:2, februar:2,
  maer:3, maerz:3, marz:3, mrz:3,
  apr:4, april:4,
  mai:5,
  jun:6, juni:6,
  jul:7, juli:7,
  aug:8, august:8,
  sep:9, sept:9, september:9,
  okt:10, oktober:10,
  nov:11, november:11,
  dez:12, dezember:12
};
const MONAT_ANZEIGE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function monatAusWort(wort){
  const norm = String(wort).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/\.$/, '');
  return MONAT_NAMEN[norm] || null;
}

// Parst Text zu {jahr, monat, tag} (monat/tag koennen null sein, wenn nicht angegeben) oder
// gibt null zurueck, wenn nichts Sinnvolles erkannt wurde - gedacht fuer diktierten/frei
// getippten Text, nicht nur sauber getipptes Format. Erkannte Formen (Trenner beliebig aus
// Punkt/Slash/Bindestrich/Leerzeichen, je nach Form): JJJJ-MM-TT (ISO); TT MM JJ(JJ) bzw.
// TT <Monatsname> JJ(JJ) - z.B. "26.03.25", "26 03 25", "26 März 25"; <Monatsname> JJ(JJ)
// bzw. MM JJ(JJ) - z.B. "August 24", "08 24", "09/25" (nur Monat+Jahr, kein Tag); TT.MM
// (nur Punkt, ohne Jahr -> aktuelles Jahr); JJJJ oder ein blosser Monatsname (aktuelles Jahr).
function parseSchlauesDatum(text){
  const t = String(text || '').trim();
  if (!t) return null;
  const jahrVoll = roh => {
    const j = +roh;
    return String(roh).length <= 2 ? j + (j < 70 ? 2000 : 1900) : j;
  };
  const pruefen = (jahr, monat, tag) => {
    if (!(monat >= 1 && monat <= 12)) return null;
    if (tag != null && !(tag >= 1 && tag <= 31)) return null;
    return { jahr, monat, tag: tag ?? null };
  };
  const WORT = '[a-zäöüß]{3,}';
  let m;

  m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return pruefen(+m[1], +m[2], +m[3]);

  // TT MM JJ(JJ) - beliebiger Trenner inkl. Leerzeichen (z.B. diktiert "26 03 25")
  m = t.match(/^(\d{1,2})[\s./-]+(\d{1,2})[\s./-]+(\d{2,4})$/);
  if (m) return pruefen(jahrVoll(m[3]), +m[2], +m[1]);

  // TT <Monatsname> JJ(JJ) - z.B. "26 März 25", "26. März 2025"
  m = t.match(new RegExp('^(\\d{1,2})\\.?[\\s./-]+(' + WORT + ')\\.?[\\s./-]+(\\d{2,4})$', 'i'));
  if (m) { const monat = monatAusWort(m[2]); if (monat) return pruefen(jahrVoll(m[3]), monat, +m[1]); }

  // <Monatsname> JJ(JJ) - z.B. "August 24", "März 23", "Aug 2024" (kein Tag)
  m = t.match(new RegExp('^(' + WORT + ')\\.?[\\s./-]+(\\d{2,4})$', 'i'));
  if (m) { const monat = monatAusWort(m[1]); if (monat) return pruefen(jahrVoll(m[2]), monat, null); }

  // TT.MM (nur Punkt, ohne Jahr) - aktuelles Jahr angenommen
  m = t.match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  if (m) return pruefen(new Date().getFullYear(), +m[2], +m[1]);

  // MM JJ(JJ) - Leerzeichen/Slash/Bindestrich, kein Tag - z.B. "08 24", "09/25", "06-25"
  m = t.match(/^(\d{1,2})[\s\/-]+(\d{2,4})$/);
  if (m) return pruefen(jahrVoll(m[2]), +m[1], null);

  m = t.match(/^(\d{4})$/);
  if (m) return { jahr: +m[1], monat: null, tag: null };

  // Blosser Monatsname (ohne Jahr) - aktuelles Jahr angenommen
  m = t.match(new RegExp('^(' + WORT + ')\\.?$', 'i'));
  if (m) { const monat = monatAusWort(m[1]); if (monat) return { jahr: new Date().getFullYear(), monat, tag: null }; }

  return null;
}
// Formatiert ein geparstes Datum wieder als Text, zur Bestaetigung im Feld ("schreibt es
// rein") - vollstaendig als TT.MM.JJJJ, Monat/Jahr mit ausgeschriebenem Monatsnamen (z.B.
// "August 2024" - passt besser zu diktiertem Text als "08.2024"), nur Jahr als JJJJ.
function formatSchlauesDatum(d){
  if (!d) return '';
  const tt = d.tag != null ? String(d.tag).padStart(2, '0') : null;
  if (tt && d.monat != null) return tt + '.' + String(d.monat).padStart(2, '0') + '.' + d.jahr;
  if (d.monat != null) return MONAT_ANZEIGE[d.monat - 1] + ' ' + d.jahr;
  return String(d.jahr);
}
// Wandelt ein VOLLSTAENDIG geparstes Datum (Tag vorhanden) in ISO (YYYY-MM-DD), sonst null.
function schlauesDatumZuIso(d){
  if (!d || d.tag == null) return null;
  return d.jahr + '-' + String(d.monat).padStart(2, '0') + '-' + String(d.tag).padStart(2, '0');
}
// Macht ein normales Datumsfeld (neues Signal anlegen, Signal bearbeiten) "schlau": beim
// Verlassen des Feldes wird der getippte Text erkannt und als TT.MM.JJJJ zurueckgeschrieben;
// ist er nicht (vollstaendig) erkennbar, bleibt der Text stehen und das Feld wird rot
// markiert, statt einfach stillschweigend nichts zu tun.
function schlausDatumsfeld(input){
  if (!input) return;
  const pruefen = () => {
    const wert = input.value.trim();
    if (!wert) { input.classList.remove('datum-feld-ungueltig'); return; }
    const d = parseSchlauesDatum(wert);
    const iso = schlauesDatumZuIso(d);
    if (iso) { input.value = formatSchlauesDatum(d); input.classList.remove('datum-feld-ungueltig'); }
    else input.classList.add('datum-feld-ungueltig');
  };
  input.addEventListener('blur', pruefen);
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); pruefen(); } });
}

// Springt innerhalb einer Tabelle zur Zeile mit dem angegebenen (auch unvollstaendigen)
// Datum - z.B. nur Monat/Jahr oder nur Jahr matcht jede Zeile in diesem Zeitraum, sonst wird
// die zeitlich naechstgelegene Zeile genommen (Liste der vorhandenen Daten in
// verfuegbareDaten, Format YYYY-MM-DD). Scrollt die Zeile mittig in den sichtbaren Bereich
// und hebt sie kurz farblich hervor. Wird von der Trading-Log-Tabelle und Bottom Events genutzt.
function springeZuDatum(container, ziel, verfuegbareDaten){
  if (!container || !ziel || !verfuegbareDaten || !verfuegbareDaten.length) return;
  let praefix = null;
  if (ziel.tag != null) praefix = schlauesDatumZuIso(ziel);
  else if (ziel.monat != null) praefix = ziel.jahr + '-' + String(ziel.monat).padStart(2, '0');
  else praefix = String(ziel.jahr);
  let treffer = verfuegbareDaten.filter(d => d === praefix || d.startsWith(praefix));
  let zielDatum = treffer.length ? treffer[0] : null;
  if (!zielDatum) {
    const pseudo = new Date(ziel.jahr, (ziel.monat || 6) - 1, ziel.tag || 15).getTime();
    let bestDiff = Infinity;
    verfuegbareDaten.forEach(d => {
      const diff = Math.abs(new Date(d + 'T00:00:00').getTime() - pseudo);
      if (diff < bestDiff) { bestDiff = diff; zielDatum = d; }
    });
  }
  if (!zielDatum) return;
  const row = container.querySelector('tr[data-date="' + zielDatum + '"]');
  if (!row) return;
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.classList.add('datum-sprung-highlight');
  setTimeout(() => row.classList.remove('datum-sprung-highlight'), 2000);
}
// Roter Pfeil ganz links in der Tabelle an der Stelle, auf die "Zu Datum springen" zeigt:
// auf der Zeile selbst (Datum vorhanden) oder genau zwischen zwei Zeilen (Datum liegt dazwischen).
// Bleibt, solange das Datum im Feld steht - wird nach jedem Neuaufbau der Tabelle neu gesetzt.
function wlSprungPfeilSetzen(container, text, chronologisch, absteigend){
  if (!container) return;
  container.querySelectorAll('tr.wl-sprung-auf, tr.wl-sprung-vor, tr.wl-sprung-nach').forEach(r => r.classList.remove('wl-sprung-auf','wl-sprung-vor','wl-sprung-nach'));
  const d = text ? parseSchlauesDatum(text) : null;
  if (!d) return;
  const rows = [...container.querySelectorAll('tr[data-date]')];
  if (!rows.length) return;
  const praefix = d.tag != null ? schlauesDatumZuIso(d) : d.monat != null ? d.jahr + '-' + String(d.monat).padStart(2, '0') : String(d.jahr);
  const treffer = rows.find(r => r.dataset.date.startsWith(praefix));
  if (treffer) { treffer.classList.add('wl-sprung-auf'); return; }
  if (!chronologisch) return;
  const ziel = d.tag != null ? praefix : praefix.length === 7 ? praefix + '-15' : praefix + '-07-01';
  const danach = rows.find(r => absteigend ? r.dataset.date < ziel : r.dataset.date > ziel);
  if (danach) danach.classList.add('wl-sprung-vor'); else rows[rows.length - 1].classList.add('wl-sprung-nach');
}
// Macht ein "Zu Datum springen"-Feld schlau: erkennt Text beim Verlassen des Feldes/Enter,
// springt zur passenden (oder naechstgelegenen) Zeile und schreibt das erkannte Datum
// zurueck ins Feld. container/verfuegbareDaten werden bei jedem Aufruf frisch geholt (per
// Funktion), da sich die Tabelle nach jedem Rerender neu aufbaut.
function schlausSprungfeld(input, holeContainer, holeVerfuegbareDaten, beiAenderung){
  if (!input) return;
  const aktion = () => {
    const wert = input.value.trim();
    if (!wert) { input.classList.remove('datum-feld-ungueltig'); if (beiAenderung) beiAenderung(''); return; }
    const d = parseSchlauesDatum(wert);
    if (!d) { input.classList.add('datum-feld-ungueltig'); return; }
    input.classList.remove('datum-feld-ungueltig');
    input.value = formatSchlauesDatum(d);
    if (beiAenderung) beiAenderung(input.value);
    springeZuDatum(holeContainer(), d, holeVerfuegbareDaten());
  };
  input.addEventListener('change', aktion);
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); aktion(); } });
}

// Coin-Icons: echtes Logo vom Server (/api/coinicon/<ticker>, siehe routes/coinicon.js),
// der es von CoinGecko holt - deckt auch kleinere/neuere Coins ab (GRAM, Kaspa, BGB,
// ONDO, TAO, ...), nicht nur eine kuratierte Handvoll. Buchstaben-Badge als Fallback,
// falls es fuer den Ticker kein Logo gibt.
// Manche Formulare (v.a. Bottom Events) haben kein Autocomplete, Colin traegt dort
// gelegentlich den vollen Namen statt des kurzen Tickers ein (z.B. "Arbitrum" statt
// "ARB") - ohne diese Zuordnung findet CoinGecko dafuer nichts und es bleibt bei der
// Buchstaben-Badge. Nur fuer bekannte Faelle, in denen Name und Ticker klar auseinanderfallen.
const ASSET_TICKER_ALIAS = { ARBITRUM: 'ARB', QUANT: 'QNT', CANTON: 'CC' };
function coinIconTicker(t){
  const upper = String(t || '').toUpperCase();
  return ASSET_TICKER_ALIAS[upper] || upper;
}
function coinIcon(ticker, name){
  const t = String(ticker || name || '').trim();
  const buchstabe = esc((t || '?').charAt(0).toUpperCase() || '?');
  if (!t) return '<span class="coin-icon coin-icon-fallback">'+buchstabe+'</span>';
  return '<img class="coin-icon" src="/api/coinicon/'+encodeURIComponent(coinIconTicker(t))+'" alt="" ' +
      'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline-flex\'">' +
    '<span class="coin-icon coin-icon-fallback" style="display:none">'+buchstabe+'</span>';
}
const fmt = n => (n >= 0 ? '+' : '') + Number(n).toFixed(2) + ' $';
const fmtAmount = n => {
  const x = Number(n);
  if (!isFinite(x)) return String(n);
  if (x === 0) return '0';
  const abs = Math.abs(x);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.01 ? 6 : 8;
  let s = x.toFixed(digits).replace(/0+$/,'').replace(/\.$/,'');
  const parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts.join(',');
};
const ov = {};

async function api(path, opts) {
  const r = await fetch('/api' + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts));
  if (r.status === 401) { location.href = '/login.html'; throw new Error('Nicht angemeldet'); }
  const isJson = (r.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await r.json() : null;
  if (!r.ok) throw new Error((data && data.error) || ('Fehler ' + r.status));
  return data;
}

/* ---------- Undo-Toast: nach dem Löschen kurz "Rückgängig" anbieten ----------
   Server loescht dabei nur "weich" (deleted_at) und raeumt es erst nach einer
   Gnadenfrist endgueltig weg (siehe lib/softDelete.js) - die Funktion hier ruft
   bei Klick einfach den passenden /restore-Endpunkt auf. */
function zeigeUndoToast(text, wiederherstellen){
  let host = document.getElementById('undoToastHost');
  if (!host){
    host = document.createElement('div');
    host.id = 'undoToastHost';
    document.body.appendChild(host);
  }
  const toast = document.createElement('div');
  toast.className = 'undo-toast';
  toast.innerHTML = '<span>'+esc(text)+'</span><button type="button" class="undo-toast-btn">Rückgängig</button>';
  host.appendChild(toast);
  const entfernen = () => { toast.classList.add('out'); setTimeout(() => toast.remove(), 200); };
  const timer = setTimeout(entfernen, 8000);
  toast.querySelector('.undo-toast-btn').addEventListener('click', async () => {
    clearTimeout(timer);
    const btn = toast.querySelector('.undo-toast-btn');
    btn.disabled = true; btn.textContent = '…';
    try { await wiederherstellen(); }
    catch(e){ alert('Konnte nicht wiederhergestellt werden: ' + e.message); }
    entfernen();
  });
}

(function(){
  const btns = document.querySelectorAll('nav.side button[data-page]');
  function show(id){
    document.querySelectorAll('section.page').forEach(s => s.classList.toggle('active', s.id === 'page-'+id));
    btns.forEach(b => b.classList.toggle('active', b.dataset.page === id));
    try { localStorage.setItem('lifeos-page', id); } catch(e){}
  }
  btns.forEach(b => b.addEventListener('click', () => show(b.dataset.page)));
  let saved = null;
  try { saved = localStorage.getItem('lifeos-page'); } catch(e){}
  if (saved && document.getElementById('page-'+saved)) show(saved);

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await api('/logout', { method: 'POST' });
    location.href = '/login.html';
  });

  const now = new Date();
  const h = now.getHours();
  document.getElementById('greeting').innerHTML = (h<11?'Guten Morgen':h<18?'Guten Tag':'Guten Abend') + ', Colin<span>.</span>';
  document.getElementById('dateline').textContent = now.toLocaleDateString('de-DE',{weekday:'long', day:'2-digit', month:'long', year:'numeric'});
})();

/* ---------- Journal Day + Jahres-/Monatsfortschritt (Uebersicht) ----------
   Tag 1 = 31.03.2025, d.h. der 12.09.2026 ist Journal Day 531. Reine Datumsrechnung
   im Browser, nichts gespeichert - der Zaehler laeuft dadurch automatisch weiter. */
(function(){
  const elNum = document.getElementById('jdNum');
  if (!elNum) return;
  const START = Date.UTC(2025, 2, 31);   // Monat 2 = Maerz

  // Tagesdifferenzen immer ueber UTC-Stempel rechnen: lokale Mitternachts-Daten
  // unterscheiden sich bei Sommer-/Winterzeit um eine Stunde, dadurch wuerde
  // Math.floor sonst einen Tag zu wenig liefern.
  function tagStempel(d){ return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }

  function zeichne(){
    const jetzt = new Date();
    const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    const heuteUtc = tagStempel(heute);
    const tagNr = Math.round((heuteUtc - START) / 86400000) + 1;
    elNum.textContent = tagNr.toLocaleString('de-DE');
    const jdDay = document.getElementById('jdDay');
    if (jdDay) jdDay.title = 'seit ' + new Date(START).toLocaleDateString('de-DE',
      { day:'2-digit', month:'long', year:'numeric', timeZone:'UTC' });

    const jahr = heute.getFullYear();
    const jahresStartUtc = Date.UTC(jahr, 0, 1);
    const tageImJahr = Math.round((Date.UTC(jahr, 11, 31) - jahresStartUtc) / 86400000) + 1;
    const tagImJahr = Math.round((heuteUtc - jahresStartUtc) / 86400000) + 1;

    const tageImMonat = new Date(jahr, heute.getMonth() + 1, 0).getDate();
    const tagImMonat = heute.getDate();

    function setzen(prefix, tag, gesamt, titel){
      const pct = Math.max(0, Math.min(100, tag / gesamt * 100));
      document.getElementById(prefix+'Label').textContent = titel;
      document.getElementById(prefix+'Pct').textContent = Math.round(pct) + ' %';
      document.getElementById(prefix+'Fill').style.width = pct.toFixed(1) + '%';
      const track = document.getElementById(prefix+'Track');
      if (track) track.title = 'Tag ' + tag + ' von ' + gesamt + ' · noch ' + (gesamt - tag) + ' Tage';
    }
    setzen('jdYear', tagImJahr, tageImJahr, String(jahr));
    setzen('jdMonth', tagImMonat, tageImMonat,
      heute.toLocaleDateString('de-DE',{month:'long'}));
  }

  zeichne();
  // Falls die Seite ueber Mitternacht offen bleibt: stuendlich nachrechnen.
  setInterval(zeichne, 3600000);
})();

/* ---------- Quote of the Day ---------- */
(function(){
  // Neue Liste (06.12.2026) - die alten 52 Quotes hatten sich zu oft wiederholt.
  const QUOTES = [
    ["Win or lose, everybody gets what they want out of the market.","Ed Seykota"],
    ["I'm always thinking about losing money as opposed to making money.","Paul Tudor Jones"],
    ["Don't focus on making money; focus on protecting what you have.","Paul Tudor Jones"],
    ["The secret to being successful from a trading perspective is to have an indefatigable and an undying and unquenchable thirst for information and knowledge.","Paul Tudor Jones"],
    ["Markets are never wrong – opinions often are.","Jesse Livermore"],
    ["There is nothing new in Wall Street. There can't be because speculation is as old as the hills.","Jesse Livermore"],
    ["It never was my thinking that made the big money for me. It always was my sitting.","Jesse Livermore"],
    ["The game of speculation is the most uniformly fascinating game in the world. But it is not a game for the stupid, the mentally lazy, or the man of inferior emotional balance.","Jesse Livermore"],
    ["There is a time for all things, but I didn't know it. And that is precisely what beats so many men in Wall Street.","Jesse Livermore"],
    ["The big money is not in the buying and selling, but in the waiting.","Charlie Munger"],
    ["The first rule of compounding: never interrupt it unnecessarily.","Charlie Munger"],
    ["Invert, always invert.","Charlie Munger"],
    ["It's remarkable how much long-term advantage people like us have gotten by trying to be consistently not stupid, instead of trying to be very intelligent.","Charlie Munger"],
    ["Someone's sitting in the shade today because someone planted a tree a long time ago.","Warren Buffett"],
    ["Only when the tide goes out do you discover who's been swimming naked.","Warren Buffett"],
    ["Price is what you pay. Value is what you get.","Warren Buffett"],
    ["The stock market is filled with individuals who know the price of everything, but the value of nothing.","Philip Fisher"],
    ["In investing, what is comfortable is rarely profitable.","Robert Arnott"],
    ["The investor's chief problem – and even his worst enemy – is likely to be himself.","Benjamin Graham"],
    ["Bull markets are born on pessimism, grow on skepticism, mature on optimism, and die on euphoria.","Sir John Templeton"],
    ["The time of maximum pessimism is the best time to buy.","Sir John Templeton"],
    ["Far more money has been lost by investors preparing for corrections than has been lost in corrections themselves.","Peter Lynch"],
    ["The elements of good trading are: cutting losses, cutting losses, and cutting losses.","Ed Seykota"],
    ["Risk management is the most important thing to be well understood.","Larry Hite"],
    ["Throughout my financial career, I have continually witnessed examples of other people that I have known being ruined by a failure to respect risk.","Larry Hite"],
    ["I just wait until there is money lying in the corner, and all I have to do is go over there and pick it up.","Jim Rogers"],
    ["Don't be a hero. Don't have an ego. Always question yourself and your ability.","Paul Tudor Jones"],
    ["The hard work in trading comes in the preparation. The actual process of trading should be effortless.","Jack Schwager"],
    ["When you're trading well, trading is effortless.","Jack Schwager"],
    ["Trade what you see, not what you think.","Trading proverb"],
    ["Plan your trade and trade your plan.","Trading proverb"],
    ["The goal is not to be right. The goal is to make money.","Trading proverb"],
    ["A loss never bothers me after I take it. I forget it overnight. But being wrong – not taking the loss – that is what does damage to the pocketbook and to the soul.","Jesse Livermore"],
    ["Successful investing is about managing risk, not avoiding it.","Benjamin Graham"],
    ["I'd rather have a mind opened by wonder than one closed by belief.","Gerry Spence"],
    ["Pain plus reflection equals progress.","Ray Dalio"],
    ["He who lives by the crystal ball will eat shattered glass.","Ray Dalio"],
    ["If you're not failing, you're not pushing your limits, and if you're not pushing your limits, you're not maximizing your potential.","Ray Dalio"],
    ["The biggest risk of all is not taking one.","Mellody Hobson"],
    ["You make most of your money in a bear market, you just don't realize it at the time.","Shelby Cullom Davis"],
    ["Opportunities come infrequently. When it rains gold, put out the bucket, not the thimble.","Warren Buffett"],
    ["We suffer more often in imagination than in reality.","Seneca"],
    ["Luck is what happens when preparation meets opportunity.","Seneca"],
    ["Difficulties strengthen the mind, as labor does the body.","Seneca"],
    ["If a man knows not to which port he sails, no wind is favorable.","Seneca"],
    ["You have power over your mind – not outside events. Realize this, and you will find strength.","Marcus Aurelius"],
    ["The happiness of your life depends upon the quality of your thoughts.","Marcus Aurelius"],
    ["If it is not right, do not do it; if it is not true, do not say it.","Marcus Aurelius"],
    ["First say to yourself what you would be; and then do what you have to do.","Epictetus"],
    ["No man is free who is not master of himself.","Epictetus"],
    ["It's not what happens to you, but how you react to it that matters.","Epictetus"],
    ["Wealth consists not in having great possessions, but in having few wants.","Epictetus"],
    ["Knowing is not enough; we must apply. Willing is not enough; we must do.","Johann Wolfgang von Goethe"],
    ["He who has a why to live can bear almost any how.","Friedrich Nietzsche"],
    ["The man who moves a mountain begins by carrying away small stones.","Confucius"],
    ["It does not matter how slowly you go as long as you do not stop.","Confucius"],
    ["Opportunities multiply as they are seized.","Sun Tzu"],
    ["Victorious warriors win first and then go to war, while defeated warriors go to war first and then seek to win.","Sun Tzu"],
    ["Do the hard jobs first. The easy jobs will take care of themselves.","Dale Carnegie"],
    ["Inaction breeds doubt and fear. Action breeds confidence and courage.","Dale Carnegie"],
    ["Discipline is choosing between what you want now and what you want most.","attributed to Abraham Lincoln"],
    ["Give me six hours to chop down a tree and I will spend the first four sharpening the axe.","attributed to Abraham Lincoln"],
    ["Whether you think you can, or you think you can't – you're right.","Henry Ford"],
    ["Quality means doing it right when no one is looking.","Henry Ford"],
    ["The secret of getting ahead is getting started.","Mark Twain"],
    ["Twenty years from now you will be more disappointed by the things that you didn't do than by the ones you did do.","attributed to Mark Twain"],
    ["I have not failed. I've just found 10,000 ways that won't work.","Thomas Edison"],
    ["Genius is one percent inspiration and ninety-nine percent perspiration.","Thomas Edison"],
    ["It always seems impossible until it's done.","Nelson Mandela"],
    ["Courage is not the absence of fear, but the triumph over it.","Nelson Mandela"],
    ["Success is not final, failure is not fatal: it is the courage to continue that counts.","attributed to Winston Churchill"],
    ["If you're going through hell, keep going.","attributed to Winston Churchill"],
    ["Do what you can, with what you have, where you are.","Theodore Roosevelt"],
    ["Believe you can and you're halfway there.","Theodore Roosevelt"],
    ["I am a great believer in luck, and I find the harder I work, the more I have of it.","attributed to Thomas Jefferson"],
    ["Well done is better than well said.","Benjamin Franklin"],
    ["By failing to prepare, you are preparing to fail.","attributed to Benjamin Franklin"],
    ["The best way to predict the future is to create it.","attributed to Peter Drucker"],
    ["What gets measured gets managed.","attributed to Peter Drucker"],
    ["There is nothing so useless as doing efficiently that which should not be done at all.","Peter Drucker"],
    ["Focus is a matter of deciding what things you're not going to do.","John Carmack"],
    ["People think focus means saying yes to the thing you've got to focus on. But that's not what it means at all. It means saying no to the hundred other good ideas.","Steve Jobs"],
    ["Stay hungry, stay foolish.","Steve Jobs"],
    ["Your time is limited, so don't waste it living someone else's life.","Steve Jobs"],
    ["When something is important enough, you do it even if the odds are not in your favor.","Elon Musk"],
    ["The man who does not read has no advantage over the man who cannot read.","attributed to Mark Twain"],
    ["Learn from yesterday, live for today, hope for tomorrow.","Albert Einstein"],
    ["A person who never made a mistake never tried anything new.","attributed to Albert Einstein"],
    ["The more you sweat in training, the less you bleed in battle.","Military adage"],
    ["Amateurs practice until they get it right. Professionals practice until they can't get it wrong.","Unknown"],
    ["Champions keep playing until they get it right.","Billie Jean King"],
    ["Hard work beats talent when talent doesn't work hard.","Tim Notke"],
    ["I hated every minute of training, but I said, don't quit. Suffer now and live the rest of your life as a champion.","Muhammad Ali"],
    ["Don't count the days, make the days count.","Muhammad Ali"],
    ["Everybody has a plan until they get punched in the mouth.","Mike Tyson"],
    ["Discipline is doing what you hate to do, but doing it like you love it.","Mike Tyson"],
    ["I've missed more than 9,000 shots in my career. I've failed over and over and over again in my life. And that is why I succeed.","Michael Jordan"],
    ["Talent wins games, but teamwork and intelligence win championships.","Michael Jordan"],
    ["Be so good they can't ignore you.","Steve Martin"],
    ["Don't wish it were easier; wish you were better.","Jim Rohn"],
    ["Discipline is the bridge between goals and accomplishment.","Jim Rohn"],
    ["Either you run the day or the day runs you.","Jim Rohn"],
    ["We must all suffer one of two things: the pain of discipline or the pain of regret.","Jim Rohn"],
    ["The successful person has the habit of doing the things failures don't like to do.","Albert E. N. Gray"],
    ["Small disciplines repeated with consistency every day lead to great achievements gained slowly over time.","John C. Maxwell"],
    ["Every action you take is a vote for the type of person you wish to become.","James Clear"],
    ["Habits are the compound interest of self-improvement.","James Clear"],
    ["Don't break the chain.","attributed to Jerry Seinfeld"],
    ["A year from now you may wish you had started today.","Karen Lamb"],
    ["The cave you fear to enter holds the treasure you seek.","attributed to Joseph Campbell"],
    ["Comfort is the enemy of progress.","attributed to P. T. Barnum"],
    ["The best investment you can make is in yourself.","Warren Buffett"],
    ["Never depend on a single income. Make investments to create a second source.","attributed to Warren Buffett"],
    ["Do not save what is left after spending, but spend what is left after saving.","attributed to Warren Buffett"],
    ["Wealth is what you don't see.","Morgan Housel"],
    ["Saving money is the gap between your ego and your income.","Morgan Housel"],
    ["The highest form of wealth is the ability to wake up every morning and say, I can do whatever I want today.","Morgan Housel"],
    ["Compounding only works if you can give an asset years and years to grow.","Morgan Housel"],
    ["Play long-term games with long-term people.","Naval Ravikant"],
    ["Earn with your mind, not your time.","Naval Ravikant"],
    ["Desire is a contract you make with yourself to be unhappy until you get what you want.","Naval Ravikant"],
    ["Wisdom is knowing the long-term consequences of your actions.","Naval Ravikant"],
    ["Don't cross a river if it is four feet deep on average.","Nassim Taleb"],
    ["Wind extinguishes a candle and energizes fire.","Nassim Taleb"],
    ["Never ask anyone for their opinion, forecast, or recommendation. Just ask them what they have – or don't have – in their portfolio.","Nassim Taleb"],
    ["Calm seas never made a skilled sailor.","Proverb"],
    ["Vision without execution is hallucination.","attributed to Thomas Edison"],
    ["Patience is bitter, but its fruit is sweet.","attributed to Aristotle"],
    ["Nothing will work unless you do.","Maya Angelou"],
    ["Start where you are. Use what you have. Do what you can.","Arthur Ashe"],
    ["Persistence can change failure into extraordinary achievement.","Marv Levy"]
  ];
  const now = new Date();
  const doy = Math.floor((now - new Date(now.getFullYear(),0,0)) / 864e5);
  const q = QUOTES[doy % QUOTES.length];
  const qt = document.getElementById('qText'), qa = document.getElementById('qAuthor');
  if (qt) qt.textContent = '„' + q[0] + '"';
  if (qa) qa.textContent = '— ' + q[1];
})();

(function(){
  const card = document.getElementById('macroCard');
  const toggle = document.getElementById('macroToggle');
  if (!card || !toggle) return;
  let eingeklappt = false;
  try { eingeklappt = localStorage.getItem('macro-collapsed') === '1'; } catch(e){}
  if (eingeklappt) card.classList.add('collapsed');
  toggle.addEventListener('click', () => {
    card.classList.toggle('collapsed');
    try { localStorage.setItem('macro-collapsed', card.classList.contains('collapsed') ? '1' : '0'); } catch(e){}
  });
})();

function renderOverview(){
  if (ov.sumPnl !== undefined && ov.unreal !== undefined){
    const total = ov.sumPnl + ov.unreal;
    const html = '<div class="stats">' +
      '<div class="stat"><div class="v '+(ov.sumPnl>=0?'pnl-pos':'pnl-neg')+'">'+fmt(ov.sumPnl)+'</div><div class="l">realisiert</div></div>' +
      '<div class="stat"><div class="v '+(ov.unreal>=0?'pnl-pos':'pnl-neg')+'">'+fmt(ov.unreal)+'</div><div class="l">offene Positionen</div></div>' +
      '<div class="stat"><div class="v '+(total>=0?'pnl-pos':'pnl-neg')+'" style="font-size:22px">'+fmt(total)+'</div><div class="l">zusammen</div></div>' +
    '</div>';
    ['tradingTotalCard','tradingTotalCard2'].forEach(id => { const c = document.getElementById(id); if (c) c.style.display=''; });
    const t1 = document.getElementById('tradingTotal'); if (t1) t1.innerHTML = html;
    const t2 = document.getElementById('tradingTotal2'); if (t2) t2.innerHTML = html;
  }
}

async function ladeMacro(){
  const targets = [document.getElementById('macro'), document.getElementById('macroFull')];
  try {
    const m = await api('/macro');
    if (m.updated_at == null && m.ffr == null){
      targets.forEach(el => el && (el.innerHTML = '<div class="empty">Noch keine Marktlage eingetragen – frag mich einfach danach im Chat.</div>'));
      return;
    }
    const real = m.real_rate != null ? Number(m.real_rate) : null;
    const prevReal = (m.prev_ffr != null && m.prev_inflation != null) ? Number(m.prev_ffr) - Number(m.prev_inflation) : null;
    const html =
      '<div class="macro-grid">' +
        stat('Leitzins (FFR)', m.ffr, m.prev_ffr, '%', m.ffr_date) +
        stat('10J Treasury', m.ty, m.prev_ty, '%', m.ty_date) +
        stat('Inflation (CPI YoY)', m.inflation, m.prev_inflation, '%', m.cpi_date) +
        stat('Realzins', real, prevReal, '%', null) +
      '</div>' +
      (m.note ? '<div class="macro-take">'+esc(m.note)+'</div>' : '') +
      '<div class="muted" style="margin-top:8px">Stand: '+(m.updated_at ? new Date(m.updated_at).toLocaleString('de-DE') : '–')+'</div>';
    targets.forEach(el => el && (el.innerHTML = html));
  } catch(e){
    targets.forEach(el => el && (el.innerHTML = '<div class="err">Marktlage nicht ladbar: '+esc(e.message)+'</div>'));
  }
}
function stat(label, val, prev, unit, date){
  let delta = '';
  if (val != null && prev != null){
    const d = Number(val) - Number(prev);
    if (Math.abs(d) >= 0.005){
      const auf = d > 0;
      delta = ' <span class="macro-delta '+(auf?'pnl-pos':'pnl-neg')+'">'+(auf?'▲':'▼')+' '+(auf?'+':'')+d.toFixed(2)+unit+'</span>';
    }
  }
  return '<div class="macro-stat"><div class="v">'+(val!=null?Number(val).toFixed(2)+unit:'–')+delta+'</div>' +
    '<div class="l">'+label+'</div>' + (date?'<div class="l">'+esc(date)+'</div>':'') + '</div>';
}

const CYCLE_PHASEN = {
  aufschwung: { label: 'Aufschwung', kurz: 'Frühzyklus', start: 270, end: 360, farbe: 'var(--green)' },
  boom:       { label: 'Boom / Peak', kurz: 'Spätzyklus', start: 0,   end: 90,  farbe: 'var(--amber)' },
  abschwung:  { label: 'Abschwung',   kurz: 'Rezession',  start: 90,  end: 180, farbe: 'var(--red)' },
  tief:       { label: 'Tief',        kurz: 'Talsohle',   start: 180, end: 270, farbe: 'var(--accent)' },
};
const CYCLE_QUADRANTEN = [
  ['reflation',   'Reflation',   'Wachstum niedrig, Inflation fällt'],
  ['recovery',    'Recovery',    'Wachstum steigt, Inflation fällt'],
  ['stagflation', 'Stagflation', 'Wachstum fällt, Inflation steigt'],
  ['overheat',    'Overheat',    'Wachstum hoch, Inflation steigt'],
];
function cyclePolar(cx, cy, r, deg){
  const rad = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
function cycleDonutPath(cx, cy, rOuter, rInner, startDeg, endDeg){
  const large = (endDeg - startDeg) > 180 ? 1 : 0;
  const [x1,y1] = cyclePolar(cx,cy,rOuter,startDeg), [x2,y2] = cyclePolar(cx,cy,rOuter,endDeg);
  const [x3,y3] = cyclePolar(cx,cy,rInner,endDeg),   [x4,y4] = cyclePolar(cx,cy,rInner,startDeg);
  return `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 ${large} 0 ${x4} ${y4} Z`;
}
function cycleWheelSvg(phaseKey, progress){
  const cx = 100, cy = 100, rOuter = 92, rInner = 62, gap = 3;
  let svg = `<svg width="240" height="240" viewBox="-20 -20 240 240" style="overflow:visible">`;
  Object.entries(CYCLE_PHASEN).forEach(([key, p]) => {
    svg += `<path d="${cycleDonutPath(cx,cy,rOuter,rInner,p.start+gap,p.end-gap)}" fill="${p.farbe}" opacity="${key===phaseKey?1:0.35}"></path>`;
    const mid = (p.start+p.end)/2;
    const [lx,ly] = cyclePolar(cx,cy,rOuter+20,mid);
    const anchor = mid < 180 ? 'start' : 'end'; // rechte Haelfte des Rads -> Label rechts vom Punkt, linke Haelfte -> links
    svg += `<text x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle" class="cycle-wheel-label">${p.label}</text>`;
  });
  // Marker: Position innerhalb der aktiven Phase (progress 0..1)
  const ph = CYCLE_PHASEN[phaseKey];
  if (ph){
    const markerDeg = ph.start + Math.min(1,Math.max(0,progress ?? 0.5)) * (ph.end - ph.start);
    const [mx,my] = cyclePolar(cx,cy,(rOuter+rInner)/2,markerDeg);
    svg += `<circle cx="${mx}" cy="${my}" r="7" fill="#fff" stroke="${ph.farbe}" stroke-width="3"></circle>`;
    svg += `<circle cx="${mx}" cy="${my}" r="2.5" fill="${ph.farbe}"></circle>`;
  }
  svg += `<text x="${cx}" y="${cy-6}" text-anchor="middle" class="cycle-center-phase">${ph ? ph.label : '–'}</text>`;
  svg += `<text x="${cx}" y="${cy+12}" text-anchor="middle" class="cycle-center-sub">${ph ? ph.kurz : ''}</text>`;
  svg += `</svg>`;
  return svg;
}
async function ladeKonjunkturzyklus(){
  const el = document.getElementById('cycle');
  if (!el) return;
  try {
    const c = await api('/cycle');
    if (!c || !c.phase){
      el.innerHTML = '<div class="empty">Noch keine Einordnung eingetragen – frag mich einfach danach im Chat.</div>';
      return;
    }
    const quadHtml = CYCLE_QUADRANTEN.map(([key,label,desc]) =>
      `<div class="cycle-cell${key===c.quadrant?' active':''}"><b>${esc(label)}</b>${esc(desc)}</div>`
    ).join('');
    el.innerHTML =
      '<div class="cycle-wrap">' +
        '<div class="cycle-wheel-box">' + cycleWheelSvg(c.phase, c.phase_progress!=null?Number(c.phase_progress):0.5) + '</div>' +
        '<div class="cycle-quad">' +
          '<div class="cycle-quad-title">Investment Clock (Wachstum × Inflation)</div>' +
          '<div class="cycle-quad-grid">' + quadHtml + '</div>' +
        '</div>' +
      '</div>' +
      (c.headline ? '<div class="cycle-headline">'+esc(c.headline)+'</div>' : '') +
      (c.note ? '<div class="cycle-note">'+esc(c.note)+'</div>' : '') +
      '<div class="muted" style="margin-top:8px">Stand: '+(c.updated_at ? new Date(c.updated_at).toLocaleString('de-DE') : '–')+' · manuelle Einordnung, kein automatischer Datenfeed</div>';
  } catch(e){
    el.innerHTML = '<div class="err">Konjunkturzyklus nicht ladbar: '+esc(e.message)+'</div>';
  }
}

async function ladeNews(){
  const el = document.getElementById('news');
  if (!el) return;
  try {
    const rows = await api('/news');
    if (!rows.length){ el.innerHTML = '<div class="empty">Noch keine News eingetragen – frag mich einfach danach im Chat.</div>'; return; }
    el.innerHTML = rows.map(n => (
      '<div class="ni"><div class="head" style="display:flex;gap:9px;align-items:flex-start">' +
      '<span class="dot-w '+(n.importance>0.6?'hoch':n.importance>0.3?'mittel':'niedrig')+'"></span>' +
      '<div class="body"><div class="ni-t">'+esc(n.title)+'</div>' +
      '<div class="ni-k">'+esc(n.summary||'')+'</div>' +
      '<div class="muted" style="margin-top:5px">'+esc(n.source||'')+(n.url?' · <a href="'+esc(n.url)+'" target="_blank">Quelle</a>':'')+'</div>' +
      '</div></div></div>'
    )).join('');
  } catch(e){ el.innerHTML = '<div class="err">News nicht ladbar: '+esc(e.message)+'</div>'; }
}

async function ladeKalender(){
  const el = document.getElementById('kalender');
  if (!el) return;
  try {
    const d = await api('/calendar');
    if (!d.configured){
      el.innerHTML = '<div class="empty">Noch nicht verbunden – sag mir, dann richte ich deinen Google-Kalender ein.</div>';
      return;
    }
    if (d.error){ el.innerHTML = '<div class="err">Kalender nicht erreichbar: '+esc(d.error)+'</div>'; return; }
    const events = d.events || [];
    if (!events.length){ el.innerHTML = '<div class="empty">Keine Termine in den nächsten 14 Tagen 🎉</div>'; return; }
    const heute = new Date();
    const days = ['So','Mo','Di','Mi','Do','Fr','Sa'];
    el.innerHTML = events.map(ev => {
      const dt = new Date(ev.start);
      const when = days[dt.getDay()]+' '+dt.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}) +
        (ev.allDay ? '' : ', '+dt.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}));
      return '<div class="row'+(dt.toDateString()===heute.toDateString()?' today-mark':'')+'"><span class="t">'+esc(ev.title)+'</span><span class="muted">'+when+'</span></div>';
    }).join('');
  } catch(e){ el.innerHTML = '<div class="err">Kalender nicht ladbar: '+esc(e.message)+'</div>'; }
}

/* ---------- Übersicht: kurzer Überblick der offenen (gehebelten) Trades ---------- */
async function ladeOvTrades(){
  const el = document.getElementById('ovTrades');
  if (!el) return;
  try {
    const trades = await api('/trades/open');
    if (!trades.length){ el.innerHTML = '<div class="empty">Keine offenen Positionen</div>'; return; }
    const zeilen = await Promise.all(trades.map(async o => {
      const size = (o.size1||0) + (o.size2||0);
      const avg = size ? ((o.entry1||0)*(o.size1||0) + (o.entry2||0)*(o.size2||0)) / size : 0;
      const dir = o.side === 'Short' ? -1 : 1;
      const p = await ladePreis(o.ticker || o.asset);
      const rund3 = v => { const a = Math.abs(v); return Number(v).toFixed(a >= 1000 ? 1 : a >= 1 ? 3 : 4); };
      let pnlHtml = '<span class="muted">kein Kurs</span>';
      let kursZeile = 'Entry '+(avg?rund3(avg):'–');
      if (p && isFinite(p.last)){
        kursZeile += ' → aktuell '+rund3(p.last);
        if (avg && size){
          const pnl = dir*(p.last-avg)*size;
          pnlHtml = '<span class="'+(pnl>=0?'pnl-pos':'pnl-neg')+'">'+fmt(pnl)+'</span>';
        }
      }
      return '<div class="row"><span class="t">'+coinIcon(o.ticker, o.asset)+' '+esc(o.asset)+' <span class="muted">'+esc(o.side)+'</span></span>'+pnlHtml+'</div>' +
        '<div class="muted" style="padding:0 0 6px 0">'+kursZeile+'</div>';
    }));
    el.innerHTML = zeilen.join('');
  } catch(e){ el.innerHTML = '<div class="err">Trades nicht ladbar: '+esc(e.message)+'</div>'; }
}

/* ---------- Kalender: Monatsansicht auf der To-Dos-Seite ---------- */
(function(){
  const grid = document.getElementById('calGrid');
  const label = document.getElementById('calMonthLabel');
  if (!grid || !label) return;
  let aktMonat = new Date(); aktMonat.setDate(1); aktMonat.setHours(0,0,0,0);
  let aktuelleEvents = [];

  // Termin-Modal (Bearbeiten/Löschen)
  const modal = document.getElementById('calEventModal');
  const ceForm = document.getElementById('calEventForm');
  const ceTitle = document.getElementById('ceTitle');
  const ceDate = document.getElementById('ceDate');
  const ceDateEnd = document.getElementById('ceDateEnd');
  const ceDateEndLabel = document.getElementById('ceDateEndLabel');
  const ceTime = document.getElementById('ceTime');
  const ceAllDay = document.getElementById('ceAllDay');
  const ceLocation = document.getElementById('ceLocation');
  const ceSave = document.getElementById('ceSave');
  const ceDelete = document.getElementById('ceDelete');
  const ceCancel = document.getElementById('ceCancel');
  const ceMsg = document.getElementById('ceMsg');

  function montag(d){
    const t = new Date(d);
    const tag = (t.getDay() + 6) % 7; // 0 = Montag
    t.setDate(t.getDate() - tag);
    t.setHours(0,0,0,0);
    return t;
  }
  function isoDatumTeile(iso){
    const [y,m,d] = iso.split('-').map(Number);
    return new Date(y, m-1, d);
  }
  function evDatum(ev){
    if (ev.allDay) return isoDatumTeile(ev.start);
    return new Date(ev.start);
  }
  // Alle Kalendertage, an denen ein Termin sichtbar sein soll. Bei mehrtaegigen
  // ganztaegigen Terminen (z.B. Urlaub) liefert Google ein EXKLUSIVES Enddatum (ein Tag
  // NACH dem letzten Urlaubstag) - vorher wurde das "end"-Feld vom Server gar nicht erst
  // mitgeschickt, deshalb tauchte so ein Termin nur an seinem ersten Tag auf.
  function evTage(ev){
    if (!ev.allDay) return [evDatum(ev)];
    const start = isoDatumTeile(ev.start);
    const endExklusiv = ev.end ? isoDatumTeile(ev.end) : new Date(start.getFullYear(), start.getMonth(), start.getDate()+1);
    const tage = [];
    for (let d = new Date(start); d < endExklusiv; d.setDate(d.getDate()+1)) tage.push(new Date(d));
    return tage.length ? tage : [start]; // Sicherheitsnetz bei kaputten/fehlenden Enddaten
  }

  // Wird bei jedem Aufruf von laden() erhoeht - damit erkennt eine spaet zurueckkommende
  // (z.B. durch Render-Cold-Start verzoegerte) Antwort auf einen ALTEN Monat, dass
  // inzwischen schon der naechste Monat angefordert wurde, und verwirft sich selbst statt
  // das Grid mit veralteten Tagen zu ueberschreiben. Sonst konnte es passieren, dass bei
  // schnellem Hin-und-her-Klicken die Monatsanzeige oben rechts zwar den neuesten Monat
  // zeigt (die wird synchron VOR dem Request gesetzt), das Grid darunter aber von einer
  // spaeter eintreffenden, eigentlich veralteten Antwort ueberschrieben wird und einen
  // Monat zurueckbleibt.
  let kalenderLadeGen = 0;

  async function laden(){
    const meineGen = ++kalenderLadeGen;
    const istNochAktuell = () => meineGen === kalenderLadeGen;

    // Seite soll beim Monatswechsel NICHT nach oben springen (Colins Feedback) - deshalb
    // die Scroll-Position vorher merken und danach wiederherstellen, UND das Grid nur dann
    // kurz auf "Lade…" leeren, wenn noch gar kein Monat angezeigt wurde. Sonst wuerde das
    // kurze Zusammenschrumpfen auf die eine Lade-Zeile die Seite ohnehin schon nach oben
    // "clampen", bevor der neue (womoeglich genauso hohe) Monat wieder eingesetzt wird.
    const scrollVorher = window.scrollY;
    const hatteInhalt = grid.children.length > 0 && !grid.querySelector('.empty, .err');
    if (!hatteInhalt) grid.innerHTML = '<div class="empty">Lade…</div>';
    const monatsStart = new Date(aktMonat.getFullYear(), aktMonat.getMonth(), 1);
    const monatsEnde = new Date(aktMonat.getFullYear(), aktMonat.getMonth()+1, 0);
    const gridStart = montag(monatsStart);
    const gridEnde = new Date(montag(monatsEnde)); gridEnde.setDate(gridEnde.getDate()+6);
    label.textContent = aktMonat.toLocaleDateString('de-DE',{month:'long', year:'numeric'});

    let events = [];
    let todoEvents = [];
    try {
      const q = '?start='+encodeURIComponent(gridStart.toISOString())+'&end='+encodeURIComponent(new Date(gridEnde.getTime()+864e5).toISOString());
      const d = await api('/calendar'+q);
      if (!istNochAktuell()) return; // inzwischen wurde schon der naechste Monat angefordert
      if (!d.configured){ grid.innerHTML = '<div class="empty">Kalender noch nicht verbunden – sag mir Bescheid, dann richte ich das ein.</div>'; return; }
      if (d.error){ grid.innerHTML = '<div class="err">Kalender nicht erreichbar: '+esc(d.error)+'</div>'; return; }
      events = d.events || [];
      // To-Dos mit Faelligkeitsdatum zusaetzlich im Grid anzeigen (Colins Wunsch: ein
      // To-Do mit Datum soll auch im Kalender auftauchen, optisch klar von echten
      // Terminen unterschieden). Erledigte To-Dos werden ausgeblendet - die sind nicht
      // mehr "geplant". Als Pseudo-Termine behandelt (allDay), damit sie denselben
      // Tages-/Sortier-Code (evDatum/evTage) wie normale ganztaegige Termine durchlaufen.
      const gridStartIso = gridStart.toLocaleDateString('sv-SE');
      const gridEndeIso = gridEnde.toLocaleDateString('sv-SE');
      const alleTodos = await api('/todos').catch(() => []);
      if (!istNochAktuell()) return;
      // r.due kommt vom Server als volle ISO-Zeit ("2026-10-15T00:00:00.000Z", siehe
      // Postgres DATE-Spalte -> pg -> JSON) - auf die reinen "JJJJ-MM-TT" zehn Zeichen
      // kuerzen, genau wie es an anderer Stelle im Todos-Formular schon gemacht wird
      // (".te-due"-Wert), sonst scheitert isoDatumTeile()/evDatum() beim Parsen.
      todoEvents = alleTodos
        .map(t => ({ ...t, dueTag: t.due ? String(t.due).slice(0,10) : null }))
        .filter(t => t.dueTag && !t.done && t.dueTag >= gridStartIso && t.dueTag <= gridEndeIso)
        .map(t => ({ id: 'todo-'+t.id, title: t.text, start: t.dueTag, allDay: true, isTodo: true }));
    } catch(e){ if (istNochAktuell()) grid.innerHTML = '<div class="err">Kalender nicht ladbar: '+esc(e.message)+'</div>'; return; }
    finally {
      // Egal ob Erfolg oder Fehler: nach dem Neuzeichnen wieder an dieselbe Stelle scrollen
      // (per rAF, damit das erst NACH dem Layout des neuen Inhalts passiert) - aber nur,
      // wenn diese Antwort ueberhaupt noch aktuell ist.
      if (istNochAktuell()) requestAnimationFrame(() => window.scrollTo(0, scrollVorher));
    }
    if (!istNochAktuell()) return;

    events = events.concat(todoEvents);
    aktuelleEvents = events;
    // Tage-Liste pro Termin einmal vorberechnen statt bei jedem Tag neu (siehe evTage()).
    const eventTage = new Map(events.map(ev => [ev, evTage(ev)]));
    const heute = new Date(); heute.setHours(0,0,0,0);
    const tage = [];
    for (let d = new Date(gridStart); d <= gridEnde; d.setDate(d.getDate()+1)) tage.push(new Date(d));

    grid.innerHTML = tage.map(tag => {
      const inMonat = tag.getMonth() === aktMonat.getMonth();
      const istHeute = tag.toDateString() === heute.toDateString();
      const istWochenende = tag.getDay() === 0 || tag.getDay() === 6;
      // Innerhalb eines Tages zuerst ganztaegige Termine, danach chronologisch nach Uhrzeit -
      // sonst stehen Termine in der Reihenfolge der API-Antwort und nicht nach Uhrzeit sortiert da.
      const tagEvents = events.filter(ev => eventTage.get(ev).some(t => t.toDateString() === tag.toDateString()))
        .slice().sort((a,b) => {
          if (!!a.allDay !== !!b.allDay) return a.allDay ? -1 : 1;
          return evDatum(a) - evDatum(b);
        });
      const evHtml = tagEvents.slice(0,2).map(ev => {
        // Uhrzeit mit anzeigen (Colins Wunsch: man sieht sonst nicht, wann z.B. "Jan Schmolling"
        // stattfindet) - ganztaegige Termine bekommen keine Uhrzeit vorangestellt.
        const zeit = ev.allDay ? '' : new Date(ev.start).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
        // Mehrtaegige Termine bekommen einen durchgehenden "Strich" ueber alle ihre Tage:
        // volle Breite, eckige statt runde Ecken, ausser am ersten/letzten Tag (siehe CSS
        // .cal-ev-multi) - der Titel steht dabei nur am ersten Tag, damit es wie ein
        // zusammenhaengender Balken wirkt statt den Titel jeden Tag zu wiederholen.
        const tageDesTermins = eventTage.get(ev);
        const mehrtaegig = tageDesTermins.length > 1;
        const ersterTag = mehrtaegig && tageDesTermins[0].toDateString() === tag.toDateString();
        const letzterTag = mehrtaegig && tageDesTermins[tageDesTermins.length-1].toDateString() === tag.toDateString();
        const multiKlasse = mehrtaegig ? ' cal-ev-multi'+(ersterTag?' cal-ev-start':'')+(letzterTag?' cal-ev-end':'') : '';
        // To-Dos mit Faelligkeitsdatum bekommen eine eigene Klasse (andere Farbe, siehe
        // styles.css) PLUS ein Kaestchen-Symbol vorangestellt - nicht nur Farbe allein,
        // damit der Unterschied zu echten Terminen auch ohne Farbwahrnehmung klar ist.
        const todoKlasse = ev.isTodo ? ' cal-ev-todo' : '';
        const todoIcon = ev.isTodo ? '☑ ' : '';
        return '<div class="cal-ev'+multiKlasse+todoKlasse+'" data-id="'+esc(ev.id)+'" title="'+(ev.isTodo?'To-Do: ':'')+esc(ev.title)+(zeit?' · '+zeit+' Uhr':'')+'">'+
          (zeit ? '<span class="cal-ev-zeit">'+zeit+'</span> ' : '') + (mehrtaegig && !ersterTag ? '&nbsp;' : todoIcon+esc(ev.title)) + '</div>';
      }).join('') +
        (tagEvents.length > 2 ? '<div class="muted">...</div>' : '');
      return '<div class="cal-day'+(inMonat?'':' other')+(istHeute?' today':'')+(istWochenende?' weekend':'')+'"><div class="dnum">'+tag.getDate()+'</div>'+evHtml+'</div>';
    }).join('');
  }

  function oeffneModal(ev){
    ceMsg.textContent = ''; ceMsg.classList.remove('bad');
    ceForm.dataset.id = ev.id;
    ceTitle.value = ev.title === '(ohne Titel)' ? '' : (ev.title || '');
    ceLocation.value = ev.location || '';
    ceAllDay.checked = !!ev.allDay;
    ceTime.disabled = !!ev.allDay;
    ceDateEnd.disabled = !ev.allDay;
    ceDateEnd.hidden = ceDateEndLabel.hidden = !ev.allDay;
    if (ev.allDay){
      ceDate.value = ev.start;
      ceTime.value = '';
      // ev.end ist exklusiv (ein Tag nach dem letzten Urlaubstag) - im Formular den
      // tatsaechlichen letzten Tag zeigen, nicht den Exklusiv-Wert; bei eintaegigen
      // Terminen bleibt "bis" leer, damit das Formular wie gewohnt aussieht.
      if (ev.end) {
        const letzterTag = isoDatumTeile(ev.end); letzterTag.setDate(letzterTag.getDate()-1);
        const letzterTagIso = letzterTag.toLocaleDateString('sv-SE');
        ceDateEnd.value = letzterTagIso !== ev.start ? letzterTagIso : '';
      } else {
        ceDateEnd.value = '';
      }
    } else {
      const d = new Date(ev.start);
      ceDate.value = d.toLocaleDateString('sv-SE');
      ceTime.value = d.toTimeString().slice(0,5);
      ceDateEnd.value = '';
    }
    modal.hidden = false;
  }

  function schliesseModal(){
    modal.hidden = true;
    delete ceForm.dataset.id;
    delete ceDelete.dataset.confirm;
    ceDelete.textContent = 'Löschen';
    ceDelete.disabled = false;
  }

  grid.addEventListener('click', ev => {
    const el = ev.target.closest('.cal-ev');
    if (!el) return;
    const found = aktuelleEvents.find(e => e.id === el.dataset.id);
    if (!found) return;
    // To-Dos haben kein Bearbeiten-Modal hier (das gibt es nur fuer echte
    // Google-Kalender-Termine) - der Kalender liegt ohnehin schon auf derselben
    // To-Dos-Seite, ein Klick springt deshalb einfach zur passenden Zeile in der
    // Liste darunter und hebt sie kurz hervor, statt irgendwas zu oeffnen.
    if (found.isTodo) {
      const todoId = el.dataset.id.replace(/^todo-/, '');
      const zeile = document.querySelector('#todoBoard .row[data-id="'+CSS.escape(todoId)+'"]');
      if (zeile) {
        zeile.scrollIntoView({ behavior:'smooth', block:'center' });
        zeile.classList.add('todo-jump-highlight');
        setTimeout(() => zeile.classList.remove('todo-jump-highlight'), 2000);
      }
      return;
    }
    oeffneModal(found);
  });

  modal.addEventListener('click', ev => { if (ev.target === modal) schliesseModal(); });
  ceCancel.addEventListener('click', schliesseModal);

  ceAllDay.addEventListener('change', () => {
    ceTime.disabled = ceAllDay.checked;
    ceDateEnd.disabled = !ceAllDay.checked;
    ceDateEnd.hidden = ceDateEndLabel.hidden = !ceAllDay.checked;
    if (!ceAllDay.checked) ceDateEnd.value = '';
  });

  ceForm.addEventListener('submit', async ev => {
    ev.preventDefault();
    const id = ceForm.dataset.id;
    if (!id) return;
    const title = ceTitle.value.trim();
    if (!title){ ceMsg.textContent = 'Titel fehlt.'; ceMsg.classList.add('bad'); return; }
    if (!ceDate.value){ ceMsg.textContent = 'Datum fehlt.'; ceMsg.classList.add('bad'); return; }
    if (ceAllDay.checked && ceDateEnd.value && ceDateEnd.value < ceDate.value){
      ceMsg.textContent = '"Bis"-Datum liegt vor dem Start.'; ceMsg.classList.add('bad'); return;
    }
    const allDay = ceAllDay.checked;
    const body = { title, location: ceLocation.value.trim(), allDay };
    if (allDay) {
      body.start = ceDate.value;
      if (ceDateEnd.value && ceDateEnd.value > ceDate.value) {
        // Google erwartet ein EXKLUSIVES Enddatum - ein Tag nach dem zuletzt gewaehlten
        // Urlaubstag, sonst wuerde der letzte Tag selbst fehlen.
        const endExklusiv = isoDatumTeile(ceDateEnd.value); endExklusiv.setDate(endExklusiv.getDate()+1);
        body.end = endExklusiv.toLocaleDateString('sv-SE');
      } else {
        body.end = ceDate.value; // unveraendertes Verhalten fuer eintaegige Termine
      }
    } else {
      body.start = new Date(ceDate.value + 'T' + (ceTime.value || '00:00') + ':00').toISOString();
    }
    ceMsg.textContent = ''; ceMsg.classList.remove('bad');
    ceSave.disabled = true; ceSave.textContent = 'speichert…';
    try {
      await api('/calendar/' + encodeURIComponent(id), {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
      schliesseModal();
      await laden();
    } catch(e){ ceMsg.textContent = 'Fehler: ' + e.message; ceMsg.classList.add('bad'); }
    finally { ceSave.disabled = false; ceSave.textContent = 'Speichern'; }
  });

  ceDelete.addEventListener('click', async () => {
    const id = ceForm.dataset.id;
    if (!id) return;
    if (ceDelete.dataset.confirm !== '1'){
      ceDelete.dataset.confirm = '1'; ceDelete.textContent = 'Wirklich löschen?';
      setTimeout(() => { if (ceDelete.dataset.confirm==='1'){ delete ceDelete.dataset.confirm; ceDelete.textContent = 'Löschen'; } }, 4000);
      return;
    }
    delete ceDelete.dataset.confirm;
    ceDelete.disabled = true; ceDelete.textContent = 'löscht…';
    try {
      await api('/calendar/' + encodeURIComponent(id), { method: 'DELETE' });
      schliesseModal();
      await laden();
    } catch(e){
      ceMsg.textContent = 'Fehler: ' + e.message; ceMsg.classList.add('bad');
      ceDelete.disabled = false; ceDelete.textContent = 'Löschen';
    }
  });

  document.getElementById('calPrev').addEventListener('click', () => { aktMonat.setMonth(aktMonat.getMonth()-1); laden(); });
  document.getElementById('calNext').addEventListener('click', () => { aktMonat.setMonth(aktMonat.getMonth()+1); laden(); });

  window.ladeKalenderMonat = laden;
  laden();
})();

(function(){
  // Taeglich lesen: Bearbeiten direkt an Ort und Stelle (Colin, 06.12.2026) - der Text wird
  // zum Eingabefeld in gleicher Schrift/Position, kein extra Fenster weiter unten.
  const view = document.getElementById('readingView');
  const editBox = document.getElementById('readingEdit');
  const ta = document.getElementById('readingTa');
  const bEdit = document.getElementById('editReadingBtn');
  const bSave = document.getElementById('saveReadingBtn');
  const bCancel = document.getElementById('cancelReadingBtn');
  let current = '';
  let editing = false;

  function renderView(md){
    view.innerHTML = md ? '<div class="rd-text">'+esc(md)+'</div>'
      : '<div class="empty">Noch nichts eingetragen – auf "Bearbeiten" klicken.</div>';
  }
  function autoHoehe(){ ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 4) + 'px'; }
  function scrollRoot(){ return document.scrollingElement || document.documentElement; }

  async function laden(){
    try { const d = await api('/reading'); current = d.content_md || ''; if (!editing) renderView(current); }
    catch(e){ view.innerHTML = '<div class="err">Nicht ladbar: '+esc(e.message)+'</div>'; }
  }
  window.ladeReading = laden;
  laden();

  function setModus(an){
    editing = an;
    bEdit.hidden = an; bSave.hidden = !an; bCancel.hidden = !an;
  }
  // caretPos: Zeichen-Position im Text (z.B. vom Doppelklick), sonst Anfang
  function bearbeiten(caretPos){
    const vorher = view.getBoundingClientRect().top;
    ta.value = current;
    view.style.display = 'none'; editBox.style.display = 'block';
    autoHoehe();
    // Seite nicht springen lassen: Text bleibt optisch an der gleichen Stelle
    const nachher = editBox.getBoundingClientRect().top;
    scrollRoot().scrollTop += (nachher - vorher);
    const pos = typeof caretPos === 'number' ? caretPos : 0;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(pos, pos);
    setModus(true);
  }
  function beenden(){
    editBox.style.display = 'none'; view.style.display = '';
    setModus(false);
  }
  function caretAusKlick(ev){
    let node = null, off = 0;
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (r) { node = r.startContainer; off = r.startOffset; } }
    else if (document.caretPositionFromPoint) { const r = document.caretPositionFromPoint(ev.clientX, ev.clientY); if (r) { node = r.offsetNode; off = r.offset; } }
    const box = view.querySelector('.rd-text');
    if (!node || !box || !box.contains(node)) return undefined;
    // Text liegt in einem einzigen Textknoten -> Offset = Position im Rohtext
    let pos = 0; const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { if (w.currentNode === node) return pos + off; pos += w.currentNode.nodeValue.length; }
    return undefined;
  }

  ta.addEventListener('input', autoHoehe);
  view.addEventListener('dblclick', ev => { const p = caretAusKlick(ev); window.getSelection && window.getSelection().removeAllRanges(); bearbeiten(p); });
  bEdit.addEventListener('click', () => bearbeiten());
  bCancel.addEventListener('click', beenden);
  async function speichern(){
    try { const d = await api('/reading', { method:'PUT', body: JSON.stringify({ content: ta.value }) });
      current = d.content_md; renderView(current); beenden(); }
    catch(e){ alert('Konnte nicht gespeichert werden: ' + e.message); }
  }
  bSave.addEventListener('click', speichern);
  ta.addEventListener('keydown', ev => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 's') { ev.preventDefault(); speichern(); }
    if (ev.key === 'Escape') beenden();
  });
})();

(function(){
  const elBoard = document.getElementById('todoBoard');
  const elOvTodos = document.getElementById('ovTodos');
  const elOvBeob = document.getElementById('ovBeobachten');
  const THEMEN_VORSCHLAEGE = ['Trading','Beobachten','Dashboard','Sport','Arbeit','Privat','Sonstiges'];
  // Eigene Akzentfarbe je Thema-Spalte, damit die Ueberschriften auf einen Blick
  // auseinanderzuhalten sind (siehe Colins Feedback: Themen sollen "sofort" erkennbar sein).
  const TODO_SPALTEN_FARBEN = ['#4f46e5','#059669','#d97706','#0891b2','#db2777','#7c3aed','#65a30d','#dc2626','#0284c7','#ea580c'];
  let rows = [];
  let ansicht = 'offen';

  function themaSlug(th){
    return (th || 'ohne').toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-').replace(/^-+|-+$/g,'') || 'ohne';
  }

  function renderThemaDatalist(){
    const dl = document.getElementById('themaSuggest');
    if (!dl) return;
    const themen = Array.from(new Set([...THEMEN_VORSCHLAEGE, ...rows.map(r => r.thema).filter(Boolean)]))
      .sort((a,b) => a.localeCompare(b,'de'));
    dl.innerHTML = themen.map(th => '<option value="'+esc(th)+'">').join('');
  }

  function panel(r){
    const prioOpts = '<option value="">Priorität…</option>' + ['Hoch','Mittel','Niedrig'].map(p =>
      '<option'+(r.prio===p?' selected':'')+'>'+p+'</option>').join('');
    return '<div class="todo-panel" data-id="'+r.id+'">' +
      '<div class="tp-line">' +
        '<input type="date" class="te-due" value="'+(r.due ? String(r.due).slice(0,10) : '')+'">' +
        '<input type="text" class="te-thema" list="themaSuggest" maxlength="40" value="'+esc(r.thema||'')+'" placeholder="Thema…">' +
        '<select class="te-prio">'+prioOpts+'</select>' +
      '</div>' +
      '<div class="tp-line">' +
        '<button type="button" class="te-save">Speichern</button>' +
        '<button type="button" class="te-cancel ghost">Abbrechen</button>' +
        '<span class="te-msg"></span>' +
      '</div>' +
    '</div>';
  }

  // Alters-Balken: reiner Balken (keine Beschriftung), zeigt wie lange ein To-Do schon
  // offen ist auf einer 0-30-Tage-Skala - bei 30+ Tagen komplett voll und tiefrot. Die
  // Farbe wandert stufenlos von gruen (frisch) über gelb nach rot (alt), damit man beim
  // Ueberfliegen der Liste sofort sieht, was schon ewig herumliegt.
  function todoAlterBarHtml(r){
    if (!r.createdAt) return '';
    const tageAlt = (Date.now() - new Date(r.createdAt).getTime()) / 86400000;
    if (!(tageAlt >= 0)) return '';
    const anteil = Math.max(0, Math.min(1, tageAlt / 30));
    const farbton = 130 - anteil * 130; // 130=gruen -> 0=rot
    return '<div class="todo-age"><div class="todo-age-fill" style="width:'+(anteil*100)+'%;background:hsl('+farbton+',65%,45%)"></div></div>';
  }

  // Statt einem separaten, schmalen Eingabefeld im Panel darunter wird beim Bearbeiten
  // direkt die normale Textanzeige durch ein gleich breites, mitwachsendes Textfeld ersetzt -
  // so sieht man beim Tippen immer den ganzen Text statt nur einen kurzen Ausschnitt.
  function zeile(r, hideThema){
    // Wird das Thema inline gezeigt (z.B. in der "Geplant"-Spalte, wo To-Dos aus allen
    // Themen gemeinsam auftauchen), stand es bisher einfach mitten in der Zeile zwischen
    // Text und Datum - wirkte bei langem Text "random" platziert (Colins Feedback). Jetzt
    // kommt Thema+Datum stattdessen in eine eigene, schmale Kopfzeile darueber, und die
    // eigentliche Zeile darunter sieht wieder genauso aus wie in den normalen Thema-Spalten
    // (volle Breite fuer den Text statt durch Thema-Badge und Datum zusammengequetscht).
    const zeigeKopf = !!(r.thema && !hideThema);
    const altersBar = (r.done || r.thema === 'Beobachten') ? '' : todoAlterBarHtml(r);
    const hauptInhalt =
      '<span class="tcb'+(r.done?' done':'')+'" role="button">'+(r.done?'✓':'○')+'</span>' +
      '<span class="t todo-text-anzeige">'+esc(r.text)+'</span>' +
      '<textarea class="t te-text todo-text-edit" maxlength="200" rows="1" hidden>'+esc(r.text)+'</textarea>' +
      (r.prio ? '<span class="badge'+(r.prio==='Hoch'?' red':r.prio==='Mittel'?' amber':'')+'">'+esc(r.prio)+'</span>' : '') +
      // Datum steht, wenn es eine Kopfzeile gibt, schon dort zusammen mit dem Thema -
      // hier in der Hauptzeile dann nicht nochmal.
      (!zeigeKopf && r.due ? '<span class="muted">'+new Date(r.due).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})+'</span>' : '') +
      '<span class="row-actions">' +
        '<span class="icon-btn todo-edit-toggle" role="button" title="Bearbeiten">✎</span>' +
        '<span class="icon-btn del todo-del" role="button" title="Löschen">🗑</span>' +
      '</span>';
    const kopf = zeigeKopf ? '<div class="todo-kopf-zeile"><span class="badge">'+esc(r.thema)+'</span>' +
      (r.due ? '<span class="muted">'+new Date(r.due).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})+'</span>' : '') +
    '</div>' : '';
    return '<div class="row'+(zeigeKopf?' todo-kopf-row':'')+'" data-id="'+r.id+'">' +
      kopf +
      (zeigeKopf ? '<div class="todo-haupt-zeile">'+hauptInhalt+'</div>' : hauptInhalt) +
      altersBar +
    '</div>' + panel(r);
  }

  const PRIO_RANK = { Hoch:0, Mittel:1, Niedrig:2 };
  function sortiert(list){
    return list.slice().sort((a,b) => {
      if (!!a.due !== !!b.due) return a.due ? -1 : 1;
      if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1;
      return (PRIO_RANK[a.prio] ?? 3) - (PRIO_RANK[b.prio] ?? 3);
    });
  }

  function zeichne(){
    const gefiltert = rows.filter(r => ansicht === 'erledigt' ? r.done : !r.done);

    ov.todos = rows.filter(r => !r.done).length; renderOverview();

    // ToDo-Seite: eigene Spalte pro Thema, nebeneinander
    if (elBoard){
      // To-Dos MIT Faelligkeitsdatum gelten als "geplant" und bekommen eine eigene Spalte
      // ganz vorne links, fest an erster Stelle (vor "Beobachten") - unabhaengig von ihrem
      // eigentlichen Thema. Sie tauchen dadurch NICHT mehr doppelt in ihrer normalen
      // Thema-Spalte auf, behalten dort aber (anders als in den anderen Spalten) ihr
      // Thema als Badge, damit man weiterhin sieht, wozu sie gehoeren (Colins Wunsch).
      const geplant = sortiert(gefiltert.filter(r => r.due));
      const ungeplant = gefiltert.filter(r => !r.due);
      const themenAlle = Array.from(new Set(ungeplant.map(r => r.thema).filter(Boolean))).sort((a,b) => a.localeCompare(b,'de'));
      const themen = themenAlle.filter(th => th !== 'Beobachten');
      const ohneThema = sortiert(ungeplant.filter(r => !r.thema));
      const beobachten = sortiert(ungeplant.filter(r => r.thema === 'Beobachten'));
      const spalten = [];
      // "Geplant" (alle To-Dos mit Datum) ganz vorne, dann "Beobachten" - beide fest an
      // ihrer Stelle, nicht alphabetisch einsortiert und immer sichtbar (auch leer), damit
      // Colin sie nicht suchen muss.
      spalten.push({ label:'Geplant', liste: geplant, zeigeThema:true });
      spalten.push({ label:'Beobachten', liste: beobachten });
      if (ohneThema.length || (!themen.length && !beobachten.length)) spalten.push({ label:'Ohne Thema', liste: ohneThema });
      themen.forEach(th => spalten.push({ label: th, liste: sortiert(ungeplant.filter(r => r.thema === th)) }));

      let farbIdx = 0;
      elBoard.innerHTML = spalten.map(sp => {
        const farbe = sp.label === 'Geplant' ? 'var(--amber)' : sp.label === 'Ohne Thema' ? 'var(--muted)' : TODO_SPALTEN_FARBEN[(farbIdx++) % TODO_SPALTEN_FARBEN.length];
        return '<div class="card todo-col" data-thema-slug="'+themaSlug(sp.label==='Ohne Thema'?'':sp.label)+'" style="border-top:3px solid '+farbe+'">' +
          '<h2 style="color:'+farbe+'">'+esc(sp.label)+' <span class="sub">'+sp.liste.length+'</span></h2>' +
          '<div class="todo-col-list">' + (sp.liste.length ? sp.liste.map(r => zeile(r, !sp.zeigeThema)).join('') :
            '<div class="empty">'+(ansicht==='erledigt' ? 'Noch nichts erledigt' : 'Keine Einträge')+'</div>') +
          '</div>' +
        '</div>';
      }).join('') || '<div class="empty">'+(ansicht==='erledigt' ? 'Noch nichts erledigt' : 'Keine offenen To-Dos')+'</div>';
    }

    // Übersicht-Seite: kompakte Vorschau, "Beobachten" weiterhin eigens hervorgehoben
    const normal = sortiert(gefiltert.filter(r => r.thema !== 'Beobachten'));
    const beob = sortiert(gefiltert.filter(r => r.thema === 'Beobachten'));
    const normalOffen = normal.filter(r => !r.done);
    const beobOffen = beob.filter(r => !r.done);
    if (elOvTodos) elOvTodos.innerHTML = normalOffen.length ? normalOffen.slice(0,6).map(zeile).join('') : '<div class="empty">Alles erledigt ✨</div>';
    if (elOvBeob) elOvBeob.innerHTML = beobOffen.length ? beobOffen.slice(0,6).map(zeile).join('') : '<div class="empty">Nichts zu beobachten</div>';

    renderThemaDatalist();
  }

  async function laden(){
    try { rows = await api('/todos'); zeichne(); }
    catch(e){
      const msg = '<div class="err">To-Dos nicht ladbar: '+esc(e.message)+'</div>';
      [elBoard, elOvTodos, elOvBeob].forEach(el => { if (el) el.innerHTML = msg; });
    }
    // Der Monats-Kalender auf derselben Seite zeigt To-Dos mit Faelligkeitsdatum als
    // Pseudo-Termine an (siehe weiter oben), laedt seine Daten aber nur einmal beim
    // Seitenaufruf bzw. beim Monatswechsel - ohne diesen Aufruf hier wuerde ein frisch
    // angelegtes/geaendertes To-Do im Kalender erst nach einem Reload auftauchen, nicht
    // sofort (Colins Feedback: neues To-Do mit Datum war im Kalender nicht zu sehen).
    if (typeof window.ladeKalenderMonat === 'function') window.ladeKalenderMonat();
  }
  window.ladeTodos = laden;
  laden();

  document.querySelectorAll('.tabbar .tab').forEach(btn => {
    btn.addEventListener('click', () => {
      ansicht = btn.dataset.ansicht;
      document.querySelectorAll('.tabbar .tab').forEach(b => b.classList.toggle('active', b === btn));
      zeichne();
    });
  });

  document.addEventListener('input', ev => {
    if (ev.target.classList.contains('todo-text-edit')) tlAutoResize(ev.target);
  });

  document.addEventListener('click', async ev => {
    if (!ev.target.closest('#todoBoard, #ovTodos, #ovBeobachten')) return;

    const cb = ev.target.closest('.tcb');
    if (cb){
      const id = +cb.closest('.row').dataset.id;
      const r = rows.find(x => x.id === id); if (!r) return;
      cb.textContent = '…';
      try { await api('/todos/'+id, { method:'PATCH', body: JSON.stringify({ done: !r.done }) }); await laden(); }
      catch(e){ alert('Fehler: ' + e.message); await laden(); }
      return;
    }

    const editTgl = ev.target.closest('.todo-edit-toggle');
    if (editTgl){
      const row = editTgl.closest('.row');
      const p = row && row.nextElementSibling;
      if (p && p.classList.contains('todo-panel')) p.classList.toggle('on');
      const anEingeschaltet = p && p.classList.contains('on');
      const anzeige = row.querySelector('.todo-text-anzeige');
      const edit = row.querySelector('.todo-text-edit');
      if (anzeige && edit){
        anzeige.hidden = anEingeschaltet;
        edit.hidden = !anEingeschaltet;
        if (anEingeschaltet){ tlAutoResize(edit); edit.focus(); }
      }
      return;
    }

    const del = ev.target.closest('.todo-del');
    if (del){
      const id = +del.closest('.row').dataset.id;
      if (del.dataset.confirm !== '1'){
        del.dataset.confirm = '1'; del.textContent = '⚠️';
        setTimeout(() => { if (del.dataset.confirm==='1'){ delete del.dataset.confirm; del.textContent='🗑'; } }, 4000);
        return;
      }
      delete del.dataset.confirm;
      try {
        await api('/todos/'+id, { method:'DELETE' }); await laden();
        zeigeUndoToast('To-Do gelöscht', async () => { await api('/todos/'+id+'/restore', { method:'POST' }); await laden(); });
      }
      catch(e){ alert('Konnte nicht gelöscht werden: ' + e.message); }
      return;
    }

    const cancel = ev.target.closest('.te-cancel');
    if (cancel){
      const p = cancel.closest('.todo-panel');
      p.classList.remove('on');
      const row = p.previousElementSibling;
      const anzeige = row && row.querySelector('.todo-text-anzeige');
      const edit = row && row.querySelector('.todo-text-edit');
      if (anzeige && edit){ anzeige.hidden = false; edit.hidden = true; edit.value = anzeige.textContent; }
      return;
    }

    const save = ev.target.closest('.te-save');
    if (save){
      const p = save.closest('.todo-panel');
      const id = p.dataset.id;
      const row = p.previousElementSibling;
      const text = row.querySelector('.te-text').value.trim();
      const due = p.querySelector('.te-due').value;
      const thema = p.querySelector('.te-thema').value.trim();
      const prio = p.querySelector('.te-prio').value;
      const msg = p.querySelector('.te-msg');
      if (!text){ msg.textContent = 'Text darf nicht leer sein'; msg.className = 'te-msg bad'; return; }
      save.disabled = true; save.textContent = 'speichert…';
      try {
        await api('/todos/'+id, { method:'PATCH', body: JSON.stringify({ text, due: due||null, thema: thema||null, prio: prio||null }) });
        await laden();
      } catch(e){
        msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg bad';
        save.disabled = false; save.textContent = 'Speichern';
      }
      return;
    }
  });

  const ntToggle = document.getElementById('ntToggle');
  const ntForm = document.getElementById('todoAdd');
  if (ntToggle && ntForm){
    ntToggle.addEventListener('click', () => {
      ntForm.hidden = !ntForm.hidden;
      if (!ntForm.hidden) document.getElementById('ntText').focus();
    });
  }

  document.getElementById('todoAdd').addEventListener('submit', async ev => {
    ev.preventDefault();
    const text = document.getElementById('ntText').value.trim();
    if (!text) return;
    const due = document.getElementById('ntDue').value;
    const thema = document.getElementById('ntThema').value.trim();
    try {
      await api('/todos', { method:'POST', body: JSON.stringify({ text, due: due||null, thema: thema||null }) });
      document.getElementById('ntText').value = ''; document.getElementById('ntDue').value = '';
      document.getElementById('ntThema').value = ''; ntForm.hidden = true; await laden();
    } catch(e){ alert('Konnte nicht angelegt werden: ' + e.message); }
  });
})();

let openTrades = [];

async function ladeHistorie(){
  const el = document.getElementById('trades');
  try {
    const rows = await api('/trades');
    const closed = rows.filter(r => r.exit != null);
    const withPnl = closed.filter(r => r.pnl != null);
    const teilrealisiert = rows.reduce((a,r) => a + (r.realizedPnl ? Number(r.realizedPnl) : 0), 0);
    const sum = withPnl.reduce((a,r) => a + Number(r.pnl), 0) + teilrealisiert;
    const wins = withPnl.filter(r => Number(r.pnl) > 0).length;
    ov.sumPnl = sum; renderOverview();
    document.getElementById('tstats').innerHTML =
      '<div class="stat"><div class="v">'+rows.filter(r=>r.exit==null).length+'</div><div class="l">offen</div></div>' +
      '<div class="stat"><div class="v">'+(withPnl.length?Math.round(wins/withPnl.length*100)+'%':'–')+'</div><div class="l">Winrate</div></div>' +
      '<div class="stat"><div class="v '+(sum>=0?'pnl-pos':'pnl-neg')+'">'+(withPnl.length?fmt(sum):'–')+'</div><div class="l">Σ PnL</div></div>';
    el.innerHTML = rows.slice(0,15).map(r => (
      '<div class="row"><span class="t">'+esc(r.name||r.asset)+'</span>' +
      '<span class="badge">'+esc(r.asset)+' '+esc(r.side)+'</span>' +
      (r.exit==null
        ? '<span class="badge amber">LIVE</span>' + (r.realizedPnl ? ' <span class="'+(Number(r.realizedPnl)>=0?'pnl-pos':'pnl-amber')+'">Teilgewinn '+fmt(r.realizedPnl)+'</span>' : '')
        : (r.pnl!=null ? '<span class="'+(r.pnl>=0?'pnl-pos':'pnl-neg')+'">'+fmt(r.pnl)+'</span>' : '<span class="muted">PnL fehlt</span>')) +
      '</div>'
    )).join('') || '<div class="empty">Noch keine Trades</div>';
    tlTrades = rows;
    renderTradeLogTabelle();
    if (tlAnsicht === 'galerie') renderTradeLogGalerie();
    if (tlAnsicht === 'kalender') renderTlAnalyse();
  } catch(e){ el.innerHTML = '<div class="err">Historie nicht ladbar: '+esc(e.message)+'</div>'; }
}

/* ---------- Trading-Log: Uebersichtstabelle (nach Monat gruppiert, wie Colins Notion-
   Tabelle) mit Klick-Detailansicht pro Trade. Die Detailansicht zeigt die genauen
   Zahlen (Entry, Size, SL, TP, Uhrzeiten) sowie Colins eigene TradingView-Screenshots
   (mit seinen Einzeichnungen) statt eines im Dashboard nachgebauten Charts. */
let tlTrades = [];
let tlOffenId = null;
let tlAssetFilter = '';
// Mehrfachsuche wie beim Bottom-Events-Filter: kommagetrennte Begriffe ("Gold, Silber"),
// ein Treffer reicht (ODER-Logik). Wirkt auf Tabelle, Galerie und P&L/Kalender gleichermassen.
function tlGefiltert(){
  const begriffe = (tlAssetFilter||'').split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
  if (!begriffe.length) return tlTrades;
  return tlTrades.filter(r => begriffe.some(b => (r.asset||'').toLowerCase().includes(b)));
}

function tlDatKurz(iso){
  return new Date(iso).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });
}
// Lokales Datum (Jahr-Monat-Tag) als String, passend zum Wert eines <input type="date">
// - fuer den Datums-Sprung in der Trading-Log-Tabelle.
function tlDatumIso(iso){
  const d = new Date(iso);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function tlZeit(iso){
  return new Date(iso).toLocaleString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
}
function tlMonatSchluessel(iso){
  const d = new Date(iso);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}
function tlMonatLabel(iso){
  const s = new Date(iso).toLocaleDateString('de-DE', { month:'long', year:'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function tlErgebnisHtml(r){
  if (r.exit == null) {
    return '<span class="badge amber">LIVE</span>' + (r.realizedPnl ? ' <span class="'+(Number(r.realizedPnl)>=0?'pnl-pos':'pnl-neg')+'">'+fmt(r.realizedPnl)+'</span>' : '');
  }
  if (r.pnl == null) return '<span class="muted">–</span>';
  return '<span class="'+(Number(r.pnl)>=0?'pnl-pos':'pnl-neg')+'">'+fmt(r.pnl)+'</span>';
}
function tlBadgesHtml(tf){
  // tf ist normalerweise ein Array (mehrere Timeframes moeglich), aus Kompatibilitaet
  // wird aber auch noch ein alter kommagetrennter Text akzeptiert.
  const liste = Array.isArray(tf) ? tf : (tf ? String(tf).split(/[,/]/) : []);
  const bereinigt = liste.map(s => String(s).trim()).filter(Boolean);
  if (!bereinigt.length) return '<span class="muted">–</span>';
  return bereinigt.map(s => '<span class="badge">'+esc(s)+'</span>').join(' ');
}
function tlSideHtml(side){
  const kurz = side === 'Short' ? 'Short' : 'Long';
  return '<span class="tl-side tl-side-'+kurz.toLowerCase()+'">'+kurz+'</span>';
}
// Regulaerer Trade (nach Strategie/Plan) vs. Mistake (Trade, der gar nicht der eigenen
// Strategie entsprach bzw. eigentlich nicht haette genommen werden sollen) - farbiges
// Badge analog zum Double/Quick-Badge bei der Double-Bottom-Watchlist.
const TL_ART_LABEL = { regular:'Regular', mistake:'Mistake' };
const TL_ART_FARBEN = { regular:'var(--green)', mistake:'var(--red)' };
function tlArtBadgeHtml(r){
  if (!r.tradeType || !TL_ART_LABEL[r.tradeType]) return '<span class="muted">–</span>';
  const farbe = TL_ART_FARBEN[r.tradeType];
  return '<span class="badge" style="background:transparent;border:1.5px solid '+farbe+';color:'+farbe+'">'+TL_ART_LABEL[r.tradeType]+'</span>';
}
function tlAssetIconHtml(r){
  return '<span class="tl-asset-cell">' + coinIconWlHtml(r.ticker || r.asset, r.asset) + esc(r.asset) + '</span>';
}
// Icon fuer eine Kachel im "wl-icon"-Stil (Trading-Log-Tabelle, Watchlist/Bottom Events):
// gleiche Logo-Quelle wie coinIcon() oben, nur mit dem wl-icon-Markup/-Fallback.
function coinIconWlHtml(ticker, name){
  const t = String(ticker || name || '').trim();
  const buchstabe = esc((t || '?').slice(0,3).toUpperCase());
  if (!t) return '<span class="wl-icon"><span class="wl-icon-fallback">'+buchstabe+'</span></span>';
  return '<span class="wl-icon">' +
    '<img src="/api/coinicon/'+encodeURIComponent(coinIconTicker(t))+'" alt="" ' +
      'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
    '<span class="wl-icon-fallback" style="display:none">'+buchstabe+'</span>' +
  '</span>';
}

// Kompakte Wiederholung der Tabellenzeile (Datum/Ergebnis/Asset/Side/TF/Art/Trade/Strategie)
// innerhalb der aufgeklappten Detailansicht - Colin will diese Infos direkt zwischen den
// Bildern und der Beschreibung sehen statt nur ganz oben in der Tabelle, aber weiterhin im
// Tabellenzeilen-Look (per CSS-Grid nachgebaut, da ein <tr> hier kein gueltiger Ort waere).
function tlUebersichtZeileHtml(r){
  return '<div class="tl-recap-row">' +
    '<div class="tl-recap-cell">'+tlDatKurz(r.openedAt)+'</div>' +
    '<div class="tl-recap-cell">'+tlErgebnisHtml(r)+'</div>' +
    '<div class="tl-recap-cell">'+tlAssetIconHtml(r)+'</div>' +
    '<div class="tl-recap-cell">'+tlSideHtml(r.side)+'</div>' +
    '<div class="tl-recap-cell">'+tlBadgesHtml(r.tf)+'</div>' +
    '<div class="tl-recap-cell">'+tlArtBadgeHtml(r)+'</div>' +
    '<div class="tl-recap-cell">'+(r.name ? esc(r.name) : '<span class="muted">–</span>')+'</div>' +
    '<div class="tl-recap-cell">'+(r.strategy ? esc(r.strategy) : '<span class="muted">–</span>')+'</div>' +
  '</div>';
}

function renderTradeLogTabelle(){
  const el = document.getElementById('tradeLogTabelle');
  if (!el) return;
  const liste = tlGefiltert();
  if (!liste.length){ el.innerHTML = '<div class="empty">'+(tlAssetFilter ? 'Keine Trades für diesen Filter' : 'Noch keine Trades')+'</div>'; return; }
  const gruppen = [];
  let letzterSchluessel = null;
  liste.forEach(r => {
    const schluessel = tlMonatSchluessel(r.openedAt);
    if (schluessel !== letzterSchluessel) {
      gruppen.push({ label: tlMonatLabel(r.openedAt), rows: [] });
      letzterSchluessel = schluessel;
    }
    gruppen[gruppen.length-1].rows.push(r);
  });
  el.innerHTML =
    '<div class="tl-jump">' +
      '<label for="tlJumpDate">Zu Datum springen</label>' +
      '<input type="text" id="tlJumpDate" placeholder="z.B. 26.03.25, 09/25, 2025 …" autocomplete="off">' +
    '</div>' +
    '<table class="tl-table">' +
      '<thead><tr><th>Datum</th><th>Ergebnis</th><th>Asset</th><th>Side</th><th>TF</th><th>Art</th><th>Trade</th><th>Strategie</th></tr></thead>' +
      gruppen.map(g => (
        '<tbody>' +
          '<tr class="tl-monat-row"><td colspan="8">'+esc(g.label)+'</td></tr>' +
          g.rows.map(r => (
            '<tr class="tl-row2" data-id="'+r.id+'" data-date="'+tlDatumIso(r.openedAt)+'" title="Klick für Details">' +
              '<td>'+tlDatKurz(r.openedAt)+'</td>' +
              '<td>'+tlErgebnisHtml(r)+'</td>' +
              '<td>'+tlAssetIconHtml(r)+'</td>' +
              '<td>'+tlSideHtml(r.side)+'</td>' +
              '<td>'+tlBadgesHtml(r.tf)+'</td>' +
              '<td>'+tlArtBadgeHtml(r)+'</td>' +
              '<td>'+(r.name ? esc(r.name) : '<span class="muted">–</span>')+'</td>' +
              '<td>'+(r.strategy ? esc(r.strategy) : '<span class="muted">–</span>')+'</td>' +
            '</tr>' +
            '<tr class="tl-detail-row" data-detail-id="'+r.id+'" hidden><td colspan="8"><div id="tl-detail-'+r.id+'"></div></td></tr>'
          )).join('') +
        '</tbody>'
      )).join('') +
    '</table>';
  el.querySelectorAll('.tl-row2').forEach(tr => tr.addEventListener('click', () => tlToggleDetail(+tr.dataset.id)));
  // Falls gerade ein Detail offen war, nach dem Neuaufbau der Tabelle wieder aufklappen.
  if (tlOffenId != null && liste.some(r => r.id === tlOffenId)) tlOeffneDetail(tlOffenId);
  schlausSprungfeld(document.getElementById('tlJumpDate'), () => el, () => liste.map(r => tlDatumIso(r.openedAt)));
}

function tlToggleDetail(id){
  const zeile = document.querySelector('.tl-detail-row[data-detail-id="'+id+'"]');
  if (!zeile) return;
  if (!zeile.hidden && tlOffenId === id) {
    zeile.hidden = true; tlOffenId = null;
    document.querySelectorAll('.tl-row2.tl-row-active').forEach(z => z.classList.remove('tl-row-active'));
    return;
  }
  document.querySelectorAll('.tl-detail-row').forEach(z => { z.hidden = true; });
  tlOeffneDetail(id);
}

/* ---------- Trading-Log: Galerie-Ansicht (Alternative zur Tabelle) - eine Kachel pro
   Trade mit dem ersten Screenshot als Cover, wie Colins Notion-Galerie. Nutzt denselben
   Screenshot-Endpoint wie die Detailansicht, gecacht, damit ein Tab-Wechsel nicht jedes
   Mal alle Trades neu abfragt. ---------- */
let tlAnsicht = 'tabelle';
const tlShotsCache = {};
async function tlLiesShotsGecacht(id){
  if (!tlShotsCache[id]) tlShotsCache[id] = api('/trades/'+id+'/screenshots').catch(() => []);
  return tlShotsCache[id];
}

function tlGalerieKarteHtml(r, shots){
  const cover = shots.length
    ? '<img src="/api/trades/'+r.id+'/screenshots/'+shots[0].id+'/image" loading="lazy" alt="">' +
      (shots.length > 1 ? '<span class="tl-gallery-count">+'+(shots.length-1)+'</span>' : '')
    : '<div class="tl-gallery-noshot">🖼️</div>';
  return '<div class="tl-gallery-card" data-id="'+r.id+'" title="Details öffnen">' +
    '<div class="tl-gallery-cover">'+cover+'</div>' +
    '<div class="tl-gallery-meta">' +
      '<div class="tl-gallery-titel">'+tlAssetIconHtml(r)+' '+esc(r.name || r.asset)+'</div>' +
      '<div class="tl-gallery-sub">'+tlDatKurz(r.openedAt)+' · '+tlErgebnisHtml(r)+'</div>' +
    '</div>' +
  '</div>';
}
// Galerie: offene (Live-)Trades immer zuerst, unabhaengig vom Datum (das sind die
// aktuell relevanten); danach die geschlossenen Trades nach Monat gruppiert wie im
// Trading-Log-Tabellen-View, jeweils neuester Monat zuerst (tlTrades kommt schon
// absteigend sortiert von der API).
async function renderTradeLogGalerie(){
  const el = document.getElementById('tradeLogGalerie');
  if (!el) return;
  const liste = tlGefiltert();
  if (!liste.length){ el.innerHTML = '<div class="empty">'+(tlAssetFilter ? 'Keine Trades für diesen Filter' : 'Noch keine Trades')+'</div>'; return; }
  const shotsListen = await Promise.all(liste.map(r => tlLiesShotsGecacht(r.id)));
  const shotsVon = {};
  liste.forEach((r, i) => { shotsVon[r.id] = shotsListen[i] || []; });

  const offene = liste.filter(r => r.exit == null);
  const geschlossen = liste.filter(r => r.exit != null);
  const gruppen = [];
  let letzterSchluessel = null;
  geschlossen.forEach(r => {
    const schluessel = tlMonatSchluessel(r.openedAt);
    if (schluessel !== letzterSchluessel) {
      gruppen.push({ label: tlMonatLabel(r.openedAt), rows: [] });
      letzterSchluessel = schluessel;
    }
    gruppen[gruppen.length-1].rows.push(r);
  });

  el.innerHTML =
    (offene.length
      ? '<div class="tl-gallery-monat-row tl-gallery-live-row">🔴 Live</div>' +
        '<div class="tl-gallery-grid">' + offene.map(r => tlGalerieKarteHtml(r, shotsVon[r.id])).join('') + '</div>'
      : '') +
    gruppen.map(g =>
      '<div class="tl-gallery-monat-row">'+esc(g.label)+'</div>' +
      '<div class="tl-gallery-grid">' + g.rows.map(r => tlGalerieKarteHtml(r, shotsVon[r.id])).join('') + '</div>'
    ).join('');

  el.querySelectorAll('.tl-gallery-card').forEach(card => {
    card.addEventListener('click', () => tlGalerieOeffneTrade(+card.dataset.id));
  });
}

function tlGalerieOeffneTrade(id){
  const tabTabelle = document.querySelector('.tl-view-tab[data-tlview="tabelle"]');
  if (tabTabelle) tabTabelle.click();
  if (tlOffenId !== id) tlToggleDetail(id);
  setTimeout(() => {
    const zeile = document.querySelector('.tl-row2[data-id="'+id+'"]');
    if (zeile) zeile.scrollIntoView({ behavior:'smooth', block:'center' });
  }, 30);
}

/* ---------- Trading-Log: "P&L & Kalender"-Ansicht (dritter Tab neben Tabelle/Galerie) ----------
   Dreiteilig wie von Colin gewünscht: oben links P&L pro Monat (Balkendiagramm), oben rechts
   ein Zeitstrahl mit einem Balken pro Trade (Start bis Ende bzw. bis jetzt bei offenen Trades),
   unten ein Kalender mit den einzelnen Trades an ihrem Tag. Alles rein clientseitig aus
   tlTrades berechnet, keine eigenen API-Calls noetig. */
function tlMonatKurzLabel(iso){
  const s = new Date(iso).toLocaleDateString('de-DE', { month:'short', year:'2-digit' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Geschlossene Trades zaehlen mit ihrem vollen pnl im Monat ihres Exits (closedAt); bei noch
// offenen Trades gibt es kein Enddatum fuer den Teilgewinn (realizedPnl), der wird deshalb
// vereinfachend dem aktuellen Monat zugerechnet - dieselbe Naeherung wie beim Gesamt-Σ-PnL,
// das realizedPnl unabhaengig vom Zeitpunkt einfach mit aufsummiert.
function tlPnlProMonat(trades){
  const byMonth = {};
  const nimm = (iso, betrag) => {
    const key = tlMonatSchluessel(iso);
    if (!byMonth[key]) byMonth[key] = { key, label: tlMonatKurzLabel(iso), sum: 0 };
    byMonth[key].sum += betrag;
  };
  trades.forEach(r => { if (r.exit != null && r.pnl != null) nimm(r.closedAt || r.openedAt, Number(r.pnl)); });
  const offenerTeilgewinn = trades.filter(r => r.exit == null).reduce((a,r) => a + (r.realizedPnl ? Number(r.realizedPnl) : 0), 0);
  if (offenerTeilgewinn) nimm(new Date().toISOString(), offenerTeilgewinn);
  return Object.keys(byMonth).sort().map(k => byMonth[k]);
}

function renderTlPnlMonat(){
  const el = document.getElementById('tlPnlMonat');
  if (!el) return;
  const monate = tlPnlProMonat(tlGefiltert());
  if (!monate.length){ el.innerHTML = '<div class="empty">Noch keine abgeschlossenen Trades</div>'; return; }
  // Alle Balken wachsen von der Grundlinie nach oben (Farbe zeigt Gewinn/Verlust statt Richtung) -
  // einfacher zu lesen als ein divergierendes Diagramm um eine Nulllinie.
  const scale = Math.max(1, ...monate.map(m => Math.abs(m.sum)));
  el.innerHTML = '<div class="tl-pnl-bars">' + monate.map(m => {
    const pos = m.sum >= 0;
    const pct = Math.round(Math.abs(m.sum) / scale * 100);
    return '<div class="tl-pnl-bar-col" title="'+esc(m.label)+': '+fmt(m.sum)+'">' +
      '<div class="tl-pnl-bar-val '+(pos?'pnl-pos':'pnl-neg')+'">'+fmt(m.sum)+'</div>' +
      '<div class="tl-pnl-bar-track">' +
        '<div class="tl-pnl-bar-fill '+(pos?'pos':'neg')+'" style="height:'+pct+'%"></div>' +
      '</div>' +
      '<div class="tl-pnl-bar-label muted">'+esc(m.label)+'</div>' +
    '</div>';
  }).join('') + '</div>';
}

// Wochen- (kurzer Zeitraum) bzw. Monats-Anhaltspunkte (laengerer Zeitraum) fuer das Lineal
// ueber dem Zeitstrahl, damit man beim Wandern von links nach rechts grob erkennt, in welchem
// Zeitraum ein Balken liegt, statt nur "von...jetzt" an den Raendern zu haben.
function tlZeitstrahlTicks(von, bis){
  const spanTage = (bis - von) / 864e5;
  const ticks = [];
  if (spanTage <= 45) {
    let d = new Date(von); d.setHours(0,0,0,0);
    while (((d.getDay()+6)%7) !== 0) d.setDate(d.getDate()+1); // naechster Montag ab "von"
    while (d.getTime() <= bis) {
      ticks.push({ t: d.getTime(), label: d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}) });
      d = new Date(d.getTime()); d.setDate(d.getDate()+7);
    }
  } else {
    let d = new Date(von); d.setDate(1); d.setHours(0,0,0,0);
    if (d.getTime() < von) d.setMonth(d.getMonth()+1);
    while (d.getTime() <= bis) {
      ticks.push({ t: d.getTime(), label: tlMonatKurzLabel(d.toISOString()) });
      d = new Date(d.getTime()); d.setMonth(d.getMonth()+1);
    }
  }
  return ticks;
}

// Gemeinsamer Zeitstrahl-Baustein: ein Balken pro Trade von openedAt bis closedAt (bzw. bis
// jetzt, wenn noch offen). Wird sowohl fuer den "alle Trades"-Zeitstrahl im Trading-Log als
// auch - mit nur den offenen Trades und eigener Skala - im Live-Positionen-Fenster genutzt.
function tlZeitstrahlHtml(trades, opts){
  opts = opts || {};
  if (!trades.length) return '<div class="empty">'+(opts.leerText || 'Keine Trades')+'</div>';
  const jetzt = Date.now();
  const sortiert = trades.slice().sort((a,b) => new Date(b.openedAt) - new Date(a.openedAt));
  const starts = sortiert.map(r => new Date(r.openedAt).getTime());
  const enden = sortiert.map(r => r.closedAt ? new Date(r.closedAt).getTime() : jetzt);
  const von = Math.min(...starts);
  const bis = jetzt; // kein Trade kann in der Zukunft enden, "jetzt" ist immer der rechte Rand
  // 14% Platz am rechten Rand freihalten, damit bei offenen Trades die "seit X Tagen offen"-
  // Anzeige neben dem bis ganz nach rechts laufenden Balken noch Platz hat.
  const spanne = Math.max(1, (bis - von) / 0.86);
  const kurzDatum = t => new Date(t).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });
  const zeilen = sortiert.map(r => {
    const start = new Date(r.openedAt).getTime();
    const ende = r.closedAt ? new Date(r.closedAt).getTime() : jetzt;
    const links = (start - von) / spanne * 100;
    const breite = Math.max(1.2, (ende - start) / spanne * 100);
    const status = r.exit == null ? 'live' : (Number(r.pnl) >= 0 ? 'win' : 'loss');
    const offenTage = Math.floor((ende - start) / 864e5);
    const dauerH = Math.round((ende - start) / 36e5);
    const dauerText = dauerH < 24 ? dauerH+'h' : Math.round(dauerH/24)+'d';
    const titel = esc(r.asset)+' · '+kurzDatum(start)+'–'+(r.closedAt ? kurzDatum(ende) : 'jetzt')+' · '+dauerText +
      (r.exit != null && r.pnl != null ? ' · '+fmt(r.pnl) : r.exit == null ? ' · LIVE' : '');
    return '<div class="tl-timeline-row">' +
      '<div class="tl-timeline-label" title="'+esc(r.name || r.asset)+'">'+tlAssetIconHtml(r)+'</div>' +
      '<div class="tl-timeline-track" title="'+titel+'">' +
        '<div class="tl-timeline-bar '+status+'" style="left:'+links.toFixed(2)+'%;width:'+breite.toFixed(2)+'%"></div>' +
        (status === 'live' ? '<span class="tl-timeline-live-tage">'+(offenTage < 1 ? '<1d' : offenTage+'d')+' offen</span>' : '') +
      '</div>' +
    '</div>';
  }).join('');
  const ticks = tlZeitstrahlTicks(von, bis);
  const ruler = '<div class="tl-timeline-ruler">' +
    '<div class="tl-timeline-ruler-spacer"></div>' +
    '<div class="tl-timeline-ruler-track">' +
      ticks.map(tk => '<div class="tl-timeline-tick" style="left:'+((tk.t-von)/spanne*100).toFixed(2)+'%">'+esc(tk.label)+'</div>').join('') +
    '</div>' +
  '</div>';
  return ruler + '<div class="tl-timeline">' + zeilen + '</div>';
}

function renderTlZeitstrahl(){
  const el = document.getElementById('tlZeitstrahl');
  if (!el) return;
  el.innerHTML = tlZeitstrahlHtml(tlGefiltert(), { leerText: tlAssetFilter ? 'Keine Trades für diesen Filter' : 'Noch keine Trades' });
}

// Zeitstrahl der aktuell offenen Live-Trades, direkt im Live-Positionen-Fenster unter der
// Tabelle (dort, wo sonst noch Platz ist) - eigene Skala, nur die offenen Positionen.
function renderLpZeitstrahl(){
  const el = document.getElementById('lpZeitstrahl');
  if (!el) return;
  if (!openTrades.length){ el.innerHTML = ''; return; }
  el.innerHTML = '<div class="muted" style="margin:12px 0 6px">Zeitstrahl offene Positionen</div>' +
    tlZeitstrahlHtml(openTrades, { leerText:'Keine offenen Positionen' });
}

/* ---------- Trading-Log: Kalender (Monatsansicht, wie der To-Do-Kalender aufgebaut, aber
   mit Trades statt Terminen) - Tag der Trades ist bei geschlossenen der Exit-Tag (closedAt,
   das Ergebnis passiert da), bei noch offenen der Start-Tag (openedAt). */
let tlCalMonat = new Date(); tlCalMonat.setDate(1); tlCalMonat.setHours(0,0,0,0);

function tlCalMontag(d){
  const t = new Date(d);
  const tag = (t.getDay() + 6) % 7; // 0 = Montag
  t.setDate(t.getDate() - tag);
  t.setHours(0,0,0,0);
  return t;
}
function tlCalTagVon(r){
  const iso = r.closedAt || r.openedAt;
  const d = new Date(iso);
  d.setHours(0,0,0,0);
  return d;
}

function renderTlKalender(){
  const grid = document.getElementById('tlCalGrid');
  const label = document.getElementById('tlCalMonthLabel');
  if (!grid || !label) return;
  label.textContent = tlCalMonat.toLocaleDateString('de-DE', { month:'long', year:'numeric' });
  const monatsStart = new Date(tlCalMonat.getFullYear(), tlCalMonat.getMonth(), 1);
  const monatsEnde = new Date(tlCalMonat.getFullYear(), tlCalMonat.getMonth()+1, 0);
  const gridStart = tlCalMontag(monatsStart);
  const gridEnde = new Date(tlCalMontag(monatsEnde)); gridEnde.setDate(gridEnde.getDate()+6);
  const heute = new Date(); heute.setHours(0,0,0,0);
  const tage = [];
  for (let d = new Date(gridStart); d <= gridEnde; d.setDate(d.getDate()+1)) tage.push(new Date(d));

  grid.innerHTML = tage.map(tag => {
    const inMonat = tag.getMonth() === tlCalMonat.getMonth();
    const istHeute = tag.toDateString() === heute.toDateString();
    const istWochenende = tag.getDay() === 0 || tag.getDay() === 6;
    const tagTrades = tlGefiltert().filter(r => tlCalTagVon(r).toDateString() === tag.toDateString());
    const tagSumme = tagTrades.reduce((a,r) => a + (r.exit != null && r.pnl != null ? Number(r.pnl) : (r.realizedPnl ? Number(r.realizedPnl) : 0)), 0);
    const evHtml = tagTrades.slice(0,3).map(r => {
      const status = r.exit == null ? 'live' : (Number(r.pnl) >= 0 ? 'win' : 'loss');
      return '<div class="tl-cal-ev '+status+'" data-id="'+r.id+'" title="'+esc(r.asset)+' '+esc(r.side)+(r.pnl!=null?' · '+fmt(r.pnl):'')+'">'+esc(r.asset)+'</div>';
    }).join('') + (tagTrades.length > 3 ? '<div class="muted">+'+(tagTrades.length-3)+' mehr</div>' : '');
    const sumHtml = tagSumme ? '<div class="tl-cal-sum '+(tagSumme>=0?'pnl-pos':'pnl-neg')+'">'+fmt(tagSumme)+'</div>' : '';
    return '<div class="cal-day'+(inMonat?'':' other')+(istHeute?' today':'')+(istWochenende?' weekend':'')+'">' +
      '<div class="dnum">'+tag.getDate()+'</div>' + sumHtml + evHtml +
    '</div>';
  }).join('');

  grid.querySelectorAll('.tl-cal-ev').forEach(ev => {
    ev.addEventListener('click', () => tlGalerieOeffneTrade(+ev.dataset.id));
  });
}

function renderTlAnalyse(){
  renderTlPnlMonat();
  renderTlZeitstrahl();
  renderTlKalender();
}

(function(){
  const prev = document.getElementById('tlCalPrev');
  const next = document.getElementById('tlCalNext');
  // Wie beim To-Do-Kalender: Monatswechsel soll die Seite nicht nach oben springen lassen,
  // falls der neue Monat eine Zeile weniger/mehr hat (5 statt 6 Kalenderwochen).
  function wechsleMonat(delta){
    const scrollVorher = window.scrollY;
    tlCalMonat.setMonth(tlCalMonat.getMonth()+delta);
    renderTlKalender();
    requestAnimationFrame(() => window.scrollTo(0, scrollVorher));
  }
  if (prev) prev.addEventListener('click', () => wechsleMonat(-1));
  if (next) next.addEventListener('click', () => wechsleMonat(1));
})();

function tlSetupViewTabs(){
  document.querySelectorAll('.tl-view-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;
      tlAnsicht = btn.dataset.tlview;
      document.querySelectorAll('.tl-view-tab').forEach(b => b.classList.toggle('active', b === btn));
      document.getElementById('tradeLogTabelle').hidden = tlAnsicht !== 'tabelle';
      document.getElementById('tradeLogGalerie').hidden = tlAnsicht !== 'galerie';
      document.getElementById('tradeLogAnalyse').hidden = tlAnsicht !== 'kalender';
      if (tlAnsicht === 'galerie') renderTradeLogGalerie();
      if (tlAnsicht === 'kalender') renderTlAnalyse();
    });
  });
}
tlSetupViewTabs();

(function(){
  const input = document.getElementById('tlAssetFilter');
  const clear = document.getElementById('tlAssetFilterClear');
  if (!input) return;
  function rerender(){
    if (clear) clear.hidden = !tlAssetFilter;
    renderTradeLogTabelle();
    if (tlAnsicht === 'galerie') renderTradeLogGalerie();
    if (tlAnsicht === 'kalender') renderTlAnalyse();
  }
  input.addEventListener('input', () => { tlAssetFilter = input.value; rerender(); });
  if (clear) clear.addEventListener('click', () => { tlAssetFilter = ''; input.value = ''; rerender(); input.focus(); });
})();

async function tlOeffneDetail(id){
  const zeile = document.querySelector('.tl-detail-row[data-detail-id="'+id+'"]');
  if (!zeile) return;
  zeile.hidden = false;
  tlOffenId = id;
  // Die zugehoerige Tabellenzeile leicht markieren, solange ihr Detail aufgeklappt ist -
  // sonst ist wegen der grauen Trennlinie zwischen den Zeilen nicht klar erkennbar, dass
  // das Detail-Fenster darunter zu genau dieser Zeile gehoert.
  document.querySelectorAll('.tl-row2.tl-row-active').forEach(z => z.classList.remove('tl-row-active'));
  const zugehoerigeZeile = document.querySelector('.tl-row2[data-id="'+id+'"]');
  if (zugehoerigeZeile) zugehoerigeZeile.classList.add('tl-row-active');
  const trade = tlTrades.find(r => r.id === id);
  const zielEl = document.getElementById('tl-detail-'+id);
  if (!trade || !zielEl) return;
  zielEl.innerHTML = '<div class="empty">Lade…</div>';
  const shots = await api('/trades/'+id+'/screenshots').catch(() => []);
  if (tlOffenId !== id) return; // Auswahl hat sich schon wieder geaendert
  renderTradeLogDetail(trade, shots, zielEl);
}

function tlDatetimeInputWert(iso){
  if (!iso) return '';
  const d = new Date(iso);
  const pad = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
function tlFeldInput(label, klasse, wert, typ, placeholder){
  const v = (wert === null || wert === undefined) ? '' : wert;
  return '<div class="tl-feld"><div class="tl-feld-l">'+label+'</div>' +
    '<input class="tl-feld-input '+klasse+'" type="'+(typ||'text')+'"'+(typ==='number'?' step="any"':'')+
    (placeholder ? ' placeholder="'+esc(placeholder)+'"' : '')+' value="'+esc(String(v))+'"></div>';
}
function tlFeldSelect(label, klasse, wert, optionen){
  return '<div class="tl-feld"><div class="tl-feld-l">'+label+'</div>' +
    '<select class="tl-feld-input '+klasse+'">' +
    optionen.map(o => '<option value="'+o+'"'+(o===wert?' selected':'')+'>'+o+'</option>').join('') +
    '</select></div>';
}
// Wie tlFeldSelect, aber mit getrennten Werten/Labels (z.B. '' -> '–') statt Wert=Label.
function tlFeldSelectPaare(label, klasse, wert, paare){
  return '<div class="tl-feld"><div class="tl-feld-l">'+label+'</div>' +
    '<select class="tl-feld-input '+klasse+'">' +
    paare.map(([w, l]) => '<option value="'+w+'"'+(w===(wert||'')?' selected':'')+'>'+l+'</option>').join('') +
    '</select></div>';
}
// Timeframe(s): Colins Notion hat TF als Multi-Select, ein Trade kann also mehrere
// gleichzeitig haben (z.B. "3D" + "1W"). Statt immer alle 8 Optionen als Checkboxen
// anzuzeigen, werden nur die ausgewaehlten als Chip dargestellt; neue kommen ueber ein
// kleines Dropdown dazu, das nur die jeweils noch uebrigen Optionen listet.
const TL_TF_OPTIONEN = ['15m','1H','4H','12H','1D','3D','1W','2W'];
function tlTfChipsRender(container){
  const sel = (container.dataset.sel || '').split(',').filter(Boolean);
  const rest = TL_TF_OPTIONEN.filter(tf => !sel.includes(tf));
  container.innerHTML =
    sel.map(tf =>
      '<span class="tl-tf-chip" data-tf="'+tf+'">'+tf+
        '<button type="button" class="tl-tf-chip-x" aria-label="'+tf+' entfernen">×</button>' +
      '</span>'
    ).join('') +
    (rest.length
      ? '<select class="tl-tf-add"><option value="">+ Timeframe</option>' +
          rest.map(tf => '<option value="'+tf+'">'+tf+'</option>').join('') +
        '</select>'
      : '');
  container.querySelectorAll('.tl-tf-chip-x').forEach(btn => {
    btn.addEventListener('click', () => {
      const tf = btn.closest('.tl-tf-chip').dataset.tf;
      container.dataset.sel = sel.filter(t => t !== tf).join(',');
      tlTfChipsRender(container);
    });
  });
  const add = container.querySelector('.tl-tf-add');
  if (add) add.addEventListener('change', () => {
    if (!add.value) return;
    container.dataset.sel = sel.concat([add.value]).join(',');
    tlTfChipsRender(container);
  });
}
function tlFeldTfMulti(klasse, ausgewaehlt){
  const sel = (Array.isArray(ausgewaehlt) ? ausgewaehlt : (ausgewaehlt ? [ausgewaehlt] : [])).map(String);
  return '<div class="tl-feld tl-feld-tf-multi"><div class="tl-feld-l">Timeframe(s)</div>' +
    '<div class="tl-tf-chips '+klasse+'" data-sel="'+sel.join(',')+'"></div></div>';
}
function tlTfWerte(zielEl){
  const el = zielEl.querySelector('.tle-tf');
  return (el.dataset.sel || '').split(',').filter(Boolean);
}

function renderTradeLogDetail(trade, shots, zielEl){
  const felder = [
    tlFeldInput('Datum', 'tle-opened', tlDatetimeInputWert(trade.openedAt), 'datetime-local'),
    tlFeldSelect('Side', 'tle-side', trade.side, ['Long','Short']),
    tlFeldInput('Asset', 'tle-asset', trade.asset, 'text'),
    tlFeldSelectPaare('Art', 'tle-tradetype', trade.tradeType, [['','–'],['regular','Regular'],['mistake','Mistake']]),
    tlFeldTfMulti('tle-tf', trade.tf),
    tlFeldInput('Trade-Name', 'tle-name', trade.name || '', 'text'),
    tlFeldInput('Strategie', 'tle-strategy', trade.strategy || '', 'text'),
    tlFeldInput('Entry', 'tle-entry1', trade.entry1, 'number'),
    tlFeldInput('Entry 2', 'tle-entry2', trade.entry2, 'number'),
    tlFeldInput('Size', 'tle-size1', trade.size1, 'number'),
    tlFeldInput('Size 2', 'tle-size2', trade.size2, 'number'),
    tlFeldInput('Stop Loss', 'tle-sl', trade.sl, 'number'),
    tlFeldInput('Take Profit', 'tle-tp', trade.tp, 'number'),
    tlFeldInput('Exit', 'tle-exit', trade.exit, 'number'),
    tlFeldInput('PnL', 'tle-pnl', trade.pnl, 'number'),
    tlFeldInput('Geschlossen (leer = offen)', 'tle-closed', tlDatetimeInputWert(trade.closedAt), 'datetime-local'),
    tlFeldInput('Funding Fees', 'tle-funding', trade.fundingFees, 'number'),
    tlFeldInput('Teilrealisiert', 'tle-realized', trade.realizedPnl, 'number'),
    tlFeldInput('Risiko ($)', 'tle-risk', trade.riskUsd, 'number')
  ];

  zielEl.innerHTML =
    '<div class="tl-shots-wrap" id="tl-shots-'+trade.id+'"></div>' +
    tlUebersichtZeileHtml(trade) +
    '<div class="tl-feld-notiz-split">' +
      '<div class="tl-feld tl-notiz-col">' +
        '<div class="tl-feld-l">Setup &amp; Fehler</div>' +
        '<textarea class="tle-notiz-setup tl-notiz-auto" rows="1" placeholder="Setup, was ist zu sehen, was lief schief…">'+esc(trade.notizSetup||'')+'</textarea>' +
      '</div>' +
      '<div class="tl-feld tl-notiz-col">' +
        '<div class="tl-feld-l">Richtig erkannt &amp; Lektion</div>' +
        '<textarea class="tle-notiz-lektion tl-notiz-auto" rows="1" placeholder="Was wurde richtig erkannt, was ist die Lektion…">'+esc(trade.notizLektion||'')+'</textarea>' +
      '</div>' +
    '</div>' +
    '<div class="tl-events-wrap">' +
      '<button type="button" class="tl-events-toggle">📈 Entry/TP/SL-Verlauf</button>' +
      '<div class="tl-events-chart" id="tl-events-'+trade.id+'" hidden></div>' +
    '</div>' +
    '<div class="tl-details-grid">'+felder.join('')+'</div>' +
    '<div class="tl-save-row">' +
      '<button type="button" class="btn tle-save">Speichern</button>' +
      '<button type="button" class="btn ghost tle-delete">Trade löschen</button>' +
      '<span class="te-msg tle-msg"></span>' +
    '</div>';
  renderTradeLogShots(trade.id, shots, document.getElementById('tl-shots-'+trade.id));
  const recapZeile = zielEl.querySelector('.tl-recap-row');
  if (recapZeile) {
    recapZeile.title = 'Klick zum Einklappen';
    recapZeile.addEventListener('click', () => tlToggleDetail(trade.id));
  }
  tlTfChipsRender(zielEl.querySelector('.tle-tf'));
  tlSetupEventsToggle(trade, zielEl);
  zielEl.querySelectorAll('.tl-notiz-auto').forEach(feld => {
    tlAutoResize(feld);
    feld.addEventListener('input', () => tlAutoResize(feld));
  });

  zielEl.querySelector('.tle-save').addEventListener('click', () => tlSpeichereDetail(trade.id, zielEl));
  zielEl.querySelector('.tle-delete').addEventListener('click', () => tlLoescheTrade(trade.id, zielEl));
}

// Textfeld waechst mit dem Inhalt mit statt einer festen Groesse mit Scrollbalken -
// duenn wenn wenig drinsteht, mehr Platz sobald mehr Text da ist.
function tlAutoResize(textarea){
  textarea.style.height = 'auto';
  textarea.style.height = textarea.scrollHeight + 'px';
}

// ---------- Entry/TP/SL-Verlauf: kleiner Treppenlinien-Chart, wie Colins TradingView-
// Screenshot (weiss=Entry, gruen=Take-Profit, rot=Stop-Loss - jeweils in Stufen, weil
// sich die Werte im Trade-Verlauf aendern koennen: SL hochgezogen, TP-Teilziele erreicht/
// verschoben, Nachkauf als zweiter Entry). Wird erst beim Aufklappen geladen. ----------
function tlSetupEventsToggle(trade, zielEl){
  const btn = zielEl.querySelector('.tl-events-toggle');
  const chartEl = document.getElementById('tl-events-'+trade.id);
  if (!btn || !chartEl) return;
  let geladen = false;
  btn.addEventListener('click', async () => {
    chartEl.hidden = !chartEl.hidden;
    if (chartEl.hidden || geladen) return;
    geladen = true;
    chartEl.innerHTML = '<div class="empty">Lade…</div>';
    try {
      const events = await api('/trades/'+trade.id+'/events');
      tlZeichneEvents(trade, events, chartEl);
    } catch (e) {
      chartEl.innerHTML = '<div class="err">Verlauf nicht ladbar: '+esc(e.message)+'</div>';
    }
  });
}

function tlZeichneEvents(trade, events, chartEl){
  if (!events.length){
    chartEl.innerHTML = '<div class="empty">Noch kein Verlauf (Entry/SL/TP wurden noch nicht geändert).</div>';
    return;
  }
  const FARBEN = { entry: 'var(--ink)', sl: 'var(--red)', tp: 'var(--green)' };
  const LABEL = { entry: 'Entry', sl: 'Stop-Loss', tp: 'Take-Profit' };

  const start = new Date(trade.openedAt).getTime();
  const ende = Math.max(
    trade.closedAt ? new Date(trade.closedAt).getTime() : Date.now(),
    ...events.map(e => new Date(e.changedAt).getTime())
  );
  const spanne = Math.max(ende - start, 1);

  const B = 640, H = 200, padL = 54, padR = 16, padT = 14, padB = 24;
  const innenB = B - padL - padR, innenH = H - padT - padB;
  const xFuer = t => padL + Math.min(1, Math.max(0, (t - start) / spanne)) * innenB;

  const werte = events.map(e => e.value);
  let min = Math.min(...werte), max = Math.max(...werte);
  if (min === max) { min -= min * 0.02 || 1; max += max * 0.02 || 1; }
  const spanneY = max - min;
  min -= spanneY * 0.1; max += spanneY * 0.1;
  const yFuer = v => padT + innenH - (v - min) / (max - min) * innenH;

  // Pro Feld eine Treppenlinie: horizontal bis zum naechsten Wechsel halten, dann
  // senkrecht springen (step-after) - genau wie in Colins TradingView-Screenshot.
  function stufenpfad(punkte){
    if (!punkte.length) return '';
    let d = 'M'+xFuer(new Date(punkte[0].changedAt).getTime()).toFixed(1)+','+yFuer(punkte[0].value).toFixed(1);
    for (let i = 1; i < punkte.length; i++) {
      const xVor = xFuer(new Date(punkte[i].changedAt).getTime());
      const yVor = yFuer(punkte[i-1].value);
      d += ' L'+xVor.toFixed(1)+','+yVor.toFixed(1);
      d += ' L'+xVor.toFixed(1)+','+yFuer(punkte[i].value).toFixed(1);
    }
    const letzter = punkte[punkte.length-1];
    d += ' L'+xFuer(ende).toFixed(1)+','+yFuer(letzter.value).toFixed(1);
    return d;
  }

  const nachFeld = { entry: [], sl: [], tp: [] };
  events.slice().sort((a,b) => new Date(a.changedAt)-new Date(b.changedAt)).forEach(e => {
    if (nachFeld[e.field]) nachFeld[e.field].push(e);
  });

  const linien = Object.entries(nachFeld).filter(([,pts]) => pts.length).map(([feld, punkte]) =>
    '<path class="tl-ev-line" d="'+stufenpfad(punkte)+'" stroke="'+FARBEN[feld]+'" fill="none"/>' +
    punkte.map(p => {
      const cx = xFuer(new Date(p.changedAt).getTime()).toFixed(1), cy = yFuer(p.value).toFixed(1);
      const titel = LABEL[feld]+': '+p.value+' · '+new Date(p.changedAt).toLocaleString('de-DE')+(p.note ? ' · '+p.note : '');
      return '<circle class="tl-ev-dot" cx="'+cx+'" cy="'+cy+'" r="3.5" fill="'+FARBEN[feld]+'"><title>'+esc(titel)+'</title></circle>';
    }).join('')
  ).join('');

  const gitterY = [max - spanneY*0.1, (min+max)/2, min + spanneY*0.1].map(w => {
    const y = yFuer(w).toFixed(1);
    return '<line class="perf-grid" x1="'+padL+'" y1="'+y+'" x2="'+(B-padR)+'" y2="'+y+'"/>' +
      '<text class="perf-grid-label" x="'+(padL-8)+'" y="'+y+'" text-anchor="end" dominant-baseline="middle">'+rundPreis(w)+'</text>';
  }).join('');

  const datLabel = t => new Date(t).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });
  const xAchse = '<text class="perf-grid-label" x="'+padL+'" y="'+(H-6)+'" text-anchor="start">'+datLabel(start)+'</text>' +
    '<text class="perf-grid-label" x="'+(B-padR)+'" y="'+(H-6)+'" text-anchor="end">'+datLabel(ende)+'</text>';

  const legende = Object.keys(LABEL).filter(f => nachFeld[f].length).map(f =>
    '<span class="tl-ev-legend-item"><span class="tl-ev-legend-dot" style="background:'+FARBEN[f]+'"></span>'+LABEL[f]+'</span>'
  ).join('');

  chartEl.innerHTML =
    '<div class="tl-ev-legend">'+legende+'</div>' +
    '<svg viewBox="0 0 '+B+' '+H+'" class="perf-svg" preserveAspectRatio="none">' +
      gitterY + linien + xAchse +
    '</svg>';
}

async function tlSpeichereDetail(id, zielEl){
  const val = klasse => zielEl.querySelector('.'+klasse).value;
  const num = v => v === '' ? null : Number(v);
  const zeit = v => v ? new Date(v).toISOString() : undefined;
  const body = {
    asset: val('tle-asset').trim(),
    ticker: val('tle-asset').trim(),
    side: val('tle-side'),
    tradeType: val('tle-tradetype') || null,
    name: val('tle-name').trim() || null,
    strategy: val('tle-strategy').trim() || null,
    notizSetup: val('tle-notiz-setup').trim() || null,
    notizLektion: val('tle-notiz-lektion').trim() || null,
    tf: tlTfWerte(zielEl),
    entry1: num(val('tle-entry1')), entry2: num(val('tle-entry2')),
    size1: num(val('tle-size1')), size2: num(val('tle-size2')),
    sl: num(val('tle-sl')), tp: num(val('tle-tp')), exit: num(val('tle-exit')),
    pnl: num(val('tle-pnl')), fundingFees: num(val('tle-funding')),
    realizedPnl: num(val('tle-realized')), riskUsd: num(val('tle-risk')),
    openedAt: zeit(val('tle-opened')),
    closedAt: val('tle-closed') ? new Date(val('tle-closed')).toISOString() : null
  };
  const btn = zielEl.querySelector('.tle-save');
  const msg = zielEl.querySelector('.tle-msg');
  btn.disabled = true; btn.textContent = 'speichert…'; msg.textContent = ''; msg.className = 'te-msg tle-msg';
  try {
    await api('/trades/'+id, { method:'PATCH', body: JSON.stringify(body) });
    await ladeHistorie();
  } catch(e){
    msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg tle-msg bad';
    btn.disabled = false; btn.textContent = 'Speichern';
  }
}

async function tlLoescheTrade(id, zielEl){
  const btn = zielEl.querySelector('.tle-delete');
  if (btn.textContent !== 'Wirklich löschen?') { btn.textContent = 'Wirklich löschen?'; return; }
  btn.disabled = true;
  try {
    await api('/trades/'+id, { method:'DELETE' });
    tlOffenId = null;
    await ladeHistorie();
    zeigeUndoToast('Trade gelöscht', async () => { await api('/trades/'+id+'/restore', { method:'POST' }); await ladeHistorie(); });
  } catch(e){
    zielEl.querySelector('.tle-msg').textContent = 'Fehler: '+e.message;
    zielEl.querySelector('.tle-msg').className = 'te-msg tle-msg bad';
    btn.disabled = false; btn.textContent = 'Trade löschen';
  }
}

// Trading-Log-Screenshots: Colin zeichnet seine Analyse (Entry/SL/TP, Marken) selbst in
// TradingView ein, macht einen Screenshot und laedt den hier hoch - ein automatisch
// gezeichneter Chart im Dashboard kommt da ohnehin nie ran.
const TL_MAX_BILDGROESSE = 8 * 1024 * 1024; // 8 MB Rohgroesse vorm Base64-Encoding

function renderTradeLogShots(tradeId, shots, el){
  const kacheln = shots.map(s =>
    '<div class="tl-shot-thumb" data-shot-id="'+s.id+'" draggable="true" title="Ziehen zum Umsortieren">' +
      '<img src="/api/trades/'+tradeId+'/screenshots/'+s.id+'/image" loading="lazy" alt="Screenshot" draggable="false">' +
      '<button type="button" class="tl-shot-del" title="Löschen (oder Rechtsklick)">✕</button>' +
    '</div>'
  ).join('');
  // WICHTIG: bewusst kein <label for=input>, das wuerde jeden Klick auf die Kachel sofort
  // in den nativen Datei-Dialog schicken - dort landet ein danach gedrueckter Strg+V/Cmd+V
  // dann im Dialogfenster statt auf der Seite, das Einfuegen wirkt dadurch "kaputt". Datei-
  // Auswahl gibt es deshalb nur noch ueber den kleinen 📁-Button; die Kachel selbst tut beim
  // Klick nichts weiter, damit Strg+V/Cmd+V (Seite muss dafuer nur irgendwie fokussiert sein,
  // ganz ohne vorherigen Klick auf die Kachel) den Screenshot direkt einfuegt.
  el.innerHTML =
    '<div class="tl-shots-grid">' + kacheln +
      '<div class="tl-shot-upload" tabindex="0">' +
        '<span class="tl-shot-upload-plus">+</span>' +
        '<span class="tl-shot-upload-hint">Strg+V / Cmd+V<br>zum Einfügen</span>' +
        '<button type="button" class="tl-shot-browse" title="Datei auswählen">📁</button>' +
        '<input type="file" accept="image/*" hidden class="tl-shot-input">' +
      '</div>' +
    '</div>' +
    '<span class="te-msg tl-shots-msg"></span>';

  el.querySelectorAll('.tl-shot-thumb img').forEach(img => {
    img.addEventListener('click', () => tlZeigeLightbox(img.src, img.closest('.wl-trade-gesamt-wrap') || el));
  });
  el.querySelectorAll('.tl-shot-del').forEach(btn => {
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const kachel = btn.closest('.tl-shot-thumb');
      tlLoescheScreenshot(tradeId, +kachel.dataset.shotId, el);
    });
  });
  // Rechtsklick auf die Kachel loescht ebenfalls (zusaetzlich zum ✕-Button).
  el.querySelectorAll('.tl-shot-thumb').forEach(kachel => {
    kachel.addEventListener('contextmenu', ev => {
      ev.preventDefault();
      tlLoescheScreenshot(tradeId, +kachel.dataset.shotId, el);
    });
  });
  const input = el.querySelector('.tl-shot-input');
  input.addEventListener('change', () => {
    if (input.files && input.files[0]) tlLadeScreenshotHoch(tradeId, input.files[0], el);
  });
  const browse = el.querySelector('.tl-shot-browse');
  if (browse) browse.addEventListener('click', ev => { ev.stopPropagation(); input.click(); });
  tlWireDragSort(el, async ids => {
    try { await api('/trades/'+tradeId+'/screenshots/reorder', { method:'PATCH', body: JSON.stringify({ order: ids }) }); delete tlShotsCache[tradeId]; }
    catch(e){ const msg = el.querySelector('.tl-shots-msg'); msg.textContent = 'Fehler beim Umsortieren: '+e.message; msg.className = 'te-msg tl-shots-msg bad'; }
  });
}

// Drag&Drop-Umsortierung der Bildkacheln (Colins Wunsch: falsch hochgeladene Reihenfolge
// korrigieren koennen, statt loeschen + neu hochladen zu muessen) - gemeinsam fuer
// Trading-Log- und Watchlist-Screenshots, da beide dieselben .tl-shot-* CSS-Klassen und
// dieselbe Grid-Struktur verwenden. Verschiebt die Kachel waehrend des Draggens live im
// DOM (Standard-HTML5-DnD mit Positions-Erkennung links/rechts der Zielkachel) und ruft
// beim Drop onReorder() mit der neuen Reihenfolge der Screenshot-IDs auf; der Aufrufer
// schickt die ans Backend (siehe .../screenshots/reorder-Routen).
function tlWireDragSort(el, onReorder){
  const grid = el.querySelector('.tl-shots-grid');
  if (!grid) return;
  let dragEl = null;
  grid.querySelectorAll('.tl-shot-thumb').forEach(kachel => {
    kachel.addEventListener('dragstart', ev => {
      dragEl = kachel;
      kachel.classList.add('tl-shot-dragging');
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', kachel.dataset.shotId || '');
    });
    kachel.addEventListener('dragend', () => {
      kachel.classList.remove('tl-shot-dragging');
      dragEl = null;
    });
    kachel.addEventListener('dragover', ev => {
      if (!dragEl || dragEl === kachel) return;
      ev.preventDefault();
      const rect = kachel.getBoundingClientRect();
      const vorHaelfte = (ev.clientX - rect.left) < rect.width / 2;
      grid.insertBefore(dragEl, vorHaelfte ? kachel : kachel.nextSibling);
    });
    kachel.addEventListener('drop', ev => {
      ev.preventDefault();
      const ids = [...grid.querySelectorAll('.tl-shot-thumb')].map(k => +k.dataset.shotId);
      onReorder(ids);
    });
  });
}

// Grossansicht eines Screenshots. Mit "scopeEl" (z.B. die Trade-Gesamtansicht bzw. die
// Galerie eines Trades) laesst sich per Pfeiltasten links/rechts oder die Pfeil-Buttons zum
// vorherigen/naechsten Bild desselben Trades wechseln, ohne die Grossansicht zu schliessen.
function tlZeigeLightbox(src, scopeEl){
  let liste = scopeEl ? [...scopeEl.querySelectorAll('.tl-shot-thumb img')].map(i => i.src) : [];
  if (!liste.length || !liste.includes(src)) liste = [src];
  let idx = liste.indexOf(src);
  const overlay = document.createElement('div');
  overlay.className = 'tl-lightbox';
  const mehrere = liste.length > 1;
  overlay.innerHTML = '<img src="'+src+'">' +
    (mehrere ? '<button type="button" class="tl-lb-nav tl-lb-prev" title="Vorheriges Bild (←)">‹</button>' +
               '<button type="button" class="tl-lb-nav tl-lb-next" title="Nächstes Bild (→)">›</button>' +
               '<div class="tl-lb-count"></div>' : '');
  const imgEl = overlay.querySelector('img'), zaehler = overlay.querySelector('.tl-lb-count');
  const zeige = neu => {
    idx = (neu + liste.length) % liste.length;
    imgEl.src = liste[idx];
    if (zaehler) zaehler.textContent = (idx + 1) + ' / ' + liste.length;
  };
  if (mehrere) {
    zeige(idx);
    overlay.querySelector('.tl-lb-prev').addEventListener('click', ev => { ev.stopPropagation(); zeige(idx - 1); });
    overlay.querySelector('.tl-lb-next').addEventListener('click', ev => { ev.stopPropagation(); zeige(idx + 1); });
  }
  overlay.addEventListener('click', () => schliessen());
  function taste(ev){
    if (ev.key === 'Escape') schliessen();
    else if (mehrere && ev.key === 'ArrowLeft') { ev.preventDefault(); zeige(idx - 1); }
    else if (mehrere && ev.key === 'ArrowRight') { ev.preventDefault(); zeige(idx + 1); }
  }
  function schliessen(){ overlay.remove(); document.removeEventListener('keydown', taste); }
  document.addEventListener('keydown', taste);
  document.body.appendChild(overlay);
}

function tlLiesAlsDataUrl(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden'));
    reader.readAsDataURL(file);
  });
}

async function tlLadeScreenshotHoch(tradeId, file, el){
  const msg = el.querySelector('.tl-shots-msg');
  msg.textContent = ''; msg.className = 'te-msg tl-shots-msg';
  if (file.size > TL_MAX_BILDGROESSE) {
    msg.textContent = 'Bild zu groß (max. 8 MB)'; msg.className = 'te-msg tl-shots-msg bad';
    return;
  }
  try {
    const dataUrl = await tlLiesAlsDataUrl(file);
    await api('/trades/'+tradeId+'/screenshots', { method:'POST', body: JSON.stringify({ imageBase64: dataUrl }) });
    delete tlShotsCache[tradeId]; // Galerie-Cache invalidieren, damit das neue Cover-Bild ankommt
    const shots = await api('/trades/'+tradeId+'/screenshots').catch(() => []);
    renderTradeLogShots(tradeId, shots, el);
  } catch(e){
    msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg tl-shots-msg bad';
  }
}

async function tlLoescheScreenshot(tradeId, shotId, el){
  const kachel = el.querySelector('.tl-shot-thumb[data-shot-id="'+shotId+'"]');
  const btn = kachel && kachel.querySelector('.tl-shot-del');
  if (btn && btn.textContent !== '✓') { btn.textContent = '✓'; btn.title = 'Wirklich löschen?'; return; }
  try {
    await api('/trades/'+tradeId+'/screenshots/'+shotId, { method:'DELETE' });
    delete tlShotsCache[tradeId]; // Galerie-Cache invalidieren
    const shots = await api('/trades/'+tradeId+'/screenshots').catch(() => []);
    renderTradeLogShots(tradeId, shots, el);
    zeigeUndoToast('Screenshot gelöscht', async () => {
      await api('/trades/'+tradeId+'/screenshots/'+shotId+'/restore', { method:'POST' });
      delete tlShotsCache[tradeId];
      const nachher = await api('/trades/'+tradeId+'/screenshots').catch(() => []);
      renderTradeLogShots(tradeId, nachher, el);
    });
  } catch(e){
    const msg = el.querySelector('.tl-shots-msg');
    msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg tl-shots-msg bad';
  }
}

// Bottom-Events-Screenshots: gleiches Prinzip wie beim Trading-Log oben, nur andere Route
// (/watchlist/:id/screenshots) - bewusst dieselben CSS-Klassen (tl-shot-*) verwendet,
// damit es optisch identisch aussieht statt duplizierter Styles.
let wlOffenId = null;
const wlShotsCache = {};

function wlLiesShots(id){
  if (!wlShotsCache[id]) wlShotsCache[id] = api('/watchlist/'+id+'/screenshots').catch(() => []);
  return wlShotsCache[id];
}

function renderWlShots(signalId, shots, el, uploadZielEl){
  // uploadZielEl: optionales Ziel-Element, in das die "+"-Upload-Kachel STATT ins
  // Bilder-Raster gerendert wird (Trade-Gesamtansicht: Ordner-Symbol soll fest unten
  // rechts in einer eigenen Fuss-Zeile stehen, nicht zwischen den Bildern). Wird hier
  // am Element selbst gemerkt, damit interne Re-Renders (Upload/Loeschen/Umsortieren,
  // die renderWlShots ohne diesen 4. Parameter erneut aufrufen) die Platzierung behalten.
  uploadZielEl = uploadZielEl || el._wlUploadZiel || null;
  el._wlUploadZiel = uploadZielEl;

  const kacheln = shots.map(s =>
    '<div class="tl-shot-thumb" data-shot-id="'+s.id+'" draggable="true" title="Ziehen zum Umsortieren">' +
      '<img src="/api/watchlist/'+signalId+'/screenshots/'+s.id+'/image" loading="lazy" alt="Screenshot" draggable="false">' +
      '<button type="button" class="tl-shot-del" title="Löschen (oder Rechtsklick)">✕</button>' +
    '</div>'
  ).join('');
  // data-signal-id bleibt auf der Kachel, damit das Strg+V-Einfuegen sie auch dann noch
  // findet, wenn sie (uploadZielEl) ausserhalb von .tl-shots-wrap haengt (siehe paste-Handler).
  const uploadHtml =
    '<div class="tl-shot-upload" tabindex="0" data-signal-id="'+signalId+'">' +
      '<span class="tl-shot-upload-plus">+</span>' +
      '<span class="tl-shot-upload-hint">Strg+V / Cmd+V<br>zum Einfügen</span>' +
      '<button type="button" class="tl-shot-browse" title="Datei auswählen">📁</button>' +
      '<input type="file" accept="image/*" hidden class="tl-shot-input">' +
    '</div>';
  el.innerHTML =
    '<div class="tl-shots-grid wl-shots-grid">' + kacheln + (uploadZielEl ? '' : uploadHtml) + '</div>' +
    '<span class="te-msg tl-shots-msg"></span>';
  if (uploadZielEl) uploadZielEl.innerHTML = uploadHtml;
  const uploadScope = uploadZielEl || el;

  el.querySelectorAll('.tl-shot-thumb img').forEach(img => {
    img.addEventListener('click', () => tlZeigeLightbox(img.src, img.closest('.wl-trade-gesamt-wrap') || el));
  });
  el.querySelectorAll('.tl-shot-del').forEach(btn => {
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const kachel = btn.closest('.tl-shot-thumb');
      wlLoescheScreenshot(signalId, +kachel.dataset.shotId, el);
    });
  });
  // Rechtsklick auf die Kachel loescht ebenfalls (zusaetzlich zum ✕-Button) - so wie
  // Colin es sich urspruenglich gewuenscht hat.
  el.querySelectorAll('.tl-shot-thumb').forEach(kachel => {
    kachel.addEventListener('contextmenu', ev => {
      ev.preventDefault();
      wlLoescheScreenshot(signalId, +kachel.dataset.shotId, el);
    });
  });
  const input = uploadScope.querySelector('.tl-shot-input');
  input.addEventListener('change', () => {
    if (input.files && input.files[0]) wlLadeScreenshotHoch(signalId, input.files[0], el);
  });
  const browse = uploadScope.querySelector('.tl-shot-browse');
  if (browse) browse.addEventListener('click', ev => { ev.stopPropagation(); input.click(); });
  tlWireDragSort(el, async ids => {
    try { await api('/watchlist/'+signalId+'/screenshots/reorder', { method:'PATCH', body: JSON.stringify({ order: ids }) }); delete wlShotsCache[signalId]; }
    catch(e){ const msg = el.querySelector('.tl-shots-msg'); msg.textContent = 'Fehler beim Umsortieren: '+e.message; msg.className = 'te-msg tl-shots-msg bad'; }
  });
}

async function wlLadeScreenshotHoch(signalId, file, el){
  const msg = el.querySelector('.tl-shots-msg');
  msg.textContent = ''; msg.className = 'te-msg tl-shots-msg';
  if (file.size > TL_MAX_BILDGROESSE) {
    msg.textContent = 'Bild zu groß (max. 8 MB)'; msg.className = 'te-msg tl-shots-msg bad';
    return;
  }
  try {
    const dataUrl = await tlLiesAlsDataUrl(file);
    await api('/watchlist/'+signalId+'/screenshots', { method:'POST', body: JSON.stringify({ imageBase64: dataUrl }) });
    delete wlShotsCache[signalId];
    const shots = await api('/watchlist/'+signalId+'/screenshots').catch(() => []);
    renderWlShots(signalId, shots, el);
  } catch(e){
    msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg tl-shots-msg bad';
  }
}

async function wlLoescheScreenshot(signalId, shotId, el){
  const kachel = el.querySelector('.tl-shot-thumb[data-shot-id="'+shotId+'"]');
  const btn = kachel && kachel.querySelector('.tl-shot-del');
  if (btn && btn.textContent !== '✓') { btn.textContent = '✓'; btn.title = 'Wirklich löschen?'; return; }
  try {
    await api('/watchlist/'+signalId+'/screenshots/'+shotId, { method:'DELETE' });
    delete wlShotsCache[signalId];
    const shots = await api('/watchlist/'+signalId+'/screenshots').catch(() => []);
    renderWlShots(signalId, shots, el);
    zeigeUndoToast('Screenshot gelöscht', async () => {
      await api('/watchlist/'+signalId+'/screenshots/'+shotId+'/restore', { method:'POST' });
      delete wlShotsCache[signalId];
      const nachher = await api('/watchlist/'+signalId+'/screenshots').catch(() => []);
      renderWlShots(signalId, nachher, el);
    });
  } catch(e){
    const msg = el.querySelector('.tl-shots-msg');
    msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg tl-shots-msg bad';
  }
}

/* ---------- Double-Bottom-Watchlist: urspruenglich aus Obsidian importiert, jetzt direkt
   im Dashboard pflegbar (DB-Tabelle watchlist_signals, /api/watchlist). ---------- */
// Ergebnis eines Signals. Bei Breakeven wird unterschieden, ob das Setup vorher
// geliefert hat: be_win = 2R erreicht (SL stand schon auf BE), be_loss = 2R nie erreicht.
const WL_FARBEN = { win:'var(--green)', be_win:'var(--amber)', be_loss:'var(--orange)',
  lose:'var(--red)', no_entry:'var(--accent)', '':'var(--muted)' };
// Event-Typ auf den ersten Blick unterscheidbar machen: Double Bottom (zwei saubere
// Retests, schoener Bogen dazwischen) = gruen, Single Bottom (kurz, meist 1-2 Kerzen,
// eher Konsolidierung, nur Bestaetigungssignal statt eigenes Trade-Signal) = orange,
// Triple Bottom (dritter Tiefpunkt statt der ueblichen zwei - selten) = lila.
// Quadruple Bottom (vierter Tiefpunkt) = blau.
const WL_EVENT_FARBEN = { double:'var(--green)', single:'var(--orange)', triple:'var(--purple)', quadruple:'var(--accent)' };
const WL_EVENT_LABEL = { double:'Double', single:'Quick', triple:'Triple', quadruple:'Quadruple' };
const WL_LABEL = { win:'Win', be_win:'BE Win', be_loss:'BE Loss', lose:'Lose',
  no_entry:'No Entry', '':'Noch nicht bewertet' };
const WL_STATUS_HINT = { win:'Win', be_win:'BE Win (2R erreicht)',
  be_loss:'BE Loss (2R nicht erreicht)', lose:'Lose',
  no_entry:'No Entry (kein Einstieg, aber auch nicht gefallen)', '':'Noch nicht bewertet' };
const WL_FORM_LABEL = { bogen:'Bogen', bogen_choppy:'Bogen choppy', choppy:'Choppy Konsolidierung',
  dreieck_absteigend:'Absteigendes Dreieck (EMA50)', bogen_klein_gross:'Kleiner → großer Bogen',
  bogen_gross_klein:'Großer → kleiner Bogen', kein_bogen:'kein Bogen', bogen_unsauber:'Bogen unsauber (alt)', '':'' };
// Auswahl im Formular (Colin, 22.11.: nur diese Formen). bogen_unsauber = alter Sammelwert,
// wird nur angezeigt, solange ein Signal ihn noch hat - zum Neu-Zuordnen.
const WL_FORM_OPTIONEN = [['','–'],
  ['bogen','Bogen (sauber)'],
  ['bogen_choppy','Bogen choppy'],
  ['choppy','Choppy Konsolidierung (kein Bogen)'],
  ['dreieck_absteigend','Absteigendes Dreieck unter EMA50 (Ausbruch über EMA50)'],
  ['bogen_klein_gross','Triple: erst kleiner, dann großer Bogen'],
  ['bogen_gross_klein','Triple: erst großer, dann kleiner Bogen'],
  ['kein_bogen','kein Bogen / sonstiges']];
// boden_typ: nur fuer Bottom Events - basisboden (lange Seitwaerts-Akkumulation auf
// gleichem Level, typischerweise im 1W/1M-Chart sichtbar) vs. w_pattern (kompakter,
// scharfer Doppelboden ueber wenige Kerzen, klassisches W).
const WL_BODENTYP_LABEL = { basisboden:'Basisboden', w_pattern:'W-Pattern', '':'' };
// Chart-Eigenschaften, aus denen zusammen mit der eigenen Einschaetzung die Note entsteht
const WL_PHASE_LABEL = { uptrend:'Uptrend', downtrend:'Downtrend', ranging:'Range', '':'–' };
const WL_PATTERN_LABEL = { valid:'valid', clean:'clean', choppy:'choppy', '':'–' };
const WL_CANDLE_LABEL = { choppy:'Choppy Candles', decent:'Decent Candles', gap:'Gap Candles', mini:'Mini Candles (Doji/Hammer/Shooting Star)', '':'–' };
const WL_DIV_LABEL = { rsi:'RSI Div.', leicht:'Leichte RSI Div.', stark:'Starke RSI Div.', none:'No Div.', hidden:'RSI Hidden Div.', '':'–' };
const WL_DIV_KURZ = { rsi:'RSI', leicht:'Leicht', stark:'Stark', none:'keine', hidden:'Hidden', '':'–' };
// Pivot-Level: trifft das Signal ein bereits bestehendes Level exakt, oder liegt es
// nur minimal hoeher/tiefer (kein perfektes Match)?
const WL_PIVOT_LABEL = { exakt:'Exakt gleiches Level (auf den Pip)', perfekt:'Perfektes Level', nicht_perfekt:'Leicht abweichendes Level', zu_weit_abweichend:'Zu weit abweichendes Level', '':'–' };
const WL_PIVOT_KURZ = { exakt:'Exakt', perfekt:'Perfekt', nicht_perfekt:'Abweichend', zu_weit_abweichend:'Zu weit', '':'–' };
// "Doppelte Divergenz": lokale UND strukturelle Divergenz sind beide gesetzt (irgendeine
// Auspraegung ausser leer/none) - staerkeres Signal, deshalb in der Tabelle mit Haken markiert.
function wlDoppelteDivergenz(s){
  const aktiv = v => v && v !== 'none';
  return aktiv(s.divLokal) && aktiv(s.divStruktur);
}
const wlStatus = s => s.status || '';
// Setup-Qualitaet (bewertet das Signal selbst, unabhaengig vom Ausgang des Trades)
const WL_NOTEN = ['A++', 'A+', 'A', 'B'];
// Setup-Note-Ampel: B = auf keinen Fall traden (rot), A = gerade so tradebar (leicht gruen),
// A+ = gutes Setup (gruen), A++ = bestes Setup (sehr/kraeftig gruen) - siehe Colins Einstufung.
const WL_NOTE_FARBEN = { 'A++':'var(--green-strong)', 'A+':'var(--green)', 'A':'var(--green-light)', 'B':'var(--red)' };
// Feste Farbpalette fuer Trades. Die Farbe haengt nur an der Trade-ID, bleibt also
// beim Umsortieren gleich; die Nummer steht immer daneben, Farbe allein traegt nichts.
const WL_TRADE_FARBEN = ['#8b5cf6','#0ea5e9','#c026d3','#65a30d','#06b6d4','#f59e0b','#2563eb','#db2777','#ef4444','#14b8a6','#84cc16','#f97316'];
let wlFarbMap = {};
// Farben werden aus der ANGEZEIGTEN Reihenfolge vergeben: Trade-IDs, die in der Tabelle direkt
// untereinander stehen, bekommen nie dieselbe Farbe (Greedy-Faerbung ueber die Nachbarschaft).
// Aendert sich Filter/Sortierung, wird neu vergeben - die Nummer steht immer daneben.
function wlFarbenVergeben(signale){
  const nachbarn = new Map(); const reihenfolge = [];
  let vorher = null;
  signale.forEach(s => {
    const t = (s.tradeId != null && String(s.tradeId).trim()) ? String(s.tradeId).trim() : null;
    if (!t) { vorher = null; return; }
    if (!nachbarn.has(t)) { nachbarn.set(t, new Set()); reihenfolge.push(t); }
    if (vorher && vorher !== t) { nachbarn.get(t).add(vorher); nachbarn.get(vorher).add(t); }
    vorher = t;
  });
  const map = {}; const nutz = WL_TRADE_FARBEN.map(() => 0);
  reihenfolge.forEach(t => {
    const belegt = new Set([...nachbarn.get(t)].map(n => map[n]).filter(Boolean));
    let best = -1;
    for (let i = 0; i < WL_TRADE_FARBEN.length; i++) {
      if (belegt.has(WL_TRADE_FARBEN[i])) continue;
      if (best < 0 || nutz[i] < nutz[best]) best = i;
    }
    if (best < 0) best = 0;
    map[t] = WL_TRADE_FARBEN[best]; nutz[best]++;
  });
  wlFarbMap = map;
}
function wlTradeFarbe(tid){
  const t = String(tid).trim();
  if (wlFarbMap[t]) return wlFarbMap[t];
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return WL_TRADE_FARBEN[h % WL_TRADE_FARBEN.length];
}
// Signale mit derselben Trade-ID gehoeren zu EINEM Trade. Ohne ID zaehlt jedes
// Signal fuer sich - Schluessel dann eindeutig ueber die Zeilen-ID.
const wlTradeKey = s => (s.tradeId && String(s.tradeId).trim()) ? 't:' + String(s.tradeId).trim() : 'e:' + s.id;

// ===== Auswertung (Bottom-Events-Seiten): Analyse der bisher eingetragenen Signale =====
// Reine Funktion: bekommt die (bereits gefilterten) Signale, liefert HTML. Alle Zahlen
// zaehlen TRADES (gleiche Trade-ID = ein Trade, Ergebnis = juengstes bewertetes Signal),
// wie die Statistik-Kacheln. "Quote" = (Win + BE Win) / (Win + BE Win + BE Loss + Lose);
// No Entry und noch nicht bewertete Trades zaehlen NICHT mit - sonst waere die Quote
// verzerrt. Gruppen mit weniger als WL_AW_MIN bewerteten Trades werden als "wenig Daten" markiert.
const WL_AW_MIN = 5;

// Timing der Signale eines Trades (Colin, 22.11.2026): automatisch aus Datum/Uhrzeit/Timeframe.
// Zwei aufeinanderfolgende Signale gelten als GLEICHZEITIG, wenn das spaetere innerhalb einer
// Kerze des groesseren der beiden Timeframes kommt (z.B. 1D + 3D am selben Tag), sonst
// NACHEINANDER. Ein Signal mit "1D + 3D" im TF-Feld ist in sich gleichzeitig.
// Liefert null bei nur einem Signal, sonst { art: 'gleichzeitig'|'nacheinander'|'gemischt', tage }.
function wlTfMinutenGlobal(tf){
  if (!tf) return 0;
  return Math.max(0, ...String(tf).split(/[+,\/&]|\bund\b/i).map(t => {
    const m = t.trim().match(/^(\d+)\s*([mMhHdDwW])/);
    if (!m) return 0;
    const e = m[2].toUpperCase();
    return parseInt(m[1], 10) * (e === 'M' ? 1 : e === 'H' ? 60 : e === 'D' ? 1440 : e === 'W' ? 10080 : 1);
  }));
}
// Pivot-Level ueber die Timeframes eines Trades: Signale mit gleichem Buchstaben (A/B/C/D)
// Zielmethode: mehrere auswaehlbar (komma-getrennt gespeichert), als kompaktes Aufklapp-Menue
// Klick daneben (oder Esc) schliesst offene Zielmethoden-Menues
document.addEventListener('click', ev => {
  document.querySelectorAll('details.wl-ziel-dd[open]').forEach(d => { if (!d.contains(ev.target)) d.open = false; });
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') document.querySelectorAll('details.wl-ziel-dd[open]').forEach(d => { d.open = false; });
});
function wlZielListe(v){ return String(v || '').split(',').map(x => x.trim()).filter(Boolean); }
function wlZielMultiHtml(wert){
  const gew = wlZielListe(wert);
  const opts = [['measured_move','Measured Move / Bodenhöhe'],['ema50','Daily 50 EMA'],['doji_level','Doji-/Kerzenlevel'],
    ['horizontaler_widerstand','Horizontaler Widerstand'],['rr_3r','3R (Risk:Reward)'],['manuelles_ziel','Manuelles Ziel'],['kein_ziel','Kein sinnvolles Ziel']];
  return '<div class="wl-ziel-multi"><span class="wl-ziel-titel">Zielmethode</span><details class="wl-ziel-dd"><summary class="wl-ziel-sum" title="mehrere auswählbar">' +
    (gew.length ? esc(gew.map(k => WL_ZIEL_LABEL[k] || k).join(' + ')) : '–') + '</summary><div class="wl-ziel-liste">' +
    opts.map(([k,l]) => '<label class="wl-check"><input type="checkbox" class="wle-zielm" value="'+k+'"'+(gew.includes(k)?' checked':'')+'> '+l+'</label>').join('') +
    '</div></details></div>';
}
// Gold/Silber/Indizes: Crypto-Fear-&-Greed passt dort nicht (Feld + Anzeige ausblenden)
function wlKeinKrypto(asset){ return /gold|silber|silver|xau|xag|platin|s&p|spx|nasdaq|ndx|dax|dow|oil|öl/i.test(String(asset || '')); }
// liegen auf demselben Level. Fallback fuer alte Eintraege: Ja/Nein-Feld mtfGleichesLevel.
function wlLevelInfo(sg){
  const mit = sg.filter(s => s.levelGruppe);
  if (mit.length >= 2) {
    const g = new Map();
    mit.forEach(s => { if (!g.has(s.levelGruppe)) g.set(s.levelGruppe, new Set()); g.get(s.levelGruppe).add(String(s.tf || '?').toUpperCase()); });
    const maxGleich = Math.max(...[...g.values()].map(x => x.size));
    const art = g.size === 1 ? 'alle' : maxGleich >= 2 ? 'teilweise' : 'unterschiedlich';
    const kombis = [...g.values()].filter(x => x.size >= 2).map(x => [...x].sort().join(' + '));
    return { levelArt: art, levelKombis: kombis, gleichesLevel: maxGleich >= 2 };
  }
  const alt = (sg.find(s => s.mtfGleichesLevel != null) || {}).mtfGleichesLevel;
  if (alt === true) return { levelArt: 'alle', levelKombis: [], gleichesLevel: true };
  if (alt === false) return { levelArt: 'nicht_gleich_alt', levelKombis: [], gleichesLevel: false };
  return { levelArt: '', levelKombis: [], gleichesLevel: null };
}

// Tages-Close in deutscher Zeit: 00:00 UTC = 01:00 im Winter (MEZ) bzw. 02:00 im Sommer (MESZ)
function wlTagesClose(dateIso, asset){
  // Gold/Silber (Futures/Spot, nicht 24/7): Tageskerze schliesst ca. 23:00 deutsche Zeit (17:00 New York)
  if (/gold|silber|silver|xau|xag/i.test(String(asset || ''))) return '23:00';
  // Krypto: 00:00 UTC = 01:00 Winter / 02:00 Sommer. Ohne Datum: heutiger Tag (NICHT die aktuelle Uhrzeit)
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(dateIso || '')) ? dateIso : new Date().toISOString().slice(0, 10);
  return new Date(iso + 'T00:00:00Z').toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
}
// Fruehsignal-Auswertung: ERSTES Signal des Trades hat MTF >= 2 (hoeherer TF beim ersten Signal schon erwartet). 12H und 1D zaehlen als
// EIN Timeframe. Nur ein TF eingetragen -> hoeherer TF kam nie; mehrere TFs nacheinander ->
// kam spaeter; alle gleichzeitig -> kein Fruehsignal.
function wlFruehArt(sg){
  const zeit = x => new Date(x.date+'T'+(x.uhrzeit || wlTagesClose(x.date, x.asset))+':00').getTime();
  const erstes = sg.filter(x => x.date).slice().sort((a,b) => zeit(a) - zeit(b) || wlTfMinutenGlobal(a.tf) - wlTfMinutenGlobal(b.tf))[0];
  if (!erstes || ![2,3,4].includes(+erstes.mtf)) return '';
  const gruppe = tf => { const m = wlTfMinutenGlobal(tf); return m === 720 ? 1440 : m; };
  const gruppen = new Set(sg.map(x => gruppe(x.tf)).filter(m => m > 0));
  if (gruppen.size <= 1) return 'kam_nicht';
  const ti = wlTimingInfo(sg);
  return ti && ti.art === 'gleichzeitig' ? 'gleichzeitig' : 'kam_spaeter';
}
function wlTimingInfo(sigs){
  const mitZeit = sigs.filter(s => s.date).map(s => ({
    t: new Date(s.date+'T'+(s.uhrzeit || wlTagesClose(s.date, s.asset))+':00').getTime(), tf: wlTfMinutenGlobal(s.tf),
    mehrTf: /[+,\/&]|\bund\b/i.test(String(s.tf || ''))
  })).sort((a,b) => a.t - b.t);
  if (!mitZeit.length) return null;
  if (mitZeit.length === 1) return mitZeit[0].mehrTf ? { art: 'gleichzeitig', tage: 0 } : null;
  let gleich = 0, nach = 0;
  for (let i = 1; i < mitZeit.length; i++) {
    const diffMin = (mitZeit[i].t - mitZeit[i-1].t) / 60000;
    const grenze = Math.max(mitZeit[i].tf, mitZeit[i-1].tf, 240);
    if (diffMin <= grenze) gleich++; else nach++;
  }
  const tage = Math.round((mitZeit[mitZeit.length-1].t - mitZeit[0].t) / 86400000 * 10) / 10;
  return { art: nach === 0 ? 'gleichzeitig' : gleich === 0 ? 'nacheinander' : 'gemischt', tage };
}
// Intraday-Signale (z.B. 4H, 12H) ohne echte Uhrzeit bzw. mit dem Standardwert 02:00 -
// zum Nacharbeiten markieren (Colin, 22.11.2026), sonst stimmt das Timing nicht.
function wlUhrzeitPruefen(s){
  const z = s.uhrzeit ? String(s.uhrzeit).slice(0, 5) : '';
  if (z && z !== '02:00') return false;
  return String(s.tf || '').split(/[+,\/&]|\bund\b/i).some(t => { const m = wlTfMinutenGlobal(t); return m > 0 && m < 1440; });
}
function wlTimingBadgeHtml(info){
  if (!info) return '';
  const tageTxt = info.tage >= 1 ? ' +' + String(Math.round(info.tage)).replace('.', ',') + ' T' : '';
  if (info.art === 'gleichzeitig') return '<span class="badge" style="background:transparent;border:1.5px solid var(--green);color:var(--green)" title="Alle Signale innerhalb einer Kerze des größeren Timeframes">⚡ gleichzeitig</span>';
  if (info.art === 'nacheinander') return '<span class="badge" style="background:transparent;border:1.5px solid var(--accent);color:var(--accent)" title="Signale kamen nacheinander – Abstand erstes bis letztes Signal">⏩ nacheinander'+tageTxt+'</span>';
  return '<span class="badge" style="background:transparent;border:1.5px dashed var(--accent);color:var(--accent)" title="Teils gleichzeitig, teils nacheinander">⚡⏩ gemischt'+tageTxt+'</span>';
}
const WL_ENTRY_LABEL = { direkter_entry:'Direkter Entry', limit_theoretisch_gefuellt:'Limit gefüllt', limit_nicht_gefuellt:'Limit nicht gefüllt',
  nachkauf_moeglich:'Nur Nachkauf möglich', kein_regelkonformer_entry:'Kein regelkonformer Entry', entry_schlechtes_rr:'R:R zu schlecht (alt)', nicht_eindeutig:'nicht eindeutig (alt)' };
const WL_KURS_LABEL = { direkt_target:'Direkt zum Target', unter_entry_ueber_pivot_dann_target:'Unter Entry, über Pivot gehalten → Target',
  unter_entry_unter_pivot_dann_target:'Unter Entry und unter Pivots → Target', unter_entry_dann_target:'Unter Entry → Target (alt)',
  '2r_dann_zurueck':'2R, dann zurück zum Entry', direkt_stop:'Direkt zum Stop-Loss', laenger_seitwaerts_stop:'Länger seitwärts → Stop-Loss',
  laenger_seitwaerts_target:'Länger seitwärts → Target', entry_nie_erreicht:'Entry nie erreicht, direkt gestiegen',
  stop_target_gleiche_kerze:'Stop und Target in derselben Kerze', sonstiger_verlauf:'Sonstiger Verlauf' };
const WL_ZIEL_LABEL = { measured_move:'Measured Move / Bodenhöhe', ema50:'Daily 50 EMA', doji_level:'Doji-/Kerzenlevel',
  horizontaler_widerstand:'Horizontaler Widerstand', rr_3r:'3R', manuelles_ziel:'Manuelles Ziel', kein_ziel:'Kein sinnvolles Ziel' };
// Starter-Verlust (Colin, 01.12.2026): Trade hatte eine Starter-Position (~0,2 %), wurde aber nie
// per Main-Entry vergroessert und endete als Lose -> zaehlt NICHT als normaler Verlust in der Quote.
function wlIstStarterVerlust(sigs, status){
  return status === 'lose' && sigs.some(x => x.signalRolle === 'starter') && !sigs.some(x => x.signalRolle === 'entry');
}
function wlAuswertungHtml(signale){
  const rangNote = { 'A++':5, 'A+':4, 'A':3, 'B':2, 'C':1 };
  const rangEvent = { quadruple:4, triple:3, double:2, single:1 };
  const mtfRang = { 3:4, 4:3, 2:2, 1:1 };
  const map = new Map();
  signale.slice().sort((a,b) => a.date.localeCompare(b.date)).forEach(s => {
    const k = wlTradeKey(s);
    if (!map.has(k)) map.set(k, { sigs:[], status:'', tfs:new Set() });
    const t = map.get(k);
    t.sigs.push(s);
    if (s.status) t.status = s.status;
    if (s.tf) t.tfs.add(String(s.tf).toUpperCase());
  });
  map.forEach(t => { if (wlIstStarterVerlust(t.sigs, t.status)) t.status = 'starter_lose'; });
  const anzStarterVerlustAw = [...map.values()].filter(t => t.status === 'starter_lose').length;
  const erstes = (t, f) => { const x = t.sigs.find(s => s[f]); return x ? x[f] : ''; };
  const trades = [...map.values()].map(t => {
    const sg = t.sigs;
    const note = sg.map(s => s.note).filter(Boolean).sort((a,b) => (rangNote[b]||0)-(rangNote[a]||0))[0] || '';
    const ev = sg.map(s => s.eventTyp).filter(Boolean).sort((a,b) => (rangEvent[b]||0)-(rangEvent[a]||0))[0] || '';
    const mtf = sg.map(s => +s.mtf).filter(Boolean).sort((a,b) => (mtfRang[b]||0)-(mtfRang[a]||0))[0] || 0;
    const d0 = new Date(sg[0].date+'T00:00:00');
    return Object.assign(t, {
      asset: sg[0].asset, date: sg[0].date, jahr: sg[0].date.slice(0,4), wochentag: d0.getDay(),
      anzTf: t.tfs.size, tfKombi: [...t.tfs].sort().join(' + '),
      note, ev, mtf, multi: sg.some(s => s.multiAsset),
      fng: (sg.find(s => s.fearGreed != null) || {}).fearGreed ?? null,
      phase: erstes(t,'marktphase'), pattern: erstes(t,'pattern'), candles: erstes(t,'candles'),
      pivot: erstes(t,'pivotLevel'), divL: erstes(t,'divLokal'), divS: erstes(t,'divStruktur'),
      form: erstes(t,'form'), boden: erstes(t,'bodenTyp'),
      doppeltDiv: sg.some(s => wlDoppelteDivergenz(s)),
      nichtRegel: sg.every(s => s.regelkonform === false),
      nurBest: sg.some(s => s.nurBestaetigung), gebrochen: sg.some(s => s.levelGebrochenGehalten), starter: sg.some(s => s.signalRolle === 'starter'), bruchMin: sg.some(s => s.levelBruch === 'minimal'), bruchDeutl: sg.some(s => s.levelBruch === 'deutlich'),
      spot: sg.some(s => s.guterSpotKauf), analysiert: sg.every(s => s.analysiert),
      frueh: sg.some(s => s.fruehEntryMoeglich === true), fruehErg: erstes(t,'fruehEntryErgebnis'),
      timing: wlTimingInfo(sg), entry: erstes(t,'entrySimulation'), kurs: erstes(t,'kursverlauf'), ziel: [...new Set(sg.flatMap(x => wlZielListe(x.zielmethode)))],
      ...wlLevelInfo(sg),
      fruehArt: wlFruehArt(sg),
      boden1h: (sg.find(s => s.boden1h) || {}).boden1h || ''
    });
  });

  const zaehle = ts => {
    const c = { n: ts.length, win:0, be_win:0, be_loss:0, lose:0, no_entry:0, offen:0 };
    ts.forEach(t => { if (c[t.status] !== undefined) c[t.status]++; else c.offen++; });
    c.wertbar = c.win + c.be_win + c.be_loss + c.lose;
    c.quote = c.wertbar ? (c.win + c.be_win) / c.wertbar : null;
    return c;
  };
  const gesamt = zaehle(trades);
  const pct = q => q === null ? '–' : Math.round(q*100) + '%';
  const farbeQ = (q, w) => q === null || w < WL_AW_MIN ? 'var(--muted)' : q >= 0.7 ? 'var(--green)' : q >= 0.5 ? 'var(--amber)' : 'var(--red)';
  const alleZeilen = [];   // fuer Highlights: { gruppe, label, c }
  const zeileHtml = (gruppe, label, ts) => {
    const c = zaehle(ts);
    if (!c.n) return '';
    alleZeilen.push({ gruppe, label, c });
    const wenig = c.wertbar < WL_AW_MIN;
    return '<tr'+(wenig?' class="aw-wenig"':'')+'><td>'+esc(label)+'</td><td>'+c.n+'</td>' +
      '<td class="pnl-pos">'+(c.win||'')+'</td><td class="pnl-amber">'+(c.be_win||'')+'</td><td class="pnl-orange">'+(c.be_loss||'')+'</td>' +
      '<td class="pnl-neg">'+(c.lose||'')+'</td><td class="muted">'+(c.no_entry||'')+'</td><td class="muted">'+(c.offen||'')+'</td>' +
      '<td class="aw-q"><span class="aw-bar"><i style="width:'+(c.quote===null?0:Math.round(c.quote*100))+'%;background:'+farbeQ(c.quote,c.wertbar)+'"></i></span> ' +
      '<b style="color:'+farbeQ(c.quote,c.wertbar)+'">'+pct(c.quote)+'</b>'+(wenig&&c.wertbar?' <span class="muted" title="Weniger als '+WL_AW_MIN+' bewertete Trades - noch nicht aussagekraeftig">⚠ wenig Daten</span>':'')+'</td></tr>';
  };
  const kopf = '<thead><tr><th></th><th>Trades</th><th>Win</th><th>BE Win</th><th>BE Loss</th><th>Lose</th><th>No Entry</th><th>offen</th><th>Quote</th></tr></thead>';
  const block = (titel, hinweis, zeilen) => {
    const html = zeilen.join('');
    if (!html) return '';
    return '<div class="aw-block"><h3>'+titel+(hinweis?' <span class="muted">'+hinweis+'</span>':'')+'</h3><table class="aw-table">'+kopf+'<tbody>'+html+'</tbody></table></div>';
  };
  const nachDef = (titel, hinweis, defs) => block(titel, hinweis, defs.map(([l, fn]) => zeileHtml(titel, l, trades.filter(fn))));
  const nachWert = (titel, hinweis, keyFn, labelFn, sortFn, minN) => {
    const m = new Map();
    trades.forEach(t => { [].concat(keyFn(t)).filter(k => k !== '' && k != null).forEach(k => { if (!m.has(k)) m.set(k, []); m.get(k).push(t); }); });
    let keys = [...m.keys()].filter(k => !minN || m.get(k).length >= minN);
    keys = sortFn ? keys.sort(sortFn) : keys.sort((a,b) => m.get(b).length - m.get(a).length);
    return block(titel, hinweis, keys.map(k => zeileHtml(titel, labelFn ? labelFn(k) : String(k), m.get(k))));
  };

  const WT = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
  const tfRang = { '15M':1,'1H':2,'4H':3,'12H':4,'1D':5,'3D':6,'1W':7,'2W':8 };
  const sektionen = [
    nachWert('Setup-Note', 'deine Bewertung der Setup-Qualität', t => t.note, null, (a,b) => (rangNote[b]||0)-(rangNote[a]||0)),
    nachDef('Setup-Note (grob)', '', [['A++ / A+', t => t.note==='A++'||t.note==='A+'], ['A', t => t.note==='A'], ['B', t => t.note==='B'], ['keine Note', t => !t.note]]),
    nachWert('Timeframe', 'ein Trade zählt bei jedem seiner Timeframes', t => [...t.tfs], null, (a,b) => (tfRang[a]||99)-(tfRang[b]||99)),
    nachWert('Anzahl Timeframes gleichzeitig', 'verschiedene TFs, die zu einem Trade gehören', t => t.anzTf ? Math.min(t.anzTf,4) : '', k => k>=4 ? '4 oder mehr TFs' : k+(k===1?' TF':' TFs'), (a,b) => a-b),
    nachWert('Timeframe-Kombinationen', 'nur Kombinationen mit mind. 2 Trades', t => t.anzTf >= 2 ? t.tfKombi : '', null, null, 2),
    nachWert('4H-Signale: zusätzlich 1H-Boden?', 'nur Trades mit 4H-Signal, bei denen das Feld ausgefüllt ist', t => t.tfs.has('4H') ? t.boden1h : '', k => k === 'ja' ? 'mit 1H-Boden' : 'ohne 1H-Boden', (a,b) => a.localeCompare(b)),
    nachWert('MTF-Einstufung (Feld im Signal)', '', t => t.mtf || '', k => ({1:'Only 1 TF',2:'2 TF (12H+1D)',4:'MTF 2',3:'MTF 3'}[k]), (a,b) => (mtfRang[b]||0)-(mtfRang[a]||0)),
    nachDef('Timing der Signale', 'automatisch aus Datum/Uhrzeit: gleichzeitig = innerhalb einer Kerze des größeren TF', [
      ['⚡ gleichzeitig', t => t.timing && t.timing.art === 'gleichzeitig'], ['⏩ nacheinander', t => t.timing && t.timing.art === 'nacheinander'],
      ['⚡⏩ gemischt', t => t.timing && t.timing.art === 'gemischt'], ['nur 1 Signal', t => !t.timing]]),
    nachDef('Abstand erstes → letztes Signal', 'nur Trades mit mehreren Signalen', [
      ['unter 1 Tag', t => t.timing && t.timing.tage < 1], ['1–2 Tage', t => t.timing && t.timing.tage >= 1 && t.timing.tage <= 2],
      ['3–7 Tage', t => t.timing && t.timing.tage > 2 && t.timing.tage <= 7], ['mehr als 7 Tage', t => t.timing && t.timing.tage > 7]]),
    nachWert('Pivot-Level über die Timeframes (A/B/C)', 'aus dem Feld „Level“ der Signale – gleicher Buchstabe = gleiches Level', t => t.levelArt, k => ({alle:'alle TFs auf einem Level', teilweise:'teilweise gleich (mind. 2 TFs)', unterschiedlich:'alle auf unterschiedlichem Level', nicht_gleich_alt:'nicht gleich (alter Eintrag)'}[k] || k), (a,b) => ['alle','teilweise','unterschiedlich','nicht_gleich_alt'].indexOf(a) - ['alle','teilweise','unterschiedlich','nicht_gleich_alt'].indexOf(b)),
    nachWert('Timeframes auf gleichem Level', 'welche TF-Kombinationen teilten sich das Pivot-Level', t => t.levelKombis, null, null),
    nachWert('Event-Typ', '', t => t.ev, k => WL_EVENT_LABEL[k] || k, (a,b) => (rangEvent[b]||0)-(rangEvent[a]||0)),
    nachDef('Multi-Asset', 'Signal auf mehreren Assets gleichzeitig', [['Multi-Asset', t => t.multi], ['nur dieses Asset', t => !t.multi]]),
    nachWert('Marktphase', '', t => t.phase, k => WL_PHASE_LABEL[k]),
    nachDef('Fear & Greed Index', 'nur Trades mit eingetragenem Wert', [['Extreme Angst (0–24)', t => t.fng != null && t.fng <= 24], ['Angst (25–44)', t => t.fng != null && t.fng >= 25 && t.fng <= 44], ['Neutral (45–55)', t => t.fng != null && t.fng >= 45 && t.fng <= 55], ['Gier (56–74)', t => t.fng != null && t.fng >= 56 && t.fng <= 74], ['Extreme Gier (75–100)', t => t.fng != null && t.fng >= 75]]),
    nachWert('Pattern', '', t => t.pattern, k => WL_PATTERN_LABEL[k]),
    nachWert('Kerzenbild am Boden', '', t => t.candles, k => WL_CANDLE_LABEL[k]),
    nachWert('Pivot-Level', '', t => t.pivot, k => WL_PIVOT_LABEL[k]),
    nachWert('Divergenz lokal', '', t => t.divL, k => WL_DIV_KURZ[k]),
    nachWert('Divergenz Struktur', '', t => t.divS, k => WL_DIV_KURZ[k]),
    nachDef('Doppelte Divergenz', 'lokal + strukturell', [['Doppelte Divergenz', t => t.doppeltDiv], ['ohne', t => !t.doppeltDiv]]),
    nachWert('Form', '', t => t.form, k => WL_FORM_LABEL[k]),
    nachWert('Boden-Typ', '', t => t.boden, k => WL_BODENTYP_LABEL[k]),
    nachDef('Regel-Status', '', [['regelkonform / nicht bewertet', t => !t.nichtRegel], ['nicht regelkonform', t => t.nichtRegel], ['nur Bestätigung', t => t.nurBest], ['Level gebrochen, aber gehalten', t => t.gebrochen], ['… minimal gebrochen', t => t.bruchMin], ['… deutlich gebrochen', t => t.bruchDeutl], ['💰 guter Spot-Kauf', t => t.spot], ['🟡 mit Starter-Position', t => t.starter]]),
    nachWert('Entry', 'wie wäre der Einstieg gelaufen', t => t.entry, k => WL_ENTRY_LABEL[k] || k),
    nachWert('Kursverlauf', 'was der Kurs nach dem Signal gemacht hat', t => t.kurs, k => WL_KURS_LABEL[k] || k),
    nachWert('Zielmethode', 'mehrere pro Trade möglich – ein Trade zählt bei jeder seiner Zielmethoden', t => t.ziel, k => WL_ZIEL_LABEL[k] || k),
    nachWert('Zielmethoden-Kombinationen', 'nur Trades mit mind. 2 Zielmethoden', t => t.ziel.length >= 2 ? t.ziel.map(k => WL_ZIEL_LABEL[k] || k).sort().join(' + ') : '', null, null),
    nachWert('Jahr', '', t => t.jahr, null, (a,b) => a.localeCompare(b)),
    nachWert('Wochentag des ersten Signals', '', t => t.wochentag, k => WT[k], (a,b) => ((a+6)%7)-((b+6)%7)),
    nachWert('Asset', 'nur Assets mit mind. 2 Trades', t => t.asset, null, null, 2)
  ];

  // ---- Hypothesen-Check: Regeln aus der Strategie-Notiz (Obsidian) gegen die Daten ----
  const regeln = [
    ['Wirklich mehrere Timeframes (≥ 3 verschiedene) = starke Confluence', 'gut', t => t.anzTf >= 3],
    ['"Only 1 TF" allein ist schwächer', 'schlecht', t => t.mtf === 1 || t.anzTf === 1],
    ['12H + 1D allein zählt nicht als echte MTF-Confluence', 'schlecht', t => t.mtf === 2],
    ['Multi-Asset-Signal erhöht die Wahrscheinlichkeit', 'gut', t => t.multi],
    ['Perfektes Pivot-Level (open/close gleiche Höhe)', 'gut', t => t.pivot === 'perfekt' || t.pivot === 'exakt'],
    ['Zu weit abweichendes Pivot-Level ist ein Warnsignal', 'schlecht', t => t.pivot === 'zu_weit_abweichend'],
    ['Mini Candles (Doji) am Boden sind ein Warnsignal', 'schlecht', t => t.candles === 'mini'],
    ['Choppy Pattern ist schlechter als saubere Struktur', 'schlecht', t => t.pattern === 'choppy'],
    ['Sauberes (clean) Pattern', 'gut', t => t.pattern === 'clean'],
    ['Doppelte Divergenz (lokal + Struktur)', 'gut', t => t.doppeltDiv],
    ['Starke Struktur-Divergenz', 'gut', t => t.divS === 'stark'],
    ['Nicht am Swing Bottom (Uptrend/Range) ist ein Warnsignal', 'schlecht', t => t.phase === 'uptrend' || t.phase === 'ranging'],
    ['Bogen-ähnlicher Boden ist High Probability', 'gut', t => t.form === 'bogen'],
    ['Gleichzeitige Signale (innerhalb einer Kerze) sind stärker als nacheinander', 'gut', t => t.timing && t.timing.art === 'gleichzeitig', t => !!t.timing],
    ['Gleiches Pivot-Level über mehrere Timeframes', 'gut', t => t.gleichesLevel === true, t => t.gleichesLevel != null],
    ['Setup-Note A++ / A+', 'gut', t => t.note === 'A++' || t.note === 'A+'],
    ['Setup-Note B', 'schlecht', t => t.note === 'B'],
    ['Boden bei extremer Angst (Fear & Greed ≤ 24) wird eher zum echten Boden', 'gut', t => t.fng != null && t.fng <= 24, t => t.fng != null]
  ];
  const regelZeilen = regeln.map(([text, erwartung, fn, basisFn]) => {
    const basis = basisFn ? trades.filter(basisFn) : trades;
    const a = zaehle(basis.filter(fn)), b = zaehle(basis.filter(t => !fn(t)));
    if (!a.n) return '';
    let urteil, farbe;
    if (a.wertbar < WL_AW_MIN || b.wertbar < WL_AW_MIN) { urteil = 'zu wenig Daten'; farbe = 'var(--muted)'; }
    else {
      const diff = a.quote - b.quote, richtung = erwartung === 'gut' ? diff : -diff;
      if (richtung >= 0.08) { urteil = '✔ bestätigt'; farbe = 'var(--green)'; }
      else if (richtung <= -0.08) { urteil = '✖ widerlegt (bisher)'; farbe = 'var(--red)'; }
      else { urteil = '≈ kein klarer Unterschied'; farbe = 'var(--amber)'; }
    }
    return '<tr><td>'+esc(text)+'</td><td class="muted">'+(erwartung==='gut'?'sollte besser sein':'sollte schlechter sein')+'</td>' +
      '<td>'+pct(a.quote)+' <span class="muted">('+a.wertbar+')</span></td><td>'+pct(b.quote)+' <span class="muted">('+b.wertbar+')</span></td>' +
      '<td><b style="color:'+farbe+'">'+urteil+'</b></td></tr>';
  }).join('');

  // ---- Highlights ----
  const basis = gesamt.quote;
  const kand = alleZeilen.filter(z => z.c.wertbar >= WL_AW_MIN && basis !== null && !['Setup-Note (grob)'].includes(z.gruppe));
  const mitDiff = kand.map(z => Object.assign({ diff: z.c.quote - basis }, z));
  const beste = mitDiff.filter(z => z.diff >= 0.08).sort((a,b) => b.diff - a.diff).slice(0,5);
  const schwaechste = mitDiff.filter(z => z.diff <= -0.08).sort((a,b) => a.diff - b.diff).slice(0,5);
  const hl = (z) => '<li><b>'+esc(z.label)+'</b> <span class="muted">('+esc(z.gruppe)+')</span> – '+pct(z.c.quote)+' bei '+z.c.wertbar+' bewerteten Trades ('+(z.diff>0?'+':'')+Math.round(z.diff*100)+' Punkte)</li>';

  const datenqualitaet = [
    ['Trades gesamt', trades.length],
    ['davon bewertet (Win/BE/Lose)', gesamt.wertbar],
    ['No Entry', gesamt.no_entry],
    ['noch nicht bewertet', gesamt.offen],
    ['komplett analysiert (grüner Haken)', trades.filter(t => t.analysiert).length],
    ['mit Setup-Note', trades.filter(t => t.note).length],
    ['mit Marktphase', trades.filter(t => t.phase).length],
    ['mit Pattern', trades.filter(t => t.pattern).length],
    ['mit Fear & Greed', trades.filter(t => t.fng != null).length]
  ].map(([l, v]) => '<div class="stat"><div class="v">'+v+'</div><div class="l">'+l+'</div></div>').join('');

  // Frueh-Entry-Test (Colin, 22.11.2026): nur Trades, bei denen ein Frueh-Entry moeglich war
  // (1 TF bestaetigt, 2. TF sichtbar aber unbestaetigt) - gleicher Trade, zwei Varianten.
  function fruehVergleichHtml(){
    const ft = trades.filter(t => t.frueh);
    if (!ft.length) return '';
    const zeile = (label, ts) => {
      const c = zaehle(ts);
      const wenig = c.wertbar < WL_AW_MIN;
      return '<tr'+(wenig?' class="aw-wenig"':'')+'><td>'+esc(label)+'</td><td>'+c.n+'</td>' +
        '<td class="pnl-pos">'+(c.win||'')+'</td><td class="pnl-amber">'+(c.be_win||'')+'</td><td class="pnl-orange">'+(c.be_loss||'')+'</td>' +
        '<td class="pnl-neg">'+(c.lose||'')+'</td><td class="muted">'+(c.no_entry||'')+'</td><td class="muted">'+(c.offen||'')+'</td>' +
        '<td class="aw-q"><b style="color:'+farbeQ(c.quote,c.wertbar)+'">'+pct(c.quote)+'</b>'+(wenig&&c.wertbar?' <span class="muted">⚠ wenig Daten</span>':'')+'</td></tr>';
    };
    const positiv = x => x === 'win' || x === 'be_win';
    const fruehRettet = ft.filter(t => positiv(t.fruehErg) && (t.status === 'no_entry' || t.status === 'lose' || t.status === 'be_loss')).length;
    const fruehKostet = ft.filter(t => (t.fruehErg === 'lose' || t.fruehErg === 'be_loss') && positiv(t.status)).length;
    return '<div class="aw-block"><h3>Früh-Entry vs. Standard-Entry <span class="muted">nur Trades mit „Früh-Entry möglich: Ja“ ('+ft.length+') – gleicher Trade, zwei Einstiegs-Varianten</span></h3>' +
      '<table class="aw-table">'+kopf+'<tbody>' +
        zeile('Standard-Entry (nach Bestätigung 2. TF)', ft) +
        zeile('Früh-Entry (2. TF sichtbar, unbestätigt)', ft.map(t => ({ status: t.fruehErg || '' }))) +
      '</tbody></table>' +
      '<div class="muted" style="margin-top:6px">Früh-Entry war besser (Win, wo Standard No Entry/Verlust war): <b>'+fruehRettet+'</b> · Früh-Entry war schlechter (Verlust, wo Standard Win war): <b>'+fruehKostet+'</b></div></div>';
  }

  function fruehSignalHtml(){
    const ks = trades.filter(t => t.fruehArt === 'kam_spaeter'), kn = trades.filter(t => t.fruehArt === 'kam_nicht');
    if (!ks.length && !kn.length) return '';
    const liste = kn.map(t => esc(t.asset)+' '+new Date(t.date+'T00:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'})+(t.sigs[0].tradeId ? ' (#'+esc(String(t.sigs[0].tradeId).trim())+')' : '')).join(', ');
    return '<div class="aw-block"><h3>Frühsignal: lohnt sich der frühe Einstieg? <span class="muted">Trades, deren ERSTES Signal schon MTF ≥ 2 hatte (höherer TF absehbar, aber noch nicht da) (12H + 1D zählen als ein TF) – Quote = Trade-Ergebnis</span></h3>' +
      '<table class="aw-table">'+kopf+'<tbody>' +
        zeileHtml('Frühsignal', 'Alle Frühsignale zusammen', ks.concat(kn)) +
        zeileHtml('Frühsignal', '… höherer TF kam später', ks) +
        zeileHtml('Frühsignal', '… höherer TF kam nie', kn) +
      '</tbody></table>' +
      (kn.length ? '<div class="muted" style="margin-top:6px">Zählen als „kam nie“ (nur ein Timeframe eingetragen – falls später doch ein höheres Signal kam, bitte nachtragen): '+liste+'</div>' : '') +
    '</div>';
  }

  return '<div class="wl-ausw">' +
    '<div class="muted" style="margin-bottom:10px">Zählt Trades (gleiche Trade-ID = ein Trade) und folgt den Spaltenfiltern oben. <b>Quote</b> = (Win + BE Win) ÷ (Win + BE Win + BE Loss + Lose); No Entry und unbewertete Trades zählen nicht mit. Bei weniger als '+WL_AW_MIN+' bewerteten Trades ist eine Gruppe nur ein Hinweis, kein Beleg.</div>' +
    '<div class="aw-hero"><div class="aw-hero-q" style="color:'+farbeQ(gesamt.quote, gesamt.wertbar)+'">'+pct(gesamt.quote)+'</div><div><b>Gesamt-Quote</b><br><span class="muted">'+(gesamt.win+gesamt.be_win)+' positiv von '+gesamt.wertbar+' bewerteten Trades ('+gesamt.win+' Win · '+gesamt.be_win+' BE Win · '+gesamt.be_loss+' BE Loss · '+gesamt.lose+' Lose'+(anzStarterVerlustAw ? ' · '+anzStarterVerlustAw+' Starter-Verlust, nicht in der Quote' : '')+')</span></div></div>' +
    '<div class="stats" style="margin:10px 0">'+datenqualitaet+'</div>' +
    ((beste.length || schwaechste.length) ? '<div class="aw-hl"><div><h3 style="color:var(--green)">Stärkste Merkmale</h3><ul>'+(beste.map(hl).join('')||'<li class="muted">noch nichts Auffälliges</li>')+'</ul></div>' +
      '<div><h3 style="color:var(--red)">Schwächste Merkmale</h3><ul>'+(schwaechste.map(hl).join('')||'<li class="muted">noch nichts Auffälliges</li>')+'</ul></div></div>' : '') +
    fruehSignalHtml() +
    fruehVergleichHtml() +
    (regelZeilen ? '<div class="aw-block"><h3>Regel-Check <span class="muted">stimmen deine Regeln aus der Strategie-Notiz mit den bisherigen Daten überein? Quote mit Merkmal vs. ohne (in Klammern: bewertete Trades)</span></h3>' +
      '<table class="aw-table"><thead><tr><th>Regel / Annahme</th><th>Erwartung</th><th>mit Merkmal</th><th>ohne</th><th>Urteil</th></tr></thead><tbody>'+regelZeilen+'</tbody></table></div>' : '') +
    sektionen.join('') +
  '</div>';
}

// Ueberblick ueber bereits vergebene Trade-IDs: welche Nummer ist fuer welches(e) Asset(s)
// schon in Benutzung (Mehrfachnutzung = mehrere Signale desselben Trades, das ist gewollt),
// die aktuell hoechste vergebene Nummer, und die naechste noch komplett freie Nummer -
// damit Colin beim Vergeben neuer IDs nicht aus Versehen eine schon verwendete Nummer fuer
// einen ANDEREN, neuen Trade wiederverwendet. Es wird bewusst nichts automatisch blockiert
// oder gewarnt - nur transparent angezeigt, Colin entscheidet selbst.
function wlTradeIdUebersicht(signale){
  const nutzung = new Map(); // tradeId (String) -> Map(asset -> Anzahl Signale)
  let hoechste = 0;
  signale.forEach(s => {
    const tid = s.tradeId != null ? String(s.tradeId).trim() : '';
    if (!tid) return;
    if (!nutzung.has(tid)) nutzung.set(tid, new Map());
    const m = nutzung.get(tid);
    m.set(s.asset, (m.get(s.asset) || 0) + 1);
    const n = Number(tid);
    if (Number.isFinite(n) && n > hoechste) hoechste = n;
  });
  let naechsteFrei = hoechste + 1;
  while (nutzung.has(String(naechsteFrei))) naechsteFrei++;
  return { nutzung, hoechste, naechsteFrei };
}

// MTF-Codes: 1=Only 1 TF, 2=2 TF ABER 12H+1D (Achtung), 4=2 TF normal (irgendwelche
// zwei TFs, keine 12H+1D-Kombi), 3=3 TF. Alle vier laufen inzwischen als eigene farbige
// Box ueber wlMtfWarnBadgeHtml statt als grauer Fliesstext (siehe dort) - WL_MTF_LABEL
// bleibt daher leer, wlSetupText/wlSetupRestText zeigen fuer mtf nichts mehr an.
const WL_MTF_LABEL = {};
// Kurzfassung des Setups fuer die Tabellenspalte, z.B. "Double · Multi-Asset · Bogen"
function wlSetupText(s){
  const teile = [];
  if (s.eventTyp) teile.push(WL_EVENT_LABEL[s.eventTyp] || s.eventTyp);
  if (WL_MTF_LABEL[s.mtf]) teile.push(WL_MTF_LABEL[s.mtf]);
  if (s.multiAsset) teile.push('Multi-Asset');
  if (s.form) teile.push(WL_FORM_LABEL[s.form] || s.form);
  if (s.bodenTyp) teile.push(WL_BODENTYP_LABEL[s.bodenTyp] || s.bodenTyp);
  return teile.join(' · ');
}
// Wie wlSetupText, aber ohne den Event-Typ - der bekommt in der Tabelle ein eigenes,
// farbiges Badge statt im grauen Fliesstext unterzugehen (siehe WL_EVENT_FARBEN).
function wlSetupRestText(s){
  const teile = [];
  if (WL_MTF_LABEL[s.mtf]) teile.push(WL_MTF_LABEL[s.mtf]);
  if (s.multiAsset) teile.push('Multi-Asset');
  if (s.form) teile.push(WL_FORM_LABEL[s.form] || s.form);
  if (s.bodenTyp) teile.push(WL_BODENTYP_LABEL[s.bodenTyp] || s.bodenTyp);
  return teile.join(' · ');
}
function wlEventBadgeHtml(s){
  if (!s.eventTyp) return '';
  const farbe = WL_EVENT_FARBEN[s.eventTyp];
  return '<span class="badge" style="background:transparent;border:1.5px solid '+farbe+';color:'+farbe+'">'+WL_EVENT_LABEL[s.eventTyp]+'</span>';
}
// Warnbadge fuer "Only One Time Frame" (mtf=1) und fuer die 12H+1D-Kombi (mtf=2) - beides
// Faelle, die zwar wie MTF-Konfluenz aussehen, aber nach Colins Regel nicht als echte
// Multi-Timeframe-Bestaetigung zaehlen, deshalb rot/orange statt im grauen Fliesstext.
function wlMtfWarnBadgeHtml(s){
  if (+s.mtf === 1) {
    return '<span class="badge" style="background:transparent;border:1.5px solid var(--red);color:var(--red)" title="Nur auf einem Timeframe aufgetaucht, von keinem weiteren bestätigt">Only 1 TF</span>';
  }
  if (+s.mtf === 2) {
    return '<span class="badge" style="background:transparent;border:1.5px solid var(--orange);color:var(--orange)" title="12H + 1D allein zählen nicht als echte Multi-Timeframe-Konfluenz, da beide zu eng korreliert sind">2 TF (12H+1D)</span>';
  }
  if (+s.mtf === 4) {
    return '<span class="badge" style="background:transparent;border:1.5px solid var(--lightblue);color:var(--lightblue)" title="Zwei Timeframes bestaetigen das gleiche Level (keine 12H+1D-Kombi)">MTF 2</span>';
  }
  if (+s.mtf === 3) {
    return '<span class="badge" style="background:transparent;border:1.5px solid var(--purple);color:var(--purple)" title="Drei Timeframes bestaetigen das gleiche Level">MTF 3</span>';
  }
  return '';
}

/* Tägliche BTC/USD-Schlusskurse (Binance BTCUSDT, ab 17.08.2017 = Handelsstart des Paares). */
const BTC_DAILY = [["2017-08-17",4285],["2017-08-18",4108],["2017-08-19",4140],["2017-08-20",4086],["2017-08-21",4016],["2017-08-22",4040],["2017-08-23",4114],["2017-08-24",4316],["2017-08-25",4281],["2017-08-26",4337],["2017-08-27",4310],["2017-08-28",4387],["2017-08-29",4587],["2017-08-30",4555],["2017-08-31",4725],["2017-09-01",4835],["2017-09-02",4472],["2017-09-03",4509],["2017-09-04",4100],["2017-09-05",4366],["2017-09-06",4620],["2017-09-07",4692],["2017-09-08",4283],["2017-09-09",4259],["2017-09-10",4130],["2017-09-11",4208],["2017-09-12",4164],["2017-09-13",3945],["2017-09-14",3189],["2017-09-15",3700],["2017-09-16",3715],["2017-09-17",3700],["2017-09-18",4035],["2017-09-19",3910],["2017-09-20",3900],["2017-09-21",3610],["2017-09-22",3596],["2017-09-23",3780],["2017-09-24",3660],["2017-09-25",3921],["2017-09-26",3882],["2017-09-27",4193],["2017-09-28",4174],["2017-09-29",4175],["2017-09-30",4379],["2017-10-01",4378],["2017-10-02",4380],["2017-10-03",4310],["2017-10-04",4209],["2017-10-05",4292],["2017-10-06",4369],["2017-10-07",4423],["2017-10-08",4640],["2017-10-09",4787],["2017-10-10",4783],["2017-10-11",4821],["2017-10-12",5430],["2017-10-13",5650],["2017-10-14",5870],["2017-10-15",5710],["2017-10-16",5760],["2017-10-17",5595],["2017-10-18",5512],["2017-10-19",5684],["2017-10-20",6010],["2017-10-21",6025],["2017-10-22",5950],["2017-10-23",5916],["2017-10-24",5477],["2017-10-25",5690],["2017-10-26",5862],["2017-10-27",5769],["2017-10-28",5720],["2017-10-29",6170],["2017-10-30",6120],["2017-10-31",6463],["2017-11-01",6754],["2017-11-02",7020],["2017-11-03",7115],["2017-11-04",7357],["2017-11-05",7345],["2017-11-06",6960],["2017-11-07",7064],["2017-11-08",7303],["2017-11-09",7080],["2017-11-10",6507],["2017-11-11",6245],["2017-11-12",5811],["2017-11-13",6466],["2017-11-14",6575],["2017-11-15",7240],["2017-11-16",7864],["2017-11-17",7699],["2017-11-18",7762],["2017-11-19",8038],["2017-11-20",8212],["2017-11-21",8120],["2017-11-22",8206],["2017-11-23",8020],["2017-11-24",8138],["2017-11-25",8700],["2017-11-26",9128],["2017-11-27",9650],["2017-11-28",9897],["2017-11-29",9688],["2017-11-30",9839],["2017-12-01",10783],["2017-12-02",10890],["2017-12-03",11165],["2017-12-04",11579],["2017-12-05",11700],["2017-12-06",13550],["2017-12-07",16599],["2017-12-08",15880],["2017-12-09",14656],["2017-12-10",14900],["2017-12-11",16588],["2017-12-12",16350],["2017-12-13",16033],["2017-12-14",16335],["2017-12-15",17540],["2017-12-16",19103],["2017-12-17",18860],["2017-12-18",18856],["2017-12-19",17295],["2017-12-20",16489],["2017-12-21",15493],["2017-12-22",13327],["2017-12-23",13300],["2017-12-24",13500],["2017-12-25",13699],["2017-12-26",15689],["2017-12-27",15460],["2017-12-28",14182],["2017-12-29",14379],["2017-12-30",12440],["2017-12-31",13716],["2018-01-01",13380],["2018-01-02",14675],["2018-01-03",14920],["2018-01-04",15060],["2018-01-05",16960],["2018-01-06",17070],["2018-01-07",16150],["2018-01-08",14903],["2018-01-09",14400],["2018-01-10",14907],["2018-01-11",13239],["2018-01-12",13740],["2018-01-13",14210],["2018-01-14",13475],["2018-01-15",13540],["2018-01-16",10900],["2018-01-17",10989],["2018-01-18",10962],["2018-01-19",11475],["2018-01-20",12800],["2018-01-21",11530],["2018-01-22",10760],["2018-01-23",10799],["2018-01-24",11350],["2018-01-25",11175],["2018-01-26",11089],["2018-01-27",11491],["2018-01-28",11880],["2018-01-29",11251],["2018-01-30",10238],["2018-01-31",10285],["2018-02-01",9225],["2018-02-02",8873],["2018-02-03",9200],["2018-02-04",8185],["2018-02-05",6940],["2018-02-06",7652],["2018-02-07",7599],["2018-02-08",7784],["2018-02-09",8684],["2018-02-10",8534],["2018-02-11",8064],["2018-02-12",8903],["2018-02-13",8540],["2018-02-14",9450],["2018-02-15",10000],["2018-02-16",10160],["2018-02-17",11040],["2018-02-18",10383],["2018-02-19",11153],["2018-02-20",11201],["2018-02-21",10438],["2018-02-22",9811],["2018-02-23",10131],["2018-02-24",9695],["2018-02-25",9590],["2018-02-26",10324],["2018-02-27",10569],["2018-02-28",10327],["2018-03-01",10920],["2018-03-02",11039],["2018-03-03",11464],["2018-03-04",11515],["2018-03-05",11454],["2018-03-06",10716],["2018-03-07",9910],["2018-03-08",9272],["2018-03-09",9227],["2018-03-10",8770],["2018-03-11",9534],["2018-03-12",9131],["2018-03-13",9150],["2018-03-14",8170],["2018-03-15",8241],["2018-03-16",8260],["2018-03-17",7825],["2018-03-18",8190],["2018-03-19",8600],["2018-03-20",8910],["2018-03-21",8885],["2018-03-22",8723],["2018-03-23",8898],["2018-03-24",8547],["2018-03-25",8470],["2018-03-26",8134],["2018-03-27",7796],["2018-03-28",7949],["2018-03-29",7090],["2018-03-30",6840],["2018-03-31",6924],["2018-04-01",6813],["2018-04-02",7056],["2018-04-03",7405],["2018-04-04",6796],["2018-04-05",6771],["2018-04-06",6601],["2018-04-07",6896],["2018-04-08",7018],["2018-04-09",6783],["2018-04-10",6844],["2018-04-11",6954],["2018-04-12",7923],["2018-04-13",7877],["2018-04-14",7999],["2018-04-15",8355],["2018-04-16",8065],["2018-04-17",7885],["2018-04-18",8173],["2018-04-19",8278],["2018-04-20",8857],["2018-04-21",8915],["2018-04-22",8787],["2018-04-23",8934],["2018-04-24",9620],["2018-04-25",8870],["2018-04-26",9266],["2018-04-27",8915],["2018-04-28",9348],["2018-04-29",9419],["2018-04-30",9246],["2018-05-01",9071],["2018-05-02",9248],["2018-05-03",9750],["2018-05-04",9714],["2018-05-05",9864],["2018-05-06",9659],["2018-05-07",9365],["2018-05-08",9188],["2018-05-09",9310],["2018-05-10",9002],["2018-05-11",8400],["2018-05-12",8466],["2018-05-13",8680],["2018-05-14",8663],["2018-05-15",8462],["2018-05-16",8330],["2018-05-17",8041],["2018-05-18",8240],["2018-05-19",8233],["2018-05-20",8527],["2018-05-21",8381],["2018-05-22",7977],["2018-05-23",7502],["2018-05-24",7575],["2018-05-25",7457],["2018-05-26",7334],["2018-05-27",7339],["2018-05-28",7099],["2018-05-29",7461],["2018-05-30",7376],["2018-05-31",7485],["2018-06-01",7521],["2018-06-02",7640],["2018-06-03",7714],["2018-06-04",7487],["2018-06-05",7625],["2018-06-06",7659],["2018-06-07",7691],["2018-06-08",7603],["2018-06-09",7492],["2018-06-10",6765],["2018-06-11",6872],["2018-06-12",6530],["2018-06-13",6293],["2018-06-14",6636],["2018-06-15",6389],["2018-06-16",6484],["2018-06-17",6450],["2018-06-18",6712],["2018-06-19",6741],["2018-06-20",6762],["2018-06-21",6719],["2018-06-22",6045],["2018-06-23",6150],["2018-06-24",6137],["2018-06-25",6252],["2018-06-26",6071],["2018-06-27",6134],["2018-06-28",5854],["2018-06-29",6198],["2018-06-30",6390],["2018-07-01",6357],["2018-07-02",6615],["2018-07-03",6514],["2018-07-04",6587],["2018-07-05",6529],["2018-07-06",6610],["2018-07-07",6757],["2018-07-08",6712],["2018-07-09",6662],["2018-07-10",6297],["2018-07-11",6378],["2018-07-12",6251],["2018-07-13",6215],["2018-07-14",6252],["2018-07-15",6353],["2018-07-16",6723],["2018-07-17",7317],["2018-07-18",7382],["2018-07-19",7466],["2018-07-20",7338],["2018-07-21",7399],["2018-07-22",7395],["2018-07-23",7721],["2018-07-24",8397],["2018-07-25",8176],["2018-07-26",7920],["2018-07-27",8189],["2018-07-28",8225],["2018-07-29",8211],["2018-07-30",8174],["2018-07-31",7731],["2018-08-01",7605],["2018-08-02",7526],["2018-08-03",7419],["2018-08-04",7010],["2018-08-05",7024],["2018-08-06",6935],["2018-08-07",6720],["2018-08-08",6285],["2018-08-09",6530],["2018-08-10",6144],["2018-08-11",6232],["2018-08-12",6308],["2018-08-13",6246],["2018-08-14",6188],["2018-08-15",6267],["2018-08-16",6312],["2018-08-17",6584],["2018-08-18",6388],["2018-08-19",6478],["2018-08-20",6255],["2018-08-21",6480],["2018-08-22",6361],["2018-08-23",6525],["2018-08-24",6682],["2018-08-25",6734],["2018-08-26",6700],["2018-08-27",6909],["2018-08-28",7076],["2018-08-29",7031],["2018-08-30",6985],["2018-08-31",7011],["2018-09-01",7200],["2018-09-02",7302],["2018-09-03",7263],["2018-09-04",7359],["2018-09-05",6700],["2018-09-06",6516],["2018-09-07",6396],["2018-09-08",6185],["2018-09-09",6251],["2018-09-10",6312],["2018-09-11",6295],["2018-09-12",6339],["2018-09-13",6487],["2018-09-14",6477],["2018-09-15",6515],["2018-09-16",6505],["2018-09-17",6249],["2018-09-18",6336],["2018-09-19",6392],["2018-09-20",6492],["2018-09-21",6759],["2018-09-22",6723],["2018-09-23",6708],["2018-09-24",6581],["2018-09-25",6448],["2018-09-26",6465],["2018-09-27",6689],["2018-09-28",6635],["2018-09-29",6596],["2018-09-30",6627],["2018-10-01",6612],["2018-10-02",6526],["2018-10-03",6510],["2018-10-04",6594],["2018-10-05",6636],["2018-10-06",6594],["2018-10-07",6615],["2018-10-08",6673],["2018-10-09",6657],["2018-10-10",6631],["2018-10-11",6253],["2018-10-12",6298],["2018-10-13",6333],["2018-10-14",6339],["2018-10-15",6752],["2018-10-16",6759],["2018-10-17",6741],["2018-10-18",6619],["2018-10-19",6529],["2018-10-20",6588],["2018-10-21",6590],["2018-10-22",6581],["2018-10-23",6554],["2018-10-24",6566],["2018-10-25",6528],["2018-10-26",6539],["2018-10-27",6506],["2018-10-28",6490],["2018-10-29",6344],["2018-10-30",6331],["2018-10-31",6372],["2018-11-01",6410],["2018-11-02",6434],["2018-11-03",6387],["2018-11-04",6486],["2018-11-05",6469],["2018-11-06",6519],["2018-11-07",6578],["2018-11-08",6480],["2018-11-09",6420],["2018-11-10",6433],["2018-11-11",6450],["2018-11-12",6453],["2018-11-13",6458],["2018-11-14",5922],["2018-11-15",5753],["2018-11-16",5656],["2018-11-17",5628],["2018-11-18",5662],["2018-11-19",4910],["2018-11-20",4559],["2018-11-21",4661],["2018-11-22",4370],["2018-11-23",4421],["2018-11-24",3932],["2018-11-25",4086],["2018-11-26",3862],["2018-11-27",3875],["2018-11-28",4265],["2018-11-29",4296],["2018-11-30",4041],["2018-12-01",4190],["2018-12-02",4161],["2018-12-03",3884],["2018-12-04",3952],["2018-12-05",3770],["2018-12-06",3509],["2018-12-07",3404],["2018-12-08",3411],["2018-12-09",3545],["2018-12-10",3433],["2018-12-11",3380],["2018-12-12",3445],["2018-12-13",3302],["2018-12-14",3224],["2018-12-15",3212],["2018-12-16",3229],["2018-12-17",3509],["2018-12-18",3653],["2018-12-19",3662],["2018-12-20",4050],["2018-12-21",3839],["2018-12-22",3949],["2018-12-23",3930],["2018-12-24",4008],["2018-12-25",3746],["2018-12-26",3778],["2018-12-27",3568],["2018-12-28",3839],["2018-12-29",3695],["2018-12-30",3802],["2018-12-31",3703],["2019-01-01",3797],["2019-01-02",3859],["2019-01-03",3767],["2019-01-04",3792],["2019-01-05",3771],["2019-01-06",3988],["2019-01-07",3975],["2019-01-08",3955],["2019-01-09",3967],["2019-01-10",3586],["2019-01-11",3601],["2019-01-12",3583],["2019-01-13",3477],["2019-01-14",3626],["2019-01-15",3553],["2019-01-16",3592],["2019-01-17",3616],["2019-01-18",3595],["2019-01-19",3665],["2019-01-20",3539],["2019-01-21",3527],["2019-01-22",3571],["2019-01-23",3553],["2019-01-24",3570],["2019-01-25",3565],["2019-01-26",3565],["2019-01-27",3551],["2019-01-28",3434],["2019-01-29",3411],["2019-01-30",3458],["2019-01-31",3434],["2019-02-01",3462],["2019-02-02",3505],["2019-02-03",3458],["2019-02-04",3463],["2019-02-05",3472],["2019-02-06",3405],["2019-02-07",3398],["2019-02-08",3659],["2019-02-09",3665],["2019-02-10",3680],["2019-02-11",3631],["2019-02-12",3631],["2019-02-13",3609],["2019-02-14",3591],["2019-02-15",3602],["2019-02-16",3618],["2019-02-17",3668],["2019-02-18",3899],["2019-02-19",3908],["2019-02-20",3970],["2019-02-21",3937],["2019-02-22",3962],["2019-02-23",4118],["2019-02-24",3744],["2019-02-25",3828],["2019-02-26",3809],["2019-02-27",3818],["2019-02-28",3814],["2019-03-01",3823],["2019-03-02",3820],["2019-03-03",3808],["2019-03-04",3715],["2019-03-05",3858],["2019-03-06",3862],["2019-03-07",3874],["2019-03-08",3865],["2019-03-09",3943],["2019-03-10",3917],["2019-03-11",3872],["2019-03-12",3883],["2019-03-13",3866],["2019-03-14",3877],["2019-03-15",3924],["2019-03-16",4006],["2019-03-17",3981],["2019-03-18",3988],["2019-03-19",4016],["2019-03-20",4043],["2019-03-21",3981],["2019-03-22",3987],["2019-03-23",4006],["2019-03-24",3992],["2019-03-25",3936],["2019-03-26",3949],["2019-03-27",4038],["2019-03-28",4028],["2019-03-29",4103],["2019-03-30",4107],["2019-03-31",4104],["2019-04-01",4145],["2019-04-02",4857],["2019-04-03",4933],["2019-04-04",4899],["2019-04-05",5005],["2019-04-06",5044],["2019-04-07",5170],["2019-04-08",5237],["2019-04-09",5150],["2019-04-10",5308],["2019-04-11",5017],["2019-04-12",5048],["2019-04-13",5045],["2019-04-14",5131],["2019-04-15",5025],["2019-04-16",5174],["2019-04-17",5203],["2019-04-18",5258],["2019-04-19",5259],["2019-04-20",5292],["2019-04-21",5256],["2019-04-22",5357],["2019-04-23",5493],["2019-04-24",5415],["2019-04-25",5220],["2019-04-26",5314],["2019-04-27",5296],["2019-04-28",5308],["2019-04-29",5238],["2019-04-30",5321],["2019-05-01",5383],["2019-05-02",5493],["2019-05-03",5773],["2019-05-04",5829],["2019-05-05",5776],["2019-05-06",5748],["2019-05-07",5846],["2019-05-08",5987],["2019-05-09",6209],["2019-05-10",6373],["2019-05-11",7076],["2019-05-12",6967],["2019-05-13",7791],["2019-05-14",7948],["2019-05-15",8170],["2019-05-16",7867],["2019-05-17",7355],["2019-05-18",7257],["2019-05-19",8148],["2019-05-20",7938],["2019-05-21",7905],["2019-05-22",7628],["2019-05-23",7852],["2019-05-24",7965],["2019-05-25",8025],["2019-05-26",8614],["2019-05-27",8756],["2019-05-28",8716],["2019-05-29",8646],["2019-05-30",8270],["2019-05-31",8555],["2019-06-01",8544],["2019-06-02",8726],["2019-06-03",8116],["2019-06-04",7687],["2019-06-05",7776],["2019-06-06",7787],["2019-06-07",7981],["2019-06-08",7894],["2019-06-09",7628],["2019-06-10",7983],["2019-06-11",7885],["2019-06-12",8128],["2019-06-13",8219],["2019-06-14",8650],["2019-06-15",8809],["2019-06-16",8953],["2019-06-17",9314],["2019-06-18",9082],["2019-06-19",9255],["2019-06-20",9517],["2019-06-21",10160],["2019-06-22",10730],["2019-06-23",10906],["2019-06-24",11057],["2019-06-25",11821],["2019-06-26",13094],["2019-06-27",11330],["2019-06-28",12401],["2019-06-29",11903],["2019-06-30",10854],["2019-07-01",10625],["2019-07-02",10843],["2019-07-03",11940],["2019-07-04",11146],["2019-07-05",10971],["2019-07-06",11256],["2019-07-07",11406],["2019-07-08",12239],["2019-07-09",12543],["2019-07-10",12108],["2019-07-11",11343],["2019-07-12",11757],["2019-07-13",11356],["2019-07-14",10174],["2019-07-15",10839],["2019-07-16",9440],["2019-07-17",9668],["2019-07-18",10627],["2019-07-19",10504],["2019-07-20",10740],["2019-07-21",10589],["2019-07-22",10340],["2019-07-23",9865],["2019-07-24",9763],["2019-07-25",9880],["2019-07-26",9824],["2019-07-27",9477],["2019-07-28",9542],["2019-07-29",9508],["2019-07-30",9574],["2019-07-31",10081],["2019-08-01",10375],["2019-08-02",10524],["2019-08-03",10817],["2019-08-04",10929],["2019-08-05",11829],["2019-08-06",11482],["2019-08-07",11975],["2019-08-08",12000],["2019-08-09",11880],["2019-08-10",11309],["2019-08-11",11550],["2019-08-12",11396],["2019-08-13",10893],["2019-08-14",10050],["2019-08-15",10294],["2019-08-16",10332],["2019-08-17",10216],["2019-08-18",10307],["2019-08-19",10916],["2019-08-20",10761],["2019-08-21",10143],["2019-08-22",10100],["2019-08-23",10390],["2019-08-24",10134],["2019-08-25",10143],["2019-08-26",10372],["2019-08-27",10185],["2019-08-28",9721],["2019-08-29",9498],["2019-08-30",9585],["2019-08-31",9587],["2019-09-01",9725],["2019-09-02",10340],["2019-09-03",10615],["2019-09-04",10567],["2019-09-05",10564],["2019-09-06",10299],["2019-09-07",10456],["2019-09-08",10381],["2019-09-09",10303],["2019-09-10",10098],["2019-09-11",10158],["2019-09-12",10415],["2019-09-13",10342],["2019-09-14",10335],["2019-09-15",10302],["2019-09-16",10251],["2019-09-17",10188],["2019-09-18",10157],["2019-09-19",10244],["2019-09-20",10169],["2019-09-21",9986],["2019-09-22",10029],["2019-09-23",9702],["2019-09-24",8493],["2019-09-25",8430],["2019-09-26",8064],["2019-09-27",8178],["2019-09-28",8199],["2019-09-29",8044],["2019-09-30",8289],["2019-10-01",8292],["2019-10-02",8360],["2019-10-03",8224],["2019-10-04",8137],["2019-10-05",8126],["2019-10-06",7854],["2019-10-07",8190],["2019-10-08",8168],["2019-10-09",8561],["2019-10-10",8558],["2019-10-11",8258],["2019-10-12",8300],["2019-10-13",8275],["2019-10-14",8348],["2019-10-15",8159],["2019-10-16",7992],["2019-10-17",8071],["2019-10-18",7947],["2019-10-19",7948],["2019-10-20",8223],["2019-10-21",8197],["2019-10-22",8020],["2019-10-23",7467],["2019-10-24",7412],["2019-10-25",8655],["2019-10-26",9230],["2019-10-27",9530],["2019-10-28",9205],["2019-10-29",9408],["2019-10-30",9155],["2019-10-31",9141],["2019-11-01",9232],["2019-11-02",9290],["2019-11-03",9195],["2019-11-04",9393],["2019-11-05",9309],["2019-11-06",9339],["2019-11-07",9216],["2019-11-08",8774],["2019-11-09",8809],["2019-11-10",9039],["2019-11-11",8733],["2019-11-12",8822],["2019-11-13",8777],["2019-11-14",8647],["2019-11-15",8472],["2019-11-16",8491],["2019-11-17",8502],["2019-11-18",8187],["2019-11-19",8134],["2019-11-20",8098],["2019-11-21",7628],["2019-11-22",7268],["2019-11-23",7312],["2019-11-24",6903],["2019-11-25",7110],["2019-11-26",7156],["2019-11-27",7509],["2019-11-28",7419],["2019-11-29",7740],["2019-11-30",7542],["2019-12-01",7391],["2019-12-02",7294],["2019-12-03",7293],["2019-12-04",7194],["2019-12-05",7389],["2019-12-06",7527],["2019-12-07",7488],["2019-12-08",7510],["2019-12-09",7339],["2019-12-10",7224],["2019-12-11",7210],["2019-12-12",7198],["2019-12-13",7258],["2019-12-14",7064],["2019-12-15",7119],["2019-12-16",6892],["2019-12-17",6624],["2019-12-18",7278],["2019-12-19",7150],["2019-12-20",7188],["2019-12-21",7133],["2019-12-22",7501],["2019-12-23",7317],["2019-12-24",7256],["2019-12-25",7205],["2019-12-26",7202],["2019-12-27",7255],["2019-12-28",7316],["2019-12-29",7388],["2019-12-30",7246],["2019-12-31",7195],["2020-01-01",7201],["2020-01-02",6966],["2020-01-03",7345],["2020-01-04",7354],["2020-01-05",7359],["2020-01-06",7758],["2020-01-07",8145],["2020-01-08",8056],["2020-01-09",7818],["2020-01-10",8197],["2020-01-11",8020],["2020-01-12",8185],["2020-01-13",8110],["2020-01-14",8810],["2020-01-15",8821],["2020-01-16",8720],["2020-01-17",8913],["2020-01-18",8916],["2020-01-19",8702],["2020-01-20",8642],["2020-01-21",8736],["2020-01-22",8682],["2020-01-23",8405],["2020-01-24",8439],["2020-01-25",8341],["2020-01-26",8615],["2020-01-27",8908],["2020-01-28",9374],["2020-01-29",9302],["2020-01-30",9513],["2020-01-31",9353],["2020-02-01",9385],["2020-02-02",9332],["2020-02-03",9292],["2020-02-04",9197],["2020-02-05",9612],["2020-02-06",9772],["2020-02-07",9814],["2020-02-08",9895],["2020-02-09",10152],["2020-02-10",9852],["2020-02-11",10223],["2020-02-12",10326],["2020-02-13",10230],["2020-02-14",10344],["2020-02-15",9905],["2020-02-16",9917],["2020-02-17",9706],["2020-02-18",10165],["2020-02-19",9594],["2020-02-20",9596],["2020-02-21",9677],["2020-02-22",9651],["2020-02-23",9936],["2020-02-24",9656],["2020-02-25",9316],["2020-02-26",8785],["2020-02-27",8823],["2020-02-28",8693],["2020-02-29",8524],["2020-03-01",8532],["2020-03-02",8915],["2020-03-03",8760],["2020-03-04",8751],["2020-03-05",9055],["2020-03-06",9132],["2020-03-07",8887],["2020-03-08",8033],["2020-03-09",7930],["2020-03-10",7895],["2020-03-11",7935],["2020-03-12",4800],["2020-03-13",5579],["2020-03-14",5172],["2020-03-15",5361],["2020-03-16",5029],["2020-03-17",5313],["2020-03-18",5393],["2020-03-19",6162],["2020-03-20",6208],["2020-03-21",6187],["2020-03-22",5816],["2020-03-23",6467],["2020-03-24",6745],["2020-03-25",6677],["2020-03-26",6737],["2020-03-27",6359],["2020-03-28",6237],["2020-03-29",5881],["2020-03-30",6394],["2020-03-31",6410],["2020-04-01",6643],["2020-04-02",6794],["2020-04-03",6734],["2020-04-04",6857],["2020-04-05",6773],["2020-04-06",7330],["2020-04-07",7197],["2020-04-08",7361],["2020-04-09",7284],["2020-04-10",6859],["2020-04-11",6877],["2020-04-12",6904],["2020-04-13",6838],["2020-04-14",6869],["2020-04-15",6621],["2020-04-16",7102],["2020-04-17",7028],["2020-04-18",7249],["2020-04-19",7121],["2020-04-20",6827],["2020-04-21",6841],["2020-04-22",7125],["2020-04-23",7482],["2020-04-24",7505],["2020-04-25",7539],["2020-04-26",7693],["2020-04-27",7775],["2020-04-28",7739],["2020-04-29",8779],["2020-04-30",8620],["2020-05-01",8827],["2020-05-02",8972],["2020-05-03",8894],["2020-05-04",8872],["2020-05-05",9022],["2020-05-06",9143],["2020-05-07",9986],["2020-05-08",9800],["2020-05-09",9539],["2020-05-10",8723],["2020-05-11",8562],["2020-05-12",8811],["2020-05-13",9309],["2020-05-14",9792],["2020-05-15",9316],["2020-05-16",9381],["2020-05-17",9680],["2020-05-18",9734],["2020-05-19",9776],["2020-05-20",9511],["2020-05-21",9069],["2020-05-22",9170],["2020-05-23",9179],["2020-05-24",8720],["2020-05-25",8900],["2020-05-26",8841],["2020-05-27",9204],["2020-05-28",9576],["2020-05-29",9427],["2020-05-30",9698],["2020-05-31",9448],["2020-06-01",10201],["2020-06-02",9518],["2020-06-03",9666],["2020-06-04",9789],["2020-06-05",9621],["2020-06-06",9666],["2020-06-07",9747],["2020-06-08",9782],["2020-06-09",9772],["2020-06-10",9885],["2020-06-11",9280],["2020-06-12",9465],["2020-06-13",9473],["2020-06-14",9342],["2020-06-15",9426],["2020-06-16",9526],["2020-06-17",9465],["2020-06-18",9386],["2020-06-19",9310],["2020-06-20",9359],["2020-06-21",9295],["2020-06-22",9686],["2020-06-23",9625],["2020-06-24",9296],["2020-06-25",9249],["2020-06-26",9162],["2020-06-27",9012],["2020-06-28",9116],["2020-06-29",9193],["2020-06-30",9139],["2020-07-01",9232],["2020-07-02",9087],["2020-07-03",9058],["2020-07-04",9135],["2020-07-05",9069],["2020-07-06",9344],["2020-07-07",9257],["2020-07-08",9436],["2020-07-09",9232],["2020-07-10",9288],["2020-07-11",9234],["2020-07-12",9303],["2020-07-13",9243],["2020-07-14",9256],["2020-07-15",9198],["2020-07-16",9134],["2020-07-17",9154],["2020-07-18",9170],["2020-07-19",9209],["2020-07-20",9161],["2020-07-21",9390],["2020-07-22",9518],["2020-07-23",9603],["2020-07-24",9538],["2020-07-25",9700],["2020-07-26",9932],["2020-07-27",11030],["2020-07-28",10906],["2020-07-29",11101],["2020-07-30",11100],["2020-07-31",11335],["2020-08-01",11801],["2020-08-02",11071],["2020-08-03",11220],["2020-08-04",11192],["2020-08-05",11745],["2020-08-06",11762],["2020-08-07",11594],["2020-08-08",11761],["2020-08-09",11682],["2020-08-10",11893],["2020-08-11",11392],["2020-08-12",11564],["2020-08-13",11780],["2020-08-14",11761],["2020-08-15",11852],["2020-08-16",11911],["2020-08-17",12281],["2020-08-18",11945],["2020-08-19",11755],["2020-08-20",11854],["2020-08-21",11531],["2020-08-22",11663],["2020-08-23",11648],["2020-08-24",11748],["2020-08-25",11318],["2020-08-26",11461],["2020-08-27",11330],["2020-08-28",11527],["2020-08-29",11466],["2020-08-30",11711],["2020-08-31",11650],["2020-09-01",11922],["2020-09-02",11389],["2020-09-03",10141],["2020-09-04",10446],["2020-09-05",10167],["2020-09-06",10256],["2020-09-07",10373],["2020-09-08",10127],["2020-09-09",10219],["2020-09-10",10337],["2020-09-11",10388],["2020-09-12",10441],["2020-09-13",10333],["2020-09-14",10672],["2020-09-15",10785],["2020-09-16",10954],["2020-09-17",10940],["2020-09-18",10933],["2020-09-19",11081],["2020-09-20",10920],["2020-09-21",10417],["2020-09-22",10530],["2020-09-23",10241],["2020-09-24",10736],["2020-09-25",10687],["2020-09-26",10729],["2020-09-27",10774],["2020-09-28",10696],["2020-09-29",10840],["2020-09-30",10777],["2020-10-01",10619],["2020-10-02",10570],["2020-10-03",10542],["2020-10-04",10667],["2020-10-05",10792],["2020-10-06",10600],["2020-10-07",10666],["2020-10-08",10926],["2020-10-09",11051],["2020-10-10",11293],["2020-10-11",11369],["2020-10-12",11528],["2020-10-13",11421],["2020-10-14",11418],["2020-10-15",11505],["2020-10-16",11319],["2020-10-17",11360],["2020-10-18",11503],["2020-10-19",11751],["2020-10-20",11910],["2020-10-21",12781],["2020-10-22",12969],["2020-10-23",12923],["2020-10-24",13112],["2020-10-25",13029],["2020-10-26",13052],["2020-10-27",13636],["2020-10-28",13266],["2020-10-29",13456],["2020-10-30",13560],["2020-10-31",13791],["2020-11-01",13762],["2020-11-02",13549],["2020-11-03",14024],["2020-11-04",14144],["2020-11-05",15590],["2020-11-06",15580],["2020-11-07",14818],["2020-11-08",15475],["2020-11-09",15328],["2020-11-10",15297],["2020-11-11",15684],["2020-11-12",16292],["2020-11-13",16321],["2020-11-14",16070],["2020-11-15",15957],["2020-11-16",16714],["2020-11-17",17659],["2020-11-18",17776],["2020-11-19",17803],["2020-11-20",18656],["2020-11-21",18704],["2020-11-22",18414],["2020-11-23",18368],["2020-11-24",19160],["2020-11-25",18719],["2020-11-26",17149],["2020-11-27",17140],["2020-11-28",17720],["2020-11-29",18185],["2020-11-30",19696],["2020-12-01",18765],["2020-12-02",19204],["2020-12-03",19422],["2020-12-04",18651],["2020-12-05",19148],["2020-12-06",19359],["2020-12-07",19167],["2020-12-08",18324],["2020-12-09",18541],["2020-12-10",18255],["2020-12-11",18037],["2020-12-12",18809],["2020-12-13",19175],["2020-12-14",19273],["2020-12-15",19426],["2020-12-16",21336],["2020-12-17",22797],["2020-12-18",23107],["2020-12-19",23822],["2020-12-20",23456],["2020-12-21",22720],["2020-12-22",23811],["2020-12-23",23233],["2020-12-24",23729],["2020-12-25",24712],["2020-12-26",26493],["2020-12-27",26282],["2020-12-28",27079],["2020-12-29",27385],["2020-12-30",28876],["2020-12-31",28924],["2021-01-01",29332],["2021-01-02",32178],["2021-01-03",33000],["2021-01-04",31989],["2021-01-05",33950],["2021-01-06",36769],["2021-01-07",39432],["2021-01-08",40583],["2021-01-09",40088],["2021-01-10",38150],["2021-01-11",35404],["2021-01-12",34051],["2021-01-13",37371],["2021-01-14",39144],["2021-01-15",36742],["2021-01-16",35995],["2021-01-17",35829],["2021-01-18",36631],["2021-01-19",35891],["2021-01-20",35468],["2021-01-21",30850],["2021-01-22",32945],["2021-01-23",32078],["2021-01-24",32260],["2021-01-25",32254],["2021-01-26",32468],["2021-01-27",30366],["2021-01-28",33365],["2021-01-29",34252],["2021-01-30",34263],["2021-01-31",33093],["2021-02-01",33526],["2021-02-02",35466],["2021-02-03",37619],["2021-02-04",36937],["2021-02-05",38290],["2021-02-06",39187],["2021-02-07",38796],["2021-02-08",46375],["2021-02-09",46420],["2021-02-10",44808],["2021-02-11",47970],["2021-02-12",47288],["2021-02-13",47154],["2021-02-14",48578],["2021-02-15",47911],["2021-02-16",49133],["2021-02-17",52120],["2021-02-18",51553],["2021-02-19",55906],["2021-02-20",55841],["2021-02-21",57409],["2021-02-22",54088],["2021-02-23",48891],["2021-02-24",49676],["2021-02-25",47074],["2021-02-26",46277],["2021-02-27",46106],["2021-02-28",45136],["2021-03-01",49587],["2021-03-02",48441],["2021-03-03",50349],["2021-03-04",48374],["2021-03-05",48752],["2021-03-06",48882],["2021-03-07",50972],["2021-03-08",52375],["2021-03-09",54884],["2021-03-10",55852],["2021-03-11",57773],["2021-03-12",57222],["2021-03-13",61188],["2021-03-14",58968],["2021-03-15",55605],["2021-03-16",56901],["2021-03-17",58913],["2021-03-18",57648],["2021-03-19",58030],["2021-03-20",58102],["2021-03-21",57352],["2021-03-22",54083],["2021-03-23",54341],["2021-03-24",52304],["2021-03-25",51294],["2021-03-26",55026],["2021-03-27",55817],["2021-03-28",55778],["2021-03-29",57635],["2021-03-30",58747],["2021-03-31",58741],["2021-04-01",58720],["2021-04-02",58950],["2021-04-03",57052],["2021-04-04",58202],["2021-04-05",59130],["2021-04-06",57991],["2021-04-07",55953],["2021-04-08",58078],["2021-04-09",58143],["2021-04-10",59769],["2021-04-11",60002],["2021-04-12",59860],["2021-04-13",63575],["2021-04-14",62960],["2021-04-15",63160],["2021-04-16",61335],["2021-04-17",60007],["2021-04-18",56150],["2021-04-19",55633],["2021-04-20",56425],["2021-04-21",53788],["2021-04-22",51691],["2021-04-23",51125],["2021-04-24",50048],["2021-04-25",49067],["2021-04-26",54001],["2021-04-27",55012],["2021-04-28",54846],["2021-04-29",53555],["2021-04-30",57694],["2021-05-01",57800],["2021-05-02",56578],["2021-05-03",57169],["2021-05-04",53200],["2021-05-05",57436],["2021-05-06",56394],["2021-05-07",57315],["2021-05-08",58862],["2021-05-09",58241],["2021-05-10",55816],["2021-05-11",56670],["2021-05-12",49631],["2021-05-13",49671],["2021-05-14",49841],["2021-05-15",46763],["2021-05-16",46432],["2021-05-17",43538],["2021-05-18",42850],["2021-05-19",36690],["2021-05-20",40527],["2021-05-21",37252],["2021-05-22",37450],["2021-05-23",34655],["2021-05-24",38796],["2021-05-25",38325],["2021-05-26",39242],["2021-05-27",38530],["2021-05-28",35663],["2021-05-29",34605],["2021-05-30",35641],["2021-05-31",37254],["2021-06-01",36693],["2021-06-02",37569],["2021-06-03",39247],["2021-06-04",36829],["2021-06-05",35513],["2021-06-06",35796],["2021-06-07",33553],["2021-06-08",33381],["2021-06-09",37388],["2021-06-10",36676],["2021-06-11",37332],["2021-06-12",35546],["2021-06-13",39021],["2021-06-14",40516],["2021-06-15",40144],["2021-06-16",38349],["2021-06-17",38093],["2021-06-18",35820],["2021-06-19",35484],["2021-06-20",35600],["2021-06-21",31609],["2021-06-22",32510],["2021-06-23",33678],["2021-06-24",34663],["2021-06-25",31584],["2021-06-26",32284],["2021-06-27",34700],["2021-06-28",34495],["2021-06-29",35912],["2021-06-30",35045],["2021-07-01",33505],["2021-07-02",33787],["2021-07-03",34669],["2021-07-04",35287],["2021-07-05",33690],["2021-07-06",34220],["2021-07-07",33862],["2021-07-08",32876],["2021-07-09",33816],["2021-07-10",33503],["2021-07-11",34259],["2021-07-12",33087],["2021-07-13",32730],["2021-07-14",32820],["2021-07-15",31880],["2021-07-16",31384],["2021-07-17",31520],["2021-07-18",31779],["2021-07-19",30840],["2021-07-20",29790],["2021-07-21",32145],["2021-07-22",32288],["2021-07-23",33634],["2021-07-24",34258],["2021-07-25",35381],["2021-07-26",37238],["2021-07-27",39458],["2021-07-28",40020],["2021-07-29",40016],["2021-07-30",42206],["2021-07-31",41462],["2021-08-01",39845],["2021-08-02",39148],["2021-08-03",38207],["2021-08-04",39723],["2021-08-05",40862],["2021-08-06",42837],["2021-08-07",44573],["2021-08-08",43794],["2021-08-09",46253],["2021-08-10",45585],["2021-08-11",45511],["2021-08-12",44399],["2021-08-13",47800],["2021-08-14",47069],["2021-08-15",46974],["2021-08-16",45901],["2021-08-17",44696],["2021-08-18",44705],["2021-08-19",46761],["2021-08-20",49322],["2021-08-21",48822],["2021-08-22",49239],["2021-08-23",49489],["2021-08-24",47674],["2021-08-25",48973],["2021-08-26",46844],["2021-08-27",49070],["2021-08-28",48895],["2021-08-29",48768],["2021-08-30",46983],["2021-08-31",47101],["2021-09-01",48811],["2021-09-02",49247],["2021-09-03",49999],["2021-09-04",49916],["2021-09-05",51757],["2021-09-06",52664],["2021-09-07",46864],["2021-09-08",46048],["2021-09-09",46395],["2021-09-10",44851],["2021-09-11",45174],["2021-09-12",46025],["2021-09-13",44941],["2021-09-14",47112],["2021-09-15",48121],["2021-09-16",47738],["2021-09-17",47300],["2021-09-18",48293],["2021-09-19",47242],["2021-09-20",43016],["2021-09-21",40734],["2021-09-22",43544],["2021-09-23",44865],["2021-09-24",42811],["2021-09-25",42671],["2021-09-26",43161],["2021-09-27",42147],["2021-09-28",41027],["2021-09-29",41524],["2021-09-30",43824],["2021-10-01",48142],["2021-10-02",47635],["2021-10-03",48200],["2021-10-04",49225],["2021-10-05",51472],["2021-10-06",55315],["2021-10-07",53785],["2021-10-08",53951],["2021-10-09",54950],["2021-10-10",54659],["2021-10-11",57471],["2021-10-12",55997],["2021-10-13",57367],["2021-10-14",57348],["2021-10-15",61672],["2021-10-16",60876],["2021-10-17",61528],["2021-10-18",62010],["2021-10-19",64281],["2021-10-20",66001],["2021-10-21",62193],["2021-10-22",60688],["2021-10-23",61287],["2021-10-24",60852],["2021-10-25",63079],["2021-10-26",60329],["2021-10-27",58413],["2021-10-28",60576],["2021-10-29",62254],["2021-10-30",61859],["2021-10-31",61300],["2021-11-01",60911],["2021-11-02",63220],["2021-11-03",62896],["2021-11-04",61395],["2021-11-05",60937],["2021-11-06",61471],["2021-11-07",63274],["2021-11-08",67526],["2021-11-09",66948],["2021-11-10",64882],["2021-11-11",64774],["2021-11-12",64122],["2021-11-13",64380],["2021-11-14",65519],["2021-11-15",63607],["2021-11-16",60059],["2021-11-17",60345],["2021-11-18",56892],["2021-11-19",58052],["2021-11-20",59708],["2021-11-21",58622],["2021-11-22",56247],["2021-11-23",57541],["2021-11-24",57138],["2021-11-25",58960],["2021-11-26",53727],["2021-11-27",54721],["2021-11-28",57275],["2021-11-29",57776],["2021-11-30",56951],["2021-12-01",57184],["2021-12-02",56480],["2021-12-03",53601],["2021-12-04",49152],["2021-12-05",49396],["2021-12-06",50442],["2021-12-07",50589],["2021-12-08",50471],["2021-12-09",47546],["2021-12-10",47141],["2021-12-11",49390],["2021-12-12",50054],["2021-12-13",46703],["2021-12-14",48343],["2021-12-15",48865],["2021-12-16",47632],["2021-12-17",46131],["2021-12-18",46834],["2021-12-19",46681],["2021-12-20",46914],["2021-12-21",48890],["2021-12-22",48588],["2021-12-23",50839],["2021-12-24",50820],["2021-12-25",50400],["2021-12-26",50775],["2021-12-27",50701],["2021-12-28",47544],["2021-12-29",46465],["2021-12-30",47121],["2021-12-31",46217],["2022-01-01",47723],["2022-01-02",47286],["2022-01-03",46446],["2022-01-04",45832],["2022-01-05",43451],["2022-01-06",43082],["2022-01-07",41566],["2022-01-08",41680],["2022-01-09",41865],["2022-01-10",41822],["2022-01-11",42729],["2022-01-12",43903],["2022-01-13",42560],["2022-01-14",43060],["2022-01-15",43084],["2022-01-16",43072],["2022-01-17",42202],["2022-01-18",42352],["2022-01-19",41660],["2022-01-20",40681],["2022-01-21",36445],["2022-01-22",35071],["2022-01-23",36245],["2022-01-24",36660],["2022-01-25",36958],["2022-01-26",36809],["2022-01-27",37160],["2022-01-28",37717],["2022-01-29",38167],["2022-01-30",37882],["2022-01-31",38467],["2022-02-01",38695],["2022-02-02",36896],["2022-02-03",37312],["2022-02-04",41574],["2022-02-05",41383],["2022-02-06",42381],["2022-02-07",43840],["2022-02-08",44043],["2022-02-09",44373],["2022-02-10",43495],["2022-02-11",42374],["2022-02-12",42218],["2022-02-13",42054],["2022-02-14",42536],["2022-02-15",44545],["2022-02-16",43874],["2022-02-17",40516],["2022-02-18",39974],["2022-02-19",40079],["2022-02-20",38387],["2022-02-21",37008],["2022-02-22",38230],["2022-02-23",37250],["2022-02-24",38327],["2022-02-25",39219],["2022-02-26",39117],["2022-02-27",37699],["2022-02-28",43160],["2022-03-01",44421],["2022-03-02",43893],["2022-03-03",42454],["2022-03-04",39149],["2022-03-05",39398],["2022-03-06",38421],["2022-03-07",37988],["2022-03-08",38731],["2022-03-09",41942],["2022-03-10",39422],["2022-03-11",38730],["2022-03-12",38807],["2022-03-13",37777],["2022-03-14",39671],["2022-03-15",39280],["2022-03-16",41114],["2022-03-17",40918],["2022-03-18",41758],["2022-03-19",42201],["2022-03-20",41262],["2022-03-21",41002],["2022-03-22",42364],["2022-03-23",42883],["2022-03-24",43991],["2022-03-25",44313],["2022-03-26",44511],["2022-03-27",46828],["2022-03-28",47122],["2022-03-29",47435],["2022-03-30",47068],["2022-03-31",45510],["2022-04-01",46283],["2022-04-02",45811],["2022-04-03",46407],["2022-04-04",46581],["2022-04-05",45498],["2022-04-06",43170],["2022-04-07",43444],["2022-04-08",42252],["2022-04-09",42754],["2022-04-10",42159],["2022-04-11",39530],["2022-04-12",40075],["2022-04-13",41148],["2022-04-14",39942],["2022-04-15",40552],["2022-04-16",40379],["2022-04-17",39678],["2022-04-18",40801],["2022-04-19",41493],["2022-04-20",41358],["2022-04-21",40480],["2022-04-22",39709],["2022-04-23",39442],["2022-04-24",39450],["2022-04-25",40426],["2022-04-26",38113],["2022-04-27",39236],["2022-04-28",39742],["2022-04-29",38596],["2022-04-30",37631],["2022-05-01",38468],["2022-05-02",38525],["2022-05-03",37729],["2022-05-04",39690],["2022-05-05",36553],["2022-05-06",36014],["2022-05-07",35472],["2022-05-08",34038],["2022-05-09",30076],["2022-05-10",31017],["2022-05-11",29104],["2022-05-12",29030],["2022-05-13",29287],["2022-05-14",30087],["2022-05-15",31329],["2022-05-16",29874],["2022-05-17",30445],["2022-05-18",28715],["2022-05-19",30319],["2022-05-20",29201],["2022-05-21",29445],["2022-05-22",30294],["2022-05-23",29109],["2022-05-24",29655],["2022-05-25",29542],["2022-05-26",29201],["2022-05-27",28630],["2022-05-28",29031],["2022-05-29",29468],["2022-05-30",31734],["2022-05-31",31801],["2022-06-01",29806],["2022-06-02",30453],["2022-06-03",29700],["2022-06-04",29864],["2022-06-05",29919],["2022-06-06",31373],["2022-06-07",31125],["2022-06-08",30205],["2022-06-09",30110],["2022-06-10",29092],["2022-06-11",28425],["2022-06-12",26575],["2022-06-13",22487],["2022-06-14",22136],["2022-06-15",22584],["2022-06-16",20401],["2022-06-17",20469],["2022-06-18",18971],["2022-06-19",20574],["2022-06-20",20574],["2022-06-21",20724],["2022-06-22",19988],["2022-06-23",21110],["2022-06-24",21238],["2022-06-25",21491],["2022-06-26",21038],["2022-06-27",20743],["2022-06-28",20281],["2022-06-29",20123],["2022-06-30",19942],["2022-07-01",19280],["2022-07-02",19253],["2022-07-03",19316],["2022-07-04",20237],["2022-07-05",20176],["2022-07-06",20565],["2022-07-07",21625],["2022-07-08",21595],["2022-07-09",21592],["2022-07-10",20862],["2022-07-11",19964],["2022-07-12",19329],["2022-07-13",20235],["2022-07-14",20589],["2022-07-15",20830],["2022-07-16",21196],["2022-07-17",20798],["2022-07-18",22433],["2022-07-19",23397],["2022-07-20",23223],["2022-07-21",23152],["2022-07-22",22685],["2022-07-23",22451],["2022-07-24",22580],["2022-07-25",21311],["2022-07-26",21255],["2022-07-27",22952],["2022-07-28",23843],["2022-07-29",23774],["2022-07-30",23644],["2022-07-31",23293],["2022-08-01",23268],["2022-08-02",22988],["2022-08-03",22818],["2022-08-04",22623],["2022-08-05",23312],["2022-08-06",22954],["2022-08-07",23174],["2022-08-08",23810],["2022-08-09",23150],["2022-08-10",23954],["2022-08-11",23934],["2022-08-12",24404],["2022-08-13",24441],["2022-08-14",24305],["2022-08-15",24095],["2022-08-16",23855],["2022-08-17",23343],["2022-08-18",23191],["2022-08-19",20834],["2022-08-20",21140],["2022-08-21",21516],["2022-08-22",21400],["2022-08-23",21529],["2022-08-24",21368],["2022-08-25",21559],["2022-08-26",20241],["2022-08-27",20038],["2022-08-28",19556],["2022-08-29",20286],["2022-08-30",19812],["2022-08-31",20050],["2022-09-01",20131],["2022-09-02",19952],["2022-09-03",19832],["2022-09-04",20000],["2022-09-05",19797],["2022-09-06",18791],["2022-09-07",19293],["2022-09-08",19320],["2022-09-09",21360],["2022-09-10",21648],["2022-09-11",21827],["2022-09-12",22396],["2022-09-13",20174],["2022-09-14",20227],["2022-09-15",19702],["2022-09-16",19803],["2022-09-17",20114],["2022-09-18",19416],["2022-09-19",19537],["2022-09-20",18875],["2022-09-21",18461],["2022-09-22",19402],["2022-09-23",19290],["2022-09-24",18920],["2022-09-25",18807],["2022-09-26",19228],["2022-09-27",19079],["2022-09-28",19413],["2022-09-29",19592],["2022-09-30",19423],["2022-10-01",19311],["2022-10-02",19057],["2022-10-03",19629],["2022-10-04",20338],["2022-10-05",20158],["2022-10-06",19961],["2022-10-07",19530],["2022-10-08",19418],["2022-10-09",19439],["2022-10-10",19132],["2022-10-11",19060],["2022-10-12",19156],["2022-10-13",19375],["2022-10-14",19177],["2022-10-15",19069],["2022-10-16",19263],["2022-10-17",19550],["2022-10-18",19327],["2022-10-19",19124],["2022-10-20",19042],["2022-10-21",19164],["2022-10-22",19204],["2022-10-23",19570],["2022-10-24",19330],["2022-10-25",20080],["2022-10-26",20772],["2022-10-27",20295],["2022-10-28",20592],["2022-10-29",20810],["2022-10-30",20627],["2022-10-31",20491],["2022-11-01",20484],["2022-11-02",20152],["2022-11-03",20208],["2022-11-04",21149],["2022-11-05",21299],["2022-11-06",20906],["2022-11-07",20591],["2022-11-08",18547],["2022-11-09",15923],["2022-11-10",17601],["2022-11-11",17070],["2022-11-12",16812],["2022-11-13",16330],["2022-11-14",16619],["2022-11-15",16901],["2022-11-16",16663],["2022-11-17",16693],["2022-11-18",16700],["2022-11-19",16701],["2022-11-20",16280],["2022-11-21",15781],["2022-11-22",16227],["2022-11-23",16603],["2022-11-24",16599],["2022-11-25",16522],["2022-11-26",16459],["2022-11-27",16429],["2022-11-28",16213],["2022-11-29",16443],["2022-11-30",17164],["2022-12-01",16977],["2022-12-02",17093],["2022-12-03",16885],["2022-12-04",17106],["2022-12-05",16966],["2022-12-06",17089],["2022-12-07",16837],["2022-12-08",17224],["2022-12-09",17129],["2022-12-10",17127],["2022-12-11",17085],["2022-12-12",17210],["2022-12-13",17775],["2022-12-14",17803],["2022-12-15",17356],["2022-12-16",16632],["2022-12-17",16777],["2022-12-18",16738],["2022-12-19",16439],["2022-12-20",16896],["2022-12-21",16825],["2022-12-22",16821],["2022-12-23",16778],["2022-12-24",16836],["2022-12-25",16832],["2022-12-26",16919],["2022-12-27",16706],["2022-12-28",16547],["2022-12-29",16633],["2022-12-30",16607],["2022-12-31",16542],["2023-01-01",16617],["2023-01-02",16673],["2023-01-03",16675],["2023-01-04",16850],["2023-01-05",16832],["2023-01-06",16951],["2023-01-07",16944],["2023-01-08",17128],["2023-01-09",17178],["2023-01-10",17441],["2023-01-11",17943],["2023-01-12",18847],["2023-01-13",19930],["2023-01-14",20955],["2023-01-15",20872],["2023-01-16",21186],["2023-01-17",21135],["2023-01-18",20677],["2023-01-19",21072],["2023-01-20",22667],["2023-01-21",22784],["2023-01-22",22708],["2023-01-23",22916],["2023-01-24",22633],["2023-01-25",23061],["2023-01-26",23010],["2023-01-27",23074],["2023-01-28",23023],["2023-01-29",23742],["2023-01-30",22826],["2023-01-31",23125],["2023-02-01",23733],["2023-02-02",23489],["2023-02-03",23432],["2023-02-04",23327],["2023-02-05",22933],["2023-02-06",22763],["2023-02-07",23240],["2023-02-08",22963],["2023-02-09",21796],["2023-02-10",21625],["2023-02-11",21863],["2023-02-12",21784],["2023-02-13",21774],["2023-02-14",22200],["2023-02-15",24324],["2023-02-16",23518],["2023-02-17",24570],["2023-02-18",24632],["2023-02-19",24272],["2023-02-20",24842],["2023-02-21",24452],["2023-02-22",24182],["2023-02-23",23940],["2023-02-24",23185],["2023-02-25",23157],["2023-02-26",23555],["2023-02-27",23492],["2023-02-28",23142],["2023-03-01",23629],["2023-03-02",23465],["2023-03-03",22354],["2023-03-04",22347],["2023-03-05",22430],["2023-03-06",22410],["2023-03-07",22198],["2023-03-08",21705],["2023-03-09",20362],["2023-03-10",20151],["2023-03-11",20456],["2023-03-12",21997],["2023-03-13",24113],["2023-03-14",24670],["2023-03-15",24286],["2023-03-16",24999],["2023-03-17",27395],["2023-03-18",26907],["2023-03-19",27973],["2023-03-20",27717],["2023-03-21",28105],["2023-03-22",27251],["2023-03-23",28295],["2023-03-24",27454],["2023-03-25",27463],["2023-03-26",27968],["2023-03-27",27125],["2023-03-28",27261],["2023-03-29",28349],["2023-03-30",28029],["2023-03-31",28465],["2023-04-01",28453],["2023-04-02",28172],["2023-04-03",27800],["2023-04-04",28165],["2023-04-05",28170],["2023-04-06",28034],["2023-04-07",27906],["2023-04-08",27938],["2023-04-09",28324],["2023-04-10",29637],["2023-04-11",30200],["2023-04-12",29888],["2023-04-13",30374],["2023-04-14",30467],["2023-04-15",30295],["2023-04-16",30305],["2023-04-17",29430],["2023-04-18",30380],["2023-04-19",28797],["2023-04-20",28244],["2023-04-21",27263],["2023-04-22",27817],["2023-04-23",27591],["2023-04-24",27511],["2023-04-25",28301],["2023-04-26",28415],["2023-04-27",29473],["2023-04-28",29312],["2023-04-29",29230],["2023-04-30",29233],["2023-05-01",28068],["2023-05-02",28670],["2023-05-03",29026],["2023-05-04",28838],["2023-05-05",29506],["2023-05-06",28848],["2023-05-07",28430],["2023-05-08",27669],["2023-05-09",27628],["2023-05-10",27599],["2023-05-11",26969],["2023-05-12",26795],["2023-05-13",26775],["2023-05-14",26918],["2023-05-15",27162],["2023-05-16",27034],["2023-05-17",27406],["2023-05-18",26821],["2023-05-19",26880],["2023-05-20",27102],["2023-05-21",26748],["2023-05-22",26849],["2023-05-23",27220],["2023-05-24",26329],["2023-05-25",26474],["2023-05-26",26706],["2023-05-27",26854],["2023-05-28",28065],["2023-05-29",27736],["2023-05-30",27694],["2023-05-31",27210],["2023-06-01",26818],["2023-06-02",27243],["2023-06-03",27069],["2023-06-04",27115],["2023-06-05",25728],["2023-06-06",27230],["2023-06-07",26339],["2023-06-08",26499],["2023-06-09",26478],["2023-06-10",25841],["2023-06-11",25926],["2023-06-12",25905],["2023-06-13",25934],["2023-06-14",25129],["2023-06-15",25598],["2023-06-16",26345],["2023-06-17",26517],["2023-06-18",26340],["2023-06-19",26844],["2023-06-20",28308],["2023-06-21",29994],["2023-06-22",29885],["2023-06-23",30688],["2023-06-24",30527],["2023-06-25",30463],["2023-06-26",30268],["2023-06-27",30692],["2023-06-28",30077],["2023-06-29",30447],["2023-06-30",30472],["2023-07-01",30586],["2023-07-02",30617],["2023-07-03",31156],["2023-07-04",30767],["2023-07-05",30505],["2023-07-06",29895],["2023-07-07",30345],["2023-07-08",30285],["2023-07-09",30161],["2023-07-10",30412],["2023-07-11",30622],["2023-07-12",30380],["2023-07-13",31454],["2023-07-14",30312],["2023-07-15",30290],["2023-07-16",30232],["2023-07-17",30138],["2023-07-18",29859],["2023-07-19",29909],["2023-07-20",29800],["2023-07-21",29902],["2023-07-22",29794],["2023-07-23",30084],["2023-07-24",29176],["2023-07-25",29229],["2023-07-26",29352],["2023-07-27",29223],["2023-07-28",29314],["2023-07-29",29353],["2023-07-30",29281],["2023-07-31",29232],["2023-08-01",29706],["2023-08-02",29186],["2023-08-03",29194],["2023-08-04",29114],["2023-08-05",29072],["2023-08-06",29088],["2023-08-07",29211],["2023-08-08",29770],["2023-08-09",29582],["2023-08-10",29456],["2023-08-11",29426],["2023-08-12",29430],["2023-08-13",29304],["2023-08-14",29431],["2023-08-15",29200],["2023-08-16",28731],["2023-08-17",26623],["2023-08-18",26054],["2023-08-19",26100],["2023-08-20",26190],["2023-08-21",26127],["2023-08-22",26056],["2023-08-23",26433],["2023-08-24",26180],["2023-08-25",26060],["2023-08-26",26017],["2023-08-27",26102],["2023-08-28",26120],["2023-08-29",27716],["2023-08-30",27300],["2023-08-31",25941],["2023-09-01",25805],["2023-09-02",25870],["2023-09-03",25971],["2023-09-04",25826],["2023-09-05",25792],["2023-09-06",25760],["2023-09-07",26255],["2023-09-08",25910],["2023-09-09",25902],["2023-09-10",25842],["2023-09-11",25163],["2023-09-12",25840],["2023-09-13",26222],["2023-09-14",26523],["2023-09-15",26600],["2023-09-16",26560],["2023-09-17",26528],["2023-09-18",26763],["2023-09-19",27210],["2023-09-20",27125],["2023-09-21",26568],["2023-09-22",26580],["2023-09-23",26576],["2023-09-24",26248],["2023-09-25",26305],["2023-09-26",26222],["2023-09-27",26373],["2023-09-28",27021],["2023-09-29",26907],["2023-09-30",26963],["2023-10-01",27993],["2023-10-02",27495],["2023-10-03",27426],["2023-10-04",27779],["2023-10-05",27410],["2023-10-06",27931],["2023-10-07",27957],["2023-10-08",27917],["2023-10-09",27590],["2023-10-10",27390],["2023-10-11",26876],["2023-10-12",26760],["2023-10-13",26862],["2023-10-14",26852],["2023-10-15",27154],["2023-10-16",28501],["2023-10-17",28396],["2023-10-18",28320],["2023-10-19",28714],["2023-10-20",29669],["2023-10-21",29910],["2023-10-22",29992],["2023-10-23",33070],["2023-10-24",33923],["2023-10-25",34496],["2023-10-26",34152],["2023-10-27",33892],["2023-10-28",34081],["2023-10-29",34526],["2023-10-30",34475],["2023-10-31",34640],["2023-11-01",35421],["2023-11-02",34942],["2023-11-03",34717],["2023-11-04",35062],["2023-11-05",35012],["2023-11-06",35046],["2023-11-07",35399],["2023-11-08",35625],["2023-11-09",36701],["2023-11-10",37302],["2023-11-11",37130],["2023-11-12",37064],["2023-11-13",36463],["2023-11-14",35551],["2023-11-15",37858],["2023-11-16",36164],["2023-11-17",36614],["2023-11-18",36568],["2023-11-19",37360],["2023-11-20",37449],["2023-11-21",35742],["2023-11-22",37408],["2023-11-23",37294],["2023-11-24",37714],["2023-11-25",37781],["2023-11-26",37447],["2023-11-27",37243],["2023-11-28",37819],["2023-11-29",37855],["2023-11-30",37724],["2023-12-01",38683],["2023-12-02",39450],["2023-12-03",39972],["2023-12-04",41991],["2023-12-05",44073],["2023-12-06",43763],["2023-12-07",43273],["2023-12-08",44171],["2023-12-09",43714],["2023-12-10",43790],["2023-12-11",41253],["2023-12-12",41492],["2023-12-13",42869],["2023-12-14",43022],["2023-12-15",41940],["2023-12-16",42278],["2023-12-17",41375],["2023-12-18",42658],["2023-12-19",42276],["2023-12-20",43669],["2023-12-21",43862],["2023-12-22",43969],["2023-12-23",43702],["2023-12-24",42992],["2023-12-25",43576],["2023-12-26",42509],["2023-12-27",43429],["2023-12-28",42564],["2023-12-29",42067],["2023-12-30",42140],["2023-12-31",42284],["2024-01-01",44180],["2024-01-02",44947],["2024-01-03",42845],["2024-01-04",44151],["2024-01-05",44145],["2024-01-06",43968],["2024-01-07",43929],["2024-01-08",46951],["2024-01-09",46110],["2024-01-10",46654],["2024-01-11",46339],["2024-01-12",42783],["2024-01-13",42848],["2024-01-14",41732],["2024-01-15",42511],["2024-01-16",43138],["2024-01-17",42776],["2024-01-18",41328],["2024-01-19",41659],["2024-01-20",41696],["2024-01-21",41580],["2024-01-22",39568],["2024-01-23",39898],["2024-01-24",40085],["2024-01-25",39961],["2024-01-26",41824],["2024-01-27",42121],["2024-01-28",42031],["2024-01-29",43303],["2024-01-30",42941],["2024-01-31",42580],["2024-02-01",43083],["2024-02-02",43200],["2024-02-03",43011],["2024-02-04",42583],["2024-02-05",42709],["2024-02-06",43099],["2024-02-07",44350],["2024-02-08",45289],["2024-02-09",47133],["2024-02-10",47751],["2024-02-11",48300],["2024-02-12",49917],["2024-02-13",49700],["2024-02-14",51795],["2024-02-15",51880],["2024-02-16",52124],["2024-02-17",51643],["2024-02-18",52138],["2024-02-19",51775],["2024-02-20",52259],["2024-02-21",51849],["2024-02-22",51288],["2024-02-23",50744],["2024-02-24",51568],["2024-02-25",51729],["2024-02-26",54476],["2024-02-27",57037],["2024-02-28",62432],["2024-02-29",61131],["2024-03-01",62388],["2024-03-02",61987],["2024-03-03",63114],["2024-03-04",68246],["2024-03-05",63724],["2024-03-06",66074],["2024-03-07",66823],["2024-03-08",68124],["2024-03-09",68313],["2024-03-10",68956],["2024-03-11",72078],["2024-03-12",71452],["2024-03-13",73072],["2024-03-14",71389],["2024-03-15",69500],["2024-03-16",65301],["2024-03-17",68393],["2024-03-18",67610],["2024-03-19",61937],["2024-03-20",67841],["2024-03-21",65501],["2024-03-22",63797],["2024-03-23",63990],["2024-03-24",67210],["2024-03-25",69880],["2024-03-26",69988],["2024-03-27",69470],["2024-03-28",70781],["2024-03-29",69851],["2024-03-30",69582],["2024-03-31",71280],["2024-04-01",69650],["2024-04-02",65464],["2024-04-03",65963],["2024-04-04",68488],["2024-04-05",67821],["2024-04-06",68896],["2024-04-07",69360],["2024-04-08",71620],["2024-04-09",69146],["2024-04-10",70631],["2024-04-11",70006],["2024-04-12",67117],["2024-04-13",63925],["2024-04-14",65662],["2024-04-15",63420],["2024-04-16",63793],["2024-04-17",61277],["2024-04-18",63470],["2024-04-19",63818],["2024-04-20",64941],["2024-04-21",64941],["2024-04-22",66819],["2024-04-23",66414],["2024-04-24",64290],["2024-04-25",64498],["2024-04-26",63770],["2024-04-27",63462],["2024-04-28",63119],["2024-04-29",63866],["2024-04-30",60672],["2024-05-01",58365],["2024-05-02",59061],["2024-05-03",62882],["2024-05-04",63892],["2024-05-05",64012],["2024-05-06",63165],["2024-05-07",62312],["2024-05-08",61193],["2024-05-09",63074],["2024-05-10",60800],["2024-05-11",60826],["2024-05-12",61484],["2024-05-13",62940],["2024-05-14",61577],["2024-05-15",66206],["2024-05-16",65235],["2024-05-17",67024],["2024-05-18",66915],["2024-05-19",66274],["2024-05-20",71447],["2024-05-21",70148],["2024-05-22",69167],["2024-05-23",67970],["2024-05-24",68550],["2024-05-25",69291],["2024-05-26",68508],["2024-05-27",69436],["2024-05-28",68398],["2024-05-29",67652],["2024-05-30",68352],["2024-05-31",67540],["2024-06-01",67767],["2024-06-02",67766],["2024-06-03",68810],["2024-06-04",70538],["2024-06-05",71108],["2024-06-06",70799],["2024-06-07",69356],["2024-06-08",69310],["2024-06-09",69648],["2024-06-10",69540],["2024-06-11",67314],["2024-06-12",68264],["2024-06-13",66773],["2024-06-14",66044],["2024-06-15",66228],["2024-06-16",66677],["2024-06-17",66504],["2024-06-18",65175],["2024-06-19",64974],["2024-06-20",64870],["2024-06-21",64144],["2024-06-22",64262],["2024-06-23",63210],["2024-06-24",60293],["2024-06-25",61806],["2024-06-26",60865],["2024-06-27",61706],["2024-06-28",60428],["2024-06-29",60987],["2024-06-30",62772],["2024-07-01",62900],["2024-07-02",62135],["2024-07-03",60209],["2024-07-04",57050],["2024-07-05",56629],["2024-07-06",58230],["2024-07-07",55858],["2024-07-08",56715],["2024-07-09",58050],["2024-07-10",57726],["2024-07-11",57340],["2024-07-12",57889],["2024-07-13",59204],["2024-07-14",60798],["2024-07-15",64724],["2024-07-16",65044],["2024-07-17",64088],["2024-07-18",63988],["2024-07-19",66660],["2024-07-20",67140],["2024-07-21",68165],["2024-07-22",67532],["2024-07-23",65936],["2024-07-24",65376],["2024-07-25",65800],["2024-07-26",67908],["2024-07-27",67896],["2024-07-28",68250],["2024-07-29",66785],["2024-07-30",66188],["2024-07-31",64628],["2024-08-01",65354],["2024-08-02",61498],["2024-08-03",60698],["2024-08-04",58161],["2024-08-05",54019],["2024-08-06",56022],["2024-08-07",55134],["2024-08-08",61686],["2024-08-09",60838],["2024-08-10",60924],["2024-08-11",58713],["2024-08-12",59347],["2024-08-13",60587],["2024-08-14",58683],["2024-08-15",57541],["2024-08-16",58875],["2024-08-17",59492],["2024-08-18",58427],["2024-08-19",59438],["2024-08-20",59014],["2024-08-21",61156],["2024-08-22",60376],["2024-08-23",64037],["2024-08-24",64157],["2024-08-25",64220],["2024-08-26",62834],["2024-08-27",59415],["2024-08-28",59035],["2024-08-29",59359],["2024-08-30",59124],["2024-08-31",58974],["2024-09-01",57302],["2024-09-02",59132],["2024-09-03",57488],["2024-09-04",57971],["2024-09-05",56180],["2024-09-06",53963],["2024-09-07",54161],["2024-09-08",54870],["2024-09-09",57042],["2024-09-10",57636],["2024-09-11",57338],["2024-09-12",58132],["2024-09-13",60498],["2024-09-14",59993],["2024-09-15",59132],["2024-09-16",58214],["2024-09-17",60314],["2024-09-18",61760],["2024-09-19",62948],["2024-09-20",63201],["2024-09-21",63349],["2024-09-22",63579],["2024-09-23",63340],["2024-09-24",64263],["2024-09-25",63152],["2024-09-26",65174],["2024-09-27",65770],["2024-09-28",65858],["2024-09-29",65602],["2024-09-30",63328],["2024-10-01",60806],["2024-10-02",60649],["2024-10-03",60753],["2024-10-04",62086],["2024-10-05",62058],["2024-10-06",62820],["2024-10-07",62224],["2024-10-08",62160],["2024-10-09",60636],["2024-10-10",60326],["2024-10-11",62540],["2024-10-12",63206],["2024-10-13",62870],["2024-10-14",66084],["2024-10-15",67074],["2024-10-16",67620],["2024-10-17",67422],["2024-10-18",68428],["2024-10-19",68378],["2024-10-20",69032],["2024-10-21",67378],["2024-10-22",67426],["2024-10-23",66669],["2024-10-24",68198],["2024-10-25",66698],["2024-10-26",67093],["2024-10-27",68022],["2024-10-28",69962],["2024-10-29",72736],["2024-10-30",72345],["2024-10-31",70292],["2024-11-01",69496],["2024-11-02",69375],["2024-11-03",68776],["2024-11-04",67850],["2024-11-05",69372],["2024-11-06",75572],["2024-11-07",75858],["2024-11-08",76510],["2024-11-09",76677],["2024-11-10",80370],["2024-11-11",88648],["2024-11-12",87952],["2024-11-13",90375],["2024-11-14",87326],["2024-11-15",91032],["2024-11-16",90587],["2024-11-17",89856],["2024-11-18",90464],["2024-11-19",92311],["2024-11-20",94287],["2024-11-21",98317],["2024-11-22",98892],["2024-11-23",97672],["2024-11-24",97900],["2024-11-25",93010],["2024-11-26",91965],["2024-11-27",95863],["2024-11-28",95644],["2024-11-29",97460],["2024-11-30",96408],["2024-12-01",97185],["2024-12-02",95841],["2024-12-03",95850],["2024-12-04",98587],["2024-12-05",96946],["2024-12-06",99741],["2024-12-07",99832],["2024-12-08",101110],["2024-12-09",97276],["2024-12-10",96593],["2024-12-11",101125],["2024-12-12",100004],["2024-12-13",101424],["2024-12-14",101420],["2024-12-15",104464],["2024-12-16",106059],["2024-12-17",106134],["2024-12-18",100204],["2024-12-19",97462],["2024-12-20",97805],["2024-12-21",97292],["2024-12-22",95186],["2024-12-23",94881],["2024-12-24",98664],["2024-12-25",99430],["2024-12-26",95792],["2024-12-27",94299],["2024-12-28",95300],["2024-12-29",93738],["2024-12-30",92792],["2024-12-31",93576],["2025-01-01",94592],["2025-01-02",96985],["2025-01-03",98174],["2025-01-04",98220],["2025-01-05",98364],["2025-01-06",102236],["2025-01-07",96955],["2025-01-08",95061],["2025-01-09",92552],["2025-01-10",94726],["2025-01-11",94600],["2025-01-12",94545],["2025-01-13",94536],["2025-01-14",96561],["2025-01-15",100497],["2025-01-16",99987],["2025-01-17",104077],["2025-01-18",104556],["2025-01-19",101332],["2025-01-20",102260],["2025-01-21",106144],["2025-01-22",103707],["2025-01-23",103910],["2025-01-24",104870],["2025-01-25",104747],["2025-01-26",102620],["2025-01-27",102083],["2025-01-28",101336],["2025-01-29",103733],["2025-01-30",104723],["2025-01-31",102430],["2025-02-01",100636],["2025-02-02",97701],["2025-02-03",101329],["2025-02-04",97763],["2025-02-05",96612],["2025-02-06",96554],["2025-02-07",96507],["2025-02-08",96445],["2025-02-09",96463],["2025-02-10",97431],["2025-02-11",95778],["2025-02-12",97870],["2025-02-13",96608],["2025-02-14",97500],["2025-02-15",97570],["2025-02-16",96118],["2025-02-17",95780],["2025-02-18",95672],["2025-02-19",96644],["2025-02-20",98305],["2025-02-21",96182],["2025-02-22",96551],["2025-02-23",96258],["2025-02-24",91553],["2025-02-25",88680],["2025-02-26",84250],["2025-02-27",84709],["2025-02-28",84350],["2025-03-01",86065],["2025-03-02",94270],["2025-03-03",86221],["2025-03-04",87282],["2025-03-05",90606],["2025-03-06",89932],["2025-03-07",86802],["2025-03-08",86222],["2025-03-09",80734],["2025-03-10",78596],["2025-03-11",82933],["2025-03-12",83680],["2025-03-13",81116],["2025-03-14",83983],["2025-03-15",84338],["2025-03-16",82575],["2025-03-17",84010],["2025-03-18",82715],["2025-03-19",86846],["2025-03-20",84223],["2025-03-21",84089],["2025-03-22",83841],["2025-03-23",86082],["2025-03-24",87498],["2025-03-25",87393],["2025-03-26",86909],["2025-03-27",87232],["2025-03-28",84424],["2025-03-29",82649],["2025-03-30",82390],["2025-03-31",82550],["2025-04-01",85158],["2025-04-02",82516],["2025-04-03",83213],["2025-04-04",83890],["2025-04-05",83538],["2025-04-06",78430],["2025-04-07",79163],["2025-04-08",76322],["2025-04-09",82615],["2025-04-10",79607],["2025-04-11",83424],["2025-04-12",85277],["2025-04-13",83760],["2025-04-14",84592],["2025-04-15",83644],["2025-04-16",84030],["2025-04-17",84948],["2025-04-18",84475],["2025-04-19",85077],["2025-04-20",85179],["2025-04-21",87516],["2025-04-22",93443],["2025-04-23",93691],["2025-04-24",93980],["2025-04-25",94639],["2025-04-26",94628],["2025-04-27",93749],["2025-04-28",95011],["2025-04-29",94257],["2025-04-30",94172],["2025-05-01",96490],["2025-05-02",96887],["2025-05-03",95856],["2025-05-04",94278],["2025-05-05",94734],["2025-05-06",96834],["2025-05-07",97030],["2025-05-08",103262],["2025-05-09",102972],["2025-05-10",104810],["2025-05-11",104118],["2025-05-12",102791],["2025-05-13",104104],["2025-05-14",103508],["2025-05-15",103764],["2025-05-16",103464],["2025-05-17",103127],["2025-05-18",106454],["2025-05-19",105574],["2025-05-20",106850],["2025-05-21",109644],["2025-05-22",111696],["2025-05-23",107318],["2025-05-24",107762],["2025-05-25",109004],["2025-05-26",109435],["2025-05-27",108938],["2025-05-28",107782],["2025-05-29",105590],["2025-05-30",103985],["2025-05-31",104592],["2025-06-01",105643],["2025-06-02",105858],["2025-06-03",105377],["2025-06-04",104697],["2025-06-05",101509],["2025-06-06",104288],["2025-06-07",105552],["2025-06-08",105734],["2025-06-09",110263],["2025-06-10",110274],["2025-06-11",108645],["2025-06-12",105672],["2025-06-13",106067],["2025-06-14",105415],["2025-06-15",105594],["2025-06-16",106795],["2025-06-17",104551],["2025-06-18",104887],["2025-06-19",104659],["2025-06-20",103298],["2025-06-21",102120],["2025-06-22",100964],["2025-06-23",105334],["2025-06-24",106083],["2025-06-25",107341],["2025-06-26",106947],["2025-06-27",107048],["2025-06-28",107297],["2025-06-29",108357],["2025-06-30",107146],["2025-07-01",105681],["2025-07-02",108850],["2025-07-03",109585],["2025-07-04",107984],["2025-07-05",108198],["2025-07-06",109204],["2025-07-07",108263],["2025-07-08",108923],["2025-07-09",111234],["2025-07-10",116010],["2025-07-11",117528],["2025-07-12",117420],["2025-07-13",119087],["2025-07-14",119841],["2025-07-15",117758],["2025-07-16",118630],["2025-07-17",119178],["2025-07-18",117925],["2025-07-19",117840],["2025-07-20",117265],["2025-07-21",117380],["2025-07-22",119954],["2025-07-23",118756],["2025-07-24",118341],["2025-07-25",117614],["2025-07-26",117920],["2025-07-27",119416],["2025-07-28",118062],["2025-07-29",117951],["2025-07-30",117840],["2025-07-31",115764],["2025-08-01",113298],["2025-08-02",112546],["2025-08-03",114209],["2025-08-04",115055],["2025-08-05",114130],["2025-08-06",114992],["2025-08-07",117472],["2025-08-08",116675],["2025-08-09",116462],["2025-08-10",119294],["2025-08-11",118686],["2025-08-12",120134],["2025-08-13",123306],["2025-08-14",118295],["2025-08-15",117342],["2025-08-16",117381],["2025-08-17",117405],["2025-08-18",116227],["2025-08-19",112873],["2025-08-20",114271],["2025-08-21",112500],["2025-08-22",116936],["2025-08-23",115438],["2025-08-24",113494],["2025-08-25",110112],["2025-08-26",111763],["2025-08-27",111262],["2025-08-28",112567],["2025-08-29",108377],["2025-08-30",108816],["2025-08-31",108246],["2025-09-01",109237],["2025-09-02",111240],["2025-09-03",111706],["2025-09-04",110731],["2025-09-05",110660],["2025-09-06",110188],["2025-09-07",111137],["2025-09-08",112065],["2025-09-09",111546],["2025-09-10",113960],["2025-09-11",115483],["2025-09-12",116029],["2025-09-13",115918],["2025-09-14",115268],["2025-09-15",115350],["2025-09-16",116789],["2025-09-17",116448],["2025-09-18",117074],["2025-09-19",115632],["2025-09-20",115686],["2025-09-21",115232],["2025-09-22",112651],["2025-09-23",111999],["2025-09-24",113307],["2025-09-25",108994],["2025-09-26",109643],["2025-09-27",109636],["2025-09-28",112164],["2025-09-29",114312],["2025-09-30",114049],["2025-10-01",118595],["2025-10-02",120529],["2025-10-03",122232],["2025-10-04",122391],["2025-10-05",123482],["2025-10-06",124659],["2025-10-07",121333],["2025-10-08",123306],["2025-10-09",121662],["2025-10-10",112774],["2025-10-11",110644],["2025-10-12",114959],["2025-10-13",115166],["2025-10-14",113028],["2025-10-15",110763],["2025-10-16",108194],["2025-10-17",106432],["2025-10-18",107185],["2025-10-19",108643],["2025-10-20",110532],["2025-10-21",108298],["2025-10-22",107567],["2025-10-23",110078],["2025-10-24",111005],["2025-10-25",111646],["2025-10-26",114559],["2025-10-27",114108],["2025-10-28",112898],["2025-10-29",110021],["2025-10-30",108323],["2025-10-31",109608],["2025-11-01",110098],["2025-11-02",110541],["2025-11-03",106583],["2025-11-04",101497],["2025-11-05",103885],["2025-11-06",101346],["2025-11-07",103339],["2025-11-08",102313],["2025-11-09",104723],["2025-11-10",106011],["2025-11-11",103059],["2025-11-12",101654],["2025-11-13",99692],["2025-11-14",94594],["2025-11-15",95596],["2025-11-16",94261],["2025-11-17",92215],["2025-11-18",92961],["2025-11-19",91555],["2025-11-20",86637],["2025-11-21",85129],["2025-11-22",84740],["2025-11-23",86830],["2025-11-24",88300],["2025-11-25",87370],["2025-11-26",90484],["2025-11-27",91334],["2025-11-28",90891],["2025-11-29",90802],["2025-11-30",90360],["2025-12-01",86286],["2025-12-02",91278],["2025-12-03",93430],["2025-12-04",92078],["2025-12-05",89330],["2025-12-06",89237],["2025-12-07",90395],["2025-12-08",90634],["2025-12-09",92679],["2025-12-10",92015],["2025-12-11",92513],["2025-12-12",90268],["2025-12-13",90240],["2025-12-14",88172],["2025-12-15",86432],["2025-12-16",87863],["2025-12-17",86243],["2025-12-18",85516],["2025-12-19",88137],["2025-12-20",88361],["2025-12-21",88659],["2025-12-22",88621],["2025-12-23",87486],["2025-12-24",87669],["2025-12-25",87225],["2025-12-26",87370],["2025-12-27",87877],["2025-12-28",87953],["2025-12-29",87237],["2025-12-30",88485],["2025-12-31",87648],["2026-01-01",88839],["2026-01-02",89995],["2026-01-03",90628],["2026-01-04",91530],["2026-01-05",93860],["2026-01-06",93748],["2026-01-07",91364],["2026-01-08",91100],["2026-01-09",90641],["2026-01-10",90505],["2026-01-11",91014],["2026-01-12",91296],["2026-01-13",95414],["2026-01-14",96952],["2026-01-15",95605],["2026-01-16",95551],["2026-01-17",95148],["2026-01-18",93673],["2026-01-19",92631],["2026-01-20",88428],["2026-01-21",89455],["2026-01-22",89560],["2026-01-23",89600],["2026-01-24",89225],["2026-01-25",86670],["2026-01-26",88347],["2026-01-27",89250],["2026-01-28",89300],["2026-01-29",84650],["2026-01-30",84260],["2026-01-31",78741],["2026-02-01",76968],["2026-02-02",78739],["2026-02-03",75770],["2026-02-04",73166],["2026-02-05",62910],["2026-02-06",70580],["2026-02-07",69289],["2026-02-08",70330],["2026-02-09",70138],["2026-02-10",68841],["2026-02-11",67083],["2026-02-12",66272],["2026-02-13",68854],["2026-02-14",69823],["2026-02-15",68833],["2026-02-16",68892],["2026-02-17",67504],["2026-02-18",66461],["2026-02-19",67004],["2026-02-20",68020],["2026-02-21",67976],["2026-02-22",67643],["2026-02-23",64656],["2026-02-24",64058],["2026-02-25",67988],["2026-02-26",67485],["2026-02-27",65872],["2026-02-28",66973],["2026-03-01",65776],["2026-03-02",68830],["2026-03-03",68338],["2026-03-04",72667],["2026-03-05",70891],["2026-03-06",68114],["2026-03-07",67263],["2026-03-08",65971],["2026-03-09",68432],["2026-03-10",69949],["2026-03-11",70192],["2026-03-12",70541],["2026-03-13",70930],["2026-03-14",71212],["2026-03-15",72815],["2026-03-16",74885],["2026-03-17",73909],["2026-03-18",71247],["2026-03-19",69930],["2026-03-20",70511],["2026-03-21",68918],["2026-03-22",67859],["2026-03-23",70906],["2026-03-24",70557],["2026-03-25",71337],["2026-03-26",68820],["2026-03-27",66407],["2026-03-28",66377],["2026-03-29",66011],["2026-03-30",66797],["2026-03-31",68284],["2026-04-01",68114],["2026-04-02",66902],["2026-04-03",66964],["2026-04-04",67300],["2026-04-05",69034],["2026-04-06",68854],["2026-04-07",71924],["2026-04-08",71070],["2026-04-09",71788],["2026-04-10",72963],["2026-04-11",73043],["2026-04-12",70741],["2026-04-13",74418],["2026-04-14",74132],["2026-04-15",74810],["2026-04-16",75154],["2026-04-17",77072],["2026-04-18",75692],["2026-04-19",73802],["2026-04-20",75841],["2026-04-21",76336],["2026-04-22",78178],["2026-04-23",78257],["2026-04-24",77437],["2026-04-25",77625],["2026-04-26",78658],["2026-04-27",77371],["2026-04-28",76343],["2026-04-29",75780],["2026-04-30",76347],["2026-05-01",78231],["2026-05-02",78687],["2026-05-03",78569],["2026-05-04",79861],["2026-05-05",80906],["2026-05-06",81447],["2026-05-07",80006],["2026-05-08",80193],["2026-05-09",80678],["2026-05-10",82210],["2026-05-11",81746],["2026-05-12",80504],["2026-05-13",79314],["2026-05-14",81090],["2026-05-15",79113],["2026-05-16",78148],["2026-05-17",77458],["2026-05-18",77002],["2026-05-19",76834],["2026-05-20",77552],["2026-05-21",77616],["2026-05-22",75540],["2026-05-23",76752],["2026-05-24",77065],["2026-05-25",77322],["2026-05-26",75930],["2026-05-27",74449],["2026-05-28",73618],["2026-05-29",73461],["2026-05-30",73884],["2026-05-31",73674],["2026-06-01",71409],["2026-06-02",66761],["2026-06-03",64143],["2026-06-04",63886],["2026-06-05",61056],["2026-06-06",60885],["2026-06-07",63332],["2026-06-08",63086],["2026-06-09",61730],["2026-06-10",61511],["2026-06-11",63626],["2026-06-12",63580],["2026-06-13",64458],["2026-06-14",65746],["2026-06-15",66329],["2026-06-16",65675],["2026-06-17",64509],["2026-06-18",62958],["2026-06-19",63544],["2026-06-20",64298],["2026-06-21",63312],["2026-06-22",64020],["2026-06-23",62735],["2026-06-24",61078],["2026-06-25",59794],["2026-06-26",60097],["2026-06-27",60029],["2026-06-28",59577],["2026-06-29",60260],["2026-06-30",58625],["2026-07-01",60024],["2026-07-02",61560],["2026-07-03",62583],["2026-07-04",63144],["2026-07-05",63650],["2026-07-06",64042],["2026-07-07",63364],["2026-07-08",62290],["2026-07-09",63230],["2026-07-10",64162],["2026-07-11",63819],["2026-07-12",63780],["2026-07-13",62335],["2026-07-14",65044],["2026-07-15",64756],["2026-07-16",63830],["2026-07-17",63932],["2026-07-18",64834],["2026-07-19",64723],["2026-07-20",65256],["2026-07-21",66556],["2026-07-22",66114],["2026-07-23",65099],["2026-07-24",64140],["2026-07-25",64375],["2026-07-26",65400],["2026-07-27",63756],["2026-07-28",63915],["2026-07-29",63984],["2026-07-30",64780],["2026-07-31",62888],["2026-08-01",62824],["2026-08-02",63570],["2026-08-03",63520],["2026-08-04",64107],["2026-08-05",64665],["2026-08-06",64324],["2026-08-07",64923],["2026-08-08",64963],["2026-08-09",64902],["2026-08-10",63970],["2026-08-11",63600],["2026-08-12",63480],["2026-08-13",63491],["2026-08-14",63044],["2026-08-15",63086],["2026-08-16",62900],["2026-08-17",64532],["2026-08-18",64725],["2026-08-19",69335],["2026-08-20",73025],["2026-08-21",78338],["2026-08-22",77075],["2026-08-23",77734],["2026-08-24",78993],["2026-08-25",78539],["2026-08-26",79024],["2026-08-27",80250],["2026-08-28",77846],["2026-08-29",78230],["2026-08-30",77682],["2026-08-31",78581],["2026-09-01",77439],["2026-09-02",77340],["2026-09-03",81270],["2026-09-04",79661],["2026-09-05",79832],["2026-09-06",80342],["2026-09-07",79112],["2026-09-08",78456],["2026-09-09",78306],["2026-09-10",77154]];
/* Wochenschlusskurse SPY (S&P-500-ETF-Proxy) und QQQ (Nasdaq-100-ETF-Proxy), ab 08/2017 passend zum BTC-Chart. Alpha Vantage TIME_SERIES_WEEKLY (echte Indexdaten SPX/NDX sowie Tagesdaten ueber 100 Tage sind dort kostenpflichtig). */
const SPY_WEEKLY = [["2017-08-04",247.4100],["2017-08-11",244.1200],["2017-08-18",242.7100],["2017-08-25",244.5600],["2017-09-01",247.8400],["2017-09-08",246.5800],["2017-09-15",249.1900],["2017-09-22",249.4400],["2017-09-29",251.2300],["2017-10-06",254.3700],["2017-10-13",254.9500],["2017-10-20",257.1100],["2017-10-27",257.7100],["2017-11-03",258.4500],["2017-11-10",258.0900],["2017-11-17",257.8600],["2017-11-24",260.3600],["2017-12-01",264.4600],["2017-12-08",265.5100],["2017-12-15",266.5100],["2017-12-22",267.5100],["2017-12-29",266.8600],["2018-01-05",273.4200],["2018-01-12",277.9200],["2018-01-19",280.4100],["2018-01-26",286.5800],["2018-02-02",275.4500],["2018-02-09",261.5000],["2018-02-16",273.1100],["2018-02-23",274.7100],["2018-03-02",269.0800],["2018-03-09",278.8700],["2018-03-16",274.2000],["2018-03-23",258.0500],["2018-03-29",263.1500],["2018-04-06",259.7200],["2018-04-13",265.1500],["2018-04-20",266.6100],["2018-04-27",266.5600],["2018-05-04",266.0200],["2018-05-11",272.8500],["2018-05-18",271.3300],["2018-05-25",272.1500],["2018-06-01",273.6000],["2018-06-08",278.1900],["2018-06-15",277.1300],["2018-06-22",274.7400],["2018-06-29",271.2800],["2018-07-06",275.4200],["2018-07-13",279.5900],["2018-07-20",279.6800],["2018-07-27",281.4200],["2018-08-03",283.6000],["2018-08-10",283.1600],["2018-08-17",285.0600],["2018-08-24",287.5100],["2018-08-31",290.3100],["2018-09-07",287.6000],["2018-09-14",290.8800],["2018-09-21",291.9900],["2018-09-28",290.7200],["2018-10-05",287.8200],["2018-10-12",275.9500],["2018-10-19",276.2500],["2018-10-26",265.3300],["2018-11-02",271.8900],["2018-11-09",277.7600],["2018-11-16",273.7300],["2018-11-23",263.2500],["2018-11-30",275.6500],["2018-12-07",263.5700],["2018-12-14",260.4700],["2018-12-21",240.7000],["2018-12-28",247.7500],["2019-01-04",252.3900],["2019-01-11",258.9800],["2019-01-18",266.4600],["2019-01-25",265.7800],["2019-02-01",270.0600],["2019-02-08",270.4700],["2019-02-15",277.3700],["2019-02-22",279.1400],["2019-03-01",280.4200],["2019-03-08",274.4600],["2019-03-15",281.3100],["2019-03-22",279.2500],["2019-03-29",282.4800],["2019-04-05",288.5700],["2019-04-12",290.1600],["2019-04-18",290.0200],["2019-04-26",293.4100],["2019-05-03",294.0300],["2019-05-10",288.1000],["2019-05-17",285.8400],["2019-05-24",282.7800],["2019-05-31",275.2700],["2019-06-07",287.6500],["2019-06-14",289.2600],["2019-06-21",294.0000],["2019-06-28",293.0000],["2019-07-05",298.4600],["2019-07-12",300.6500],["2019-07-19",297.1700],["2019-07-26",302.0100],["2019-08-02",292.6200],["2019-08-09",291.6200],["2019-08-16",288.8500],["2019-08-23",284.8500],["2019-08-30",292.4500],["2019-09-06",298.0500],["2019-09-13",301.0900],["2019-09-20",298.2800],["2019-09-27",295.4000],["2019-10-04",294.3500],["2019-10-11",296.2800],["2019-10-18",297.9700],["2019-10-25",301.6000],["2019-11-01",306.1400],["2019-11-08",308.9400],["2019-11-15",311.7900],["2019-11-22",310.9600],["2019-11-29",314.3100],["2019-12-06",314.8700],["2019-12-13",317.3200],["2019-12-20",320.7300],["2019-12-27",322.8600],["2020-01-03",322.4100],["2020-01-10",325.7100],["2020-01-17",331.9500],["2020-01-24",328.7700],["2020-01-31",321.7300],["2020-02-07",332.2000],["2020-02-14",337.6000],["2020-02-21",333.4800],["2020-02-28",296.2600],["2020-03-06",297.4600],["2020-03-13",269.3200],["2020-03-20",228.8000],["2020-03-27",253.4200],["2020-04-03",248.1900],["2020-04-09",278.2000],["2020-04-17",286.6400],["2020-04-24",282.9700],["2020-05-01",282.7900],["2020-05-08",292.4400],["2020-05-15",286.2800],["2020-05-22",295.4400],["2020-05-29",304.3200],["2020-06-05",319.3400],["2020-06-12",304.2100],["2020-06-19",308.6400],["2020-06-26",300.0500],["2020-07-02",312.2300],["2020-07-10",317.5900],["2020-07-17",321.7200],["2020-07-24",320.8800],["2020-07-31",326.5200],["2020-08-07",334.5700],["2020-08-14",336.8400],["2020-08-21",339.4800],["2020-08-28",350.5800],["2020-09-04",342.5700],["2020-09-11",334.0600],["2020-09-18",330.6500],["2020-09-25",328.7300],["2020-10-02",333.8400],["2020-10-09",346.8500],["2020-10-16",347.2900],["2020-10-23",345.7800],["2020-10-30",326.5400],["2020-11-06",350.1600],["2020-11-13",358.1000],["2020-11-20",355.3300],["2020-11-27",363.6700],["2020-12-04",369.8500],["2020-12-11",366.3000],["2020-12-18",369.1800],["2020-12-24",369.0000],["2020-12-31",373.8800],["2021-01-08",381.2600],["2021-01-15",375.7000],["2021-01-22",382.8800],["2021-01-29",370.0700],["2021-02-05",387.7100],["2021-02-12",392.6400],["2021-02-19",390.0300],["2021-02-26",380.3600],["2021-03-05",383.6300],["2021-03-12",394.0600],["2021-03-19",389.4800],["2021-03-26",395.9800],["2021-04-01",400.6100],["2021-04-09",411.4900],["2021-04-16",417.2600],["2021-04-23",416.7400],["2021-04-30",417.3000],["2021-05-07",422.1200],["2021-05-14",416.5800],["2021-05-21",414.9400],["2021-05-28",420.0400],["2021-06-04",422.6000],["2021-06-11",424.3100],["2021-06-18",414.9200],["2021-06-25",426.6100],["2021-07-02",433.7200],["2021-07-09",435.5200],["2021-07-16",431.3400],["2021-07-23",439.9400],["2021-07-30",438.5100],["2021-08-06",442.4900],["2021-08-13",445.9200],["2021-08-20",443.3600],["2021-08-27",450.2500],["2021-09-03",453.0800],["2021-09-10",445.4400],["2021-09-17",441.4000],["2021-09-24",443.9100],["2021-10-01",434.2400],["2021-10-08",437.8600],["2021-10-15",445.8700],["2021-10-22",453.1200],["2021-10-29",459.2500],["2021-11-05",468.5300],["2021-11-12",467.2700],["2021-11-19",468.8900],["2021-11-26",458.9700],["2021-12-03",453.4200],["2021-12-10",470.7400],["2021-12-17",459.8700],["2021-12-23",470.6000],["2021-12-31",474.9600],["2022-01-07",466.0900],["2022-01-14",464.7200],["2022-01-21",437.9800],["2022-01-28",441.9500],["2022-02-04",448.7000],["2022-02-11",440.4600],["2022-02-18",434.2300],["2022-02-25",437.7500],["2022-03-04",432.1700],["2022-03-11",420.0700],["2022-03-18",444.5200],["2022-03-25",452.6900],["2022-04-01",452.9200],["2022-04-08",447.5700],["2022-04-14",437.7900],["2022-04-22",426.0400],["2022-04-29",412.0000],["2022-05-06",411.3400],["2022-05-13",401.7200],["2022-05-20",389.6300],["2022-05-27",415.2600],["2022-06-03",410.5400],["2022-06-10",389.8000],["2022-06-17",365.8600],["2022-06-24",390.0800],["2022-07-01",381.2400],["2022-07-08",388.6700],["2022-07-15",385.1300],["2022-07-22",395.0900],["2022-07-29",411.9900],["2022-08-05",413.4700],["2022-08-12",427.1000],["2022-08-19",422.1400],["2022-08-26",405.3100],["2022-09-02",392.2400],["2022-09-09",406.6000],["2022-09-16",385.5600],["2022-09-23",367.9500],["2022-09-30",357.1800],["2022-10-07",362.7900],["2022-10-14",357.6300],["2022-10-21",374.2900],["2022-10-28",389.0200],["2022-11-04",376.3500],["2022-11-11",398.5100],["2022-11-18",396.0300],["2022-11-25",402.3300],["2022-12-02",406.9100],["2022-12-09",393.2800],["2022-12-16",383.2700],["2022-12-23",382.9100],["2022-12-30",382.4300],["2023-01-06",388.0800],["2023-01-13",398.5000],["2023-01-20",395.8800],["2023-01-27",405.6800],["2023-02-03",412.3500],["2023-02-10",408.0400],["2023-02-17",407.2600],["2023-02-24",396.3800],["2023-03-03",404.1900],["2023-03-10",385.9100],["2023-03-17",389.9900],["2023-03-24",395.7500],["2023-03-31",409.3900],["2023-04-06",409.1900],["2023-04-14",412.4600],["2023-04-21",412.2000],["2023-04-28",415.9300],["2023-05-05",412.6300],["2023-05-12",411.5900],["2023-05-19",418.6200],["2023-05-26",420.0200],["2023-06-02",427.9200],["2023-06-09",429.9000],["2023-06-16",439.4600],["2023-06-23",433.2100],["2023-06-30",443.2800],["2023-07-07",438.5500],["2023-07-14",449.2800],["2023-07-21",452.1800],["2023-07-28",456.9200],["2023-08-04",446.8100],["2023-08-11",445.6500],["2023-08-18",436.5000],["2023-08-25",439.9700],["2023-09-01",451.1900],["2023-09-08",445.5200],["2023-09-15",443.3700],["2023-09-22",430.4200],["2023-09-29",427.4800],["2023-10-06",429.5400],["2023-10-13",431.5000],["2023-10-20",421.1900],["2023-10-27",410.6800],["2023-11-03",434.6900],["2023-11-10",440.6100],["2023-11-17",450.7900],["2023-11-24",455.3000],["2023-12-01",459.1000],["2023-12-08",460.2000],["2023-12-15",469.3300],["2023-12-22",473.6500],["2023-12-29",475.3100],["2024-01-05",467.9200],["2024-01-12",476.6800],["2024-01-19",482.4300],["2024-01-26",487.4100],["2024-02-02",494.3500],["2024-02-09",501.2000],["2024-02-16",499.5100],["2024-02-23",507.8500],["2024-03-01",512.8500],["2024-03-08",511.7200],["2024-03-15",509.8300],["2024-03-22",521.2100],["2024-03-28",523.0700],["2024-04-05",518.4300],["2024-04-12",510.8500],["2024-04-19",495.1600],["2024-04-26",508.2600],["2024-05-03",511.2900],["2024-05-10",520.8400],["2024-05-17",529.4500],["2024-05-24",529.4400],["2024-05-31",527.3700],["2024-06-07",534.0100],["2024-06-14",542.7800],["2024-06-21",544.5100],["2024-06-28",544.2200],["2024-07-05",554.6400],["2024-07-12",559.9900],["2024-07-19",548.9900],["2024-07-26",544.4400],["2024-08-02",532.9000],["2024-08-09",532.9900],["2024-08-16",554.3100],["2024-08-23",562.1300],["2024-08-30",563.6800],["2024-09-06",540.3600],["2024-09-13",562.0100],["2024-09-20",568.2500],["2024-09-27",571.4700],["2024-10-04",572.9800],["2024-10-11",579.5800],["2024-10-18",584.5900],["2024-10-25",579.0400],["2024-11-01",571.0400],["2024-11-08",598.1900],["2024-11-15",585.7500],["2024-11-22",595.5100],["2024-11-29",602.5500],["2024-12-06",607.8100],["2024-12-13",604.2100],["2024-12-20",591.1500],["2024-12-27",595.0100],["2025-01-03",591.9500],["2025-01-10",580.4900],["2025-01-17",597.5800],["2025-01-24",607.9700],["2025-01-31",601.8200],["2025-02-07",600.7700],["2025-02-14",609.7000],["2025-02-21",599.9400],["2025-02-28",594.1800],["2025-03-07",575.9200],["2025-03-14",562.8100],["2025-03-21",563.9800],["2025-03-28",555.6600],["2025-04-04",505.2800],["2025-04-11",533.9400],["2025-04-17",526.4100],["2025-04-25",550.6400],["2025-05-02",566.7600],["2025-05-09",564.3400],["2025-05-16",594.2000],["2025-05-23",579.1100],["2025-05-30",589.3900],["2025-06-06",599.1400],["2025-06-13",597.0000],["2025-06-20",594.2800],["2025-06-27",614.9100],["2025-07-03",625.3400],["2025-07-11",623.6200],["2025-07-18",627.5800],["2025-07-25",637.1000],["2025-08-01",621.7200],["2025-08-08",637.1800],["2025-08-15",643.4400],["2025-08-22",645.3100],["2025-08-29",645.0500],["2025-09-05",647.2400],["2025-09-12",657.4100],["2025-09-19",663.7000],["2025-09-26",661.8200],["2025-10-03",669.2100],["2025-10-10",653.0200],["2025-10-17",664.3900],["2025-10-24",677.2500],["2025-10-31",682.0600],["2025-11-07",670.9700],["2025-11-14",671.9300],["2025-11-21",659.0300],["2025-11-28",683.3900],["2025-12-05",685.6900],["2025-12-12",681.7600],["2025-12-19",680.5900],["2025-12-26",690.3100],["2026-01-02",683.1700],["2026-01-09",694.0700],["2026-01-16",691.6600],["2026-01-23",689.2300],["2026-01-30",691.9700],["2026-02-06",690.6200],["2026-02-13",681.7500],["2026-02-20",689.4300],["2026-02-27",685.9900],["2026-03-06",672.3800],["2026-03-13",662.2900],["2026-03-20",648.5700],["2026-03-27",634.0900],["2026-04-02",655.8300],["2026-04-10",679.4600],["2026-04-17",710.1400],["2026-04-24",713.9400],["2026-05-01",720.6500],["2026-05-08",737.6200],["2026-05-15",739.1700],["2026-05-22",745.6400],["2026-05-29",756.4800],["2026-06-05",737.5500],["2026-06-12",741.7500],["2026-06-18",746.7400],["2026-06-26",728.9900],["2026-07-02",744.7800],["2026-07-10",754.9500],["2026-07-17",743.2900],["2026-07-24",738.9300],["2026-07-31",747.0300],["2026-08-07",773.2600],["2026-08-14",776.3400],["2026-08-21",765.7200],["2026-08-28",769.3500],["2026-09-04",770.1900],["2026-09-11",764.2900],["2026-09-18",761.6900],["2026-09-25",771.3500],["2026-10-02",769.6400],["2026-10-09",778.5700],["2026-10-16",763.2500],["2026-10-23",759.9700]];
const QQQ_WEEKLY = [["2017-08-04",143.6500],["2017-08-11",142.1000],["2017-08-18",141.2300],["2017-08-25",141.9700],["2017-09-01",146.0000],["2017-09-08",144.2100],["2017-09-15",146.0600],["2017-09-22",144.3200],["2017-09-29",145.4500],["2017-10-06",147.6600],["2017-10-13",148.3400],["2017-10-20",148.7100],["2017-10-27",151.2400],["2017-11-03",153.2700],["2017-11-10",153.6800],["2017-11-17",153.9500],["2017-11-24",156.2600],["2017-12-01",154.4900],["2017-12-08",154.7000],["2017-12-15",157.6500],["2017-12-22",157.3700],["2017-12-29",155.7600],["2018-01-05",161.9200],["2018-01-12",164.4900],["2018-01-19",166.3400],["2018-01-26",170.9300],["2018-02-02",164.6100],["2018-02-09",156.1000],["2018-02-16",164.9600],["2018-02-23",168.1700],["2018-03-02",165.9900],["2018-03-09",173.1600],["2018-03-16",171.0200],["2018-03-23",158.5100],["2018-03-29",160.1300],["2018-04-06",156.6300],["2018-04-13",161.3700],["2018-04-20",162.3000],["2018-04-27",162.0900],["2018-05-04",164.8700],["2018-05-11",169.4600],["2018-05-18",167.4600],["2018-05-25",169.7200],["2018-06-01",172.7400],["2018-06-08",174.4400],["2018-06-15",176.9800],["2018-06-22",175.3200],["2018-06-29",171.6500],["2018-07-06",175.6100],["2018-07-13",179.6100],["2018-07-20",178.9900],["2018-07-27",177.6200],["2018-08-03",180.0800],["2018-08-10",180.5200],["2018-08-17",179.8600],["2018-08-24",182.4800],["2018-08-31",186.6500],["2018-09-07",181.1100],["2018-09-14",183.9900],["2018-09-21",183.7100],["2018-09-28",185.7900],["2018-10-05",180.1500],["2018-10-12",174.3200],["2018-10-19",173.0200],["2018-10-26",166.6600],["2018-11-02",169.3800],["2018-11-09",171.5200],["2018-11-16",167.5000],["2018-11-23",159.2100],["2018-11-30",169.3700],["2018-12-07",161.3800],["2018-12-14",161.0800],["2018-12-21",147.5700],["2018-12-28",152.9700],["2019-01-04",156.2300],["2019-01-11",160.6900],["2019-01-18",165.2500],["2019-01-25",165.1500],["2019-02-01",167.4500],["2019-02-08",168.5600],["2019-02-15",171.9400],["2019-02-22",172.8900],["2019-03-01",174.3900],["2019-03-08",171.1700],["2019-03-15",178.3500],["2019-03-22",178.5600],["2019-03-29",179.6600],["2019-04-05",184.6600],["2019-04-12",185.8300],["2019-04-18",187.3900],["2019-04-26",190.6500],["2019-05-03",191.1100],["2019-05-10",185.0000],["2019-05-17",183.0400],["2019-05-24",178.1600],["2019-05-31",173.9500],["2019-06-07",181.0400],["2019-06-14",182.6400],["2019-06-21",188.5700],["2019-06-28",186.7400],["2019-07-05",191.0500],["2019-07-12",193.5300],["2019-07-19",191.0100],["2019-07-26",195.2900],["2019-08-02",187.3500],["2019-08-09",186.4900],["2019-08-16",185.4800],["2019-08-23",182.0700],["2019-08-30",187.4700],["2019-09-06",191.5900],["2019-09-13",192.5400],["2019-09-20",190.8000],["2019-09-27",187.0300],["2019-10-04",188.8100],["2019-10-11",191.1100],["2019-10-18",191.6900],["2019-10-25",195.6400],["2019-11-01",198.8700],["2019-11-08",201.2300],["2019-11-15",202.9100],["2019-11-22",201.8300],["2019-11-29",205.1000],["2019-12-06",205.0000],["2019-12-13",207.1900],["2019-12-20",211.7100],["2019-12-27",213.6100],["2020-01-03",214.1800],["2020-01-10",218.4300],["2020-01-17",223.3800],["2020-01-24",222.7000],["2020-01-31",219.0700],["2020-02-07",229.2000],["2020-02-14",234.6400],["2020-02-21",230.2700],["2020-02-28",205.8000],["2020-03-06",208.0200],["2020-03-13",192.3400],["2020-03-20",170.7000],["2020-03-27",185.3000],["2020-04-03",183.3700],["2020-04-09",200.8600],["2020-04-17",215.2900],["2020-04-24",213.8400],["2020-05-01",212.7400],["2020-05-08",224.8600],["2020-05-15",223.2700],["2020-05-22",229.6600],["2020-05-29",233.3600],["2020-06-05",239.6900],["2020-06-12",235.8800],["2020-06-19",244.2400],["2020-06-26",240.2200],["2020-07-02",252.1900],["2020-07-10",263.9700],["2020-07-17",259.4200],["2020-07-24",255.5600],["2020-07-31",265.7900],["2020-08-07",271.4700],["2020-08-14",272.1600],["2020-08-21",281.8700],["2020-08-28",292.5300],["2020-09-04",283.5800],["2020-09-11",270.4500],["2020-09-18",266.8700],["2020-09-25",271.5600],["2020-10-02",274.3100],["2020-10-09",285.7100],["2020-10-16",288.5100],["2020-10-23",284.7400],["2020-10-30",269.3800],["2020-11-06",294.6100],["2020-11-13",290.9300],["2020-11-20",290.3800],["2020-11-27",299.0100],["2020-12-04",305.5200],["2020-12-11",301.8500],["2020-12-18",310.0600],["2020-12-24",309.5600],["2020-12-31",313.7400],["2021-01-08",319.0300],["2021-01-15",311.8600],["2021-01-22",325.4200],["2021-01-29",314.5600],["2021-02-05",331.3600],["2021-02-12",336.4500],["2021-02-19",331.0200],["2021-02-26",314.1400],["2021-03-05",308.6800],["2021-03-12",315.4600],["2021-03-19",313.1400],["2021-03-26",316.0000],["2021-04-01",324.5700],["2021-04-09",337.1100],["2021-04-16",342.0100],["2021-04-23",339.4200],["2021-04-30",337.9900],["2021-05-07",334.2000],["2021-05-14",326.3900],["2021-05-21",327.0100],["2021-05-28",333.9300],["2021-06-04",335.6000],["2021-06-11",341.2400],["2021-06-18",342.6300],["2021-06-25",349.4600],["2021-07-02",358.6400],["2021-07-09",361.0100],["2021-07-16",357.6000],["2021-07-23",368.2000],["2021-07-30",364.5700],["2021-08-06",368.0500],["2021-08-13",368.8200],["2021-08-20",367.7300],["2021-08-27",376.0400],["2021-09-03",381.5700],["2021-09-10",376.5900],["2021-09-17",373.8300],["2021-09-24",373.3300],["2021-10-01",360.1800],["2021-10-08",361.1600],["2021-10-15",368.9400],["2021-10-22",374.1000],["2021-10-29",386.1100],["2021-11-05",398.6000],["2021-11-12",394.7000],["2021-11-19",403.9900],["2021-11-26",391.2000],["2021-12-03",383.1300],["2021-12-10",398.0100],["2021-12-17",384.9100],["2021-12-23",396.9200],["2021-12-31",397.8500],["2022-01-07",379.8600],["2022-01-14",380.0100],["2022-01-21",351.6900],["2022-01-28",351.8000],["2022-02-04",358.0100],["2022-02-11",347.0600],["2022-02-18",341.5100],["2022-02-25",345.7700],["2022-03-04",337.3000],["2022-03-11",324.4000],["2022-03-18",351.4900],["2022-03-25",359.3500],["2022-04-01",361.8500],["2022-04-08",349.1500],["2022-04-14",338.4300],["2022-04-22",325.4000],["2022-04-29",313.2500],["2022-05-06",309.2500],["2022-05-13",301.9400],["2022-05-20",288.6800],["2022-05-27",309.1000],["2022-06-03",306.2000],["2022-06-10",288.8400],["2022-06-17",274.6900],["2022-06-24",294.6100],["2022-07-01",282.1300],["2022-07-08",295.3500],["2022-07-15",291.8700],["2022-07-22",301.9900],["2022-07-29",315.4600],["2022-08-05",321.7500],["2022-08-12",330.3900],["2022-08-19",322.8600],["2022-08-26",307.4400],["2022-09-02",295.1700],["2022-09-09",307.0900],["2022-09-16",289.3200],["2022-09-23",275.5100],["2022-09-30",267.2600],["2022-10-07",269.1000],["2022-10-14",260.7400],["2022-10-21",275.4200],["2022-10-28",281.2200],["2022-11-04",264.6800],["2022-11-11",287.9600],["2022-11-18",284.8200],["2022-11-25",286.9200],["2022-12-02",292.5500],["2022-12-09",282.0400],["2022-12-16",274.2500],["2022-12-23",267.3600],["2022-12-30",266.2800],["2023-01-06",268.8000],["2023-01-13",280.9700],["2023-01-20",282.6800],["2023-01-27",296.2600],["2023-02-03",306.1800],["2023-02-10",299.7000],["2023-02-17",301.1600],["2023-02-24",291.8500],["2023-03-03",299.6800],["2023-03-10",288.5500],["2023-03-17",305.3600],["2023-03-24",310.8900],["2023-03-31",320.9300],["2023-04-06",318.0500],["2023-04-14",318.5700],["2023-04-21",316.6100],["2023-04-28",322.5600],["2023-05-05",322.8900],["2023-05-12",325.0300],["2023-05-19",336.5100],["2023-05-26",348.4000],["2023-06-02",354.6500],["2023-06-09",354.5000],["2023-06-16",367.9300],["2023-06-23",362.5400],["2023-06-30",369.4200],["2023-07-07",366.2400],["2023-07-14",379.0700],["2023-07-21",375.6300],["2023-07-28",383.4800],["2023-08-04",372.0400],["2023-08-11",366.2400],["2023-08-18",358.1300],["2023-08-25",364.0200],["2023-09-01",377.5900],["2023-09-08",372.5800],["2023-09-15",370.8100],["2023-09-22",357.9100],["2023-09-29",358.2700],["2023-10-06",364.7000],["2023-10-13",365.2800],["2023-10-20",354.6000],["2023-10-27",345.3100],["2023-11-03",367.7100],["2023-11-10",378.3900],["2023-11-17",386.0400],["2023-11-24",389.5100],["2023-12-01",389.9400],["2023-12-08",392.1700],["2023-12-15",405.3400],["2023-12-22",408.3800],["2023-12-29",409.5200],["2024-01-05",396.7500],["2024-01-12",409.5600],["2024-01-19",421.1800],["2024-01-26",423.8100],["2024-02-02",429.0100],["2024-02-09",437.0500],["2024-02-16",430.5700],["2024-02-23",436.7800],["2024-03-01",445.6100],["2024-03-08",439.0200],["2024-03-15",433.9200],["2024-03-22",446.3800],["2024-03-28",444.0100],["2024-04-05",440.4700],["2024-04-12",438.2700],["2024-04-19",414.6500],["2024-04-26",431.0000],["2024-05-03",435.4800],["2024-05-10",442.0600],["2024-05-17",451.7600],["2024-05-24",457.9500],["2024-05-31",450.7100],["2024-06-07",462.9600],["2024-06-14",479.1900],["2024-06-21",480.1800],["2024-06-28",479.1100],["2024-07-05",496.1600],["2024-07-12",494.8200],["2024-07-19",475.2400],["2024-07-26",462.9700],["2024-08-02",448.7500],["2024-08-09",450.4100],["2024-08-16",475.0300],["2024-08-23",480.0000],["2024-08-30",476.2700],["2024-09-06",448.6900],["2024-09-13",475.3400],["2024-09-20",482.4400],["2024-09-27",486.7500],["2024-10-04",487.3200],["2024-10-11",493.3600],["2024-10-18",494.4700],["2024-10-25",495.3200],["2024-11-01",487.4300],["2024-11-08",514.1400],["2024-11-15",496.5700],["2024-11-22",505.7900],["2024-11-29",509.7400],["2024-12-06",526.4800],["2024-12-13",530.5300],["2024-12-20",518.6600],["2024-12-27",522.5600],["2025-01-03",518.5800],["2025-01-10",507.1900],["2025-01-17",521.7400],["2025-01-24",529.6300],["2025-01-31",522.2900],["2025-02-07",522.9200],["2025-02-14",538.1500],["2025-02-21",526.0800],["2025-02-28",508.1700],["2025-03-07",491.7900],["2025-03-14",479.6600],["2025-03-21",480.8400],["2025-03-28",468.9400],["2025-04-04",422.6700],["2025-04-11",454.4000],["2025-04-17",444.1000],["2025-04-25",472.5600],["2025-05-02",488.8300],["2025-05-09",487.9700],["2025-05-16",521.5100],["2025-05-23",509.2400],["2025-05-30",519.1100],["2025-06-06",529.9200],["2025-06-13",526.9600],["2025-06-20",526.8300],["2025-06-27",548.0900],["2025-07-03",556.2200],["2025-07-11",554.2000],["2025-07-18",561.2600],["2025-07-25",566.3700],["2025-08-01",553.8800],["2025-08-08",574.5500],["2025-08-15",577.3400],["2025-08-22",571.9700],["2025-08-29",570.4000],["2025-09-05",576.0600],["2025-09-12",586.6600],["2025-09-19",599.3500],["2025-09-26",595.9700],["2025-10-03",603.1800],["2025-10-10",589.5000],["2025-10-17",603.9300],["2025-10-24",617.1000],["2025-10-31",629.0700],["2025-11-07",609.7400],["2025-11-14",608.8600],["2025-11-21",590.0700],["2025-11-28",619.2500],["2025-12-05",625.4800],["2025-12-12",613.6200],["2025-12-19",617.0500],["2025-12-26",623.8900],["2026-01-02",613.1200],["2026-01-09",626.6500],["2026-01-16",621.2600],["2026-01-23",622.7200],["2026-01-30",621.8700],["2026-02-06",609.6500],["2026-02-13",601.9200],["2026-02-20",608.8100],["2026-02-27",607.2900],["2026-03-06",599.7500],["2026-03-13",593.7200],["2026-03-20",582.0600],["2026-03-27",562.5800],["2026-04-02",584.9800],["2026-04-10",611.0700],["2026-04-17",648.8500],["2026-04-24",663.8800],["2026-05-01",674.1500],["2026-05-08",711.2300],["2026-05-15",708.9300],["2026-05-22",717.5400],["2026-05-29",738.3100],["2026-06-05",705.0600],["2026-06-12",721.3400],["2026-06-18",740.6200],["2026-06-26",706.5200],["2026-07-02",712.6000],["2026-07-10",725.5100],["2026-07-17",695.3300],["2026-07-24",684.2300],["2026-07-31",687.9900],["2026-08-07",723.0300],["2026-08-14",731.0700],["2026-08-21",713.4400],["2026-08-28",716.4300],["2026-09-04",718.9600],["2026-09-11",714.8800],["2026-09-18",721.4500],["2026-09-25",744.5000],["2026-10-02",749.5800],["2026-10-09",751.2700],["2026-10-16",709.8000],["2026-10-23",704.4000]];
/* Gold-Wochenkurse (USD/oz) ab 07/2017, Alpha Vantage GOLD_SILVER_HISTORY weekly, auf ganze Dollar gerundet. Fuer den zuschaltbaren Gold-Chart bei den Bottom Events. */
const GOLD_WEEKLY = [["2017-07-30",1270],["2017-08-06",1258],["2017-08-13",1289],["2017-08-20",1284],["2017-08-27",1292],["2017-09-03",1337],["2017-09-10",1338],["2017-09-17",1316],["2017-09-24",1292],["2017-10-01",1278],["2017-10-08",1277],["2017-10-15",1304],["2017-10-22",1275],["2017-10-29",1272],["2017-11-05",1271],["2017-11-12",1275],["2017-11-19",1294],["2017-11-26",1287],["2017-12-03",1274],["2017-12-10",1249],["2017-12-17",1254],["2017-12-24",1275],["2017-12-31",1302],["2018-01-07",1319],["2018-01-14",1337],["2018-01-21",1335],["2018-01-28",1351],["2018-02-04",1333],["2018-02-11",1316],["2018-02-18",1348],["2018-02-25",1328],["2018-03-04",1323],["2018-03-11",1323],["2018-03-18",1313],["2018-03-25",1348],["2018-04-01",1326],["2018-04-08",1333],["2018-04-15",1344],["2018-04-22",1333],["2018-04-29",1323],["2018-05-06",1314],["2018-05-13",1320],["2018-05-20",1292],["2018-05-27",1299],["2018-06-03",1293],["2018-06-10",1299],["2018-06-17",1281],["2018-06-24",1271],["2018-07-01",1253],["2018-07-08",1256],["2018-07-15",1241],["2018-07-22",1233],["2018-07-29",1223],["2018-08-05",1215],["2018-08-12",1212],["2018-08-19",1231],["2018-08-26",1208],["2018-09-02",1199],["2018-09-09",1196],["2018-09-16",1193],["2018-09-23",1198],["2018-09-30",1191],["2018-10-07",1204],["2018-10-14",1219],["2018-10-21",1227],["2018-10-28",1233],["2018-11-04",1234],["2018-11-11",1211],["2018-11-18",1223],["2018-11-25",1224],["2018-12-02",1222],["2018-12-09",1249],["2018-12-16",1237],["2018-12-23",1259],["2018-12-30",1280],["2019-01-06",1284],["2019-01-13",1288],["2019-01-20",1282],["2019-01-27",1300],["2019-02-03",1317],["2019-02-10",1314],["2019-02-17",1321],["2019-02-24",1328],["2019-03-03",1295],["2019-03-10",1297],["2019-03-17",1301],["2019-03-24",1312],["2019-03-31",1292],["2019-04-07",1292],["2019-04-14",1290],["2019-04-21",1277],["2019-04-28",1286],["2019-05-05",1284],["2019-05-12",1287],["2019-05-19",1277],["2019-05-26",1285],["2019-06-02",1309],["2019-06-09",1335],["2019-06-16",1339],["2019-06-23",1407],["2019-06-30",1393],["2019-07-07",1396],["2019-07-14",1416],["2019-07-21",1425],["2019-07-28",1420],["2019-08-04",1439],["2019-08-11",1501],["2019-08-18",1510],["2019-08-25",1548],["2019-09-01",1529],["2019-09-08",1506],["2019-09-15",1506],["2019-09-22",1515],["2019-09-29",1497],["2019-10-06",1508],["2019-10-13",1485],["2019-10-20",1492],["2019-10-27",1504],["2019-11-03",1513],["2019-11-10",1462],["2019-11-17",1469],["2019-11-24",1460],["2019-12-01",1462],["2019-12-08",1460],["2019-12-15",1475],["2019-12-22",1479],["2019-12-29",1513],["2020-01-05",1570],["2020-01-12",1560],["2020-01-19",1557],["2020-01-26",1582],["2020-02-02",1590],["2020-02-09",1575],["2020-02-16",1583],["2020-02-23",1666],["2020-03-01",1586],["2020-03-08",1700],["2020-03-15",1558],["2020-03-22",1492],["2020-03-29",1627],["2020-04-05",1619],["2020-04-12",1687],["2020-04-19",1677],["2020-04-26",1725],["2020-05-03",1699],["2020-05-10",1707],["2020-05-17",1758],["2020-05-24",1731],["2020-05-31",1739],["2020-06-07",1681],["2020-06-14",1733],["2020-06-21",1749],["2020-06-28",1771],["2020-07-05",1776],["2020-07-12",1801],["2020-07-19",1809],["2020-07-26",1913],["2020-08-02",1981],["2020-08-09",2028],["2020-08-16",1934],["2020-08-23",1935],["2020-08-30",1973],["2020-09-06",1934],["2020-09-13",1942],["2020-09-20",1949],["2020-09-27",1862],["2020-10-04",1904],["2020-10-11",1930],["2020-10-18",1901],["2020-10-25",1898],["2020-11-01",1876],["2020-11-08",1960],["2020-11-15",1891],["2020-11-22",1872],["2020-11-29",1786],["2020-12-06",1835],["2020-12-13",1838],["2020-12-20",1883],["2020-12-27",1888],["2021-01-03",1913],["2021-01-10",1845],["2021-01-17",1811],["2021-01-24",1858],["2021-01-31",1856],["2021-02-07",1818],["2021-02-14",1821],["2021-02-21",1785],["2021-02-28",1739],["2021-03-07",1707],["2021-03-14",1725],["2021-03-21",1739],["2021-03-28",1731],["2021-04-04",1728],["2021-04-11",1742],["2021-04-18",1778],["2021-04-25",1776],["2021-05-02",1770],["2021-05-09",1837],["2021-05-16",1848],["2021-05-23",1883],["2021-05-30",1904],["2021-06-06",1890],["2021-06-13",1873],["2021-06-20",1770],["2021-06-27",1782],["2021-07-04",1786],["2021-07-11",1806],["2021-07-18",1815],["2021-07-25",1801],["2021-08-01",1814],["2021-08-08",1719],["2021-08-15",1779],["2021-08-22",1779],["2021-08-29",1818],["2021-09-05",1828],["2021-09-12",1788],["2021-09-19",1754],["2021-09-26",1749],["2021-10-03",1763],["2021-10-10",1754],["2021-10-17",1770],["2021-10-24",1795],["2021-10-31",1780],["2021-11-07",1816],["2021-11-14",1866],["2021-11-21",1845],["2021-11-28",1790],["2021-12-05",1781],["2021-12-12",1783],["2021-12-19",1798],["2021-12-26",1808],["2022-01-02",1830],["2022-01-09",1795],["2022-01-16",1818],["2022-01-23",1837],["2022-01-30",1790],["2022-02-06",1810],["2022-02-13",1860],["2022-02-20",1904],["2022-02-27",1913],["2022-03-06",1989],["2022-03-13",1975],["2022-03-20",1918],["2022-03-27",1958],["2022-04-03",1924],["2022-04-10",1945],["2022-04-17",1980],["2022-04-24",1932],["2022-05-01",1899],["2022-05-08",1881],["2022-05-15",1812],["2022-05-22",1846],["2022-05-29",1850],["2022-06-05",1852],["2022-06-12",1876],["2022-06-19",1838],["2022-06-26",1831],["2022-07-03",1810],["2022-07-10",1744],["2022-07-17",1710],["2022-07-24",1724],["2022-07-31",1762],["2022-08-07",1775],["2022-08-14",1800],["2022-08-21",1747],["2022-08-28",1735],["2022-09-04",1709],["2022-09-11",1717],["2022-09-18",1679],["2022-09-25",1644],["2022-10-02",1663],["2022-10-09",1697],["2022-10-16",1647],["2022-10-23",1657],["2022-10-30",1644],["2022-11-06",1676],["2022-11-13",1764],["2022-11-20",1751],["2022-11-27",1755],["2022-12-04",1799],["2022-12-11",1797],["2022-12-18",1791],["2022-12-25",1798],["2023-01-01",1824],["2023-01-08",1869],["2023-01-15",1920],["2023-01-22",1926],["2023-01-29",1928],["2023-02-05",1865],["2023-02-12",1863],["2023-02-19",1843],["2023-02-26",1812],["2023-03-05",1852],["2023-03-12",1876],["2023-03-19",1976],["2023-03-26",1976],["2023-04-02",1969],["2023-04-09",2005],["2023-04-16",2004],["2023-04-23",1983],["2023-04-30",1991],["2023-05-07",2016],["2023-05-14",2012],["2023-05-21",1980],["2023-05-28",1946],["2023-06-04",1949],["2023-06-11",1961],["2023-06-18",1957],["2023-06-25",1920],["2023-07-02",1919],["2023-07-09",1926],["2023-07-16",1956],["2023-07-23",1961],["2023-07-30",1957],["2023-08-06",1942],["2023-08-13",1912],["2023-08-20",1887],["2023-08-27",1916],["2023-09-03",1944],["2023-09-10",1920],["2023-09-17",1926],["2023-09-24",1924],["2023-10-01",1847],["2023-10-08",1848],["2023-10-15",1923],["2023-10-22",1968],["2023-10-29",2003],["2023-11-05",1992],["2023-11-12",1940],["2023-11-19",1980],["2023-11-26",2010],["2023-12-03",2086],["2023-12-10",2001],["2023-12-17",2022],["2023-12-24",2054],["2023-12-31",2063],["2024-01-07",2043],["2024-01-14",2051],["2024-01-21",2029],["2024-01-28",2022],["2024-02-04",2040],["2024-02-11",2024],["2024-02-18",2020],["2024-02-25",2032],["2024-03-03",2082],["2024-03-10",2179],["2024-03-17",2152],["2024-03-24",2175],["2024-03-31",2256],["2024-04-07",2326],["2024-04-14",2356],["2024-04-21",2376],["2024-04-28",2330],["2024-05-05",2313],["2024-05-12",2359],["2024-05-19",2434],["2024-05-26",2339],["2024-06-02",2330],["2024-06-09",2299],["2024-06-16",2325],["2024-06-23",2322],["2024-06-30",2326],["2024-07-07",2386],["2024-07-14",2408],["2024-07-21",2409],["2024-07-28",2399],["2024-08-04",2434],["2024-08-11",2428],["2024-08-18",2506],["2024-08-25",2515],["2024-09-01",2502],["2024-09-08",2498],["2024-09-15",2581],["2024-09-22",2620],["2024-09-29",2665],["2024-10-06",2650],["2024-10-13",2646],["2024-10-20",2724],["2024-10-27",2732],["2024-11-03",2739],["2024-11-10",2684],["2024-11-17",2572],["2024-11-24",2719],["2024-12-01",2646],["2024-12-08",2636],["2024-12-15",2651],["2024-12-22",2625],["2024-12-29",2625],["2025-01-05",2641],["2025-01-12",2692],["2025-01-19",2694],["2025-01-26",2767],["2025-02-02",2795],["2025-02-09",2868],["2025-02-16",2885],["2025-02-23",2937],["2025-03-02",2869],["2025-03-09",2917],["2025-03-16",2990],["2025-03-23",3026],["2025-03-30",3085],["2025-04-06",3002],["2025-04-13",3222],["2025-04-20",3354],["2025-04-27",3308],["2025-05-04",3247],["2025-05-11",3287],["2025-05-18",3238],["2025-05-25",3346],["2025-06-01",3312],["2025-06-08",3316],["2025-06-15",3441],["2025-06-22",3373],["2025-06-29",3265],["2025-07-06",3328],["2025-07-13",3368],["2025-07-20",3349],["2025-07-27",3333],["2025-08-03",3362],["2025-08-10",3392],["2025-08-17",3327],["2025-08-24",3369],["2025-08-31",3448],["2025-09-07",3592],["2025-09-14",3638],["2025-09-21",3686],["2025-09-28",3767],["2025-10-05",3909],["2025-10-12",4036],["2025-10-19",4240],["2025-10-26",4066],["2025-11-02",3980],["2025-11-09",4011],["2025-11-16",4098],["2025-11-23",4075],["2025-11-30",4223],["2025-12-07",4201],["2025-12-14",4302],["2025-12-21",4355],["2025-12-28",4527],["2026-01-04",4373],["2026-01-11",4539],["2026-01-18",4673],["2026-01-25",5039],["2026-02-01",4745],["2026-02-08",4984],["2026-02-15",5020],["2026-02-22",5167],["2026-03-01",5387],["2026-03-08",5075],["2026-03-15",4996],["2026-03-22",4465],["2026-03-29",4447],["2026-04-05",4612],["2026-04-12",4670],["2026-04-19",4754],["2026-04-26",4681],["2026-05-03",4614],["2026-05-10",4692],["2026-05-17",4537],["2026-05-24",4567],["2026-05-31",4541],["2026-06-07",4345],["2026-06-14",4295],["2026-06-21",4141],["2026-06-28",4064],["2026-07-05",4184],["2026-07-12",4084],["2026-07-19",3995],["2026-07-26",4095],["2026-08-02",4074],["2026-08-09",4334],["2026-08-16",4371],["2026-08-23",4624],["2026-08-30",4459],["2026-09-06",4424],["2026-09-13",4333],["2026-09-20",4372],["2026-09-27",4261],["2026-10-04",4142],["2026-10-11",4191],["2026-10-18",4184],["2026-10-25",3997],["2026-11-01",3898],["2026-11-08",4056],["2026-11-13",3883]];
/* Silber-Wochenkurse (USD/oz) ab 07/2017, gleiche Quelle/Wochen wie GOLD_WEEKLY, auf 0,1 $ gerundet. */
const SILBER_WEEKLY = [["2017-07-30",16.8],["2017-08-06",16.2],["2017-08-13",17.1],["2017-08-20",16.9],["2017-08-27",17.1],["2017-09-03",17.9],["2017-09-10",17.9],["2017-09-17",17.5],["2017-09-24",16.9],["2017-10-01",16.6],["2017-10-08",16.8],["2017-10-15",17.4],["2017-10-22",17.0],["2017-10-29",16.8],["2017-11-05",16.9],["2017-11-12",16.9],["2017-11-19",17.3],["2017-11-26",17.0],["2017-12-03",16.4],["2017-12-10",15.9],["2017-12-17",16.0],["2017-12-24",16.4],["2017-12-31",16.9],["2018-01-07",17.2],["2018-01-14",17.2],["2018-01-21",17.1],["2018-01-28",17.4],["2018-02-04",16.6],["2018-02-11",16.4],["2018-02-18",16.7],["2018-02-25",16.5],["2018-03-04",16.5],["2018-03-11",16.6],["2018-03-18",16.3],["2018-03-25",16.6],["2018-04-01",16.4],["2018-04-08",16.4],["2018-04-15",16.6],["2018-04-22",17.1],["2018-04-29",16.5],["2018-05-06",16.5],["2018-05-13",16.7],["2018-05-20",16.4],["2018-05-27",16.5],["2018-06-03",16.4],["2018-06-10",16.8],["2018-06-17",16.6],["2018-06-24",16.5],["2018-07-01",16.1],["2018-07-08",16.1],["2018-07-15",15.8],["2018-07-22",15.5],["2018-07-29",15.5],["2018-08-05",15.4],["2018-08-12",15.3],["2018-08-19",14.8],["2018-08-26",14.9],["2018-09-02",14.5],["2018-09-09",14.2],["2018-09-16",14.1],["2018-09-23",14.3],["2018-09-30",14.7],["2018-10-07",14.7],["2018-10-14",14.6],["2018-10-21",14.7],["2018-10-28",14.7],["2018-11-04",14.8],["2018-11-11",14.2],["2018-11-18",14.4],["2018-11-25",14.3],["2018-12-02",14.2],["2018-12-09",14.6],["2018-12-16",14.6],["2018-12-23",14.7],["2018-12-30",15.4],["2019-01-06",15.7],["2019-01-13",15.6],["2019-01-20",15.3],["2019-01-27",15.7],["2019-02-03",15.9],["2019-02-10",15.8],["2019-02-17",15.8],["2019-02-24",15.9],["2019-03-03",15.2],["2019-03-10",15.3],["2019-03-17",15.3],["2019-03-24",15.4],["2019-03-31",15.1],["2019-04-07",15.1],["2019-04-14",15.0],["2019-04-21",15.0],["2019-04-28",15.1],["2019-05-05",14.9],["2019-05-12",14.8],["2019-05-19",14.4],["2019-05-26",14.6],["2019-06-02",14.6],["2019-06-09",15.0],["2019-06-16",14.8],["2019-06-23",15.4],["2019-06-30",15.2],["2019-07-07",15.0],["2019-07-14",15.2],["2019-07-21",16.2],["2019-07-28",16.4],["2019-08-04",16.2],["2019-08-11",17.0],["2019-08-18",17.1],["2019-08-25",17.7],["2019-09-01",18.5],["2019-09-08",18.2],["2019-09-15",17.8],["2019-09-22",18.0],["2019-09-29",17.5],["2019-10-06",17.6],["2019-10-13",17.5],["2019-10-20",17.6],["2019-10-27",18.0],["2019-11-03",18.1],["2019-11-10",16.8],["2019-11-17",17.0],["2019-11-24",16.9],["2019-12-01",17.0],["2019-12-08",16.6],["2019-12-15",16.9],["2019-12-22",17.2],["2019-12-29",17.8],["2020-01-05",18.2],["2020-01-12",18.1],["2020-01-19",18.0],["2020-01-26",18.2],["2020-02-02",18.1],["2020-02-09",17.7],["2020-02-16",17.7],["2020-02-23",18.7],["2020-03-01",16.6],["2020-03-08",17.5],["2020-03-15",14.8],["2020-03-22",12.4],["2020-03-29",14.4],["2020-04-05",14.4],["2020-04-12",15.4],["2020-04-19",15.1],["2020-04-26",15.2],["2020-05-03",14.9],["2020-05-10",15.6],["2020-05-17",16.9],["2020-05-24",17.2],["2020-05-31",18.1],["2020-06-07",17.4],["2020-06-14",17.5],["2020-06-21",17.8],["2020-06-28",17.8],["2020-07-05",18.0],["2020-07-12",18.8],["2020-07-19",19.3],["2020-07-26",23.1],["2020-08-02",24.5],["2020-08-09",28.2],["2020-08-16",26.2],["2020-08-23",26.6],["2020-08-30",28.0],["2020-09-06",26.8],["2020-09-13",26.8],["2020-09-20",26.7],["2020-09-27",23.0],["2020-10-04",23.9],["2020-10-11",25.2],["2020-10-18",24.2],["2020-10-25",24.5],["2020-11-01",23.4],["2020-11-08",25.9],["2020-11-15",24.7],["2020-11-22",24.2],["2020-11-29",22.7],["2020-12-06",24.1],["2020-12-13",24.0],["2020-12-20",25.9],["2020-12-27",26.1],["2021-01-03",26.9],["2021-01-10",25.0],["2021-01-17",24.3],["2021-01-24",25.5],["2021-01-31",28.6],["2021-02-07",27.3],["2021-02-14",27.4],["2021-02-21",27.4],["2021-02-28",26.8],["2021-03-07",25.4],["2021-03-14",26.0],["2021-03-21",25.9],["2021-03-28",25.0],["2021-04-04",25.0],["2021-04-11",25.3],["2021-04-18",25.9],["2021-04-25",26.0],["2021-05-02",25.9],["2021-05-09",27.7],["2021-05-16",27.5],["2021-05-23",27.6],["2021-05-30",27.9],["2021-06-06",27.8],["2021-06-13",27.8],["2021-06-20",25.9],["2021-06-27",26.1],["2021-07-04",26.4],["2021-07-11",26.1],["2021-07-18",25.7],["2021-07-25",25.2],["2021-08-01",25.5],["2021-08-08",23.6],["2021-08-15",23.7],["2021-08-22",23.0],["2021-08-29",24.1],["2021-09-05",24.7],["2021-09-12",23.8],["2021-09-19",22.4],["2021-09-26",22.4],["2021-10-03",22.7],["2021-10-10",22.6],["2021-10-17",23.4],["2021-10-24",24.4],["2021-10-31",23.8],["2021-11-07",24.1],["2021-11-14",25.3],["2021-11-21",24.6],["2021-11-28",23.1],["2021-12-05",22.5],["2021-12-12",22.2],["2021-12-19",22.4],["2021-12-26",22.9],["2022-01-02",23.3],["2022-01-09",22.4],["2022-01-16",22.9],["2022-01-23",24.3],["2022-01-30",22.4],["2022-02-06",22.6],["2022-02-13",23.6],["2022-02-20",24.0],["2022-02-27",24.5],["2022-03-06",26.0],["2022-03-13",25.6],["2022-03-20",24.9],["2022-03-27",25.5],["2022-04-03",24.6],["2022-04-10",24.8],["2022-04-17",25.8],["2022-04-24",24.1],["2022-05-01",22.8],["2022-05-08",22.3],["2022-05-15",21.2],["2022-05-22",21.8],["2022-05-29",22.0],["2022-06-05",21.9],["2022-06-12",21.9],["2022-06-19",21.6],["2022-06-26",21.2],["2022-07-03",19.9],["2022-07-10",19.4],["2022-07-17",18.7],["2022-07-24",18.5],["2022-07-31",20.2],["2022-08-07",19.8],["2022-08-14",20.8],["2022-08-21",19.0],["2022-08-28",18.7],["2022-09-04",18.0],["2022-09-11",18.8],["2022-09-18",19.6],["2022-09-25",18.8],["2022-10-02",19.1],["2022-10-09",20.1],["2022-10-16",18.4],["2022-10-23",19.4],["2022-10-30",19.2],["2022-11-06",20.5],["2022-11-13",21.6],["2022-11-20",20.9],["2022-11-27",21.4],["2022-12-04",23.2],["2022-12-11",23.5],["2022-12-18",23.1],["2022-12-25",23.6],["2023-01-01",24.0],["2023-01-08",24.0],["2023-01-15",24.3],["2023-01-22",23.9],["2023-01-29",23.6],["2023-02-05",22.3],["2023-02-12",21.9],["2023-02-19",21.7],["2023-02-26",20.8],["2023-03-05",21.2],["2023-03-12",20.6],["2023-03-19",22.4],["2023-03-26",23.2],["2023-04-02",24.1],["2023-04-09",24.9],["2023-04-16",25.4],["2023-04-23",25.1],["2023-04-30",25.1],["2023-05-07",25.7],["2023-05-14",24.0],["2023-05-21",23.9],["2023-05-28",23.3],["2023-06-04",23.6],["2023-06-11",24.3],["2023-06-18",24.2],["2023-06-25",22.4],["2023-07-02",22.8],["2023-07-09",23.0],["2023-07-16",24.9],["2023-07-23",24.7],["2023-07-30",24.3],["2023-08-06",23.6],["2023-08-13",22.6],["2023-08-20",22.7],["2023-08-27",24.2],["2023-09-03",24.2],["2023-09-10",23.0],["2023-09-17",23.1],["2023-09-24",23.5],["2023-10-01",22.0],["2023-10-08",21.8],["2023-10-15",22.6],["2023-10-22",23.1],["2023-10-29",23.1],["2023-11-05",23.2],["2023-11-12",22.1],["2023-11-19",23.6],["2023-11-26",24.6],["2023-12-03",25.4],["2023-12-10",23.0],["2023-12-17",23.9],["2023-12-24",24.2],["2023-12-31",23.8],["2024-01-07",23.1],["2024-01-14",23.2],["2024-01-21",22.6],["2024-01-28",22.9],["2024-02-04",22.7],["2024-02-11",22.7],["2024-02-18",23.1],["2024-02-25",22.8],["2024-03-03",23.1],["2024-03-10",24.3],["2024-03-17",25.1],["2024-03-24",24.8],["2024-03-31",25.1],["2024-04-07",27.8],["2024-04-14",28.2],["2024-04-21",28.4],["2024-04-28",27.2],["2024-05-05",27.0],["2024-05-12",28.1],["2024-05-19",32.2],["2024-05-26",30.6],["2024-06-02",30.5],["2024-06-09",29.5],["2024-06-16",29.3],["2024-06-23",29.5],["2024-06-30",29.1],["2024-07-07",31.2],["2024-07-14",30.6],["2024-07-21",29.4],["2024-07-28",28.2],["2024-08-04",28.4],["2024-08-11",27.3],["2024-08-18",29.0],["2024-08-25",29.9],["2024-09-01",28.9],["2024-09-08",28.0],["2024-09-15",30.9],["2024-09-22",31.1],["2024-09-29",31.8],["2024-10-06",32.2],["2024-10-13",31.2],["2024-10-20",33.8],["2024-10-27",33.6],["2024-11-03",32.5],["2024-11-10",31.4],["2024-11-17",30.4],["2024-11-24",31.4],["2024-12-01",30.5],["2024-12-08",31.0],["2024-12-15",30.6],["2024-12-22",29.7],["2024-12-29",29.4],["2025-01-05",29.6],["2025-01-12",30.5],["2025-01-19",30.3],["2025-01-26",30.5],["2025-02-02",31.1],["2025-02-09",31.8],["2025-02-16",32.1],["2025-02-23",32.6],["2025-03-02",31.2],["2025-03-09",32.6],["2025-03-16",33.8],["2025-03-23",33.1],["2025-03-30",34.2],["2025-04-06",28.7],["2025-04-13",32.1],["2025-04-20",32.6],["2025-04-27",33.0],["2025-05-04",32.0],["2025-05-11",32.7],["2025-05-18",32.5],["2025-05-25",33.5],["2025-06-01",33.1],["2025-06-08",36.0],["2025-06-15",36.3],["2025-06-22",36.1],["2025-06-29",35.8],["2025-07-06",37.0],["2025-07-13",38.5],["2025-07-20",38.2],["2025-07-27",38.2],["2025-08-03",37.0],["2025-08-10",38.2],["2025-08-17",37.9],["2025-08-24",38.9],["2025-08-31",39.8],["2025-09-07",40.9],["2025-09-14",42.1],["2025-09-21",43.1],["2025-09-28",46.3],["2025-10-05",48.2],["2025-10-12",50.4],["2025-10-19",51.8],["2025-10-26",48.2],["2025-11-02",48.6],["2025-11-09",48.6],["2025-11-16",50.9],["2025-11-23",50.1],["2025-11-30",57.0],["2025-12-07",58.4],["2025-12-14",62.0],["2025-12-21",67.4],["2025-12-28",81.9],["2026-01-04",74.0],["2026-01-11",81.6],["2026-01-18",93.4],["2026-01-25",105.1],["2026-02-01",81.5],["2026-02-08",79.6],["2026-02-15",76.1],["2026-02-22",87.0],["2026-03-01",95.8],["2026-03-08",81.8],["2026-03-15",80.0],["2026-03-22",68.1],["2026-03-29",68.1],["2026-04-05",71.7],["2026-04-12",73.7],["2026-04-19",79.0],["2026-04-26",74.9],["2026-05-03",75.7],["2026-05-10",80.0],["2026-05-17",76.6],["2026-05-24",78.2],["2026-05-31",75.6],["2026-06-07",68.2],["2026-06-14",70.3],["2026-06-21",64.4],["2026-06-28",58.7],["2026-07-05",62.8],["2026-07-12",58.9],["2026-07-19",55.9],["2026-07-26",59.7],["2026-08-02",58.3],["2026-08-09",63.5],["2026-08-16",64.8],["2026-08-23",69.4],["2026-08-30",66.5],["2026-09-06",66.2],["2026-09-13",63.9],["2026-09-20",66.3],["2026-09-27",63.7],["2026-10-04",60.7],["2026-10-11",60.9],["2026-10-18",57.4],["2026-10-25",54.0],["2026-11-01",49.8],["2026-11-08",51.6],["2026-11-13",48.7]];

function wlBaueSeite(STRATEGIE, SFX, PAGEID){
  const el = document.getElementById('wlChart'+SFX);
  if (!el) return;

  // Die 50er-EMA-Retest-Seite hatte urspruenglich 1:1 dieselben Kriterien-Felder wie die
  // Bottom-Events-Seite uebernommen (Event-Typ, Pivot-Level, Form, Boden-Typ) - das sind
  // aber Bottom-spezifische Konzepte, die bei einem EMA-Retest keinen Sinn ergeben (Colins
  // Feedback: "einige muessen geloescht werden"). Marktphase bleibt unveraendert, auch auf
  // dieser Seite.
  const istEma50Retest = STRATEGIE === 'ema50_retest';
  // FVG (Colin, 25.11.2026): kurzfristiges Intraday-Setup - ohne Fear & Greed, Spot-Kauf,
  // "Level gebrochen", Marktphase und Divergenzen; Timeframe als feste Auswahl (5m-4H).
  const istFvg = STRATEGIE === 'fvg';
  const WL_FVG_TFS = ['5m', '15m', '30m', '1H', '2H', '4H'];
  // MTF Bottoms (Colin, 14.12.2026): Intraday-Boden ueber 15m/30m/1H - pro Timeframe Level,
  // Uhrzeit, Status und Frueh-Entry; ohne Fear & Greed, Divergenzen, Boden-Typ,
  // "nur Bestaetigung" und Spot-Kauf.
  const istMtf = STRATEGIE === 'mtf_bottom';
  const WL_MTF_TFS = ['15m', '30m', '1H'];
  const ohneBottomExtras = istFvg || istMtf;
  // Eigenes, von "Details" getrenntes News-Feld in der Trade-Gesamtansicht - bislang nur
  // fuer Bottom Events (Colins Wunsch, siehe wlRenderTradeGesamt weiter unten).
  const zeigeNewsFeld = STRATEGIE === 'double_bottom';

  let btcZeit = BTC_DAILY.map(d => new Date(d[0]+'T00:00:00').getTime());
  let btcPreis = BTC_DAILY.map(d => d[1]);

  let btcMap = new Map(BTC_DAILY.map(d => [d[0], d[1]]));
  // Haengt neuere Tageskurse (von /api/watchlist/btc-recent) an die eingebettete Historie an,
  // damit auch Signale nach dem Ende der eingebetteten Daten im Chart erscheinen.
  async function btcDatenErweitern(){
    try {
      const neu = await api('/watchlist/btc-recent');
      const letztes = BTC_DAILY[BTC_DAILY.length - 1][0];
      neu.filter(d => d[0] > letztes).forEach(d => BTC_DAILY.push(d));
    } catch(e) { /* Chart bleibt wie bisher */ }
    btcZeit = BTC_DAILY.map(d => new Date(d[0]+'T00:00:00').getTime());
    btcPreis = BTC_DAILY.map(d => d[1]);
    btcMap = new Map(BTC_DAILY.map(d => [d[0], d[1]]));
  }
  function btcPreisAm(dateStr){
    if (btcMap.has(dateStr)) return btcMap.get(dateStr);
    const t = new Date(dateStr+'T00:00:00').getTime();
    let beste = BTC_DAILY[0][1], bestAbstand = Infinity;
    for (const [ds,p] of btcMap){
      const a = Math.abs(new Date(ds+'T00:00:00').getTime() - t);
      if (a < bestAbstand){ bestAbstand = a; beste = p; }
    }
    return beste;
  }

  // Alternative Kurve: S&P 500 (SPY) + NASDAQ 100 (QQQ) übereinander, umschaltbar gegen
  // den BTC-Chart (Colins Wunsch: sehen, wo BTC-/Gold-Bottom-Events auf diesen Indizes lagen).
  const spyZeit = SPY_WEEKLY.map(d => new Date(d[0]+'T00:00:00').getTime());
  const spyPreis = SPY_WEEKLY.map(d => d[1]);
  const ndxPreis = QQQ_WEEKLY.map(d => d[1]); // gleiche Daten-Reihenfolge/Wochen wie SPY_WEEKLY
  const spyMap = new Map(SPY_WEEKLY.map(d => [d[0], d[1]]));
  function spyPreisAm(dateStr){
    if (spyMap.has(dateStr)) return spyMap.get(dateStr);
    const t = new Date(dateStr+'T00:00:00').getTime();
    let beste = SPY_WEEKLY[0][1], bestAbstand = Infinity;
    for (const [ds,p] of spyMap){
      const a = Math.abs(new Date(ds+'T00:00:00').getTime() - t);
      if (a < bestAbstand){ bestAbstand = a; beste = p; }
    }
    return beste;
  }

  // Gold als dritte, frei zuschaltbare Kurve (Colins Wunsch)
  const goldZeit = GOLD_WEEKLY.map(d => new Date(d[0]+'T00:00:00').getTime());
  const goldPreis = GOLD_WEEKLY.map(d => d[1]);
  function goldPreisAm(dateStr){
    const t = new Date(dateStr+'T00:00:00').getTime();
    let beste = goldPreis[0], bestAbstand = Infinity;
    goldZeit.forEach((gt, k) => { const a = Math.abs(gt - t); if (a < bestAbstand){ bestAbstand = a; beste = goldPreis[k]; } });
    return beste;
  }
  const silberZeit = SILBER_WEEKLY.map(d => new Date(d[0]+'T00:00:00').getTime());
  const silberPreis = SILBER_WEEKLY.map(d => d[1]);

  // Drei unabhaengige Schalter: Bitcoin, S&P 500/NASDAQ 100, Gold - beliebig kombinierbar,
  // mindestens einer bleibt immer an. Die "Hauptkurve" (Reihenfolge BTC > Indizes > Gold)
  // bestimmt Preisskala links, Marker-Position und Zoom-Bereich; jede weitere aktive Kurve
  // liegt mit eigener Skala darueber (ihre Preise zeigt das Fadenkreuz rechts an).
  const wlKurveAn = { btc: true, idx: false, gold: false };
  let chartModus = 'btc'; // Hauptkurve: 'btc' | 'indices' | 'gold'
  function bestimmeHauptkurve(){
    chartModus = wlKurveAn.btc ? 'btc' : wlKurveAn.idx ? 'indices' : 'gold';
  }
  let fullMinT, fullMaxT;
  function setzeVollbereich(){
    if (chartModus === 'indices') { fullMinT = spyZeit[0]; fullMaxT = spyZeit[spyZeit.length - 1]; }
    else if (chartModus === 'gold') { fullMinT = goldZeit[0]; fullMaxT = goldZeit[goldZeit.length - 1]; }
    else { fullMinT = btcZeit[0]; fullMaxT = btcZeit[btcZeit.length - 1]; }
  }
  setzeVollbereich();

  function niceStep(rough){
    const exp = Math.floor(Math.log10(rough));
    const f = rough / Math.pow(10, exp);
    const nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
    return nf * Math.pow(10, exp);
  }
  function preisLabel(v){
    return (v >= 1000 ? Math.round(v/1000) + 'k' : Math.round(v)) + ' $';
  }
  // Im Indizes-Modus (S&P 500/NASDAQ 100) sollen nur Gold-, Silber- und Bitcoin-Signale
  // als Marker auftauchen - die anderen Coins/Assets sagen auf diesem Chart nichts aus
  // und wuerden ihn nur ueberladen (Colins Wunsch).
  const WL_INDEX_RELEVANTE_ASSETS = ['btc', 'bitcoin', 'gold', 'xau', 'silber', 'silver', 'xag'];
  function istIndexRelevantesAsset(asset){
    const a = String(asset || '').toLowerCase();
    return WL_INDEX_RELEVANTE_ASSETS.some(k => a.includes(k));
  }
  function wlDatumLabel(s){
    if (s.label && s.label.trim()) return s.label;
    return new Date(s.date+'T00:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'});
  }
  // Uhrzeit = Kerzen-Close. Ohne Eintrag steht der Tageschart-Close (02:00) dahinter,
  // aber nur angedeutet, damit man sieht: das ist der Standard, nicht von Hand gesetzt.
  function wlZeitLabel(s){
    return s.uhrzeit ? s.uhrzeit + ' Uhr' : '';
  }

  // Icon je Asset: bekannte Ticker als farbiges SVG-Logo (CDN, mit Fallback-Buchstaben-Icon
  // bei fehlendem Logo), damit gleiche Assets im Chart und in der Tabelle immer gleich aussehen.
  function assetIconHtml(asset){
    return coinIconWlHtml(asset, asset);
  }
  function statusOptionsHtml(aktuell){
    const a = aktuell || '';
    return ['', 'win', 'be_win', 'be_loss', 'lose', 'no_entry']
      .map(k => '<option value="'+k+'"'+(k===a?' selected':'')+'>'+WL_STATUS_HINT[k]+'</option>').join('');
  }
  function auswahlHtml(klasse, werte, aktuell){
    const a = aktuell || '';
    return '<select class="'+klasse+'">' +
      werte.map(([v,l]) => '<option value="'+v+'"'+(v===a?' selected':'')+'>'+l+'</option>').join('') +
    '</select>';
  }

  const B = 860, PADL = 54, PADR = 16, PADT = 18, PADB = 30, H = 400;
  const PLOTW = B - PADL - PADR;
  let domain = [fullMinT, fullMaxT];
  let signale = [];
  let sortSpalte = 'date', sortRichtung = 'desc';
  let wlAssetFilter = '';
  // Excel-artige Spaltenfilter (Zeile direkt unter den Tabellen-Ueberschriften). Alle Filter
  // wirken zusammen (UND), auf Tabelle, Chart-Marker und Statistiken. Asset nutzt weiter
  // wlAssetFilter (kommagetrennt, ODER). Leerer Wert = Filter aus.
  let wlSpaltenFilter = {};
  // 'tabelle' | 'auswertung' - Umschalter neben "Nur regelkonforme zaehlen"
  let wlAnsicht = 'tabelle';
  // ---- Bildergalerie (Colin, 29.11.2026): alle Screenshots der Strategie als Raster,
  // filterbar nach Timeframe, Ergebnis, Note, Event-Typ und Asset. Respektiert zusaetzlich
  // die normalen Filter der Seite (Asset-Filter, Spaltenfilter, "nur regelkonforme").
  let wlGalFilter = { tf: '', status: '', note: '', event: '', asset: '' };
  let wlGalBilder = null;
  async function wlGalerieZeichnen(signale){
    const box = document.getElementById('wlGalerie'+SFX);
    if (!box) return;
    if (!wlGalBilder) {
      try { wlGalBilder = await api('/watchlist/galerie/bilder?strategie='+encodeURIComponent(STRATEGIE)); }
      catch(e) { box.innerHTML = '<div class="muted">Bilder konnten nicht geladen werden.</div>'; return; }
    }
    const sigMap = new Map(signale.map(s => [String(s.id), s]));
    const tfNorm = t => String(t || '').trim().toUpperCase();
    const alle = wlGalBilder.filter(b => sigMap.has(String(b.signalId))).map(b => ({ ...b, s: sigMap.get(String(b.signalId)) }));
    const uniq = f => [...new Set(alle.map(x => f(x.s)).filter(Boolean))];
    const tfs = uniq(s => tfNorm(s.tf)).sort((a,b) => wlTfMinutenGlobal(a) - wlTfMinutenGlobal(b));
    const assets = uniq(s => s.asset).sort((a,b) => a.localeCompare(b));
    const f = wlGalFilter;
    const treffer = alle.filter(x =>
      (!f.tf || tfNorm(x.s.tf) === f.tf) && (!f.status || wlStatus(x.s) === f.status) &&
      (!f.note || (x.s.note || '') === f.note) && (!f.event || (x.s.eventTyp || '') === f.event) &&
      (!f.asset || x.s.asset === f.asset));
    const sel = (key, opts, alle_) => '<select data-gal="'+key+'"><option value="">'+alle_+'</option>' +
      opts.map(([v,l]) => '<option value="'+esc(v)+'"'+(f[key]===v?' selected':'')+'>'+esc(l)+'</option>').join('') + '</select>';
    const tfChips = '<span class="wl-gal-chips">' + ['', ...tfs].map(t =>
      '<button type="button" data-galtf="'+esc(t)+'" class="'+(f.tf===t?'aktiv':'')+'">'+(t ? esc(t) : 'Alle TF')+'</button>').join('') + '</span>';
    const karten = treffer.map(x => {
      const st = wlStatus(x.s), src = '/api/watchlist/'+x.signalId+'/screenshots/'+x.id+'/image';
      return '<figure class="wl-gal-karte">' +
        '<img src="'+src+'" loading="lazy" alt="'+esc(x.s.asset)+' '+esc(x.s.tf||'')+'">' +
        '<figcaption data-galsig="'+x.signalId+'" title="Zum Signal in der Tabelle springen">' +
          '<b>'+esc(x.s.asset)+'</b> · '+esc(x.s.tf || '–')+' · '+new Date(x.s.date+'T00:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'}) +
          ' <span class="badge" style="background:transparent;border:1.5px solid '+WL_FARBEN[st]+';color:'+WL_FARBEN[st]+'">'+WL_LABEL[st]+'</span>' +
          (x.s.note ? ' <span class="wl-note" style="border-color:'+WL_NOTE_FARBEN[x.s.note]+';color:'+WL_NOTE_FARBEN[x.s.note]+'">'+esc(x.s.note)+'</span>' : '') +
          (x.s.tradeId ? ' <span class="muted">#'+esc(String(x.s.tradeId).trim())+'</span>' : '') +
        '</figcaption></figure>';
    }).join('');
    box.innerHTML =
      '<div class="wl-gal-filter">' + tfChips +
        sel('status', Object.keys(WL_LABEL).filter(k => k).map(k => [k, WL_LABEL[k]]), 'Alle Ergebnisse') +
        sel('note', ['A++','A+','A','B'].map(n => [n,n]), 'Alle Noten') +
        sel('event', Object.entries(WL_EVENT_LABEL), 'Alle Event-Typen') +
        sel('asset', assets.map(a => [a,a]), 'Alle Assets') +
        '<span class="muted">'+treffer.length+' von '+alle.length+' Bildern</span>' +
      '</div>' +
      (treffer.length ? '<div class="wl-gal-raster">'+karten+'</div>' : '<div class="muted" style="padding:10px">Keine Bilder für diese Filter.</div>');
    box.querySelectorAll('[data-galtf]').forEach(b => b.addEventListener('click', () => { wlGalFilter.tf = b.dataset.galtf; wlGalerieZeichnen(signale); }));
    box.querySelectorAll('select[data-gal]').forEach(se => se.addEventListener('change', () => { wlGalFilter[se.dataset.gal] = se.value; wlGalerieZeichnen(signale); }));
    box.querySelectorAll('.wl-gal-karte img').forEach(img => img.addEventListener('click', () => tlZeigeLightbox(img.src, box)));
    box.querySelectorAll('figcaption[data-galsig]').forEach(fc => fc.addEventListener('click', () => {
      wlOffenId = fc.dataset.galsig; wlAnsicht = 'tabelle'; render();
      const z = document.querySelector('tr[data-id="'+fc.dataset.galsig+'"]:not(.wl-edit-row)');
      if (z) z.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  }
  let wlSprungText = '';
  function wlSpaltenPasst(s){
    const f = wlSpaltenFilter;
    const txt = (v) => String(v||'').toLowerCase();
    if (f.analysiert === 'ja' && !s.analysiert) return false;
    if (f.analysiert === 'offen' && s.analysiert) return false;
    if (f.datum) {
      const d = txt(wlDatumLabel(s)+' '+s.date+' '+(s.date||'').split('-').reverse().join('.')+' '+(s.date||'').slice(5,7)+'/'+(s.date||'').slice(2,4));
      if (!d.includes(f.datum.trim().toLowerCase())) return false;
    }
    if (f.trade && !txt(s.tradeId).includes(f.trade.trim().toLowerCase())) return false;
    if (f.tf && (s.tf||'') !== f.tf) return false;
    if (f.setup) {
      const m = +s.mtf;
      const ok = { quick: s.eventTyp==='single', double: s.eventTyp==='double', triple: s.eventTyp==='triple', quadruple: s.eventTyp==='quadruple',
        mtf1: m===1, mtf2: m===2, mtf4: m===4, mtf3: m===3, multi: !!s.multiAsset,
        bogen: s.form==='bogen', bottom: s.form==='bottom' }[f.setup];
      if (!ok) return false;
    }
    if (f.phase && (s.marktphase||'') !== f.phase) return false;
    if (f.pattern) {
      const [art, wert] = f.pattern.split(':');
      const feld = { pattern:'pattern', candles:'candles', pivot:'pivotLevel' }[art];
      if ((s[feld]||'') !== wert) return false;
    }
    if (f.div) {
      const [art, wert] = f.div.split(':');
      if (art === 'doppelt') { if (!wlDoppelteDivergenz(s)) return false; }
      else { const feld = art === 'lokal' ? 'divLokal' : 'divStruktur'; if ((s[feld]||'') !== wert) return false; }
    }
    if (f.note && (s.note||'') !== f.note) return false;
    if (f.ergebnis) {
      const e = f.ergebnis;
      if (e === 'regel_nein') { if (s.regelkonform !== false) return false; }
      else if (e === 'regel_klaerung') { if (!(s.regelkonformKlaerung && s.regelkonform == null)) return false; }
      else if (e === 'bestaetigung') { if (!s.nurBestaetigung) return false; }
      else if (e === 'uhrzeit_pruefen') { if (!wlUhrzeitPruefen(s)) return false; }
      else if (e === 'spot') { if (!s.guterSpotKauf) return false; }
      else if (e === 'offen') { if (wlStatus(s) !== '') return false; }
      else if (wlStatus(s) !== e) return false;
    }
    if (f.notiz && !txt(s.notiz).includes(f.notiz.trim().toLowerCase())) return false;
    return true;
  }
  // Checkbox ist standardmaessig AUS: Statistiken zaehlen alle Signale (regelkonform=null/true).
  // Erst wenn Colin sie aktiviert, fallen explizit als regelkonform=false markierte Signale
  // (nicht nach eigenen Kriterien getradet) aus Tabelle/Chart/Statistiken raus.
  let wlNurRegelkonform = false;

  function render(){
    // Neu gezeichnet wird komplett (innerHTML) - dabei wuerden Scroll-Position in der
    // Tabelle und Fokus/Cursor im Asset-Filter sonst verloren gehen (z.B. nach jedem
    // Tastendruck im Filter, oder nach dem Speichern eines Details -> nervig, siehe Colins
    // Feedback "springt immer nach oben"). Deshalb vorher merken, nachher wiederherstellen.
    const wlVorherTableWrap = el.querySelector('.wl-table-wrap');
    const wlVorherScrollTop = wlVorherTableWrap ? wlVorherTableWrap.scrollTop : null;
    const wlVorherAktiv = document.activeElement;
    const wlFilterHatteFokus = !!(wlVorherAktiv && wlVorherAktiv.classList && wlVorherAktiv.classList.contains('wl-colfilter') && wlVorherAktiv.tagName === 'INPUT');
    const wlFilterFeldId = wlFilterHatteFokus ? wlVorherAktiv.id : null;
    const wlFilterCursor = wlFilterHatteFokus ? wlVorherAktiv.selectionStart : null;

    // Asset-Filter: wenn gesetzt, werden Tabelle, Chart-Marker UND Statistiken auf das
    // gesuchte Asset eingeschraenkt (Substring, Gross-/Kleinschreibung egal). Wichtig: die
    // aeussere "let signale"-Variable (die vollstaendige, ungefilterte Liste von der API)
    // wird hier NICHT ueberschrieben - sonst wuerde nach dem Filtern fuer immer nur noch die
    // gefilterte Teilmenge existieren, auch nachdem der Filter wieder geloescht wurde (Bug:
    // "X druecken zeigt gar keine Trades mehr"). Stattdessen ab hier ausschliesslich mit der
    // eigenen Variable "signaleGefiltert" weiterarbeiten.
    const alleSignale = signale;
    // Mehrfachsuche: kommagetrennte Begriffe ("Gold, Silber") - ein Treffer reicht (ODER-Logik).
    const wlFilterBegriffe = (wlAssetFilter || '').split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    // Spalten-/Asset-Filter treffen einzelne Signale - zeigen aber IMMER den ganzen Trade: wenn
    // ein Signal passt (z.B. das mit "MTF 3"), erscheinen auch die uebrigen Signale derselben
    // Trade-ID (andere Timeframes), selbst wenn sie den Filter fuer sich nicht erfuellen
    // wuerden (Colins Wunsch). "Nur regelkonforme" bleibt ein harter Filter.
    const wlBasis = alleSignale.filter(s => !wlNurRegelkonform || s.regelkonform !== false);
    const wlTrifft = s =>
      (!wlFilterBegriffe.length || wlFilterBegriffe.some(b => (s.asset||'').toLowerCase().includes(b))) &&
      wlSpaltenPasst(s);
    const wlTrefferTrades = new Set(wlBasis.filter(wlTrifft).map(wlTradeKey));
    const signaleGefiltert = wlBasis.filter(s => wlTrefferTrades.has(wlTradeKey(s)));

    // Haeufungen: Signale innerhalb eines FENSTERS von max. 2 Tagen ab dem ersten Signal
    // der Gruppe. Bewusst kein Verketten (0->2->4->6 Tage waere sonst eine einzige Gruppe) -
    // sobald ein Signal mehr als 2 Tage nach dem Gruppenstart liegt, beginnt eine neue Gruppe.
    const sigSortiert = signaleGefiltert.slice().sort((a,b) => a.date.localeCompare(b.date));
    const CLUSTER_GRENZE = 2 * 86400000;
    const cluster = [];
    let aktuellCluster = null;
    sigSortiert.forEach(s => {
      const t = new Date(s.date+'T00:00:00').getTime();
      if (aktuellCluster && (t - aktuellCluster.minT) <= CLUSTER_GRENZE) {
        aktuellCluster.sigs.push(s); aktuellCluster.maxT = Math.max(aktuellCluster.maxT, t);
      } else {
        aktuellCluster = { sigs: [s], minT: t, maxT: t };
        cluster.push(aktuellCluster);
      }
    });
    const echteCluster = cluster.filter(c => c.sigs.length >= 2);
    const clusterVonSignal = new Map();
    echteCluster.forEach((c, ci) => c.sigs.forEach(s => clusterVonSignal.set(s, ci)));

    // Signale an EXAKT demselben Tag: eigene, staerkere Markierung (unabhaengig von der Haeufung)
    const proTag = {};
    signaleGefiltert.forEach(s => { proTag[s.date] = (proTag[s.date] || 0) + 1; });
    const gleicherTag = s => proTag[s.date] > 1 ? proTag[s.date] : 0;

    const [minT, maxT] = domain;
    const spanne = Math.max(maxT - minT, 1);
    const x = t => PADL + (t - minT) / spanne * PLOTW;
    const tVonX = px => minT + (px - PADL) / PLOTW * spanne;

    // Primaer-Kurve fuer Markerpositionierung/Zoom: BTC (Standard) oder S&P 500 (Indizes-Modus).
    const primZeit = chartModus === 'indices' ? spyZeit : chartModus === 'gold' ? goldZeit : btcZeit;
    const primPreis = chartModus === 'indices' ? spyPreis : chartModus === 'gold' ? goldPreis : btcPreis;
    const primPreisAm = chartModus === 'indices' ? spyPreisAm : chartModus === 'gold' ? goldPreisAm : btcPreisAm;
    const primLabel = chartModus === 'indices' ? 'S&P 500' : chartModus === 'gold' ? 'Gold' : 'BTC';

    let i0 = primZeit.findIndex(t => t >= minT); if (i0 < 0) i0 = 0; i0 = Math.max(0, i0 - 1);
    let i1 = primZeit.length - 1; while (i1 > 0 && primZeit[i1] > maxT) i1--; i1 = Math.min(primZeit.length - 1, i1 + 1);
    const visZeit = primZeit.slice(i0, i1 + 1), visPreis = primPreis.slice(i0, i1 + 1);
    // Im Indizes-Modus liegt NASDAQ 100 (QQQ) als zweite Linie auf derselben Achse -
    // die Skala muss also beide Kurven umfassen, sonst würde eine davon abgeschnitten.
    const visNdxPreis = chartModus === 'indices' ? ndxPreis.slice(i0, i1 + 1) : [];
    const alleVisPreise = visPreis.concat(visNdxPreis);

    const minP = Math.min(...alleVisPreise), maxP = Math.max(...alleVisPreise);
    const logMin = Math.log(Math.max(minP * 0.9, 1)), logMax = Math.log(maxP * 1.1);
    const logSpanne = Math.max(logMax - logMin, 0.0001);

    // Die Coin-Icons liegen in eigenen Spuren UNTER dem Kurs, damit sie die Kurslinie
    // nicht zudecken; ein duenner Strich fuehrt von dort hoch zur Stelle im Kurs.
    // Ueberschneiden sich zwei Icons horizontal, rutscht das zweite eine Spur tiefer -
    // beim Reinzoomen loest sich der Stapel von selbst wieder auf.
    const sichtbar = signaleGefiltert.filter(s => {
      const t = new Date(s.date+'T00:00:00').getTime();
      return t >= minT - CLUSTER_GRENZE && t <= maxT + CLUSTER_GRENZE &&
        (chartModus !== 'indices' || istIndexRelevantesAsset(s.asset));
    }).slice().sort((a,b) => a.date.localeCompare(b.date) || (a.uhrzeit||wlTagesClose(a.date, a.asset)).localeCompare(b.uhrzeit||wlTagesClose(b.date, b.asset)));

    const ICON = 22, MAXSPUREN = 5;
    const spurBelegt = [];
    const marker = [];
    sichtbar.forEach(s => {
      const cx = x(new Date(s.date+'T00:00:00').getTime());
      if (cx < PADL - 20 || cx > B - PADR + 20) return;
      let spur = MAXSPUREN - 1;
      for (let r = 0; r < MAXSPUREN; r++) {
        if (spurBelegt[r] === undefined || cx - spurBelegt[r] >= ICON) { spur = r; break; }
      }
      spurBelegt[spur] = cx;
      const preis = primPreisAm(s.date);
      const tagAnzahl = gleicherTag(s);
      const zusatz = tagAnzahl ? ' · '+tagAnzahl+'× am selben Tag' : (clusterVonSignal.has(s) ? ' · Teil einer Signal-Häufung' : '');
      const setup = wlSetupText(s);
      const titel = wlDatumLabel(s)+(s.uhrzeit?' '+s.uhrzeit:'')+' · '+s.asset+' · '+(s.tf||'–')+' · '+WL_LABEL[wlStatus(s)]+
        (setup?' · '+setup:'')+(s.notiz?' · '+s.notiz:'')+' · '+primLabel+' ≈ '+Math.round(preis).toLocaleString('de-DE')+' $'+zusatz;
      marker.push({ id: s.id, cx, spur, preis, farbe: WL_FARBEN[wlStatus(s)], titel, asset: s.asset,
        geclustert: clusterVonSignal.has(s), selberTag: !!tagAnzahl,
        tradeId: s.tradeId || null, datum: s.date });
    });

    const spurAnzahl = Math.max(1, spurBelegt.length);
    const LANE_H = spurAnzahl * ICON + 6;
    const PLOTP = H - PADT - PADB - LANE_H;        // Hoehe nur fuer den Kurs
    const LANE_TOP = PADT + PLOTP;
    const spurY = r => LANE_TOP + ICON / 2 + 3 + r * ICON;

    const yPreis = p => PADT + PLOTP - (Math.log(p) - logMin) / logSpanne * PLOTP;
    marker.forEach(m => { m.cy = yPreis(m.preis); m.iconY = spurY(m.spur); });

    const linie = visZeit.map((t,i) => (i===0?'M':'L') + x(t).toFixed(1) + ',' + yPreis(visPreis[i]).toFixed(1)).join(' ');
    const flaeche = linie + ' L' + x(visZeit[visZeit.length-1]).toFixed(1) + ',' + LANE_TOP.toFixed(1) +
      ' L' + x(visZeit[0]).toFixed(1) + ',' + LANE_TOP.toFixed(1) + ' Z';
    // Zweite Linie nur im Indizes-Modus: NASDAQ 100 (QQQ) auf derselben Achse wie S&P 500.
    const linieNdx = chartModus === 'indices'
      ? visZeit.map((t,i) => (i===0?'M':'L') + x(t).toFixed(1) + ',' + yPreis(visNdxPreis[i]).toFixed(1)).join(' ')
      : '';

    // Zusatzkurven ueber der Hauptkurve, jede mit eigener log-Skala ueber die volle
    // Kurshoehe (sonst laege z.B. Gold bei 2.000 $ unsichtbar am Boden des BTC-Charts).
    const overlays = [];
    // reihen/namen/farben/striche parallel; eigeneSkalen=true: jede Reihe bekommt ihre
    // eigene Skala (Gold ~4.000 $ vs. Silber ~50 $ - auf einer gemeinsamen Achse waere
    // Silber eine flache Linie), sonst teilen sie sich eine (S&P/NASDAQ wie bisher).
    function overlayLinien(zeit, reihen, namen, farben, eigeneSkalen, striche){
      if (eigeneSkalen) { reihen.forEach((r, k) => overlayLinien(zeit, [r], [namen[k]], [farben[k]], false, [(striche||[])[k]])); return; }
      const name = namen[0];
      let a = zeit.findIndex(t => t >= minT); if (a < 0) return;
      a = Math.max(0, a - 1);
      let b = zeit.length - 1; while (b > 0 && zeit[b] > maxT) b--; b = Math.min(zeit.length - 1, b + 1);
      if (b <= a) return;
      const alle = reihen.flatMap(r => r.slice(a, b + 1));
      const lo = Math.log(Math.min(...alle) * 0.97), hi = Math.log(Math.max(...alle) * 1.03);
      const sp = Math.max(hi - lo, 0.0001);
      const yO = p => PADT + PLOTP - (Math.log(p) - lo) / sp * PLOTP;
      const pfade = reihen.map((r, k) => '<path d="' + zeit.slice(a, b + 1).map((t, i) => (i===0?'M':'L') + x(t).toFixed(1) + ',' + yO(r[a + i]).toFixed(1)).join(' ') +
        '" fill="none" stroke="'+farben[k]+'" stroke-width="1.5"'+((striche||[])[k] ? ' stroke-dasharray="'+striche[k]+'"' : '')+' stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity=".9" style="pointer-events:none"/>').join('');
      overlays.push({ name, farbe: farben[0], logMin: lo, logSpanne: sp, svg: pfade });
    }
    if (wlKurveAn.idx && chartModus !== 'indices') overlayLinien(spyZeit, [spyPreis, ndxPreis], ['S&P 500'], ['var(--accent)', 'var(--purple)']);
    // Gold und Silber haengen zusammen an einem Schalter (wie S&P/NASDAQ). Ist Gold die
    // Hauptkurve, kommt nur Silber als Zusatzkurve dazu.
    if (wlKurveAn.gold && chartModus !== 'gold') overlayLinien(goldZeit, [goldPreis, silberPreis], ['Gold', 'Silber'], ['#d4a017', '#94a3b8'], true, ['', '5 3']);
    if (chartModus === 'gold') overlayLinien(silberZeit, [silberPreis], ['Silber'], ['#94a3b8'], false, ['5 3']);
    const overlaySvg = overlays.map(o => o.svg).join('');

    // Fear-&-Greed-Linie (0-100) ueber dem Kurs: eigene Skala ueber die Hoehe des Kurs-Bereichs,
    // in den ueblichen Index-Farben (rot = extreme Angst, orange = Angst, gelb = neutral,
    // hellgruen = Gier, gruen = extreme Gier). Aufeinanderfolgende Tage gleicher Farbe werden
    // zu einem Pfad zusammengefasst.
    let fngSvg = '';
    if (wlFngAn && window.wlFngDaten && window.wlFngDaten.length) {
      const yFng = v => PADT + PLOTP - v / 100 * PLOTP;
      const pts = window.wlFngDaten
        .map(d => ({ t: new Date(d[0]+'T00:00:00').getTime(), v: d[1] }))
        .filter(p => p.t >= minT - 3 * 86400000 && p.t <= maxT + 3 * 86400000);
      let pfade = [], aktuell = null;
      for (let k = 1; k < pts.length; k++) {
        const farbe = wlFngFarbe((pts[k-1].v + pts[k].v) / 2);
        const seg = x(pts[k-1].t).toFixed(1)+','+yFng(pts[k-1].v).toFixed(1)+' '+x(pts[k].t).toFixed(1)+','+yFng(pts[k].v).toFixed(1);
        if (aktuell && aktuell.farbe === farbe) aktuell.d += ' L'+x(pts[k].t).toFixed(1)+','+yFng(pts[k].v).toFixed(1);
        else { aktuell = { farbe, d: 'M'+seg.replace(' ', ' L') }; pfade.push(aktuell); }
      }
      const achse = [[0,'0'],[25,'25'],[50,'50'],[75,'75'],[100,'100']].map(([v, l]) =>
        '<line x1="'+PADL+'" y1="'+yFng(v).toFixed(1)+'" x2="'+(B-PADR)+'" y2="'+yFng(v).toFixed(1)+'" stroke="'+wlFngFarbe(v)+'" stroke-opacity=".18" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" style="pointer-events:none"/>' +
        '<text x="'+(B-PADR-3)+'" y="'+(yFng(v)-2).toFixed(1)+'" text-anchor="end" font-size="9" fill="'+wlFngFarbe(v)+'" opacity=".85" style="pointer-events:none">'+l+'</text>').join('');
      fngSvg = achse + pfade.map(p => '<path d="'+p.d+'" fill="none" stroke="'+p.farbe+'" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".95" style="pointer-events:none"/>').join('');
    }

    // Preis-Gitterlinien: bei weiter Spanne logarithmisch (1-2-5 je Dekade), damit sie
    // sich auf der log-Achse gleichmaessig verteilen; beim Reinzoomen in ein enges Band
    // dagegen lineare runde Schritte.
    const preisTicks = [];
    if (maxP / minP >= 4) {
      for (let e = Math.floor(Math.log10(minP)); e <= Math.ceil(Math.log10(maxP)); e++) {
        [1, 2, 5].forEach(f => {
          const v = f * Math.pow(10, e);
          if (v >= minP && v <= maxP) preisTicks.push(v);
        });
      }
    } else {
      const step = niceStep((maxP - minP) / 4 || maxP * 0.2);
      for (let v = Math.ceil(minP / step) * step; v <= maxP; v += step) preisTicks.push(v);
    }
    const preisGitter = preisTicks.map(v => {
      const yt = yPreis(v);
      return '<line class="wl-grid" x1="'+PADL+'" y1="'+yt.toFixed(1)+'" x2="'+(B-PADR)+'" y2="'+yt.toFixed(1)+'"/>' +
        '<text class="wl-axis-label-y" x="'+(PADL-8)+'" y="'+(yt+3).toFixed(1)+'" text-anchor="end">'+preisLabel(v)+'</text>';
    }).join('');

    // Zeit-Gitter: je nach Zoomstufe Jahre, Monate oder einzelne Tage
    const spanTage = spanne / 86400000;
    let zeitTicks = [];
    if (spanTage > 540) {
      for (let j = new Date(minT).getFullYear(); j <= new Date(maxT).getFullYear(); j++) {
        const t = new Date(j, 0, 1).getTime();
        if (t >= minT && t <= maxT) zeitTicks.push({ t, label: String(j) });
      }
    } else if (spanTage > 50) {
      let cur = new Date(new Date(minT).getFullYear(), new Date(minT).getMonth(), 1);
      while (cur.getTime() <= maxT) {
        const t = cur.getTime();
        if (t >= minT) zeitTicks.push({ t, label: cur.toLocaleDateString('de-DE',{month:'short',year:'2-digit'}) });
        cur = new Date(cur.getFullYear(), cur.getMonth()+1, 1);
      }
    } else {
      const n = 6;
      for (let k = 0; k <= n; k++) {
        const t = minT + (k/n) * spanne;
        zeitTicks.push({ t, label: new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}) });
      }
    }
    const zeitGitter = zeitTicks.map(tk => {
      const xt = x(tk.t);
      return '<line class="wl-grid-v" x1="'+xt.toFixed(1)+'" y1="'+PADT+'" x2="'+xt.toFixed(1)+'" y2="'+(H-PADB)+'"/>' +
        '<text class="wl-axis-label" x="'+xt.toFixed(1)+'" y="'+(H-10)+'">'+tk.label+'</text>';
    }).join('');

    // Cluster-Bänder (Signale mit <=2 Tagen Abstand) im sichtbaren Bereich
    const clusterBaender = echteCluster.map((c, ci) => {
      if (c.maxT < minT || c.minT > maxT) return '';
      const x0 = Math.max(x(c.minT) - 6, PADL), x1 = Math.min(x(c.maxT) + 6, B - PADR);
      if (x1 <= x0) return '';
      return '<rect class="wl-cluster-band '+(ci % 2 === 0 ? 'wl-band-a' : 'wl-band-b')+'" x="'+x0.toFixed(1)+'" y="'+PADT+'" width="'+(x1-x0).toFixed(1)+'" height="'+(H-PADB-PADT)+'" rx="4"/>';
    }).join('');

    // Vom Icon in der Spur fuehrt ein duenner Strich hoch zum Kurspunkt, dort sitzt
    // ein kleiner Punkt in der Ergebnisfarbe. So bleibt die Kurslinie frei.
    const stiele = marker.map(p =>
      '<line class="wl-stiel" x1="'+p.cx.toFixed(1)+'" y1="'+(p.cy + 3).toFixed(1)+'" ' +
        'x2="'+p.cx.toFixed(1)+'" y2="'+(p.iconY - ICON/2).toFixed(1)+'"/>'
    ).join('');
    const kursPunkte = marker.map(p =>
      '<circle class="wl-kurspunkt" cx="'+p.cx.toFixed(1)+'" cy="'+p.cy.toFixed(1)+'" r="3.5" fill="'+p.farbe+'"/>'
    ).join('');

    // Signale, die zu einem Trade gehoeren, in der Icon-Spur mit einer Linie verbinden -
    // dann sieht man auf einen Blick, dass das ein Trade ueber mehrere Zeitpunkte ist.
    const nachTrade = {};
    marker.forEach(p => { if (p.tradeId) (nachTrade[p.tradeId] = nachTrade[p.tradeId] || []).push(p); });
    const tradeLinien = Object.keys(nachTrade).map(tid => {
      const gruppe = nachTrade[tid].slice().sort((a,b) => a.cx - b.cx);
      if (gruppe.length < 2) return '';
      const d = gruppe.map((p,i) => (i===0?'M':'L') + p.cx.toFixed(1) + ',' + p.iconY.toFixed(1)).join(' ');
      return '<path class="wl-trade-linie" d="'+d+'" stroke="'+wlTradeFarbe(tid)+'"/>';
    }).join('');

    const markerHtml = marker.map((p,i) =>
      '<span class="wl-marker'+(p.geclustert?' geclustert':'')+(p.selberTag?' selber-tag':'')+'" data-i="'+i+'" data-id="'+esc(String(p.id))+'" style="left:'+(p.cx/B*100).toFixed(2)+'%;top:'+(p.iconY/H*100).toFixed(2)+'%;border-color:'+p.farbe+'">' +
        assetIconHtml(p.asset) +
      '</span>'
    ).join('');

    const zoomAktiv = domain[0] !== fullMinT || domain[1] !== fullMaxT;
    // Ergebnis-Zahlen zaehlen TRADES, nicht Signale: verbundene Signale (gleiche
    // Trade-ID) sind ein Trade. Weichen die Bewertungen innerhalb eines Trades ab,
    // zaehlt die des juengsten bewerteten Signals (= das Ergebnis am Ende).
    const trades = new Map();
    signaleGefiltert.slice().sort((a,b) => a.date.localeCompare(b.date)).forEach(s => {
      const k = wlTradeKey(s);
      if (!trades.has(k)) trades.set(k, { status: '', levelGebrochenGehalten: false, bruch: '', sigs: [] });
      trades.get(k).sigs.push(s);
      if (s.status) trades.get(k).status = s.status;
      if (s.levelGebrochenGehalten) trades.get(k).levelGebrochenGehalten = true;
      if (s.levelBruch === 'deutlich' || (s.levelBruch === 'minimal' && trades.get(k).bruch !== 'deutlich')) trades.get(k).bruch = s.levelBruch;
    });
    const tradeStati = [...trades.values()].map(t => wlIstStarterVerlust(t.sigs, t.status) ? 'starter_lose' : t.status);
    const anzStarterVerlust = tradeStati.filter(x => x === 'starter_lose').length;
    const anzTrades = trades.size;
    const anzWin = tradeStati.filter(x => x === 'win').length;
    const anzBeWin = tradeStati.filter(x => x === 'be_win').length;
    const anzBeLoss = tradeStati.filter(x => x === 'be_loss').length;
    const anzLose = tradeStati.filter(x => x === 'lose').length;
    const anzNoEntry = tradeStati.filter(x => x === 'no_entry').length;
    // Wie oft hielt ein Pivot-Level trotz zwischenzeitlichem Bruch (z.B. mehrere
    // 3D-Kerzen unter dem Level) am Ende doch noch - relevant, um einzuschaetzen, wie
    // "hart" die eigene Regel "Level muss exakt halten" wirklich sein sollte.
    const anzLevelGebrochenGehalten = [...trades.values()].filter(t => t.levelGebrochenGehalten).length;
    const anzBruchMin = [...trades.values()].filter(t => t.bruch === 'minimal').length;
    const anzBruchDeutl = [...trades.values()].filter(t => t.bruch === 'deutlich').length;
    // Signale, die zwar kein regelkonformes MTF-Setup waren, aber als guter Spot-
    // Einkaufspreis markiert wurden - fuer die spaetere Auswertung, wie oft sich das
    // im Nachhinein gelohnt haette (Colins Wunsch).
    const anzGuterSpotKauf = signaleGefiltert.filter(s => s.guterSpotKauf).length;
    // Zaehlt Triple Bottoms (event_typ='triple') - fuer die spaetere Auswertung, ob das auf
    // kleineren Timeframes eher haeufiger (und damit unbedeutender) vorkommt als auf groesseren
    // (Colins Wunsch, siehe WL_EVENT_LABEL/WL_EVENT_FARBEN).
    const anzTripleBottom = signaleGefiltert.filter(s => s.eventTyp === 'triple').length;
    const anzQuadBottom = signaleGefiltert.filter(s => s.eventTyp === 'quadruple').length;
    const assetsAnzahl = new Set(signaleGefiltert.map(s => s.asset)).size;
    // Bewusst von ALLEN Signalen (nicht der gefilterten Liste), da Trade-IDs
    // asset-uebergreifend hochgezaehlt werden - "naechste freie Nummer" muss beim Filtern
    // auf ein einzelnes Asset weiterhin global stimmen.
    const tradeIdInfo = wlTradeIdUebersicht(alleSignale);

    // Zoom im Chart = automatischer Zeitraum-Filter fuer die Tabelle: nur Signale, die im
    // gerade sichtbaren Chart-Ausschnitt liegen (im Indizes-Modus zusaetzlich nur die dort
    // angezeigten Index-Assets). Statistiken oben bleiben bewusst unveraendert.
    const tabelleBasis = !zoomAktiv ? signaleGefiltert : signaleGefiltert.filter(s => {
      const t = new Date(s.date+'T00:00:00').getTime();
      return t >= minT && t <= maxT && (chartModus !== 'indices' || istIndexRelevantesAsset(s.asset));
    });
    const tabelleSortiert = tabelleBasis.slice().sort((a,b) => {
      let cmp;
      if (sortSpalte === 'asset') cmp = a.asset.localeCompare(b.asset) || a.date.localeCompare(b.date);
      else cmp = a.date.localeCompare(b.date) || (a.uhrzeit||wlTagesClose(a.date, a.asset)).localeCompare(b.uhrzeit||wlTagesClose(b.date, b.asset));
      return sortRichtung === 'asc' ? cmp : -cmp;
    });
    wlFarbenVergeben(tabelleSortiert);
    // Keine automatische Zusammenklapp-Gruppierung mehr - weder nach Trade-ID noch nach
    // Kalendertag. Colin wollte das komplett weg: jedes Signal bekommt immer seine eigene,
    // sofort sichtbare Zeile (kein Klick zum Aufklappen noetig). Die Trade-ID bleibt pro
    // Zeile als Chip sichtbar (siehe wlZeileHtml), damit zusammengehoerige Signale trotzdem
    // erkennbar sind, und das "Nx"-Badge neben dem Datum zeigt weiterhin an, wenn mehrere
    // Signale auf denselben Tag fallen (siehe gleicherTag()/tagBadge in wlZeileHtml).

    // Liest alle Signal-Felder (Datum bis Notiz) aus dem gegebenen Scope-Element aus -
    // gemeinsam genutzt vom normalen Speichern-Button (ganze Tabellenzeile) UND vom
    // Speichern-Button je Einzelsignal innerhalb einer aufgeklappten Trade-Gesamtansicht
    // (gleiche Feld-Klassen .wle-*, nur unterschiedlicher Scope - siehe .wl-felder-scope).
    // Gibt bei ungueltigem Datum null zurueck (Fehlermeldung ist dabei schon angezeigt).
    function wlFelderAuslesen(scope){
      const dateFeld = scope.querySelector('.wle-date');
      const date = schlauesDatumZuIso(parseSchlauesDatum(dateFeld.value));
      if (!date) { dateFeld.classList.add('datum-feld-ungueltig'); alert('Bitte ein vollständiges Datum eingeben, z.B. 26.03.2025.'); return null; }
      return {
        date,
        ...(scope.querySelector('.wle-asset') ? { asset: scope.querySelector('.wle-asset').value.trim() } : {}),
        ...(scope.querySelector('.wle-tf') ? { tf: scope.querySelector('.wle-tf').value.trim() || null } : {}),
        ...(scope.querySelector('.wle-boden1h') ? { boden1h: scope.querySelector('.wle-boden1h').value || null } : {}),
        ...(scope.querySelector('.wle-levelgruppe') ? { levelGruppe: scope.querySelector('.wle-levelgruppe').value || null } : {}),
        ...(scope.querySelector('.wle-mtfsig') ? { mtf: scope.querySelector('.wle-mtfsig').value } : {}),
        ...(scope.querySelector('.wle-notesig') ? { note: scope.querySelector('.wle-notesig').value } : {}),
        ...wlFvgAuslesen(scope),
        ...wlMtfAuslesen(scope),
        // Event-Typ, Pivot-Level, Form und Boden-Typ gibt es auf der 50er-EMA-Retest-Seite
        // nicht mehr (Bottom-spezifische Felder, siehe istEma50Retest weiter oben) - die
        // .wle-*-Elemente fehlen dort im Scope. Wie beim "details"-Feld unten wird der Key
        // dann bewusst NICHT mitgeschickt, damit das PATCH die gespeicherten Werte nicht anfasst.
        ...(scope.querySelector('.wle-event') ? { eventTyp: scope.querySelector('.wle-event').value } : {}),
        ...(scope.querySelector('.wle-multiasset') ? { multiAsset: scope.querySelector('.wle-multiasset').checked } : {}),
        ...(scope.querySelector('.wle-form') ? { form: scope.querySelector('.wle-form').value } : {}),
        ...(scope.querySelector('.wle-bodentyp') ? { bodenTyp: scope.querySelector('.wle-bodentyp').value } : {}),
        notiz: scope.querySelector('.wle-notiz').value.trim() || null,
        // Das Details-Feld fehlt im Scope, wenn dieses Signal Teil eines gruppierten
        // Multi-Timeframe-Trades ist (siehe wlEditRowHtml) - dann wird "details" hier
        // bewusst NICHT mitgeschickt, damit das PATCH den Wert nicht anfasst (er wird
        // stattdessen gemeinsam ueber die Trade-Gesamtansicht gespeichert, siehe
        // wl-trade-gesamt-save).
        ...(scope.querySelector('.wle-details') ? { details: scope.querySelector('.wle-details').value.trim() || null } : {}),
        ...(scope.querySelector('.wle-zieldatum') ? { zielDatum: scope.querySelector('.wle-zieldatum').value || null } : {}),
        tradeId: scope.querySelector('.wle-tradeid').value.trim() || null,
        ...(scope.querySelector('.wle-fng') ? { fearGreed: scope.querySelector('.wle-fng').value } : {}),
        ...(scope.querySelector('.wle-pattern') ? { pattern: scope.querySelector('.wle-pattern').value } : {}),
        ...(scope.querySelector('.wle-candles') ? { candles: scope.querySelector('.wle-candles').value } : {}),
        ...(scope.querySelector('.wle-divlokal') ? { divLokal: scope.querySelector('.wle-divlokal').value } : {}),
        ...(scope.querySelector('.wle-divstruktur') ? { divStruktur: scope.querySelector('.wle-divstruktur').value } : {}),
        ...(scope.querySelector('.wle-pivot') ? { pivotLevel: scope.querySelector('.wle-pivot').value } : {}),
        uhrzeit: scope.querySelector('.wle-uhrzeit').value,
        // Trade-Felder nur, wenn sie in diesem Scope stehen (Einzel-Signal oder Trade-Gesamtansicht);
        // im Signal-Formular eines Multi-TF-Trades fehlen sie -> werden dann NICHT mitgeschickt.
        ...wlTradeFelderAuslesen(scope),
        ...(scope.querySelector('.wle-rolle') ? { signalRolle: scope.querySelector('.wle-rolle').value } : {}),
        // "Level gebrochen/gehalten" und "Guter Spot-Kauf" (inkl. Preis) gibt es auf der
        // 50er-EMA-Retest-Seite nicht mehr (Colins Wunsch) - gleiches Omit-Pattern wie oben
        // bei Event/Pivot-Level/Form/Boden-Typ.
        ...(scope.querySelector('.wle-levelbruch') ? (v => ({ levelGebrochenGehalten: v !== '', levelBruch: (v === 'minimal' || v === 'deutlich') ? v : null }))(scope.querySelector('.wle-levelbruch').value) : {}),
        ...(scope.querySelector('.wle-nurbestaetigung') ? { nurBestaetigung: scope.querySelector('.wle-nurbestaetigung').checked } : {}),
        ...(scope.querySelector('.wle-gutspotkauf') ? { guterSpotKauf: scope.querySelector('.wle-gutspotkauf').checked } : {}),
        ...(scope.querySelector('.wle-spotkaufpreis') ? { spotKaufPreis: scope.querySelector('.wle-spotkaufpreis').value.trim() || null } : {})
      };
    }

    // FVG-Felder (Colin, 25.11.2026): mehrere Timeframe-Signale mit genauer Uhrzeit (Haken + Zeit),
    // Entry-Zeitpunkt und Timeframe der Vektor-Kerze fuer den Stop-Loss.
    // FVG-Panel (Colin, 25.11.2026): kompakter Block ganz links ueber dem Feld-Grid - Timeframe-
    // Signale mit Uhrzeit, Vektor-Bruchkerzen, Entry/Exit-Zeitpunkt, SL-Timeframe + berechnete Dauern.
    function wlMtfPanelHtml(s){
      const sig = Array.isArray(s.mtfSignale) ? s.mtfSignale : [];
      const st = [['','–'],['bestaetigt','bestätigt'],['sichtbar','sichtbar, noch nicht bestätigt'],['kam_nicht','kam nicht']];
      const zeilen = WL_MTF_TFS.map(tf => { const e = sig.find(x => x.tf === tf) || {};
        return '<div class="wl-mtf-zeile" data-tf="'+tf+'"><b class="wl-mtf-tf">'+tf+'</b>' +
          '<label title="A = tiefstes Boden-Level, B = höher, C = noch höher. Gleicher Buchstabe = gleiches Level.">Level'+auswahlHtml('wle-mtflevel', [['','–'],['A','A (tiefstes)'],['B','B'],['C','C']], ['A','B','C'].includes(e.level) ? e.level : '')+'</label>' +
          // 15m: kein eigenes Signal (Colin bekommt erst beim 15m+30m-Combo eine Meldung) - nur das Level zaehlt
          (tf === '15m' ? '<span class="muted wl-mtf-hinweis">nur Level – Signal kommt erst mit 30m</span>' :
          '<label>Uhrzeit<input type="time" class="wle-mtfzeit" value="'+esc(e.zeit||'')+'"></label>' +
          '<label>Status'+auswahlHtml('wle-mtfstatus', st, e.status||'')+'</label>' +
          (tf === '1H' ? '<label class="wl-check" title="Entry schon beim 15m+30m-Signal möglich, während die 1H-Kerze den Boden schon zeigt, aber noch nicht geschlossen ist"><input type="checkbox" class="wle-mtffrueh"'+(e.frueh?' checked':'')+'> Früh-Entry möglich (1H sichtbar, noch nicht bestätigt)</label>' : '')) +
        '</div>'; }).join('');
      return '<div class="wl-fvg-panel wl-mtf-panel"><div class="wl-fvg-karte"><div class="wl-fvg-titel">Timeframes (15m · 30m · 1H)</div>'+zeilen +
        '<div class="wl-mtf-info muted">'+wlMtfLevelInfo(sig)+'</div></div>' +
        (() => { const d = wlMtfDauern(s); return '<div class="wl-fvg-karte wl-fvg-ablauf"><div class="wl-fvg-titel">Ablauf</div>' +
          '<label>Entry-Zeitpunkt<input type="datetime-local" class="wle-entryzeit" value="'+esc(s.entryZeit||'')+'"></label>' +
          '<label>Entry per'+auswahlHtml('wle-entryorder', [['','–'],['limit','Limit-Order'],['market','Market-Order']], s.entryOrder||'')+'</label>' +
          '<label title="Wann ist der Trade in Take-Profit, Stop-Loss oder Break-even gelaufen?">Exit-Zeitpunkt (TP / SL / BE)<input type="datetime-local" class="wle-exitzeit" value="'+esc(s.exitZeit||'')+'"></label>' +
          '<div class="wl-fvg-dauer">⏱ Erstes Signal → Entry: <b>'+(d.bisEntry || '–')+'</b><br>⏱ Entry → Exit: <b>'+(d.tradeDauer || '–')+'</b></div></div>'; })() +
      '</div>';
    }
    // Level-Gruppen A/B/C (A = tiefstes Level): welche Timeframes lagen auf demselben Level?
    function wlMtfLevelInfo(sig){
      const gruppen = {};
      (sig||[]).forEach(e => { if (['A','B','C'].includes(e.level)) (gruppen[e.level] = gruppen[e.level] || []).push(e.tf); });
      const teile = Object.keys(gruppen).sort().map(k => k+': '+gruppen[k].join(' + '));
      const alleGleich = Object.keys(gruppen).length === 1 && gruppen[Object.keys(gruppen)[0]].length === 3;
      const best = (sig||[]).filter(x => x.tf !== '15m' && x.status === 'bestaetigt').length;
      return 'Level: <b>'+(teile.length ? (alleGleich ? 'alle 3 auf gleichem Level' : teile.join(' · ')) : '–')+'</b> · bestätigt: <b>'+best+'/2</b> <span title="A = tiefstes Level, B/C = höher">ⓘ A = tiefstes</span>';
    }
    function wlMtfDauern(s){
      const zeiten = (Array.isArray(s.mtfSignale) ? s.mtfSignale : []).filter(x => x.zeit).map(x => x.zeit).sort();
      const diff = (a, b) => { const m = (new Date(b) - new Date(a)) / 60000; return isFinite(m) && m >= 0 ? Math.round(m) : null; };
      const m1 = (zeiten.length && s.entryZeit && s.date) ? diff(s.date+'T'+zeiten[0], s.entryZeit) : null;
      const m2 = (s.entryZeit && s.exitZeit) ? diff(s.entryZeit, s.exitZeit) : null;
      return { bisEntry: wlMinutenText(m1), tradeDauer: wlMinutenText(m2) };
    }
    function wlMtfAuslesen(scope){
      if (!scope.querySelector('.wl-mtf-zeile')) return {};
      const liste = [...scope.querySelectorAll('.wl-mtf-zeile')].map(z => {
        const level = z.querySelector('.wle-mtflevel').value || null;
        const q = c => z.querySelector(c);
        return { tf: z.dataset.tf, level, zeit: q('.wle-mtfzeit') ? (q('.wle-mtfzeit').value || null) : null,
          status: q('.wle-mtfstatus') ? (q('.wle-mtfstatus').value || null) : null, frueh: q('.wle-mtffrueh') ? q('.wle-mtffrueh').checked : false };
      }).filter(e => e.level != null || e.zeit || e.status || e.frueh);
      const ez = scope.querySelector('.wl-mtf-panel .wle-entryzeit'), xz = scope.querySelector('.wl-mtf-panel .wle-exitzeit');
      const eo = scope.querySelector('.wl-mtf-panel .wle-entryorder');
      // Timeframe-Text fuer Tabelle/Filter automatisch aus dem Panel (alle TFs ausser "kam nicht")
      const tfAuto = liste.filter(e => e.status !== 'kam_nicht' && (e.zeit || e.status || e.level)).map(e => e.tf).join(' + ');
      return { mtfSignale: liste, ...(tfAuto ? { tf: tfAuto } : {}), entryZeit: ez ? (ez.value || null) : undefined, exitZeit: xz ? (xz.value || null) : undefined, entryOrder: eo ? eo.value : undefined };
    }
    function wlFvgPanelHtml(s){
      const sig = Array.isArray(s.fvgSignale) ? s.fvgSignale : [];
      const sigZeilen = WL_FVG_TFS.map(tf => { const e = sig.find(x => x.tf === tf);
        return '<div class="wl-fvg-zeile'+(e ? '' : ' aus')+'"><label class="wl-check"><input type="checkbox" class="wle-fvgsig" data-tf="'+tf+'"'+(e ? ' checked' : '')+'> '+tf+'</label>' +
          '<input type="time" class="wle-fvgzeit" data-tf="'+tf+'" value="'+esc(e && e.zeit ? e.zeit : '')+'" title="Uhrzeit des '+tf+'-Signals"></div>'; }).join('');
      const vekt = WL_FVG_TFS.map(tf => '<label class="wl-check"><input type="checkbox" class="wle-vektortf" value="'+tf+'"'+((s.vektorTfs||[]).includes(tf) ? ' checked' : '')+'> '+tf+'</label>').join('');
      const d = wlFvgDauern(s);
      return '<div class="wl-fvg-panel">' +
        '<div class="wl-fvg-karte"><div class="wl-fvg-titel">Signale (TF + Uhrzeit)</div>'+sigZeilen+'</div>' +
        '<div class="wl-fvg-karte"><div class="wl-fvg-titel">Vektor-Bruchkerze auf</div><div class="wl-fvg-vekt">'+vekt+'</div></div>' +
        '<div class="wl-fvg-karte wl-fvg-ablauf">' +
          '<div class="wl-fvg-titel">Ablauf</div>' +
          '<label>Entry-Zeitpunkt<input type="datetime-local" class="wle-entryzeit" value="'+esc(s.entryZeit||'')+'"></label>' +
          '<label title="Wann ist der Trade in Take-Profit, Stop-Loss oder Break-even gelaufen? (Ob TP/SL/BE steht im Feld Ausgang)">Exit-Zeitpunkt (TP / SL / BE)<input type="datetime-local" class="wle-exitzeit" value="'+esc(s.exitZeit||'')+'"></label>' +
          '<label title="Auf welchem Timeframe lag die Vektor-Kerze, nach der der Stop-Loss gesetzt wurde?">SL-Timeframe (Vektor-Kerze)'+auswahlHtml('wle-sltf', [['','–']].concat(WL_FVG_TFS.map(t => [t, t])), s.slTf || '')+'</label>' +
          '<div class="wl-fvg-dauer">⏱ Erstes Signal → Entry: <b class="wl-fvg-d1">'+(d.bisEntry || '–')+'</b><br>⏱ Entry → Exit: <b class="wl-fvg-d2">'+(d.tradeDauer || '–')+'</b></div>' +
        '</div>' +
      '</div>';
    }
    function wlMinutenText(m){
      if (m == null) return '';
      const t = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), min = m % 60;
      return [t ? t+' T' : '', h ? h+' h' : '', (min || (!t && !h)) ? min+' min' : ''].filter(Boolean).join(' ');
    }
    // Dauern: erstes Timeframe-Signal (Datum + frueheste Uhrzeit) -> Entry, und Entry -> Exit.
    function wlFvgDauern(s){
      const zeiten = (Array.isArray(s.fvgSignale) ? s.fvgSignale : []).filter(x => x.zeit).map(x => x.zeit).sort();
      const diff = (a, b) => { const m = (new Date(b) - new Date(a)) / 60000; return isFinite(m) && m >= 0 ? Math.round(m) : null; };
      const m1 = (zeiten.length && s.entryZeit && s.date) ? diff(s.date+'T'+zeiten[0], s.entryZeit) : null;
      const m2 = (s.entryZeit && s.exitZeit) ? diff(s.entryZeit, s.exitZeit) : null;
      return { bisEntry: wlMinutenText(m1), tradeDauer: wlMinutenText(m2) };
    }
    function wlFvgDauerText(s){ return wlFvgDauern(s).bisEntry; }
    function wlFvgAuslesen(scope){
      if (!scope.querySelector('.wle-fvgsig')) return {};
      const liste = [...scope.querySelectorAll('.wle-fvgsig')].filter(c => c.checked).map(c => ({
        tf: c.dataset.tf, zeit: (scope.querySelector('.wle-fvgzeit[data-tf="'+c.dataset.tf+'"]') || {}).value || null }));
      return { fvgSignale: liste, tf: liste.map(x => x.tf).join(' + ') || null,
        entryZeit: scope.querySelector('.wle-entryzeit').value || null,
        exitZeit: scope.querySelector('.wle-exitzeit').value || null,
        slTf: scope.querySelector('.wle-sltf').value,
        vektorTfs: [...scope.querySelectorAll('.wle-vektortf')].filter(c => c.checked).map(c => c.value) };
    }

    // Liest die Trade-Felder (siehe wlTradeFelderHtml) aus einem Scope - leeres Objekt, wenn sie
    // dort nicht stehen. Genutzt vom Einzel-Signal-Formular und von der Trade-Gesamtansicht.
    function wlTradeFelderAuslesen(scope){
      const q = c => scope.querySelector('.'+c);
      if (!q('wle-status')) return {};
      const mtf = q('wle-mtf') ? q('wle-mtf').value : null;
      const status = q('wle-status').value;
      const frueh = q('wle-fruehmoeglich') ? q('wle-fruehmoeglich').value : '';
      const erg = {
        status, mtf,
        ...(q('wle-phase') ? { marktphase: q('wle-phase').value } : {}),
        entrySimulation: q('wle-entrysim').value,
        // Ausgang gibt es nur mit Entry - bei No Entry leer speichern
        ergebnisDetail: status === 'no_entry' ? '' : q('wle-ergebnisdetail').value,
        zielmethode: [...scope.querySelectorAll('.wle-zielm:checked')].map(c => c.value).join(','),
        zielText: scope.querySelector('.wle-zielm[value="manuelles_ziel"]:checked') && q('wle-zieltext') ? q('wle-zieltext').value : '',
        kursverlauf: q('wle-kursverlauf').value,
        keinTradeGrund: q('wle-keintradegrund').value,
        regelkonform: q('wle-regelkonform').value,
        regelkonformGrund: q('wle-regelkonformgrund').value.trim() || null,
        fruehEntryMoeglich: frueh,
        fruehEntryErgebnis: frueh === 'ja' && q('wle-fruehergebnis') ? q('wle-fruehergebnis').value : ''
      };
      // Felder, die auf dieser Seite nicht angezeigt werden (z.B. MTF/Frueh-Entry bei FVG), nicht anfassen
      if (mtf === null) { delete erg.mtf; delete erg.mtfGleichesLevel; }
      if (!q('wle-fruehmoeglich')) { delete erg.fruehEntryMoeglich; delete erg.fruehEntryErgebnis; }
      if (q('wle-rr')) erg.rr = q('wle-rr').value;
      if (q('wle-tasset') && q('wle-tasset').value.trim()) erg.asset = q('wle-tasset').value.trim();
      return erg;
    }

    // Die aufklappbare Detailansicht (Bearbeiten-Panel) eines einzelnen Signals.
    // Nur das Formular (Felder-Grid + Checkboxen + Notiz) eines einzelnen Signals, OHNE
    // Kopf/Screenshots/Details-Textfeld/Speichern-Button drumherum - wird sowohl fuer ein
    // einzelnes (nicht gruppiertes) Signal genutzt als auch, eingeklappt, pro Einzelsignal
    // innerhalb einer aufgeklappten Trade-Gesamtansicht (siehe wlRenderTradeGesamt).
    // Trade-Felder (gelten fuer den ganzen Trade): einmal in der Trade-Gesamtansicht bzw.
    // bei Einzel-Signalen direkt im Formular. Umbau 22.11.2026 (Colin): vorher pro Signal,
    // was bei Multi-TF-Trades zu widerspruechlichen Eintraegen fuehrte.
    function wlTradeFelderHtml(s){
      const st = wlStatus(s);
      return '' +
          '<label class="wl-detail-kurz" style="width:120px" title="Ergebnis des GANZEN Trades (Win, Lose, No Entry …) – gilt für alle Signale mit dieser Trade-ID. Ob ein einzelnes Signal nur Vorsignal war, steht bei „Rolle im Trade“ im jeweiligen Signal.">Ergebnis (ganzer Trade)<select class="wle-status">'+statusOptionsHtml(st)+'</select></label>' +
          '<label class="wl-detail-kurz" style="width:100px" title="Unabhaengig vom Ergebnis: hat das Setup zum Zeitpunkt des Signals die eigenen Entry-Kriterien erfuellt (MTF-Konfluenz, Multi-Asset, sauberes Pattern)?">Regelkonform'+auswahlHtml('wle-regelkonform', [['','–'],['ja','Ja'],['nein','Nein'],['klaerung','In Klärung']], s.regelkonform === true ? 'ja' : (s.regelkonform === false ? 'nein' : (s.regelkonformKlaerung ? 'klaerung' : '')))+'</label>' +
          (ohneBottomExtras ? '' : '<label class="wl-detail-kurz" style="width:90px">Marktphase'+auswahlHtml('wle-phase', [['','–'],['uptrend','Uptrend'],['downtrend','Downtrend'],['ranging','Range']], s.marktphase)+'</label>') +
          (istFvg ? '<label class="wl-detail-kurz" style="width:90px" title="Geplantes Risk:Reward – Minimum 3R, z.B. 4 bei gutem Take-Profit-Ziel">R:R'+'<input type="text" inputmode="decimal" class="wle-rr" value="'+(s.rr != null ? String(s.rr).replace('.', ',') : '')+'" placeholder="z.B. 4"'+(s.rr != null && s.rr < 3 ? ' style="border-color:var(--red)" title="Unter 3R – Mindestregel verletzt"' : '')+'></label>' : '') +
          '<label title="Wie wäre der Einstieg gelaufen? „Limit nicht gefüllt“ umfasst auch: R:R war direkt zu schlecht, deshalb Limit gesetzt, das nie gefüllt wurde.">Entry'+auswahlHtml('wle-entrysim', [['','–'],
            ['direkter_entry','Direkter Entry'],['limit_theoretisch_gefuellt','Limit gefüllt'],
            ['limit_nicht_gefuellt','Limit nicht gefüllt'],
            ['nachkauf_moeglich','Nur Nachkauf möglich (kein eigenständiger Entry)'],
            ['kein_regelkonformer_entry','Kein regelkonformer Entry']].concat(['entry_schlechtes_rr','nicht_eindeutig'].includes(s.entrySimulation) ? [[s.entrySimulation, 'alt: '+s.entrySimulation+' – bitte neu zuordnen']] : []), s.entrySimulation)+'</label>' +
          '<label class="wl-feld-ausgang"'+(st==='no_entry'?' style="display:none"':'')+' title="Nur wenn es einen Entry gab: wie ist der Trade ausgegangen? Bei No Entry steht im Feld Kursverlauf, was der Kurs ohne dich gemacht hat.">Ausgang'+auswahlHtml('wle-ergebnisdetail', [['','–'],
            ['noch_nicht_bewertet','Noch nicht bewertet'],['target_erreicht','Target erreicht'],
            ['be_2r','Break-even nach 2R'],['stop_loss','Stop-Loss erreicht'],
            ['setup_invalidiert','Setup invalidiert'],['verlauf_unklar','Verlauf unklar']].concat(['kein_entry','kein_trade_rr'].includes(s.ergebnisDetail) ? [[s.ergebnisDetail, 'alt: '+s.ergebnisDetail+' – bitte über Feld Entry eintragen']] : []), s.ergebnisDetail)+'</label>' +
          wlZielMultiHtml(s.zielmethode) +
          '<label class="wl-feld-zieltext"'+(wlZielListe(s.zielmethode).includes('manuelles_ziel') ? '' : ' style="display:none"')+' title="Welches Ziel genau? z.B. 64.500 $ / Wochen-Hoch / letztes Swing-High">Manuelles Ziel<input type="text" class="wle-zieltext" value="'+esc(s.zielText||'')+'" placeholder="z.B. 64.500 $ – letztes Swing-High"></label>' +
          '<label>Kursverlauf'+auswahlHtml('wle-kursverlauf', [['','–'],
            ['direkt_target','Direkt zum Target'],
            ['unter_entry_ueber_pivot_dann_target','Unter Entry, aber über Pivot gehalten, danach Target'],
            ['unter_entry_unter_pivot_dann_target','Unter Entry und unter Pivots gehalten, danach Target'],
            ['unter_entry_dann_target','Unter Entry, Stop gehalten, danach Target (alt – bitte zuordnen)'],
            ['2r_dann_zurueck','2R erreicht, danach zurück zum Entry'],['direkt_stop','Direkt zum Stop-Loss'],
            ['laenger_seitwaerts_stop','Länger seitwärts, dann Stop-Loss'],
            ['laenger_seitwaerts_target','Länger seitwärts, danach Target'],
            ['entry_nie_erreicht','Entry nie erreicht, direkt gestiegen'],
            ['stop_target_gleiche_kerze','Stop und Target in derselben Kerze'],['sonstiger_verlauf','Sonstiger Verlauf']], s.kursverlauf)+'</label>' +
          '<label>Grund für "Kein Trade"'+auswahlHtml('wle-keintradegrund', [['','–'],
            ['rr_schlecht','Risk-Reward zu schlecht'],['langer_docht','Historischer langer Docht'],
            ['sl_zu_weit','Stop-Loss zu weit entfernt'],['ziel_zu_nah','Ziel zu nah'],
            ['keine_htf_bestaetigung','Keine andere Timeframe-Bestätigung'],['pattern_nicht_sauber','Pattern nicht sauber'],
            ['divergenz_fehlte','Divergenz/Bestätigung fehlte'],['sonstiger_grund','Sonstiger Grund']], s.keinTradeGrund)+'</label>' +
          (istFvg ? '' : ''+
          (istMtf ? '' : '<label class="wl-detail-kurz" style="width:120px" title="Test: Wäre ein Entry schon möglich gewesen, als 1 Timeframe bestätigt und das 2. Timeframe sichtbar, aber noch NICHT bestätigt war (z.B. bei Triple Bottoms)? Zählt nicht für Regelkonform - wird in der Auswertung mit dem Standard-Entry verglichen.">Früh-Entry möglich?'+auswahlHtml('wle-fruehmoeglich', [['','–'],['ja','Ja'],['nein','Nein']], s.fruehEntryMoeglich === true ? 'ja' : (s.fruehEntryMoeglich === false ? 'nein' : ''))+'</label>') +
          (istMtf ? '' : '<label class="wl-detail-kurz wl-feld-fruehergebnis" style="width:120px'+(s.fruehEntryMoeglich === true ? '' : ';display:none')+'" title="Wie wäre der Früh-Entry ausgegangen?">Ergebnis Früh-Entry'+auswahlHtml('wle-fruehergebnis', [['','–'],['win','Win'],['be_win','BE Win'],['be_loss','BE Loss'],['lose','Lose'],['no_entry','No Entry']], s.fruehEntryErgebnis)+'</label>')) +
          '<label class="wl-detail-voll" style="grid-column:span 2">Grund (falls nicht regelkonform)<input type="text" class="wle-regelkonformgrund" value="'+esc(s.regelkonformGrund||'')+'" placeholder="z.B. keine MTF-Konfluenz auf 30m/1h, kein Multi-Asset-Signal"></label>' +
        '';
    }
    // nurSignal = true: Signal innerhalb eines Multi-TF-Trades -> nur Chart-Struktur + Rolle,
    // die Trade-Felder stehen dann einmal oben in der Trade-Gesamtansicht.
    function wlFelderGridHtml(s, nurSignal){
      const st = wlStatus(s);
      return (istFvg ? wlFvgPanelHtml(s) : '') + (istMtf ? wlMtfPanelHtml(s) : '') + '<div class="wl-detail-grid">' +
          '<label class="wl-detail-kurz" style="width:82px">Datum<input type="text" class="wle-date" value="'+formatSchlauesDatum(parseSchlauesDatum(s.date))+'" placeholder="TT.MM.JJJJ"></label>' +
          '<label class="wl-detail-kurz" style="width:76px" title="Kerzen-Close, leer = Tageschart-Close (automatisch 01:00 im Winter / 02:00 im Sommer)">Uhrzeit' +
            '<input type="time" class="wle-uhrzeit" value="'+esc(s.uhrzeit||'')+'"></label>' +
          // Bei Signalen eines Trades steht das Asset oben in der Trade-Gesamtansicht (gilt fuer alle)
          (nurSignal ? '' : '<label class="wl-detail-kurz" style="width:100px">Asset<input type="text" class="wle-asset" value="'+esc(s.asset)+'" placeholder="z.B. BTC"></label>') +
          (ohneBottomExtras ? ''
            : '<label class="wl-detail-kurz" style="width:80px">Timeframe(s)<input type="text" class="wle-tf" value="'+esc(s.tf||'')+'" placeholder="z.B. 1D + 3D"></label>') +
          (ohneBottomExtras ? '' : '<label class="wl-detail-kurz wle-boden1h-wrap" style="width:120px"'+(/\b4H\b/i.test(s.tf||'')?'':' hidden')+' title="Nur bei 4H-Signalen: Gab es zusätzlich einen Boden auf dem 1H-Timeframe?">1H-Boden auch?'+auswahlHtml('wle-boden1h', [['','–'],['ja','Ja, 1H-Boden'],['nein','Nein']], s.boden1h)+'</label>') +
          (nurSignal ? '' : wlTradeFelderHtml(s)) +
          (nurSignal ? '<label class="wl-detail-kurz" style="width:120px">Rolle im Trade <span class="wl-info" tabindex="0" data-tip="Vorsignal: kam vor dem Entry, Regeln noch nicht erfüllt – kein Trade. Starter (~0,2 %, Limit-Order): NUR wenn der Boden auf dem NÄCHSTHÖHEREN Timeframe (z.B. 3D/1W) schon sichtbar ist bzw. sich klar abzeichnet, plus sehr sauberer Boden an einem Swing-Tief (12H + 1D gleichzeitig = 1 TF). Kommt der höhere TF nie, zählt ein Verlust nur als Starter-Verlust. Main-Entry: zweiter echter TF bestätigt – hier auf volle Größe. Bestätigung: kam erst nach dem Entry dazu.">!</span>'+auswahlHtml('wle-rolle', [['','–'],['vorsignal','Vorsignal'],['starter','Starter (0,2 %)'],['entry','Main-Entry'],['bestaetigung','Bestätigung (nach Entry)']], s.signalRolle)+'</label>' : '') +
          ((istEma50Retest || istFvg) ? '' : '<label class="wl-detail-kurz" style="width:110px">Event'+auswahlHtml('wle-event', [['','–'],['single','Quick Bottom'],['double','Double Bottom'],['triple','Triple Bottom'],['quadruple','Quadruple Bottom']], s.eventTyp)+'</label>') +
          (ohneBottomExtras || wlKeinKrypto(s.asset) ? '' : '<label class="wl-detail-kurz" style="width:90px" title="Crypto Fear &amp; Greed Index (0 = extreme Angst, 100 = extreme Gier) am Signal-Tag - wird automatisch eingetragen. Nur ausfüllen, wenn du den Wert überschreiben willst.">Fear &amp; Greed (auto)<input type="number" min="0" max="100" step="1" class="wle-fng" placeholder="'+(s.fearGreed != null ? s.fearGreed : '–')+'" value="'+(s.fearGreedManuell != null ? s.fearGreedManuell : '')+'"></label>') +
          (istFvg ? '' : '<label class="wl-detail-kurz" style="width:74px">Pattern (Gesamt)'+auswahlHtml('wle-pattern', [['','–'],['valid','valid'],['clean','clean'],['choppy','choppy']], s.pattern)+'</label>') +
          (istFvg ? '' : '<label>Kerzen'+auswahlHtml('wle-candles', [['','–'],['choppy','Choppy Candles'],['decent','Decent Candles'],['gap','Gap Candles'],['mini','Mini Candles (Doji/Hammer/Shooting Star)']], s.candles)+'</label>') +
          (ohneBottomExtras ? '' : '<label>Divergenz lokal'+auswahlHtml('wle-divlokal', [['','–'],['leicht','Leichte RSI Div.'],['rsi','RSI Div.'],['stark','Starke RSI Div.'],['none','No Div.'],['hidden','RSI Hidden Div.']], s.divLokal)+'</label>') +
          (ohneBottomExtras ? '' : '<label>Divergenz strukturell'+auswahlHtml('wle-divstruktur', [['','–'],['leicht','Leichte RSI Div.'],['rsi','RSI Div.'],['stark','Starke RSI Div.'],['none','No Div.'],['hidden','RSI Hidden Div.']], s.divStruktur)+'</label>') +
          ((istEma50Retest || istFvg) ? '' : '<label>Pivot-Level'+auswahlHtml('wle-pivot', [['','–'],['exakt','Exakt gleiches Level (auf den Pip genau)'],['perfekt','Perfektes Level'],['nicht_perfekt','Leicht abweichendes Level'],['zu_weit_abweichend','Zu weit abweichendes Level']], s.pivotLevel)+'</label>') +
          '<label class="wl-detail-kurz" style="width:56px" title="Note DIESES Signals: A = gut genug für einen Trade (Position/Versuch), B = zu dem Zeitpunkt nicht gut genug">Note'+auswahlHtml('wle-notesig', [['','–']].concat(WL_NOTEN.map(n => [n, n])), s.note)+'</label>' +
          (ohneBottomExtras ? '' : '<label class="wl-detail-kurz" style="width:78px" title="MTF aus Sicht DIESES Signals: wie viele Timeframes waren zu dem Zeitpunkt bestätigt bzw. schon absehbar? (12H + 1D zählen als einer)">MTF'+auswahlHtml('wle-mtfsig', [['','–'],['1','Only 1 TF'],['2','2 TF (Achtung: 12H, 1D)'],['4','2 TF'],['3','3 TF']], s.mtf ? String(s.mtf) : '')+'</label>') +
          ((istEma50Retest || ohneBottomExtras) ? '' : '<label class="wl-detail-kurz" style="width:70px" title="Pivot-Level über die Timeframes: Signale dieses Trades mit dem GLEICHEN Buchstaben liegen auf demselben Level (z.B. 1D = A, 3D = A, 1W = B). Bei nur einem Signal leer lassen.">Level'+auswahlHtml('wle-levelgruppe', [['','–'],['A','A'],['B','B'],['C','C'],['D','D']], s.levelGruppe)+'</label>') +
          ((istEma50Retest || istFvg) ? '' : '<label>Form'+auswahlHtml('wle-form', s.form === 'bogen_unsauber' ? WL_FORM_OPTIONEN.concat([['bogen_unsauber','Bogen unsauber (alt – bitte neu zuordnen)']]) : WL_FORM_OPTIONEN, s.form)+'</label>') +
          ((istEma50Retest || ohneBottomExtras) ? '' : '<label title="Strukturell unterschiedliche Boden-Arten, v.a. im 1W/1M-Chart: Basisboden = lange Seitwaerts-Akkumulation auf gleichem Level ueber viele Wochen/Monate; W-Pattern = kompakter, scharfer Doppelboden ueber wenige Kerzen">Boden-Typ'+auswahlHtml('wle-bodentyp', [['','–'],['basisboden','Basisboden'],['w_pattern','W-Pattern']], s.bodenTyp)+'</label>') +
          '<label class="wl-detail-kurz" style="width:88px" title="gleiche Nummer bei mehreren Signalen = ein Trade · aktuell höchste: '+tradeIdInfo.hoechste+' · nächste freie: '+tradeIdInfo.naechsteFrei+'">Trade-ID' +
            '<input type="text" class="wle-tradeid" value="'+esc(s.tradeId||'')+'" placeholder="'+tradeIdInfo.naechsteFrei+'">' +
            '<span class="wl-tradeid-info muted" id="wl-tid-info-'+s.id+'"></span></label>' +
        '</div>' +
        // Eigene, kompakte Zeile fuer die drei Checkboxen statt im .wl-detail-grid mit den
        // Dropdown-Feldern - sonst erbten sie die Zeilenhoehe ihrer (viel hoeheren)
        // Nachbarn im selben Flex/Grid-Row und es blieb oben viel leerer grauer Platz
        // (Colins Feedback: "warum ist da so ein riesiges freies graues Feld").
        '<div class="wl-detail-checks">' +
          (istFvg ? '' : '<label class="wl-check"><input type="checkbox" class="wle-multiasset"'+(s.multiAsset?' checked':'')+'> Multi-Asset (mehrere Assets gleichzeitig)</label>') +
          ((istEma50Retest || istFvg) ? '' : (() => { const v = (s.levelBruch || (s.levelGebrochenGehalten ? 'offen' : '')); const o = (w,t) => '<option value="'+w+'"'+(v===w?' selected':'')+'>'+t+'</option>';
            return '<label class="wl-check" title="Minimal = Kerzen-Close nur knapp unter dem Pivot-Level (Docht-artig, sofort zurück). Deutlich = Close klar unter dem Level (z.B. mehrere Kerzen oder großer Body darunter), am Ende aber doch gehalten.">Level zwischenzeitlich gebrochen, aber gehalten: <select class="wle-levelbruch">'+o('','nein')+(v==='offen'?o('offen','ja (Stärke offen)'):'')+o('minimal','minimal gebrochen')+o('deutlich','deutlich gebrochen')+'</select></label>'; })()) +
          (ohneBottomExtras ? '' : '<label class="wl-check" title="Kein eigenstaendiges, regelkonformes Setup (z.B. kein eindeutiges Pivot-Level, choppy Candles, Pattern zu kurz - keine/nur eine Kerze zwischen den Tiefpunkten) - bestaetigt nur eine groessere Bewegung. Ergebnis trotzdem eintragen, als haette man nach Standardregeln gehandelt, damit sichtbar bleibt, ob es funktioniert haette."><input type="checkbox" class="wle-nurbestaetigung"'+(s.nurBestaetigung?' checked':'')+'> Nur bestätigendes Signal (kein eigenständiges Setup)</label>') +
          ((istEma50Retest || ohneBottomExtras) ? '' : '<label class="wl-check" title="Kein valides/regelkonformes MTF-Setup (z.B. nur ein einzelnes 1W/2W-Signal ohne Bestaetigung), war im Nachhinein aber trotzdem ein guter Spot-Einkaufspreis - unabhaengig davon, ob es am Ende der absolute Boden war."><input type="checkbox" class="wle-gutspotkauf"'+(s.guterSpotKauf?' checked':'')+'> 💰 Guter Spot-Einkaufspreis</label>') +
        '</div>' +
        '<label class="wl-detail-voll">Notiz (kurz)<input type="text" class="wle-notiz" value="'+esc(s.notiz||'')+'" placeholder="kurze Notiz für die Tabelle"></label>' +
        ((istEma50Retest || ohneBottomExtras) ? '' : '<label class="wl-detail-voll">Spot-Einkaufspreis (optional)<input type="text" class="wle-spotkaufpreis" value="'+esc(s.spotKaufPreis||'')+'" placeholder="z.B. 82.100 $ oder Preisbereich"></label>');
    }

    // Eingeklappter Umschalter + Formular fuer EIN Signal innerhalb der Trade-Gesamtansicht
    // (siehe wlRenderTradeGesamt) - steht direkt unter den Screenshots dieses Signals,
    // standardmaessig zu, jedes Signal einzeln auf-/zuklappbar. Eigener Speichern-Button
    // pro Signal, damit Colin nicht mehr zur Tabellenzeile dieses Signals scrollen muss,
    // um dessen Felder (Marktphase, Divergenz, Pivot-Level, ...) einzusehen oder zu pflegen.
    // Umschalter-Button, steht NEBEN den Screenshots/dem Ordner-Symbol (gleiche Zeile,
    // siehe wlRenderTradeGesamt), statt wie zuvor als eigene Zeile darunter.
    function wlSignalFelderToggleHtml(s){
      return '<button type="button" class="wl-signal-felder-toggle">Details <span class="wl-signal-felder-arrow">▸</span></button>';
    }
    // Das eingeklappte Formular selbst - eigene, volle Zeile UNTER den Screenshots/dem
    // Umschalter (nicht mehr in der Bild-Zeile selbst, damit es die volle verfuegbare
    // Breite der Gruppe nutzen kann statt zusammengequetscht zu wirken).
    function wlSignalFelderBodyHtml(s){
      return '<div class="wl-signal-felder-body" hidden>' +
          '<div class="wl-felder-scope" data-felder-id="'+s.id+'">' + wlFelderGridHtml(s, true) + '</div>' +
          '<div class="wl-detail-aktionen"><button type="button" class="wl-signal-felder-save" data-felder-id="'+s.id+'">Speichern</button><span class="te-msg"></span></div>' +
        '</div>';
    }

    function wlEditRowHtml(s){
      const gruppiert = wlTradeGesamtSignale(s).length > 0;
      return '<tr class="wl-edit-row" data-id="'+s.id+'" hidden><td colspan="'+(istFvg ? 10 : 13)+'"><div class="wl-detail">' +
        '<div class="wl-detail-kopf">'+assetIconHtml(s.asset)+' <b>'+esc(s.asset)+'</b> <span class="muted">'+esc(wlDatumLabel(s))+(wlZeitLabel(s)?' · '+esc(wlZeitLabel(s)):'')+'</span></div>' +
        '<div class="wl-trade-gesamt-wrap" id="wl-trade-gesamt-'+s.id+'"></div>' +
        // Bei einem gruppierten Multi-Timeframe-Trade stehen die Screenshots UND das
        // Felder-Formular jedes Einzelsignals (eingeklappt) direkt in der Trade-Gesamt-
        // ansicht oben (siehe wlRenderTradeGesamt/wlSignalFelderHtml) - hier also nichts
        // davon noch ein zweites Mal.
        (gruppiert ? '' :
          '<div class="tl-shots-wrap" id="wl-shots-'+s.id+'"></div>' +
          '<div class="wl-felder-scope" data-felder-id="'+s.id+'">' + wlFelderGridHtml(s) + '</div>' +
          '<label class="wl-detail-voll">Details<textarea class="wle-details tl-notiz-auto" rows="1" placeholder="Ausführliche Analyse: Kontext, Divergenzen, Entry/SL-Überlegungen, was gelernt…">'+esc(s.details||'')+'</textarea></label>' +
          '<label class="wl-detail-kurz" style="width:190px" title="Tag, an dem das Preisziel bzw. 3R erreicht wurde - daraus wird die Dauer in Tagen berechnet. Leer = noch nicht erreicht/nicht eingetragen.">⏱ Ziel / 3R erreicht am<input type="date" class="wle-zieldatum" value="'+esc(s.zielDatum||'')+'"></label>') +
        '<div class="wl-detail-aktionen">' +
          (gruppiert ? '' : '<button type="button" class="wl-save" data-felder-id="'+s.id+'">Speichern</button>') +
          '<button type="button" class="wl-cancel ghost">Schließen</button>' +
        '</div>' +
      '</div></td></tr>';
    }

    // Filterzeile unter den Spaltenueberschriften (wie Excel-Autofilter): je Spalte ein
    // Textfeld bzw. Dropdown. Optionen fuer TF/Note kommen aus den vorhandenen Signalen.
    function wlFilterZeileHtml(alle){
      const f = wlSpaltenFilter;
      const sel = (id, opts, wert) => '<select class="wl-colfilter" data-col="'+id+'" id="wlcf-'+id+SFX+'"><option value="">alle</option>' +
        opts.map(o => '<option value="'+esc(o[0])+'"'+(o[0]===wert?' selected':'')+'>'+esc(o[1])+'</option>').join('') + '</select>';
      const txt = (id, wert, ph) => '<input type="text" class="wl-colfilter" data-col="'+id+'" id="wlcf-'+id+SFX+'" placeholder="'+ph+'" autocomplete="off" value="'+esc(wert||'')+'">';
      const uniq = fn => Array.from(new Set(alle.map(fn).filter(Boolean))).sort();
      const tfs = uniq(s => s.tf).map(v => [v, v]);
      const noten = uniq(s => s.note).map(v => [v, v]);
      return '<tr class="wl-filter-row">' +
        '<th>'+sel('analysiert',[['ja','✓ fertig'],['offen','offen']],f.analysiert)+'</th>' +
        '<th>'+txt('datum',f.datum,'z.B. 09/25')+'</th>' +
        '<th>'+txt('trade',f.trade,'Nr.')+'</th>' +
        '<th><input type="text" class="wl-colfilter" id="wlAssetFilter'+SFX+'" placeholder="z.B. Gold, BTC" autocomplete="off" value="'+esc(wlAssetFilter)+'"></th>' +
        '<th>'+sel('tf',tfs,f.tf)+'</th>' +
        '<th>'+sel('setup',[['quick','Quick'],['double','Double'],['triple','Triple'],['quadruple','Quadruple'],['mtf1','Only 1 TF'],['mtf2','2 TF (12H+1D)'],['mtf4','MTF 2'],['mtf3','MTF 3'],['multi','Multi-Asset'],['bogen','Bogen'],['bottom','Bottom']],f.setup)+'</th>' +
        (ohneBottomExtras ? '' : '<th>'+sel('phase',[['uptrend','Uptrend'],['downtrend','Downtrend'],['ranging','Range']],f.phase)+'</th>') +
        (istFvg ? '' : '<th>'+sel('pattern',[['pattern:clean','clean'],['pattern:valid','valid'],['pattern:choppy','choppy'],['candles:mini','Mini Candles'],['candles:gap','Gap Candles'],['candles:decent','Decent Candles'],['candles:choppy','Choppy Candles'],['pivot:exakt','Pivot exakt'],['pivot:perfekt','Pivot perfekt'],['pivot:nicht_perfekt','Pivot abweichend'],['pivot:zu_weit_abweichend','Pivot zu weit']],f.pattern)+'</th>') +
        (ohneBottomExtras ? '' : '<th>'+sel('div',[['doppelt:','Doppelte Div.'],['lokal:rsi','Lokal RSI'],['lokal:stark','Lokal stark'],['lokal:leicht','Lokal leicht'],['lokal:hidden','Lokal hidden'],['lokal:none','Lokal keine'],['struktur:rsi','Struktur RSI'],['struktur:stark','Struktur stark'],['struktur:leicht','Struktur leicht'],['struktur:hidden','Struktur hidden'],['struktur:none','Struktur keine']],f.div)+'</th>') +
        '<th>'+sel('note',noten,f.note)+'</th>' +
        '<th>'+sel('ergebnis',[['win','Win'],['be_win','BE Win'],['be_loss','BE Loss'],['lose','Lose'],['no_entry','No Entry'],['offen','Noch nicht bewertet'],['regel_nein','nicht regelkonform'],['uhrzeit_pruefen','⏰ Uhrzeit prüfen'],['regel_klaerung','Regelkonform in Klärung'],['bestaetigung','nur Bestätigung'],['spot','Spot-Kauf']],f.ergebnis)+'</th>' +
        '<th>'+txt('notiz',f.notiz,'Suche')+'</th>' +
        '<th></th></tr>';
    }

    // Nur die Haupt-Tabellenzeile (ohne Detailzeile) - eigene Funktion, damit sie nach
    // einem Speichern aus der Trade-Gesamtansicht (wlAktualisiereZeile) einzeln neu
    // gebaut werden kann, OHNE die gerade aufgeklappte Detailzeile/Trade-Gesamtansicht
    // mit zu ersetzen (sonst wuerde Colins offene Ansicht beim Speichern zuklappen).
    function wlZeileNurHtml(s, klassen){
      klassen = klassen || [];
      const tagAnzahl = gleicherTag(s);
      // Kurzform "4×" statt "4× selber Tag" - spart Platz in der (ohnehin schon engen)
      // Datum-Spalte, volle Bedeutung steht als Tooltip dahinter.
      const tagBadge = tagAnzahl ? ' <span class="wl-sameday" title="'+tagAnzahl+'× selber Tag">'+tagAnzahl+'×</span>' : '';
      const st = wlStatus(s);
      const setupRest = wlSetupRestText(s);
      const mtfWarnBadge = wlMtfWarnBadgeHtml(s);
      const zielTage = wlZielTage(s);
      const tradeAttr = s.tradeId ? ' data-trade="'+esc(String(s.tradeId))+'"' : '';
      return '<tr class="'+klassen.join(' ')+'" data-id="'+s.id+'" data-date="'+s.date+'"'+tradeAttr+' title="Klick für Details">' +
        '<td class="wl-analysiert-cell"><button type="button" class="wl-analysiert-btn'+(s.analysiert?' ist-analysiert':'')+'" title="'+(s.analysiert?'Komplett analysiert – Klick zum Zurücksetzen':'Als komplett analysiert markieren')+'">✓</button></td>' +
        '<td class="muted">'+esc(wlDatumLabel(s)) +
          (s.uhrzeit ? ' <span class="wl-zeit">'+esc(s.uhrzeit)+'</span>' : '') + tagBadge +
          (wlUhrzeitPruefen(s) ? ' <span class="badge" style="background:transparent;border:1.5px dashed var(--orange);color:var(--orange)" title="Intraday-Signal (z.B. 4H/12H) mit Standard-Uhrzeit 02:00 bzw. ohne Uhrzeit - bitte echte Kerzen-Close-Uhrzeit eintragen">⏰ Uhrzeit prüfen</span>' : '') + '</td>' +
        '<td class="wl-trade-cell">' +
          (s.tradeId
            ? '<span class="wl-trade-bar" style="background:'+wlTradeFarbe(s.tradeId)+'"></span>' +
              '<span class="wl-trade-chip" style="color:'+wlTradeFarbe(s.tradeId)+'">'+esc(s.tradeId)+'</span>'
            : '<span class="muted">–</span>') +
        '</td>' +
        '<td><span class="wl-table-asset">'+assetIconHtml(s.asset)+' '+esc(s.asset)+'</span></td>' +
        '<td class="muted">'+(istFvg && Array.isArray(s.fvgSignale) && s.fvgSignale.length
          ? s.fvgSignale.map(x => esc(x.tf)+(x.zeit ? ' <span class="wl-zeit">'+esc(x.zeit)+'</span>' : '')).join('<br>') +
            (wlFvgDauerText(s) ? '<div title="Erstes Signal → Entry">⏱ '+wlFvgDauerText(s)+'</div>' : '')
          : esc(s.tf||'–'))+'</td>' +
        '<td class="wl-setup-cell">'+wlEventBadgeHtml(s)+(mtfWarnBadge ? ' '+mtfWarnBadge : '')+(setupRest ? ' <span class="muted">'+esc(setupRest)+'</span>' : ((s.eventTyp||mtfWarnBadge) ? '' : '<span class="muted">–</span>'))+'</td>' +
        (ohneBottomExtras ? '' : '<td class="muted">'+WL_PHASE_LABEL[s.marktphase || '']+(!istMtf && s.fearGreed != null ? '<div title="'+(s.gvz != null ? 'Gold-Angst aus dem GVZ (Gold-Volatilitätsindex) = '+s.gvz+' – Rang der letzten 12 Monate, 0 = extreme Angst (rot), 100 = Ruhe/Gier' : 'Crypto Fear &amp; Greed Index zum Signal')+'">'+(s.gvz != null ? 'Gold-F&amp;G' : 'F&amp;G')+' <b style="color:'+(s.fearGreed<=24?'var(--red)':s.fearGreed<=44?'var(--orange)':s.fearGreed<=55?'var(--muted)':'var(--green)')+'">'+s.fearGreed+'</b></div>' : '')+'</td>') +
        (istFvg ? '' : '<td class="muted">'+
          ([s.pattern ? WL_PATTERN_LABEL[s.pattern] : '', s.candles ? WL_CANDLE_LABEL[s.candles] : '', s.pivotLevel ? WL_PIVOT_KURZ[s.pivotLevel] : '']
            .filter(Boolean).join(' · ') || '–') +
        '</td>') +
        (ohneBottomExtras ? '' : '<td class="muted">'+
          ((s.divLokal || s.divStruktur)
            ? (wlDoppelteDivergenz(s) ? '<span class="wl-div-check" title="Doppelte Divergenz (lokal + strukturell)">✓</span> ' : '') +
              'L: '+WL_DIV_KURZ[s.divLokal || '']+' · S: '+WL_DIV_KURZ[s.divStruktur || '']
            : '–') +
        '</td>') +
        '<td>'+(s.note ? '<span class="wl-note" style="border-color:'+WL_NOTE_FARBEN[s.note]+';color:'+WL_NOTE_FARBEN[s.note]+'">'+esc(s.note)+'</span>' : '<span class="muted">–</span>')+'</td>' +
        '<td><span class="badge" style="background:transparent;border:1.5px solid '+WL_FARBEN[st]+';color:'+WL_FARBEN[st]+'">'+WL_LABEL[st]+'</span>'+
          (s.regelkonformKlaerung && s.regelkonform == null ? ' <span class="badge" style="background:transparent;border:1.5px dashed var(--orange);color:var(--orange)" title="Regelkonformität noch in Klärung">in Klärung</span>' : '')+
          (s.regelkonform === false ? ' <span class="badge" style="background:transparent;border:1.5px solid var(--red);color:var(--red)" title="'+esc(s.regelkonformGrund ? 'Nicht regelkonform: '+s.regelkonformGrund : 'Nicht regelkonform')+'">nicht regelkonform</span>' : '')+
          (s.nurBestaetigung ? ' <span class="badge" style="background:transparent;border:1.5px solid var(--amber);color:var(--amber)" title="Kein eigenstaendiges Setup, nur bestaetigendes Signal">nur Bestätigung</span>' : '')+
          (s.guterSpotKauf ? ' <span class="badge" style="background:transparent;border:1.5px solid var(--green);color:var(--green)" title="'+esc(s.spotKaufPreis ? 'Guter Spot-Einkaufspreis: '+s.spotKaufPreis : 'Guter Spot-Einkaufspreis')+'">💰 Spot</span>' : '')+
          (istFvg && s.rr != null ? '<div style="font-size:11.5px;margin-top:2px;font-weight:600;color:'+(s.rr < 3 ? 'var(--red)' : 'var(--muted)')+'" title="Geplantes Risk:Reward">'+String(s.rr).replace('.', ',')+'R'+(s.rr < 3 ? ' ⚠ unter 3R' : '')+'</div>' : '')+
          (zielTage != null ? '<div class="muted" style="font-size:11.5px;margin-top:2px" title="Zeit bis Preisziel/3R, ab dem ersten Signal des Trades">⏱ '+wlZielTageText(zielTage)+'</div>' : '')+
        '</td>' +
        '<td class="muted">'+esc(s.notiz||'–')+'</td>' +
        '<td class="wl-row-actions"><button type="button" class="wl-edit" title="Details">✎</button><button type="button" class="wl-del" title="Löschen">🗑</button></td>' +
      '</tr>';
    }

    // Haupt-Tabellenzeile + Detailzeile zusammen - fuer den normalen Tabellenaufbau.
    function wlZeileHtml(s, klassen){
      return wlZeileNurHtml(s, klassen) + wlEditRowHtml(s);
    }

    // Baut NUR die sichtbare Haupt-Tabellenzeile eines einzelnen Signals neu und ersetzt
    // sie im DOM - fuer den Fall, dass sich Feldwerte (Phase, Divergenz, Note, Ergebnis,
    // Notiz, ...) ueber die Trade-Gesamtansicht geaendert haben (wl-signal-felder-save),
    // waehrend die Detailzeile/Trade-Gesamtansicht selbst aufgeklappt bleiben soll.
    function wlAktualisiereZeile(s){
      const alt = tableWrap.querySelector('tr[data-id="'+s.id+'"]:not(.wl-edit-row)');
      if (!alt) return;
      const klassen = Array.from(alt.classList);
      const vorlage = document.createElement('tbody');
      vorlage.innerHTML = wlZeileNurHtml(s, klassen);
      alt.replaceWith(vorlage.firstElementChild);
    }


    // Keine Gruppen mehr - jedes Signal bekommt immer seine eigene Zeile (siehe oben).
    const tabelle = tabelleSortiert.map((s, idx) => {
      const grp = clusterVonSignal.has(s) ? clusterVonSignal.get(s) : null;
      const grpVorher = idx > 0 && clusterVonSignal.has(tabelleSortiert[idx-1]) ? clusterVonSignal.get(tabelleSortiert[idx-1]) : null;
      // Gruppen wechseln sich farblich ab und bekommen oben eine Trennlinie, damit zwei
      // direkt untereinanderstehende Haeufungen nicht wie eine einzige grosse aussehen.
      const klassen = [];
      if (grp !== null) {
        klassen.push('wl-row-cluster', grp % 2 === 0 ? 'wl-grp-a' : 'wl-grp-b');
        if (grp !== grpVorher) klassen.push('wl-grp-start');
      }
      // Beim Scrollen durch nach Datum sortierte Signale soll ein Jahreswechsel klar als
      // eigener Balken erkennbar sein (bei Sortierung nach Asset ergibt eine Jahreszeile
      // keinen Sinn, da die Reihenfolge dann nicht mehr chronologisch ist).
      const jahr = s.date.slice(0, 4);
      const jahrVorher = idx > 0 ? tabelleSortiert[idx-1].date.slice(0, 4) : null;
      const jahrZeile = (sortSpalte === 'date' && jahr !== jahrVorher)
        ? '<tr class="wl-year-row"><td colspan="'+(istFvg ? 10 : 13)+'">'+jahr+'</td></tr>'
        : '';
      return jahrZeile + wlZeileHtml(s, klassen);
    }).join('');

    // Ø Tage bis Ziel/3R: jeder Trade nur einmal (gleiche Trade-ID = ein Trade)
    const zielGesehen = new Set();
    const zielTageListe = [];
    signaleGefiltert.forEach(s => {
      const key = s.tradeId != null && String(s.tradeId).trim() ? 't:'+String(s.tradeId).trim() : 's:'+s.id;
      if (zielGesehen.has(key)) return;
      zielGesehen.add(key);
      const t = wlZielTage(s);
      if (t != null) zielTageListe.push(t);
    });
    const zielTageSchnitt = zielTageListe.length ? Math.round(zielTageListe.reduce((a,b) => a+b, 0) / zielTageListe.length) : 0;
    const zielTageMedian = zielTageListe.length ? zielTageListe.slice().sort((a,b) => a-b)[Math.floor(zielTageListe.length/2)] : 0;
    el.innerHTML =
      '<div class="stats" style="margin-bottom:10px">' +
        '<div class="stat"><div class="v">'+signaleGefiltert.length+'</div><div class="l">Signale</div></div>' +
        '<div class="stat"><div class="v">'+anzTrades+'</div><div class="l">Trades</div></div>' +
        '<div class="stat"><div class="v">'+assetsAnzahl+'</div><div class="l">Assets</div></div>' +
        '<div class="stat"><div class="v pnl-pos">'+anzWin+'</div><div class="l">Win</div></div>' +
        '<div class="stat"><div class="v pnl-amber">'+anzBeWin+'</div><div class="l">BE Win</div></div>' +
        '<div class="stat"><div class="v pnl-orange">'+anzBeLoss+'</div><div class="l">BE Loss</div></div>' +
        '<div class="stat"><div class="v pnl-neg">'+anzLose+'</div><div class="l">Lose</div></div>' +
        (anzStarterVerlust ? '<div class="stat" title="Nur Starter-Position (~0,2 %) verloren, nie per Main-Entry vergrößert - zählt nicht als normaler Verlust"><div class="v pnl-orange">'+anzStarterVerlust+'</div><div class="l">Starter-Verlust</div></div>' : '') +
        '<div class="stat"><div class="v" style="color:var(--accent)">'+anzNoEntry+'</div><div class="l">No Entry</div></div>' +
        ((istEma50Retest || istFvg) ? '' : '<div class="stat"><div class="v" style="color:var(--accent)">'+anzLevelGebrochenGehalten+'</div><div class="l">Level gebrochen, aber gehalten<br><span style="opacity:.7">'+anzBruchMin+' minimal · '+anzBruchDeutl+' deutlich</span></div></div>') +
        ((istEma50Retest || ohneBottomExtras) ? '' : '<div class="stat"><div class="v" style="color:var(--green)">'+anzGuterSpotKauf+'</div><div class="l">💰 Guter Spot-Kauf</div></div>') +
        '<div class="stat"><div class="v" style="color:var(--purple)">'+anzTripleBottom+'</div><div class="l">🔱 Triple Bottom</div></div>' +
        '<div class="stat"><div class="v" style="color:var(--accent)">'+anzQuadBottom+'</div><div class="l">4️⃣ Quadruple Bottom</div></div>' +
        (zielTageListe.length ? '<div class="stat" title="Durchschnitt über '+zielTageListe.length+' Trades mit eingetragenem Ziel-Datum (Median: '+zielTageMedian+' Tage)"><div class="v">'+zielTageSchnitt+'</div><div class="l">⏱ Ø Tage bis Ziel/3R</div></div>' : '') +
        '<div class="stat"><div class="v" style="color:var(--accent)">'+tradeIdInfo.naechsteFrei+'</div><div class="l">Nächste Trade-ID</div></div>' +
      '</div>' +
      '<div class="muted" style="margin:-4px 0 10px">Ergebnis-Zahlen zählen Trades – Signale mit derselben Trade-ID zählen als einer. Aktuell höchste vergebene Trade-ID: '+tradeIdInfo.hoechste+'.</div>' +
      '<div class="wl-toolbar">' +
        '<span class="muted">🔍 Ziehen zum Hineinzoomen · Doppelklick zum Zurücksetzen</span>' +
        (zoomAktiv ? '<button type="button" class="btn ghost" id="wlZoomReset'+SFX+'">Zoom zurücksetzen</button>' : '') +
        '<label class="wl-check wl-fng-toggle" style="margin-left:auto'+(ohneBottomExtras ? ';visibility:hidden' : '')+'" title="Crypto Fear &amp; Greed Index als farbige Linie (0-100) über den Chart legen"><input type="checkbox" id="wlFngToggle'+SFX+'"'+(wlFngAn?' checked':'')+'> Fear &amp; Greed Index</label>' +
        '<div class="wl-chart-modus" style="margin-left:0">' +
          '<button type="button" class="'+(wlKurveAn.btc?'wl-chart-modus-aktiv':'')+'" data-kurve="btc" title="Ein-/ausblenden – mehrere gleichzeitig möglich">Bitcoin</button>' +
          '<button type="button" class="'+(wlKurveAn.idx?'wl-chart-modus-aktiv':'')+'" data-kurve="idx" title="Ein-/ausblenden – mehrere gleichzeitig möglich">S&P 500 / NASDAQ 100</button>' +
          '<button type="button" class="'+(wlKurveAn.gold?'wl-chart-modus-aktiv wl-gold-aktiv':'')+'" data-kurve="gold" title="Ein-/ausblenden – mehrere gleichzeitig möglich">Gold / Silber</button>' +
        '</div>' +
      '</div>' +
      (wlFngAn ? '<div class="wl-chart-legende"><span><i style="background:#dc2626"></i>Extreme Angst (0–24)</span><span><i style="background:#f97316"></i>Angst (25–44)</span><span><i style="background:#eab308"></i>Neutral (45–55)</span><span><i style="background:#84cc16"></i>Gier (56–74)</span><span><i style="background:#16a34a"></i>Extreme Gier (75–100)</span><span class="muted">Fear &amp; Greed-Skala 0–100 über die Höhe des Charts</span></div>' : '') +
      ((wlKurveAn.idx || wlKurveAn.gold) ? '<div class="wl-chart-legende">' +
        (wlKurveAn.btc ? '<span><i style="background:var(--muted)"></i>Bitcoin (Preisskala links)</span>' : '') +
        (wlKurveAn.idx ? '<span><i style="background:var(--accent)"></i>S&P 500 (SPY, Wochenschluss)</span><span><i style="background:var(--purple)"></i>NASDAQ 100 (QQQ, Wochenschluss)</span>' : '') +
        (wlKurveAn.gold ? '<span><i style="background:#d4a017"></i>Gold (Wochenschluss)</span><span><i style="background:repeating-linear-gradient(90deg,#94a3b8 0 4px,transparent 4px 6px)"></i>Silber (Wochenschluss, eigene Skala)</span>' : '') +
        ((wlKurveAn.btc + wlKurveAn.idx + wlKurveAn.gold) > 1 ? '<span class="muted">Zusatzkurven mit eigener Skala – Preise im Fadenkreuz rechts</span>' : '') +
      '</div>' : '') +
      '<div class="wl-chart-wrap" id="wlChartWrap'+SFX+'">' +
        '<svg viewBox="0 0 '+B+' '+H+'" preserveAspectRatio="none" class="wl-svg" id="wlSvg'+SFX+'">' +
          preisGitter + zeitGitter + clusterBaender +
          (chartModus === 'indices'
            ? '<path class="wl-idx-area-spy" d="'+flaeche+'"/><path class="wl-idx-line-spy" d="'+linie+'"/><path class="wl-idx-line-ndx" d="'+linieNdx+'"/>'
            : chartModus === 'gold'
            ? '<path class="wl-gold-area" d="'+flaeche+'"/><path class="wl-gold-line" d="'+linie+'"/>'
            : '<path class="wl-btc-area" d="'+flaeche+'"/><path class="wl-btc-line" d="'+linie+'"/>') +
          overlaySvg + fngSvg + stiele + tradeLinien + kursPunkte +
          '<rect id="wlSelRect'+SFX+'" class="wl-sel-rect" x="0" y="'+PADT+'" width="0" height="'+(H-PADB-PADT)+'" style="display:none"/>' +
          '<rect id="wlHitArea'+SFX+'" x="'+PADL+'" y="'+PADT+'" width="'+PLOTW+'" height="'+(H-PADB-PADT)+'" fill="transparent" style="cursor:crosshair"/>' +
        '</svg>' +
        '<div class="wl-markers">'+markerHtml+'</div>' +
        '<div id="wlTooltip'+SFX+'" class="wl-tooltip" style="display:none"></div>' +
        '<div class="wl-xh" id="wlXh'+SFX+'" hidden><div class="wl-xh-v"></div><div class="wl-xh-h"></div><div class="wl-xh-preis"></div><div class="wl-xh-preis-rechts"></div><div class="wl-xh-datum"></div></div>' +
      '</div>' +
      '<form class="addbar" id="wlAddForm'+SFX+'" autocomplete="off" style="margin-top:16px">' +
        '<div class="addrow">' +
          '<input type="text" id="wlNewDate'+SFX+'" placeholder="TT.MM.JJJJ" required style="max-width:120px">' +
          '<input type="time" id="wlNewZeit'+SFX+'" value="'+wlTagesClose()+'" data-standard="'+wlTagesClose()+'" title="Kerzen-Close – unverändert = Tageschart-Close (passt sich an Datum und Asset an: Krypto 01:00 Winter / 02:00 Sommer, Gold/Silber 23:00 je nach Datum)">' +
          '<input type="text" id="wlNewAsset'+SFX+'" placeholder="Asset (z.B. BTC)" maxlength="20" required style="max-width:110px">' +
          (istFvg
            ? '<select id="wlNewTf'+SFX+'" style="max-width:90px"><option value="">TF</option>'+WL_FVG_TFS.map(t => '<option>'+t+'</option>').join('')+'</select>'
            : '<input type="text" id="wlNewTf'+SFX+'" placeholder="TF (z.B. 1D)" maxlength="20" style="max-width:90px">') +
          '<select id="wlNewStatus'+SFX+'">'+statusOptionsHtml('')+'</select>' +
          // Kleiner Hinweis unter dem Feld: naechste freie Trade-ID (Klick traegt sie ein)
          '<span class="wl-new-tid"><input type="text" id="wlNewTradeId'+SFX+'" placeholder="Trade-ID" maxlength="40" title="Gleiche Trade-ID = gehört zum selben Trade" style="max-width:90px">' +
            '<small class="wl-new-tid-hint" title="Klicken zum Eintragen" onclick="var i=document.getElementById(\'wlNewTradeId'+SFX+'\'); i.value=\''+tradeIdInfo.naechsteFrei+'\'; i.focus();">nächste frei: <b>'+tradeIdInfo.naechsteFrei+'</b>'+(tradeIdInfo.hoechste ? ' · höchste: '+tradeIdInfo.hoechste : '')+'</small></span>' +
          '<input type="text" id="wlNewNotiz'+SFX+'" placeholder="Notiz (optional)" maxlength="200" style="flex:1;min-width:140px">' +
          '<button type="submit">+ Hinzufügen</button>' +
        '</div>' +
        '<div class="te-msg muted" id="wlAddMsg'+SFX+'">Details (Event, Multi-TF, Multi-Asset, Form) danach per Klick auf die Zeile ergänzen.</div>' +
      '</form>' +
      '<div class="tl-jump">' +
        '<label for="wlJumpDate">Zu Datum springen</label>' +
        '<input type="text" id="wlJumpDate'+SFX+'" placeholder="z.B. 26.03.25, 09/25, 2025 …" autocomplete="off" value="'+esc(wlSprungText)+'">' +
        (zoomAktiv ? '<span class="muted" style="margin-left:14px" title="Der im Chart markierte Zeitraum filtert die Tabelle - Doppelklick auf den Chart oder Zoom-Reset hebt das auf">🔍 Zoom-Filter: '+tabelleBasis.length+' von '+signaleGefiltert.length+' Signalen</span>' : '') +
        '<button type="button" id="wlFilterAlleLoeschen'+SFX+'" class="btn ghost" style="margin-left:auto"'+(wlAssetFilter||Object.values(wlSpaltenFilter).some(Boolean)?'':' hidden')+'>Alle Filter zurücksetzen ✕</button>' +
        '<label class="wl-check" style="margin-left:14px" title="Signale, die als nicht regelkonform markiert sind, aus Tabelle/Chart/Statistiken ausblenden">' +
          '<input type="checkbox" id="wlNurRegelkonform'+SFX+'"'+(wlNurRegelkonform?' checked':'')+'> Nur regelkonforme zählen</label>' +
        '<span class="wl-ansicht-switch" style="margin-left:14px">' +
          '<button type="button" data-ansicht="tabelle" class="'+(wlAnsicht==='tabelle'?'aktiv':'')+'">Tabelle</button>' +
          '<button type="button" data-ansicht="auswertung" class="'+(wlAnsicht==='auswertung'?'aktiv':'')+'">Auswertung</button>' +
          '<button type="button" data-ansicht="galerie" class="'+(wlAnsicht==='galerie'?'aktiv':'')+'">🖼 Galerie</button>' +
        '</span>' +
      '</div>' +
      (wlAnsicht === 'auswertung' ? '<div id="wlAuswertung'+SFX+'">'+wlAuswertungHtml(signaleGefiltert)+'</div>' : '') +
      (wlAnsicht === 'galerie' ? '<div id="wlGalerie'+SFX+'" class="wl-galerie"><div class="muted">Bilder werden geladen …</div></div>' : '') +
      '<div class="wl-table-wrap"'+(wlAnsicht !== 'tabelle' ? ' style="display:none"' : '')+'>' +
        '<table class="wl-table">' +
          '<thead><tr>' +
            '<th title="Komplett analysiert"></th>' +
            '<th class="wl-sortable" data-sort="date">Datum'+(sortSpalte==='date'?(sortRichtung==='asc'?' ▲':' ▼'):'')+'</th>' +
            '<th>Trade</th>' +
            '<th class="wl-sortable" data-sort="asset">Asset'+(sortSpalte==='asset'?(sortRichtung==='asc'?' ▲':' ▼'):'')+'</th>' +
            '<th>TF</th><th>Setup</th>'+(ohneBottomExtras ? '' : '<th>Phase</th>')+(istFvg ? '' : '<th>Pattern</th>')+(ohneBottomExtras ? '' : '<th>Divergenz</th>') +
            '<th>Note</th><th>Ergebnis</th><th>Notiz</th><th></th>' +
          '</tr>' + wlFilterZeileHtml(alleSignale) + '</thead>' +
          '<tbody>'+tabelle+'</tbody>' +
        '</table>' +
      '</div>';

    // Filterzeile klebt exakt unter der Ueberschriftenzeile (Hoehe wird gemessen, damit keine
    // Luecke entsteht, durch die man die Tabellenzeilen durchscheinen sieht).
    (function(){
      const kopf = el.querySelector('.wl-table thead tr:first-child th');
      if (!kopf) return;
      const h = kopf.getBoundingClientRect().height;
      el.querySelectorAll('.wl-table thead tr.wl-filter-row th').forEach(th => { th.style.top = (h - 1) + 'px'; });
    })();

    // Tooltips für die Marker
    const wrap = document.getElementById('wlChartWrap'+SFX);
    const tooltip = document.getElementById('wlTooltip'+SFX);
    wrap.querySelectorAll('.wl-marker').forEach(m => {
      const p = marker[+m.dataset.i];
      m.addEventListener('pointerenter', () => {
        tooltip.style.display = '';
        tooltip.style.left = m.style.left;
        tooltip.style.top = m.style.top;
        tooltip.innerHTML = esc(p.titel);
        // Umgekehrt zum Hover ueber die Tabelle: Maus auf einem Chart-Marker markiert die
        // ganze zugehoerige Zeile unten (und weitere Zeilen desselben Trades) (ohne zu scrollen)
        const tw = el.querySelector('.wl-table-wrap');
        const zeile = tw && tw.querySelector('tr[data-id="'+m.dataset.id+'"]:not(.wl-edit-row)');
        if (zeile) {
          zeile.classList.add('wl-row-hover');
          if (zeile.dataset.trade) tw.querySelectorAll('tr[data-trade="'+zeile.dataset.trade.replace(/"/g,'\\"')+'"]').forEach(r => r.classList.add('wl-trade-hover'));
        }
      });
      m.addEventListener('pointerleave', () => {
        tooltip.style.display = 'none';
        el.querySelectorAll('.wl-table tr.wl-row-hover, .wl-table tr.wl-trade-hover').forEach(r => r.classList.remove('wl-row-hover', 'wl-trade-hover'));
      });
      // Klick auf einen Marker springt direkt zur zugehoerigen Zeile unten in der
      // Tabelle (ins Blickfeld scrollen + Detailansicht aufklappen), damit man vom
      // Chart aus schnell zum Trade kommt, statt ihn erst mit der Maus suchen zu
      // muessen. tableWrap/wlOeffneDetail werden weiter unten in render() definiert,
      // sind aber dank Closure beim tatsaechlichen Klick (danach) bereits verfuegbar.
      m.addEventListener('click', () => {
        const row = tableWrap.querySelector('tr[data-id="'+esc(String(p.id))+'"]:not(.wl-edit-row)');
        if (!row) return;
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const detail = tableWrap.querySelector('tr.wl-edit-row[data-id="'+esc(String(p.id))+'"]');
        if (detail && detail.hidden) wlOeffneDetail(String(p.id), detail);
      });
    });

    // Zoom per Ziehen auf der Chart-Fläche
    const svg = document.getElementById('wlSvg'+SFX);
    const hit = document.getElementById('wlHitArea'+SFX);
    const selRect = document.getElementById('wlSelRect'+SFX);
    let ziehStart = null;
    function pxVonEvent(ev){
      const rect = svg.getBoundingClientRect();
      return Math.min(Math.max((ev.clientX - rect.left) / rect.width * B, PADL), B - PADR);
    }
    hit.addEventListener('pointerdown', ev => {
      ziehStart = pxVonEvent(ev);
      hit.setPointerCapture(ev.pointerId);
      selRect.style.display = '';
      selRect.setAttribute('x', ziehStart.toFixed(1));
      selRect.setAttribute('width', '0');
    });
    hit.addEventListener('pointermove', ev => {
      if (ziehStart === null) return;
      const cur = pxVonEvent(ev);
      const a = Math.min(ziehStart, cur), b = Math.max(ziehStart, cur);
      selRect.setAttribute('x', a.toFixed(1));
      selRect.setAttribute('width', (b-a).toFixed(1));
    });
    hit.addEventListener('pointerup', ev => {
      if (ziehStart === null) return;
      const cur = pxVonEvent(ev);
      selRect.style.display = 'none';
      const distanz = Math.abs(cur - ziehStart);
      if (distanz > 10) {
        const a = Math.min(ziehStart, cur), b = Math.max(ziehStart, cur);
        const neuMin = tVonX(a), neuMax = tVonX(b);
        if (neuMax - neuMin > 3 * 86400000) domain = [neuMin, neuMax];
        render();
      }
      ziehStart = null;
    });
    hit.addEventListener('dblclick', () => { domain = [fullMinT, fullMaxT]; render(); });

    // Fadenkreuz wie bei TradingView: senkrechte + waagrechte Linie an der Mausposition,
    // dazu Preis links an der Skala und Datum unten an der Zeitachse (Colins Wunsch).
    // Laeuft ueber den ganzen Wrap, damit es auch ueber den Coin-Icons nicht verschwindet.
    // Als HTML-Overlay statt im SVG, weil das SVG gestreckt wird (preserveAspectRatio=none)
    // und Text dort verzerrt waere.
    const xh = document.getElementById('wlXh'+SFX);
    const xhV = xh.querySelector('.wl-xh-v'), xhH = xh.querySelector('.wl-xh-h');
    const xhPreis = xh.querySelector('.wl-xh-preis'), xhDatum = xh.querySelector('.wl-xh-datum');
    const xhRechts = xh.querySelector('.wl-xh-preis-rechts');
    function xhPreisText(v){
      const d = v >= 1000 ? 0 : v >= 10 ? 2 : 4;
      return v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' $';
    }
    wrap.addEventListener('pointermove', ev => {
      const rect = svg.getBoundingClientRect();
      const px = (ev.clientX - rect.left) / rect.width * B;
      const py = (ev.clientY - rect.top) / rect.height * H;
      if (px < PADL || px > B - PADR || py < PADT || py > H - PADB) { xh.hidden = true; return; }
      xh.hidden = false;
      const lx = (px / B * 100) + '%';
      xhV.style.left = lx; xhDatum.style.left = lx;
      const t = tVonX(px);
      const spanTageXh = spanne / 86400000;
      xhDatum.textContent = new Date(t).toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric' }) +
        (spanTageXh < 4 ? ' ' + new Date(t).toLocaleTimeString('de-DE', { hour:'2-digit', minute:'2-digit' }) : '');
      // Waagrechte Linie + Preis nur im Kursbereich, nicht in den Icon-Spuren darunter
      if (py <= LANE_TOP) {
        const ly = (py / H * 100) + '%';
        xhH.style.display = ''; xhPreis.style.display = '';
        xhH.style.top = ly; xhPreis.style.top = ly;
        xhPreis.textContent = xhPreisText(Math.exp(logMin + (PADT + PLOTP - py) / PLOTP * logSpanne));
        if (overlays.length) {
          xhRechts.style.display = ''; xhRechts.style.top = ly;
          xhRechts.innerHTML = overlays.map(o => '<div style="color:'+o.farbe+'">'+esc(o.name)+' '+xhPreisText(Math.exp(o.logMin + (PADT + PLOTP - py) / PLOTP * o.logSpanne))+'</div>').join('');
        } else xhRechts.style.display = 'none';
      } else { xhH.style.display = 'none'; xhPreis.style.display = 'none'; xhRechts.style.display = 'none'; }
    });
    wrap.addEventListener('pointerleave', () => { xh.hidden = true; });

    const resetBtn = document.getElementById('wlZoomReset'+SFX);
    if (resetBtn) resetBtn.addEventListener('click', () => { domain = [fullMinT, fullMaxT]; render(); });

    // Umschalter Bitcoin-Chart <-> S&P 500/NASDAQ-100-Chart. Beim Wechsel wird der
    // Zoom auf den vollen Bereich der jeweils neuen Kurve zurückgesetzt.
    const fngBox = document.getElementById('wlFngToggle'+SFX);
    if (fngBox) fngBox.addEventListener('change', async () => {
      wlFngAn = fngBox.checked;
      if (wlFngAn) await wlFngLaden();
      render();
    });
    el.querySelectorAll('.wl-chart-modus button[data-kurve]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.kurve;
        const anzahlAn = wlKurveAn.btc + wlKurveAn.idx + wlKurveAn.gold;
        if (wlKurveAn[k] && anzahlAn === 1) return; // mindestens eine Kurve bleibt an
        wlKurveAn[k] = !wlKurveAn[k];
        const alteHaupt = chartModus;
        bestimmeHauptkurve();
        // Zoom nur zuruecksetzen, wenn sich die Hauptkurve (und damit die Zeitachse) aendert
        if (chartModus !== alteHaupt) { setzeVollbereich(); domain = [fullMinT, fullMaxT]; }
        render();
      });
    });

    // Asset-Filter: schraenkt Tabelle, Chart-Marker und Statistiken auf ein Asset ein.
    // Fokus/Cursor bleiben trotz Neuzeichnen bei jedem Tastendruck erhalten (siehe Anfang
    // von render()).
    const filterInput = document.getElementById('wlAssetFilter'+SFX);
    if (filterInput) filterInput.addEventListener('input', () => { wlAssetFilter = filterInput.value; render(); });
    el.querySelectorAll('.wl-colfilter[data-col]').forEach(feld => {
      const setze = () => { wlSpaltenFilter[feld.dataset.col] = feld.value; render(); };
      feld.addEventListener(feld.tagName === 'SELECT' ? 'change' : 'input', setze);
    });
    const alleLoeschen = document.getElementById('wlFilterAlleLoeschen'+SFX);
    if (alleLoeschen) alleLoeschen.addEventListener('click', () => { wlAssetFilter = ''; wlSpaltenFilter = {}; render(); });
    el.querySelectorAll('.wl-ansicht-switch button').forEach(b => b.addEventListener('click', () => { if (b.dataset.ansicht === 'galerie') wlGalBilder = null; wlAnsicht = b.dataset.ansicht; render(); }));
    if (wlAnsicht === 'galerie') wlGalerieZeichnen(signaleGefiltert);
    const nurRegelkonformBox = document.getElementById('wlNurRegelkonform'+SFX);
    if (nurRegelkonformBox) nurRegelkonformBox.addEventListener('change', () => { wlNurRegelkonform = nurRegelkonformBox.checked; render(); });

    // Neues Signal hinzufügen
    const addForm = document.getElementById('wlAddForm'+SFX);
    const addMsg = document.getElementById('wlAddMsg'+SFX);
    const wlNewDateInput = document.getElementById('wlNewDate'+SFX);
    schlausDatumsfeld(wlNewDateInput);
    // Standard-Uhrzeit folgt Datum + Asset, solange Colin sie nicht selbst geaendert hat
    (() => {
      const z = document.getElementById('wlNewZeit'+SFX), as = document.getElementById('wlNewAsset'+SFX);
      if (!z) return;
      const neu = () => {
        if (z.value && z.value !== z.dataset.standard) return;
        const iso = schlauesDatumZuIso(parseSchlauesDatum(wlNewDateInput.value || '')) || '';
        z.value = z.dataset.standard = wlTagesClose(iso, as ? as.value : '');
      };
      ['input','change','blur'].forEach(e => { wlNewDateInput.addEventListener(e, neu); if (as) as.addEventListener(e, neu); });
    })();
    addForm.addEventListener('submit', async ev => {
      ev.preventDefault();
      const date = schlauesDatumZuIso(parseSchlauesDatum(wlNewDateInput.value));
      const asset = document.getElementById('wlNewAsset'+SFX).value.trim();
      if (!date) { addMsg.textContent = 'Bitte ein vollständiges Datum eingeben, z.B. 26.03.2025.'; return; }
      if (!asset) return;
      const body = {
        date, asset, strategie: STRATEGIE,
        uhrzeit: (z => (!z.value || z.value === z.dataset.standard) ? null : z.value)(document.getElementById('wlNewZeit'+SFX)),
        tf: document.getElementById('wlNewTf'+SFX).value.trim() || null,
        status: document.getElementById('wlNewStatus'+SFX).value,
        tradeId: document.getElementById('wlNewTradeId'+SFX).value.trim() || null,
        notiz: document.getElementById('wlNewNotiz'+SFX).value.trim() || null
      };
      addMsg.textContent = '';
      try {
        const neu = await api('/watchlist', { method: 'POST', body: JSON.stringify(body) });
        // FVG: das beim Anlegen gewaehlte TF + Uhrzeit gleich als erstes Timeframe-Signal speichern
        if (istFvg && body.tf && neu && neu.id) {
          await api('/watchlist/'+neu.id, { method: 'PATCH', body: JSON.stringify({ fvgSignale: [{ tf: body.tf, zeit: body.uhrzeit }] }) });
        }
        await ladeUndZeichne();
      } catch(e) { addMsg.textContent = 'Fehler: ' + e.message; }
    });

    // Spalten-Sortierung (Datum/Asset), Klick auf Kopfzelle togglet Richtung
    el.querySelectorAll('.wl-sortable').forEach(th => {
      th.addEventListener('click', () => {
        const spalte = th.dataset.sort;
        if (sortSpalte === spalte) sortRichtung = sortRichtung === 'asc' ? 'desc' : 'asc';
        else { sortSpalte = spalte; sortRichtung = spalte === 'asset' ? 'asc' : 'desc'; }
        render();
      });
    });

    // Bearbeiten / Löschen in der Tabelle
    const tableWrap = el.querySelector('.wl-table-wrap');

    // Jahresbalken kleben direkt unter der Kopfzeile (siehe .wl-year-row in styles.css) -
    // dafuer muss die Kopfzeilen-Hoehe als CSS-Variable bekannt sein, statt sie fest zu
    // verdrahten (sie haengt von Schriftgroesse/Zoom/Theme ab).
    const wlThead = tableWrap.querySelector('thead');
    if (wlThead) {
      // Echte Unterkante der (zweizeiligen) Kopfzeile = Oberkante Filterzeile + deren Hoehe.
      // 3px Ueberlappung: die Jahresbalken liegen unter der Kopfzeile (z-index), so bleibt
      // garantiert kein Schlitz, durch den die Tabellenzeilen durchscheinen.
      const kopfTh = wlThead.querySelector('tr:first-child th');
      const filterTh = wlThead.querySelector('tr.wl-filter-row th');
      const unten = (kopfTh && filterTh)
        ? (kopfTh.getBoundingClientRect().height - 1) + filterTh.getBoundingClientRect().height
        : wlThead.offsetHeight;
      tableWrap.style.setProperty('--wl-thead-h', Math.max(unten - 3, 0) + 'px');
    }

    // In jeder aufgeklappten Trade-Gruppen-Karte die Screenshots DES EIGENEN Signals laden -
    // jede Karte zeigt nur ihre eigenen Bilder (gleiche Lade-/Upload-/Loesch-Funktion wie im
    // normalen Bearbeiten-Panel, nur sofort sichtbar statt erst nach Klick).
    tableWrap.querySelectorAll('.wl-tag-card-img').forEach(imgEl => {
      const id = imgEl.id.replace('wl-cardshots-', '');
      wlLiesShots(id).then(shots => { if (tableWrap.contains(imgEl)) renderWlShots(id, shots, imgEl); });
    });

    const wlPfeil = () => wlSprungPfeilSetzen(tableWrap, wlSprungText, sortSpalte === 'date', sortRichtung === 'desc');
    schlausSprungfeld(document.getElementById('wlJumpDate'+SFX), () => tableWrap, () => signaleGefiltert.map(s => s.date), t => { wlSprungText = t; wlPfeil(); });
    wlPfeil();

    // Maus ueber einer Zeile mit Trade-ID hebt alle Zeilen desselben Trades hervor
    tableWrap.addEventListener('mouseover', ev => {
      const tr = ev.target.closest('tr[data-trade]');
      tableWrap.querySelectorAll('tr.wl-trade-hover').forEach(r => r.classList.remove('wl-trade-hover'));
      if (tr) {
        tableWrap.querySelectorAll('tr[data-trade="'+tr.dataset.trade.replace(/"/g,'\\"')+'"]')
          .forEach(r => r.classList.add('wl-trade-hover'));
      }
      // Maus ueber einer Zeile markiert sofort den passenden Punkt oben in der Grafik -
      // so sieht man auf einen Blick, wo dieses Signal im Chart liegt.
      const rowTr = ev.target.closest('tr[data-id]');
      el.querySelectorAll('.wl-marker.wl-marker-hover').forEach(m => m.classList.remove('wl-marker-hover'));
      if (rowTr && !rowTr.classList.contains('wl-edit-row')) {
        const zielMarker = el.querySelector('.wl-marker[data-id="'+rowTr.dataset.id+'"]');
        if (zielMarker) zielMarker.classList.add('wl-marker-hover');
      }
    });
    tableWrap.addEventListener('mouseleave', () => {
      tableWrap.querySelectorAll('tr.wl-trade-hover').forEach(r => r.classList.remove('wl-trade-hover'));
      el.querySelectorAll('.wl-marker.wl-marker-hover').forEach(m => m.classList.remove('wl-marker-hover'));
    });

    // Schlaues Datum im Bearbeiten-Panel: erkennt beliebig getippte Schreibweisen beim
    // Verlassen des Feldes / Enter und schreibt das erkannte Datum als TT.MM.JJJJ zurueck.
    tableWrap.querySelectorAll('.wle-date').forEach(schlausDatumsfeld);

    // Details-Textarea: startet einzeilig und waechst automatisch mit dem Text mit,
    // statt immer eine grosse feste Flaeche zu belegen (gleiches Prinzip wie .tl-notiz-auto
    // im Trading-Log).
    tableWrap.querySelectorAll('.wle-details').forEach(feld => {
      tlAutoResize(feld);
      feld.addEventListener('input', () => tlAutoResize(feld));
    });

    // Trade-ID Live-Info: zeigt beim Tippen sofort an, fuer welche(s) Asset(s) eine Nummer
    // schon in Benutzung ist (inkl. Anzahl Signale) - keine automatische Warnung/Blockierung,
    // Colin sieht nur transparent den Stand und entscheidet selbst, ob es eine Ergaenzung
    // zu einem bestehenden Trade oder ein neuer Trade sein soll.
    tableWrap.querySelectorAll('.wle-tradeid').forEach(inp => {
      const row = inp.closest('tr.wl-edit-row');
      const infoEl = row ? row.querySelector('.wl-tradeid-info') : null;
      if (!infoEl) return;
      const aktualisieren = () => {
        const tid = inp.value.trim();
        if (!tid) { infoEl.textContent = ''; return; }
        const nutzung = tradeIdInfo.nutzung.get(tid);
        if (!nutzung) { infoEl.textContent = 'Nummer '+tid+' ist noch frei.'; return; }
        const teile = [...nutzung.entries()].map(([asset, n]) => asset+' ('+n+'×)');
        infoEl.textContent = 'Nummer '+tid+' bereits vergeben – '+teile.join(', ')+'.';
      };
      inp.addEventListener('input', aktualisieren);
      aktualisieren();
    });

    // Timeframe-Dauer grob in Minuten parsen, um Signale, die am selben Tag liegen,
    // nach Timeframe aufsteigend nebeneinander zu sortieren (kurz links, lang rechts).
    // s.tf ist Freitext (z.B. "4H", "12H", "1D", auch kombiniert wie "1D + 3D") - bei
    // kombinierten Werten wird der erste (kuerzere) Teil fuer die Sortierung genommen.
    function wlTfMinuten(tf){
      if (!tf) return 0;
      const erster = String(tf).split('+')[0].trim();
      const m = erster.match(/^(\d+)\s*([mMhHdDwW])/);
      if (!m) return 0;
      const zahl = parseInt(m[1], 10);
      const einheit = m[2].toUpperCase();
      const faktor = einheit === 'M' ? 1 : einheit === 'H' ? 60 : einheit === 'D' ? 1440 : einheit === 'W' ? 10080 : 1;
      return zahl * faktor;
    }

    // Liefert die zu einem Signal gehoerenden Trade-Gesamt-Signale (inkl. sich selbst),
    // aber nur wenn es mindestens 2 sind (sonst gibt es keine Gesamtansicht - ein
    // einzelnes Signal behaelt seinen normalen, einzelnen Screenshot-Bereich).
    // Zeit bis Preisziel/3R in Tagen - einmal pro TRADE: Start = fruehestes Signal mit
    // derselben Trade-ID (egal ob 4H, 1D oder 1W), Ende = eingetragenes Ziel-Datum.
    // Ohne Trade-ID zaehlt nur das Signal selbst.
    function wlZielTage(s){
      const tid = s.tradeId != null ? String(s.tradeId).trim() : '';
      const gruppe = tid ? alleSignale.filter(x => (x.tradeId != null ? String(x.tradeId).trim() : '') === tid) : [s];
      const ziel = (gruppe.find(x => x.zielDatum) || {}).zielDatum;
      if (!ziel) return null;
      const start = gruppe.map(x => x.date).sort()[0];
      const tage = Math.round((new Date(ziel+'T00:00:00') - new Date(start+'T00:00:00')) / 86400000);
      return tage >= 0 ? tage : null;
    }
    function wlZielTageText(t){
      return t === 1 ? '1 Tag' : t + ' Tage';
    }
    function wlTradeGesamtSignale(signal){
      const tid = signal.tradeId != null ? String(signal.tradeId).trim() : '';
      if (!tid) return [];
      const verwandte = alleSignale.filter(s => (s.tradeId != null ? String(s.tradeId).trim() : '') === tid);
      return verwandte.length >= 2 ? verwandte : [];
    }

    // Trade-Gesamtansicht: bei einem Multi-Timeframe-Trade (mehrere Signale mit derselben
    // Trade-ID, z.B. Gold auf 4H/12H/1D) sieht man beim Oeffnen EINES der Signale sofort
    // die Screenshots ALLER zusammengehoerigen Signale - gruppiert nach Kalendertag
    // (frueherer Tag oben), innerhalb eines Tages nebeneinander sortiert nach
    // Timeframe-Dauer aufsteigend (kurz links, lang rechts). Diese Ansicht ist voll
    // editierbar (Upload/Loeschen pro Signal via renderWlShots) und ERSETZT dann den
    // einzelnen Screenshot-Bereich weiter unten komplett (siehe wlEditRowHtml).
    function wlRenderTradeGesamt(signal, el){
      const verwandte = wlTradeGesamtSignale(signal);
      if (!verwandte.length) { el.innerHTML = ''; return; }
      const tid = String(signal.tradeId).trim();
      const tageMap = new Map();
      verwandte.forEach(s => {
        if (!tageMap.has(s.date)) tageMap.set(s.date, []);
        tageMap.get(s.date).push(s);
      });
      const tage = [...tageMap.keys()].sort();
      tage.forEach(d => tageMap.get(d).sort((a,b) =>
        wlTfMinuten(a.tf) - wlTfMinuten(b.tf) || (a.uhrzeit||wlTagesClose(a.date, a.asset)).localeCompare(b.uhrzeit||wlTagesClose(b.date, b.asset))));

      // Gemeinsames Details-Feld fuer den GESAMTEN Trade (alle Signale mit dieser
      // Trade-ID) statt eines eigenen Feldes pro Signal - Colin will den Trade einmal
      // zentral Stueck fuer Stueck erklaeren koennen. Vorbelegung: der erste (zeitlich
      // frueheste) bereits vorhandene Text unter den zugehoerigen Signalen, falls schon
      // etwas eingetragen war (z.B. von vor der Umstellung).
      const chronologisch = verwandte.slice().sort((a,b) =>
        a.date.localeCompare(b.date) || (a.uhrzeit||wlTagesClose(a.date, a.asset)).localeCompare(b.uhrzeit||wlTagesClose(b.date, b.asset)));
      const gemeinsamerText = (chronologisch.find(s => (s.details||'').trim()) || {}).details || '';
      // News, genau wie Details: ein geteiltes Feld fuer den gesamten Trade, vorbelegt mit
      // dem ersten bereits vorhandenen Text. Anders als Details aber nur eingeblendet,
      // wenn schon etwas drinsteht oder Colin explizit "+ News hinzufuegen" anklickt - ein
      // leeres News-Feld soll keinen Platz verbrauchen (Colins Wunsch).
      const gemeinsamerNewsText = zeigeNewsFeld ? ((chronologisch.find(s => (s.news||'').trim()) || {}).news || '') : '';
      const alleIds = verwandte.map(s => s.id).join(',');
      const gemeinsamesZiel = (chronologisch.find(s => s.zielDatum) || {}).zielDatum || '';
      const gemeinsameTage = wlZielTage(signal);
      // Trade-Felder (Ergebnis, Regelkonform, Entry, ...) einmal fuer den ganzen Trade.
      // Vorbelegung: Entry-Signal, sonst das juengste Signal mit Ergebnis, sonst das juengste.
      const repSignal = chronologisch.find(s => s.signalRolle === 'entry') ||
        chronologisch.slice().reverse().find(s => s.status) || chronologisch[chronologisch.length - 1];

      el.innerHTML =
        '<div class="wl-trade-gesamt-kopf">📎 Trade-Gesamtansicht – Trade-ID '+esc(tid)+' ('+verwandte.length+' Signale, alle Timeframes auf einen Blick) '+wlTimingBadgeHtml(wlTimingInfo(verwandte))+'</div>' +
        '<div class="wl-trade-gesamt-details-box" data-ids="'+esc(alleIds)+'">' +
          '<div class="wl-trade-felder-titel"><b>Trade-Felder</b> <span class="muted">– gelten für alle '+verwandte.length+' Signale dieses Trades. Pro Signal (unten bei „Details“) nur noch Chart-Struktur und Rolle.</span></div>' +
          '<div class="wl-detail-grid wl-trade-felder-scope"><label class="wl-detail-kurz" style="width:100px">Asset<input type="text" class="wle-tasset" value="'+esc(repSignal.asset||'')+'" placeholder="z.B. BTC"></label>'+wlTradeFelderHtml(repSignal)+'</div>' +
          '<label class="wl-detail-voll">Details (gemeinsam für den gesamten Trade)' +
            '<textarea class="wle-trade-gesamt-details tl-notiz-auto" rows="1" data-orig="'+esc(gemeinsamerText)+'" placeholder="Ausführliche Analyse für den GESAMTEN Trade über alle Timeframes: Kontext, Divergenzen, Entry/SL-Überlegungen, was gelernt…">'+esc(gemeinsamerText)+'</textarea>' +
          '</label>' +
          (!zeigeNewsFeld ? '' :
            '<div class="wl-trade-gesamt-news-wrap">' +
              (gemeinsamerNewsText ? '' : '<button type="button" class="wl-signal-felder-toggle wl-trade-gesamt-news-toggle">+ News hinzufügen</button>') +
              '<label class="wl-detail-voll wl-trade-gesamt-news-feld"'+(gemeinsamerNewsText ? '' : ' style="display:none"')+'>News (kurz, gemeinsam für den gesamten Trade)' +
                '<textarea class="wle-trade-gesamt-news tl-notiz-auto" rows="1" data-orig="'+esc(gemeinsamerNewsText)+'" placeholder="Kurze Markt-News zu diesem Trade…">'+esc(gemeinsamerNewsText)+'</textarea>' +
              '</label>' +
            '</div>') +
          '<label class="wl-detail-kurz" style="width:260px" title="Gilt für den ganzen Trade. Gezählt wird ab dem frühesten Signal dieser Trade-ID ('+esc(wlDatumLabel(chronologisch[0]))+').">⏱ Ziel / 3R erreicht am (ganzer Trade)' +
            '<input type="date" class="wle-trade-gesamt-zieldatum" value="'+esc(gemeinsamesZiel)+'">' +
            (gemeinsameTage != null ? '<span class="muted"> = '+wlZielTageText(gemeinsameTage)+' ab erstem Signal</span>' : '') +
          '</label>' +
          '<div class="wl-detail-aktionen"><button type="button" class="wl-trade-gesamt-save">Speichern</button><span class="te-msg wl-trade-gesamt-msg"></span></div>' +
        '</div>' +
        '<div class="wl-trade-gesamt-tage">' +
        tage.map(d =>
          // Jede Gruppe bekommt HIER bewusst KEINE eigene Breite (weder 100% noch 50%)
          // mehr zugewiesen - Colin will ein einziges, festes Bild-Mass ueberall in
          // dieser Detailansicht, unabhaengig davon, ob ein Signal an diesem Tag allein
          // steht oder sich die Zeile mit einem zweiten teilt. Die tatsaechliche,
          // konstante Groesse kommt ausschliesslich aus der CSS-Regel ".wl-detail
          // .tl-shot-thumb" (styles.css) - wie viele Bilder pro Zeile nebeneinander
          // passen, ergibt sich dann ganz von selbst aus dem verfuegbaren Platz
          // (flex-wrap), nicht aus einer pro-Tag berechneten Breite.
          // Eigene umrandete Box pro Tag (.wl-trade-gesamt-tag) MIT gut sichtbarer
          // Datums-Ueberschrift - vorher gab es nur das kleingedruckte Datum in jeder
          // einzelnen Gruppe, das beim Umbruch (mehr Bilder als in eine Zeile passen)
          // optisch unterging und man nicht mehr auf den ersten Blick sah, welche
          // Bilder zum selben Tag gehoeren (Colins Feedback am Gold-Trade 03.11.22).
          '<div class="wl-trade-gesamt-tag">' +
            // Nur EIN Signal an diesem Tag: Timeframe/Uhrzeit direkt in die Datumszeile (spart eine Zeile).
            '<div class="wl-trade-gesamt-tag-datum">📅 '+esc(wlDatumLabel(tageMap.get(d)[0])) +
              (tageMap.get(d).length === 1 ? '<span class="wl-tg-tf">'+esc(tageMap.get(d)[0].tf || '–')+(wlZeitLabel(tageMap.get(d)[0])?' · '+esc(wlZeitLabel(tageMap.get(d)[0])):'')+'</span>' : '') +
            '</div>' +
            '<div class="wl-trade-gesamt-tagreihe">' +
              tageMap.get(d).map(s =>
                '<div class="wl-trade-gesamt-gruppe">' +
                  (tageMap.get(d).length === 1 ? '' : '<div class="wl-trade-gesamt-label">'+esc(s.tf || '–')+(wlZeitLabel(s)?' · '+esc(wlZeitLabel(s)):'')+'</div>') +
                  // Bilder oben im eigenen Raster (ohne die Upload-Kachel - die zieht in
                  // die Fuss-Zeile darunter um, siehe wl-trade-gesamt-footer-row).
                  '<div class="tl-shots-wrap" id="wl-trade-gesamt-shots-'+s.id+'"></div>' +
                  // Fuss-Zeile fest an den beiden Enden dieser Gruppe: Details-Umschalter
                  // immer ganz unten links, "Bilder hinzufuegen"-Ordner immer ganz unten
                  // rechts (Colins Feedback) - die Upload-Kachel wird per JS nach dem
                  // Bilder-Laden hierher verschoben (siehe renderWlShots uploadZielEl).
                  '<div class="wl-trade-gesamt-footer-row">' +
                    wlSignalFelderToggleHtml(s) +
                    '<div class="wl-trade-gesamt-upload-slot" id="wl-trade-gesamt-uploadslot-'+s.id+'"></div>' +
                  '</div>' +
                  // Direkt unter den Bildern DIESES Signals: eingeklappte eigene Feldübersicht
                  // (Marktphase, Divergenz, Pivot-Level, ...) statt wie frueher nur fuer das
                  // Signal sichtbar, auf das zuerst geklickt wurde - jedes Signal einzeln und
                  // unabhaengig von den anderen auf-/zuklappbar (Colins Feedback).
                  wlSignalFelderBodyHtml(s) +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>'
        ).join('') +
        '</div>';

      verwandte.forEach(s => {
        const zielEl = el.querySelector('#wl-trade-gesamt-shots-'+s.id);
        if (!zielEl) return;
        const uploadZielEl = el.querySelector('#wl-trade-gesamt-uploadslot-'+s.id);
        wlLiesShots(s.id).then(shots => renderWlShots(s.id, shots, zielEl, uploadZielEl));
      });

      const gemeinsamesFeld = el.querySelector('.wle-trade-gesamt-details');
      if (gemeinsamesFeld) {
        tlAutoResize(gemeinsamesFeld);
        gemeinsamesFeld.addEventListener('input', () => tlAutoResize(gemeinsamesFeld));
      }
      const newsFeld = el.querySelector('.wle-trade-gesamt-news');
      if (newsFeld) {
        tlAutoResize(newsFeld);
        newsFeld.addEventListener('input', () => tlAutoResize(newsFeld));
      }
      const newsToggle = el.querySelector('.wl-trade-gesamt-news-toggle');
      if (newsToggle) {
        newsToggle.addEventListener('click', () => {
          const label = el.querySelector('.wl-trade-gesamt-news-feld');
          label.style.display = '';
          newsToggle.remove();
          const feld = label.querySelector('.wle-trade-gesamt-news');
          tlAutoResize(feld);
          feld.focus();
        });
      }

      // Die eingeklappten Felder-Formulare pro Signal (wlSignalFelderHtml) kommen erst
      // jetzt per innerHTML in die Seite - die normale Verdrahtung in render() lief schon
      // vorher und erfasst sie deshalb nicht; hier dasselbe nachholen (Datumsfeld-Erkennung,
      // Trade-ID-Live-Info) sowie den Auf-/Zuklapp-Umschalter je Signal.
      el.querySelectorAll('.wle-date').forEach(schlausDatumsfeld);
      el.querySelectorAll('.wle-tradeid').forEach(inp => {
        const scope = inp.closest('.wl-felder-scope');
        const infoEl = scope ? document.getElementById('wl-tid-info-'+scope.dataset.felderId) : null;
        if (!infoEl) return;
        const aktualisieren = () => {
          const tid = inp.value.trim();
          if (!tid) { infoEl.textContent = ''; return; }
          const nutzung = tradeIdInfo.nutzung.get(tid);
          if (!nutzung) { infoEl.textContent = 'Nummer '+tid+' ist noch frei.'; return; }
          const teile = [...nutzung.entries()].map(([asset, n]) => asset+' ('+n+'×)');
          infoEl.textContent = 'Nummer '+tid+' bereits vergeben – '+teile.join(', ')+'.';
        };
        inp.addEventListener('input', aktualisieren);
        aktualisieren();
      });
      el.querySelectorAll('.wl-signal-felder-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
          // Der Button steckt jetzt in der .wl-trade-gesamt-footer-row, der Formular-Block
          // (.wl-signal-felder-body) ist ein nachfolgendes Geschwister DIESER Zeile, nicht
          // mehr des Buttons selbst - deshalb ueber die gemeinsame .wl-trade-gesamt-gruppe suchen.
          const body = btn.closest('.wl-trade-gesamt-gruppe').querySelector('.wl-signal-felder-body');
          if (!body) return;
          body.hidden = !body.hidden;
          btn.classList.toggle('wl-signal-felder-open', !body.hidden);
        });
      });
    }

    // Klick auf eine Zeile klappt die Detailansicht auf/zu.
    // Signale mit derselben Trade-ID teilen sich EIN Fenster (Colin, 28.11.2026): egal welches
    // Signal man anklickt, es oeffnet sich immer nur das Fenster unter dem LETZTEN Signal dieses
    // Trades in der Tabelle - alle anderen Fenster desselben Trades werden geschlossen.
    function wlOeffneDetail(id, detailRow){
      const zeile = tableWrap.querySelector('tr[data-id="'+id+'"]:not(.wl-edit-row)');
      const key = zeile && zeile.dataset.trade;
      if (key) {
        const zeilen = [...tableWrap.querySelectorAll('tr[data-trade="'+key.replace(/"/g,'\\"')+'"]:not(.wl-edit-row)')].filter(r => r.dataset.id);
        if (zeilen.length > 1) {
          const zielId = zeilen[zeilen.length - 1].dataset.id;
          zeilen.forEach(r => {
            if (r.dataset.id === zielId) return;
            const d = tableWrap.querySelector('tr.wl-edit-row[data-id="'+r.dataset.id+'"]');
            if (d && !d.hidden) { d.hidden = true; if (String(wlOffenId) === String(r.dataset.id)) wlOffenId = null; }
          });
          const zielDetail = tableWrap.querySelector('tr.wl-edit-row[data-id="'+zielId+'"]');
          if (zielDetail) { id = zielId; detailRow = zielDetail; }
        }
      }
      detailRow.hidden = !detailRow.hidden;
      wlOffenId = detailRow.hidden ? null : id;
      if (!detailRow.hidden) {
        const shotsEl = document.getElementById('wl-shots-'+id);
        if (shotsEl) wlLiesShots(id).then(shots => { if (wlOffenId === id) renderWlShots(id, shots, shotsEl); });
        const gesamtEl = document.getElementById('wl-trade-gesamt-'+id);
        if (gesamtEl) {
          const sigRef = alleSignale.find(s => String(s.id) === String(id));
          if (sigRef) wlRenderTradeGesamt(sigRef, gesamtEl);
        }
        // Details-Textarea war unsichtbar (scrollHeight=0) - jetzt, da die Zeile sichtbar
        // ist, die Hoehe passend zum tatsaechlichen Inhalt setzen.
        const detailsFeld = detailRow.querySelector('.wle-details');
        if (detailsFeld) tlAutoResize(detailsFeld);
      }
    }
    // "Gleiches Level" nur zeigen, wenn mindestens 2 Timeframes ein Signal haben (Colins
    // Wunsch) - sonst gibt es nichts zu vergleichen. Beim Umstellen auf "Only 1 TF"/leer
    // wird der Wert geleert, damit kein veralteter Ja/Nein-Wert gespeichert bleibt.
    // FVG: Dauern live mitrechnen + nicht angehakte Timeframes ausgrauen
    tableWrap.addEventListener('input', ev => {
      // 4H-Signal: Feld "1H-Boden auch?" nur zeigen, wenn im Timeframe-Feld 4H steht
      if (ev.target.classList.contains('wle-tf')) {
        const sc = ev.target.closest('.wl-detail-grid');
        const w = sc && sc.querySelector('.wle-boden1h-wrap');
        if (w) w.hidden = !/\b4H\b/i.test(ev.target.value);
        return;
      }
      const panel = ev.target.closest('.wl-fvg-panel');
      if (!panel) return;
      const scope = panel.parentElement;
      if (ev.target.classList.contains('wle-fvgzeit') && ev.target.value) { const c = panel.querySelector('.wle-fvgsig[data-tf="'+ev.target.dataset.tf+'"]'); if (c) c.checked = true; }
      panel.querySelectorAll('.wl-fvg-zeile').forEach(z => z.classList.toggle('aus', !z.querySelector('.wle-fvgsig').checked));
      const datumFeld = scope.querySelector('.wle-date');
      const datum = datumFeld ? parseSchlauesDatum(datumFeld.value) : null;
      const werte = wlFvgAuslesen(panel);
      const d = wlFvgDauern(Object.assign({ date: datum }, werte));
      panel.querySelector('.wl-fvg-d1').textContent = d.bisEntry || '–';
      panel.querySelector('.wl-fvg-d2').textContent = d.tradeDauer || '–';
    });
    tableWrap.addEventListener('change', ev => {
      const scopeVon = elx => elx.closest('.wl-trade-felder-scope') || elx.closest('.wl-felder-scope') || elx.closest('tr');
      // Ausgang nur mit Entry, Ergebnis Frueh-Entry nur wenn Frueh-Entry moeglich
      const statusSel = ev.target.closest('.wle-status');
      if (statusSel) { const f = scopeVon(statusSel).querySelector('.wl-feld-ausgang'); if (f) f.style.display = statusSel.value === 'no_entry' ? 'none' : ''; return; }
      const zielBox = ev.target.closest('.wle-zielm');
      if (zielBox) {
        const dd = zielBox.closest('.wl-ziel-multi');
        const gewaehlt = [...dd.querySelectorAll('.wle-zielm:checked')].map(c => c.value);
        dd.querySelector('.wl-ziel-sum').textContent = gewaehlt.length ? gewaehlt.map(k => WL_ZIEL_LABEL[k] || k).join(' + ') : '–';
        const f = scopeVon(zielBox).querySelector('.wl-feld-zieltext'); if (f) f.style.display = gewaehlt.includes('manuelles_ziel') ? '' : 'none';
        return;
      }
      // FVG: Uhrzeit eingetragen -> Haken automatisch setzen
      const fvgZeit = ev.target.closest('.wle-fvgzeit');
      if (fvgZeit) { const c = scopeVon(fvgZeit).querySelector('.wle-fvgsig[data-tf="'+fvgZeit.dataset.tf+'"]'); if (c && fvgZeit.value) c.checked = true; return; }
      const fruehSel = ev.target.closest('.wle-fruehmoeglich');
      if (fruehSel) { const f = scopeVon(fruehSel).querySelector('.wl-feld-fruehergebnis'); if (f) f.style.display = fruehSel.value === 'ja' ? '' : 'none'; return; }
      const mtfSel = ev.target.closest('.wle-mtf');
      if (!mtfSel) return;
      const scope = scopeVon(mtfSel);
      const feld = scope && scope.querySelector('.wl-feld-mtflevel');
      if (!feld) return;
      const mehrereTf = mtfSel.value !== '' && mtfSel.value !== '1';
      feld.style.display = mehrereTf ? '' : 'none';
      if (!mehrereTf) { const sel = feld.querySelector('.wle-mtflevel'); if (sel) sel.value = ''; }
    });
    tableWrap.addEventListener('click', async ev => {
      const analysiertBtn = ev.target.closest('.wl-analysiert-btn');
      if (analysiertBtn) {
        const id = analysiertBtn.closest('tr').dataset.id;
        const neuerWert = !analysiertBtn.classList.contains('ist-analysiert');
        // Sofort optisch umschalten, statt auf die komplette Neuzeichnung zu warten -
        // fuehlt sich beim schnellen Durchklicken mehrerer Zeilen direkter an.
        analysiertBtn.classList.toggle('ist-analysiert', neuerWert);
        analysiertBtn.title = neuerWert ? 'Komplett analysiert – Klick zum Zurücksetzen' : 'Als komplett analysiert markieren';
        try { await api('/watchlist/'+id, { method: 'PATCH', body: JSON.stringify({ analysiert: neuerWert }) }); }
        catch(e) {
          analysiertBtn.classList.toggle('ist-analysiert', !neuerWert);
          alert('Konnte nicht gespeichert werden: ' + e.message);
          return;
        }
        const sigRef = alleSignale.find(s => String(s.id) === String(id));
        if (sigRef) sigRef.analysiert = neuerWert;
        return;
      }
      const editBtn = ev.target.closest('.wl-edit');
      if (editBtn) {
        // closest('[data-id]') statt closest('tr'): in einem Tages-Block liegen mehrere
        // Mini-Karten (je ein data-id-Div) nebeneinander in DERSELBEN <tr> - closest('tr')
        // wuerde dort gar keine id liefern (die <tr> selbst traegt keine).
        const id = editBtn.closest('[data-id]').dataset.id;
        const editRow = tableWrap.querySelector('tr.wl-edit-row[data-id="'+id+'"]');
        if (editRow) wlOeffneDetail(id, editRow);
        return;
      }
      const cancelBtn = ev.target.closest('.wl-cancel');
      if (cancelBtn) { cancelBtn.closest('tr').hidden = true; wlOffenId = null; return; }

      // Gemeinsames Details-Feld (und, nur bei Bottom Events, News-Feld) der
      // Trade-Gesamtansicht speichern - schreibt denselben Text in die "details"- bzw.
      // "news"-Spalte JEDES zugehoerigen Signals (Trade-ID), damit es sich wirklich wie
      // EIN geteiltes Feld verhaelt statt pro Signal getrennt zu sein.
      const gesamtSaveBtn = ev.target.closest('.wl-trade-gesamt-save');
      if (gesamtSaveBtn) {
        const box = gesamtSaveBtn.closest('.wl-trade-gesamt-details-box');
        const feld = box.querySelector('.wle-trade-gesamt-details');
        const newsFeld = box.querySelector('.wle-trade-gesamt-news');
        const msg = box.querySelector('.wl-trade-gesamt-msg');
        const ids = box.dataset.ids.split(',').filter(Boolean);
        // Nur geaenderte Textfelder mitschicken (Colin, 06.12.2026): sonst ueberschreibt ein
        // beim Laden leeres Feld Inhalte, die inzwischen anders (z.B. von Claude) eingetragen wurden.
        const geaendert = f => f && f.value.trim() !== (f.dataset.orig || '').trim();
        const text = geaendert(feld) ? (feld.value.trim() || null) : undefined;
        const newsText = geaendert(newsFeld) ? (newsFeld.value.trim() || null) : undefined;
        const zielFeld = box.querySelector('.wle-trade-gesamt-zieldatum');
        const zielDatum = zielFeld ? (zielFeld.value || null) : undefined;
        const body = Object.assign(text !== undefined ? { details: text } : {}, wlTradeFelderAuslesen(box));
        if (newsText !== undefined) body.news = newsText;
        if (zielDatum !== undefined) body.zielDatum = zielDatum;
        gesamtSaveBtn.disabled = true; gesamtSaveBtn.textContent = 'Speichert…';
        msg.textContent = ''; msg.className = 'te-msg wl-trade-gesamt-msg';
        try {
          const antworten = await Promise.all(ids.map(id => api('/watchlist/'+id, { method: 'PATCH', body: JSON.stringify(body) })));
          ids.forEach((id, k) => {
            const sigRef = alleSignale.find(s => String(s.id) === String(id));
            if (sigRef) {
              if (antworten[k] && typeof antworten[k] === 'object') Object.assign(sigRef, antworten[k]);
              if (text !== undefined) sigRef.details = text;
              if (newsText !== undefined) sigRef.news = newsText;
              if (zielDatum !== undefined) sigRef.zielDatum = zielDatum;
            }
          });
          if (text !== undefined) feld.dataset.orig = feld.value;
          if (newsText !== undefined && newsFeld) newsFeld.dataset.orig = newsFeld.value;
          msg.textContent = 'Gespeichert ✓'; msg.className = 'te-msg wl-trade-gesamt-msg ok';
          // Tabellenzeilen (Ergebnis-Badges etc.) aller Signale dieses Trades auffrischen
          ids.forEach(id => { const sg = alleSignale.find(x => String(x.id) === String(id)); if (sg && typeof wlAktualisiereZeile === 'function') wlAktualisiereZeile(sg); });
        } catch(e) {
          msg.textContent = 'Fehler: ' + e.message; msg.className = 'te-msg wl-trade-gesamt-msg bad';
        }
        gesamtSaveBtn.disabled = false; gesamtSaveBtn.textContent = 'Speichern';
        return;
      }

      const saveBtn = ev.target.closest('.wl-save');
      if (saveBtn) {
        const row = saveBtn.closest('tr');
        const id = row.dataset.id;
        const body = wlFelderAuslesen(row);
        if (!body) return;
        saveBtn.disabled = true; saveBtn.textContent = 'Speichert…';
        try {
          await api('/watchlist/'+id, { method: 'PATCH', body: JSON.stringify(body) });
          // Nach dem Speichern soll die Zeile einfach zuklappen statt offen zu bleiben
          // (und die Tabelle bleibt dank der Scroll-Erhaltung in render() an derselben
          // Stelle stehen, statt nach oben zu springen - siehe Colins Feedback).
          if (wlOffenId === id) wlOffenId = null;
          await ladeUndZeichne();
        }
        catch(e) { saveBtn.disabled = false; saveBtn.textContent = 'Speichern'; alert('Fehler: ' + e.message); }
        return;
      }

      // Speichern-Button EINES Signals innerhalb der eingeklappten Trade-Gesamtansicht
      // (wlSignalFelderHtml) - im Unterschied zu .wl-save oben klappt hier NICHTS zu und
      // es wird NICHT die ganze Seite neu geladen, damit die gerade bearbeiteten/aufgeklappten
      // Signale der Gruppe offen bleiben (Colin will mehrere Signale parallel durchgehen).
      const gfSaveBtn = ev.target.closest('.wl-signal-felder-save');
      if (gfSaveBtn) {
        // .wl-felder-scope liegt NICHT um den Speichern-Button herum, sondern als
        // vorheriges Geschwister-Element in derselben .wl-signal-felder-body (siehe
        // wlSignalFelderHtml) - deshalb ueber den gemeinsamen Elternknoten suchen.
        const scope = gfSaveBtn.closest('.wl-signal-felder-body').querySelector('.wl-felder-scope');
        const id = scope.dataset.felderId;
        const body = wlFelderAuslesen(scope);
        if (!body) return;
        const msg = gfSaveBtn.nextElementSibling;
        gfSaveBtn.disabled = true; gfSaveBtn.textContent = 'Speichert…';
        if (msg) { msg.textContent = ''; msg.className = 'te-msg'; }
        try {
          const neu = await api('/watchlist/'+id, { method: 'PATCH', body: JSON.stringify(body) });
          const sigRef = alleSignale.find(sg => String(sg.id) === String(id));
          if (sigRef) {
            // Serverantwort zuletzt: dort sind z.B. regelkonform ('ja'/'nein'/'klaerung' im
            // Formular) schon als true/false/null + regelkonformKlaerung umgerechnet.
            Object.assign(sigRef, body, (neu && typeof neu === 'object') ? neu : {});
            // Haupt-Tabellenzeile dieses Signals (Phase, Divergenz, Note, Ergebnis, Notiz,
            // ...) sonst bleibt sie auf den alten Werten stehen, bis die Seite komplett
            // neu laedt (Colins Bug-Report: "in der Tabelle zeigte es aber trotzdem nichts an").
            wlAktualisiereZeile(sigRef);
          }
          if (msg) { msg.textContent = 'Gespeichert ✓'; msg.className = 'te-msg ok'; }
        } catch(e) {
          if (msg) { msg.textContent = 'Fehler: ' + e.message; msg.className = 'te-msg bad'; }
        }
        gfSaveBtn.disabled = false; gfSaveBtn.textContent = 'Speichern';
        return;
      }

      const delBtn = ev.target.closest('.wl-del');
      if (delBtn) {
        if (delBtn.dataset.confirm !== '1') {
          delBtn.dataset.confirm = '1'; delBtn.textContent = '⚠️';
          setTimeout(() => { if (delBtn.dataset.confirm==='1'){ delete delBtn.dataset.confirm; delBtn.textContent='🗑'; } }, 4000);
          return;
        }
        const id = delBtn.closest('[data-id]').dataset.id;
        try {
          await api('/watchlist/'+id, { method: 'DELETE' });
          if (wlOffenId === id) wlOffenId = null;
          await ladeUndZeichne();
          zeigeUndoToast('Eintrag gelöscht', async () => { await api('/watchlist/'+id+'/restore', { method:'POST' }); await ladeUndZeichne(); });
        }
        catch(e) { alert('Konnte nicht gelöscht werden: ' + e.message); }
        return;
      }

      // Klick auf eine normale Zeile (nicht auf Button/Detailbereich) klappt die Detailansicht auf/zu.
      // Die Tages-Karten innerhalb einer aufgeklappten Trade-Gruppe sind davon automatisch
      // ausgenommen, weil ihre <tr> (wl-tag-row) gar kein data-id traegt (die einzelnen
      // Mini-Karten darin tragen data-id als <div>, nicht die Zeile) - ein Klick aufs Bild
      // soll dort nur zoomen, nicht gleichzeitig das Bearbeiten-Panel auf-/zuklappen; dort
      // oeffnet ausschliesslich der "✎"-Button.
      const tr = ev.target.closest('tr[data-id]');
      if (!tr || tr.classList.contains('wl-edit-row')) return;
      const detail = tableWrap.querySelector('tr.wl-edit-row[data-id="'+tr.dataset.id+'"]');
      if (detail) wlOeffneDetail(tr.dataset.id, detail);
    });

    // Falls gerade eine Detailansicht offen war (z.B. nach dem Speichern neu gezeichnet),
    // wieder aufklappen statt sie zu verlieren - inkl. Screenshots neu laden.
    if (wlOffenId != null) {
      const detailRow = tableWrap.querySelector('tr.wl-edit-row[data-id="'+wlOffenId+'"]');
      if (detailRow) {
        detailRow.hidden = false;
        const shotsEl = document.getElementById('wl-shots-'+wlOffenId);
        if (shotsEl) wlLiesShots(wlOffenId).then(shots => { if (wlOffenId != null) renderWlShots(wlOffenId, shots, shotsEl); });
        // Trade-Gesamtansicht nach dem Neuzeichnen ebenfalls wiederherstellen (wurde
        // zuvor vergessen - blieb nach jedem Speichern einer Zeile innerhalb eines
        // Multi-Timeframe-Trades leer, bis man die Detailansicht neu aufgeklappt hat).
        const gesamtEl = document.getElementById('wl-trade-gesamt-'+wlOffenId);
        if (gesamtEl) {
          const sigRef = alleSignale.find(s => String(s.id) === String(wlOffenId));
          if (sigRef) wlRenderTradeGesamt(sigRef, gesamtEl);
        }
        const detailsFeld = detailRow.querySelector('.wle-details');
        if (detailsFeld) tlAutoResize(detailsFeld);
      } else {
        wlOffenId = null;
      }
    }

    // Scroll-Position der Tabelle und Fokus/Cursor im Asset-Filter wiederherstellen (siehe
    // Anfang von render()) - dadurch bleibt man beim Speichern/Filtern an derselben Stelle,
    // statt dass die Tabelle nach oben springt.
    if (wlVorherScrollTop != null) {
      const neuerTableWrap = el.querySelector('.wl-table-wrap');
      if (neuerTableWrap) neuerTableWrap.scrollTop = wlVorherScrollTop;
    }
    if (wlFilterHatteFokus) {
      const neuesFilterFeld = document.getElementById(wlFilterFeldId);
      if (neuesFilterFeld) {
        neuesFilterFeld.focus();
        try { neuesFilterFeld.setSelectionRange(wlFilterCursor, wlFilterCursor); } catch(e){}
      }
    }
  }

  let wlBtcErweitert = false;
  // Fear-&-Greed-Linie ueber dem Chart (Haken rechts oben). Daten werden erst beim ersten
  // Einschalten geladen und seitenuebergreifend (window) gemerkt.
  let wlFngAn = false;
  async function wlFngLaden(){
    if (window.wlFngDaten) return window.wlFngDaten;
    try { window.wlFngDaten = await api('/watchlist/fng'); } catch(e) { window.wlFngDaten = []; }
    return window.wlFngDaten;
  }
  const wlFngFarbe = v => v <= 24 ? '#dc2626' : v <= 44 ? '#f97316' : v <= 55 ? '#eab308' : v <= 74 ? '#84cc16' : '#16a34a';
  async function ladeUndZeichne(){
    try {
      signale = await api('/watchlist?strategie='+encodeURIComponent(STRATEGIE));
    } catch(e) {
      el.innerHTML = '<div class="empty">Watchlist konnte nicht geladen werden.</div>';
      return;
    }
    if (!wlBtcErweitert) {
      wlBtcErweitert = true;
      const vorher = btcZeit.length;
      await btcDatenErweitern();
      if (btcZeit.length !== vorher) { const warVoll = domain[0] === fullMinT && domain[1] === fullMaxT; setzeVollbereich(); if (warVoll) domain = [fullMinT, fullMaxT]; }
    }
    render();
  }

  ladeUndZeichne();
  window.wlLadeFunktionen = window.wlLadeFunktionen || {};
  window.wlLadeFunktionen[PAGEID] = ladeUndZeichne;
}
wlBaueSeite('double_bottom', '', 'watchlist');
wlBaueSeite('ema50_retest', '-ema50', 'watchlist-ema50');
wlBaueSeite('mtf_bottom', '-mtf', 'watchlist-mtf');
wlBaueSeite('fvg', '-fvg', 'watchlist-fvg');

function rundPreis(v){
  if (!isFinite(v)) return '';
  const a = Math.abs(v);
  return +v.toFixed(a < 1 ? 5 : a < 100 ? 4 : 2);
}

async function ladePreis(ticker){
  // USD ist Bargeld, kein handelbarer Coin - Kurs ist trivial 1:1, kein API-Call noetig.
  if (String(ticker).toUpperCase() === 'USD') return { symbol: 'USD', last: 1 };
  try { return await api('/prices/'+encodeURIComponent(ticker)); }
  catch(e){ return null; }
}

let letzterPreisCheck = null;

function zeigePreisStamp(){
  const el = document.getElementById('preisStamp');
  if (!el) return;
  if (!letzterPreisCheck){ el.textContent = ''; return; }
  const sek = Math.max(0, Math.round((Date.now() - letzterPreisCheck) / 1000));
  const zeit = letzterPreisCheck.toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  const vor = sek < 5 ? 'gerade eben' : sek < 60 ? 'vor '+sek+'s' : 'vor '+Math.floor(sek/60)+' Min';
  el.textContent = 'Kurse zuletzt aktualisiert: '+zeit+' ('+vor+')';
}
setInterval(zeigePreisStamp, 1000);

async function renderLivePos(){
  const el = document.getElementById('livepos');
  try {
    openTrades = await api('/trades/open');
    letzterPreisCheck = new Date(); zeigePreisStamp();
    if (!openTrades.length){ el.innerHTML = '<div class="empty">Keine offenen Positionen</div>'; ov.unreal = 0; renderOverview(); renderLpZeitstrahl(); return; }

    let total = 0, allPriced = true;
    const parts = [];
    for (const [idx, o] of openTrades.entries()){
      const size = (o.size1||0) + (o.size2||0);
      const avg = size ? ((o.entry1||0)*(o.size1||0) + (o.entry2||0)*(o.size2||0)) / size : 0;
      const dir = o.side === 'Short' ? -1 : 1;
      const p = await ladePreis(o.ticker || o.asset);
      o._avg = avg; o._size = size; o._dir = dir;
      let pnlHtml = '<span class="muted">kein Kurs</span>';
      let markHtml = '<span class="muted">–</span>';
      let last = null;
      if (p && isFinite(p.last)){
        last = p.last;
        const pnl = dir*(last-avg)*size; total += pnl;
        const pct = avg ? dir*(last-avg)/avg*100 : 0;
        pnlHtml = '<span class="'+(pnl>=0?'pnl-pos':'pnl-neg')+'">'+fmt(pnl)+'</span><div class="muted" style="font-size:11px">'+(pct>=0?'+':'')+pct.toFixed(1)+'%</div>';
        markHtml = '<span class="kurs-badge">'+rundPreis(last)+'</span>';
      } else allPriced = false;
      const beSchon = o.sl != null && avg > 0 && (dir > 0 ? o.sl >= avg : o.sl <= avg);
      const slHtml = o.sl == null ? '<span class="muted">–</span>'
        : '<span class="'+(beSchon?'pnl-amber':'pnl-neg')+'">'+o.sl+'</span>';
      const tpHtml = o.tp == null ? '<span class="muted">–</span>' : '<span class="pnl-pos">'+o.tp+'</span>';
      const realHtml = o.realizedPnl ? '<span class="'+(Number(o.realizedPnl)>=0?'pnl-pos':'pnl-amber')+'">'+fmt(o.realizedPnl)+'</span>' : '<span class="muted">–</span>';
      parts.push(
        '<div class="lp-trow">' +
          '<div class="lp-col"><div class="lp-asset"'+(o.name?' title="'+esc(o.name)+'"':'')+'>'+coinIcon(o.ticker, o.asset)+'<span class="t">'+esc(o.asset)+'</span></div><div class="muted" style="font-size:11px">'+esc(o.side)+'</div></div>' +
          '<div class="lp-col lp-sltp"><div class="lp-stp-val">'+slHtml+'</div><div class="lp-stp-val">'+rundPreis(avg)+'</div><div class="lp-stp-val">'+tpHtml+'</div></div>' +
          '<div class="lp-col lp-kurs-col">'+markHtml+'</div>' +
          '<div class="lp-col">'+pnlHtml+'</div>' +
          '<div class="lp-col">'+realHtml+'</div>' +
          '<div class="lp-col lp-manage"><span class="lp-toggle" role="button" data-idx="'+idx+'">verwalten</span></div>' +
        '</div>' +
        '<div class="lp-panel" data-idx="'+idx+'">' +
          '<div class="lp-line">' +
            '<label>SL</label><input type="number" step="any" class="lp-sl" value="'+(o.sl??'')+'">' +
            '<label>TP</label><input type="number" step="any" class="lp-tp" value="'+(o.tp??'')+'">' +
            '<button type="button" class="lp-save">Speichern</button>' +
            (beSchon ? '' : '<button type="button" class="lp-be ghost">SL auf Break Even</button>') +
          '</div>' +
          '<div class="lp-line">' +
            '<label>Exit</label><input type="number" step="any" class="lp-exit" value="'+(last!=null?rundPreis(last):'')+'">' +
            '<button type="button" class="lp-close danger">Position schließen</button>' +
            '<span class="lp-vor"></span>' +
          '</div>' +
          '<div class="lp-msg"></div>' +
        '</div>'
      );
    }
    ov.unreal = total; renderOverview();
    el.innerHTML =
      '<div class="stats"><div class="stat"><div class="v '+(total>=0?'pnl-pos':'pnl-neg')+'">'+fmt(total)+'</div><div class="l">unrealisierter PnL'+(allPriced?'':' (teilw.)')+'</div></div>' +
      '<div class="stat"><div class="v">'+openTrades.length+'</div><div class="l">offene Positionen</div></div></div>' +
      '<div class="lp-table-wrap"><div class="lp-table">' +
        '<div class="lp-thead">' +
          '<div class="lp-col">Position</div>' +
          '<div class="lp-col lp-sltp"><span>SL</span><span>Entry</span><span>TP</span></div>' +
          '<div class="lp-col lp-kurs-col">Kurs</div>' +
          '<div class="lp-col">Unrealisiert</div>' +
          '<div class="lp-col">Realisiert</div>' +
          '<div class="lp-col"></div>' +
        '</div>' +
        parts.join('') +
      '</div></div>' +
      '<div class="muted" style="margin-top:6px">Live von Crypto.com · ohne Fees/Funding</div>';
    renderLpZeitstrahl();
  } catch(e){ el.innerHTML = '<div class="err">Live-Daten nicht ladbar: '+esc(e.message)+'</div>'; }
}

document.addEventListener('input', ev => {
  const inp = ev.target.closest('.lp-exit'); if (!inp) return;
  const panel = inp.closest('.lp-panel');
  const o = openTrades[+panel.dataset.idx]; if (!o) return;
  const vor = panel.querySelector('.lp-vor');
  const v = parseFloat(inp.value);
  if (isFinite(v) && o._size){ vor.innerHTML = 'ergibt <span class="'+(o._dir*(v-o._avg)*o._size>=0?'pnl-pos':'pnl-neg')+'">'+fmt(o._dir*(v-o._avg)*o._size)+'</span>'; }
  else vor.textContent = '';
});

document.addEventListener('click', async ev => {
  const tgl = ev.target.closest('.lp-toggle');
  if (tgl){ document.querySelector('.lp-panel[data-idx="'+tgl.dataset.idx+'"]').classList.toggle('on'); return; }

  const panel = ev.target.closest('.lp-panel'); if (!panel) return;
  const o = openTrades[+panel.dataset.idx]; if (!o) return;
  const msg = panel.querySelector('.lp-msg');
  const zeige = (t, ok) => { msg.textContent = t; msg.className = 'lp-msg ' + (ok?'ok':'bad'); };

  if (ev.target.closest('.lp-be')){ panel.querySelector('.lp-sl').value = rundPreis(o._avg); zeige('SL auf Einstand gesetzt – noch Speichern klicken.', true); return; }

  const save = ev.target.closest('.lp-save');
  if (save){
    const sl = parseFloat(panel.querySelector('.lp-sl').value);
    const tp = parseFloat(panel.querySelector('.lp-tp').value);
    save.disabled = true; save.textContent = 'speichert…';
    try {
      await api('/trades/'+o.id, { method:'PATCH', body: JSON.stringify({ sl: isFinite(sl)?sl:null, tp: isFinite(tp)?tp:null }) });
      zeige('Gespeichert ✓', true);
      setTimeout(renderLivePos, 800);
    } catch(e){ zeige('Fehler: '+e.message, false); save.disabled = false; save.textContent = 'Speichern'; }
    return;
  }

  const close = ev.target.closest('.lp-close');
  if (close){
    const exit = parseFloat(panel.querySelector('.lp-exit').value);
    if (!isFinite(exit) || exit <= 0){ zeige('Bitte gültigen Exit-Kurs eintragen.', false); return; }
    if (close.dataset.confirm !== '1'){
      close.dataset.confirm = '1'; close.textContent = 'Wirklich schließen?';
      setTimeout(() => { if (close.dataset.confirm==='1'){ delete close.dataset.confirm; close.textContent='Position schließen'; } }, 5000);
      return;
    }
    delete close.dataset.confirm;
    close.disabled = true; close.textContent = 'schließt…';
    try {
      const r = await api('/trades/'+o.id+'/close', { method:'POST', body: JSON.stringify({ exit }) });
      zeige('Geschlossen mit ' + fmt(r.pnl) + ' ✓', true);
      setTimeout(() => { renderLivePos(); ladeHistorie(); }, 1000);
    } catch(e){ zeige('Fehler: '+e.message, false); close.disabled = false; close.textContent = 'Position schließen'; }
  }
});

document.getElementById('refreshPrices').addEventListener('click', async (ev) => {
  const btn = ev.currentTarget;
  const orig = btn.textContent;
  btn.disabled = true; btn.textContent = 'lädt…';
  try { await vielleichtAuffrischen(true); }
  finally {
    btn.textContent = 'aktualisiert ✓';
    setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1200);
  }
});

(function(){
  const el = document.getElementById('newTradeForm');
  el.innerHTML =
    '<form class="ntform" id="ntForm">' +
      '<input type="text" id="ntAsset" placeholder="Asset (z.B. ETH)" required>' +
      '<select id="ntSide"><option>Long</option><option>Short</option></select>' +
      '<input type="number" step="any" id="ntEntry" placeholder="Entry" required>' +
      '<input type="number" step="any" id="ntSize" placeholder="Größe" required>' +
      '<input type="number" step="any" id="ntSl" placeholder="SL">' +
      '<input type="number" step="any" id="ntTp" placeholder="TP">' +
      '<button type="submit" class="btn">Anlegen</button>' +
    '</form><div class="err" id="ntErr" style="display:none"></div>';

  document.getElementById('ntForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const errEl = document.getElementById('ntErr');
    errEl.style.display = 'none';
    const asset = document.getElementById('ntAsset').value.trim();
    try {
      await api('/trades', { method:'POST', body: JSON.stringify({
        asset, ticker: asset.toUpperCase(), side: document.getElementById('ntSide').value,
        entry1: parseFloat(document.getElementById('ntEntry').value),
        size1: parseFloat(document.getElementById('ntSize').value),
        sl: parseFloat(document.getElementById('ntSl').value) || null,
        tp: parseFloat(document.getElementById('ntTp').value) || null
      })});
      document.getElementById('ntForm').reset();
      renderLivePos(); ladeHistorie();
    } catch(e){ errEl.textContent = e.message; errEl.style.display = 'block'; }
  });
})();

/* ---------- Portfolio: eigener Reiter auf der Trading-Seite fuer tatsaechlich
   gehaltene Coins (Spot/Wallets) - getrennt von den gehebelten Positionen oben. ---------- */
(function(){
  const FARBEN = ['#4f46e5','#059669','#d97706','#dc2626','#0891b2','#7c3aed','#db2777','#65a30d','#0284c7','#ea580c'];
  const elChart = document.getElementById('pfChart');
  const elList = document.getElementById('pfList');
  const elStamp = document.getElementById('pfStamp');
  const elForm = document.getElementById('pfForm');
  let holdings = [];
  let portfolios = [];
  let aktivesPortfolioId = null;
  let letzterPortfolioCheck = null;
  const elPfTabs = document.getElementById('pfTabs');
  const elPfPreisStamp = document.getElementById('pfPreisStamp');
  const refreshPortfolioBtn = document.getElementById('refreshPortfolio');

  // Performance-Verlauf
  const elPerfChart = document.getElementById('perfChart');
  const elPerfSummary = document.getElementById('perfSummary');
  const elPerfStamp = document.getElementById('perfStamp');
  const elPerfTabs = document.getElementById('perfRangeTabs');
  let perfRange = '1y';
  const perfBackfillVersucht = new Set();
  const perfSnapshotHeute = new Set();

  if (elPerfTabs) elPerfTabs.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      perfRange = btn.dataset.range;
      elPerfTabs.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
      ladePerformance();
    });
  });

  function perfPunkte(verlauf, breite, hoehe, padL, padR, padT, padB){
    const werte = verlauf.map(v => v.value);
    let min = Math.min(...werte), max = Math.max(...werte);
    if (min === max) { min -= 1; max += 1; }
    const spanne = max - min;
    min -= spanne * 0.08; max += spanne * 0.08;
    const innenB = breite - padL - padR, innenH = hoehe - padT - padB;
    return verlauf.map((v, i) => ({
      x: padL + (verlauf.length > 1 ? i / (verlauf.length - 1) * innenB : innenB / 2),
      y: padT + innenH - (v.value - min) / (max - min) * innenH,
      ...v
    }));
  }

  function zeichnePerf(verlauf){
    if (!elPerfChart) return;
    if (!verlauf.length){
      elPerfChart.innerHTML = '<div class="empty">Noch kein Verlauf vorhanden.</div>';
      if (elPerfSummary) elPerfSummary.innerHTML = '';
      return;
    }
    const B = 640, H = 220, padL = 54, padR = 12, padT = 14, padB = 26;
    const pts = perfPunkte(verlauf, B, H, padL, padR, padT, padB);
    const erster = pts[0], letzter = pts[pts.length - 1];
    const diff = letzter.value - erster.value;
    const diffPct = erster.value ? diff / erster.value * 100 : 0;
    const hoch = diff >= 0;
    const farbe = hoch ? 'var(--green)' : 'var(--red)';

    const linie = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const flaeche = linie + ' L' + letzter.x.toFixed(1) + ',' + (H - padB).toFixed(1) +
      ' L' + erster.x.toFixed(1) + ',' + (H - padB).toFixed(1) + ' Z';

    const werte = verlauf.map(v => v.value);
    const min = Math.min(...werte), max = Math.max(...werte), mitte = (min + max) / 2;
    const yFuer = w => padT + (H - padT - padB) - (w - (min - (max - min) * 0.08)) / ((max - min) * 1.16) * (H - padT - padB);
    const gitterlinien = [max, mitte, min].map(w => {
      const y = yFuer(w).toFixed(1);
      return '<line class="perf-grid" x1="'+padL+'" y1="'+y+'" x2="'+(B-padR)+'" y2="'+y+'"/>' +
        '<text class="perf-grid-label" x="'+(padL-8)+'" y="'+y+'" text-anchor="end" dominant-baseline="middle">'+fmt(w).replace('+','')+'</text>';
    }).join('');

    const datLabel = d => new Date(d+'T00:00:00').toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit', year: perfRange==='all'||perfRange==='1y' ? '2-digit' : undefined });
    const xAchse = [erster, letzter].map((p,i) =>
      '<text class="perf-grid-label" x="'+p.x.toFixed(1)+'" y="'+(H-6)+'" text-anchor="'+(i===0?'start':'end')+'">'+datLabel(p.date)+'</text>'
    ).join('');

    const geschaetztDabei = verlauf.some(v => v.estimated);

    elPerfChart.innerHTML =
      '<svg viewBox="0 0 '+B+' '+H+'" class="perf-svg" preserveAspectRatio="none" id="perfSvg">' +
        gitterlinien +
        '<path class="perf-area" d="'+flaeche+'" fill="'+farbe+'"/>' +
        '<path class="perf-line" d="'+linie+'" stroke="'+farbe+'"/>' +
        '<circle class="perf-enddot" cx="'+letzter.x.toFixed(1)+'" cy="'+letzter.y.toFixed(1)+'" r="4" fill="'+farbe+'"/>' +
        '<line id="perfCrosshair" class="perf-crosshair" x1="0" y1="'+padT+'" x2="0" y2="'+(H-padB)+'" style="display:none"/>' +
        '<circle id="perfHoverDot" class="perf-enddot" r="4" fill="'+farbe+'" style="display:none"/>' +
        xAchse +
        '<rect id="perfHitArea" x="'+padL+'" y="0" width="'+(B-padL-padR)+'" height="'+H+'" fill="transparent"/>' +
      '</svg>' +
      '<div id="perfTooltip" class="perf-tooltip" style="display:none"></div>';

    if (elPerfSummary) elPerfSummary.innerHTML =
      '<div class="stat"><div class="v">'+fmt(letzter.value).replace('+','')+'</div><div class="l">Aktueller Wert</div></div>' +
      '<div class="stat"><div class="v '+(hoch?'pnl-pos':'pnl-neg')+'">'+(hoch?'+':'')+fmt(diff).replace('+','')+'</div><div class="l">Veränderung</div></div>' +
      '<div class="stat"><div class="v '+(hoch?'pnl-pos':'pnl-neg')+'">'+(hoch?'+':'')+diffPct.toFixed(1)+'%</div><div class="l">seit '+datLabel(erster.date)+'</div></div>';

    if (elPerfStamp) elPerfStamp.textContent = geschaetztDabei ? '· Teile geschätzt (≈ auf Basis aktueller Bestände)' : '';

    // Hover: Fadenkreuz + Tooltip auf die naechstgelegene Tagesposition einrasten.
    const svg = document.getElementById('perfSvg');
    const hitArea = document.getElementById('perfHitArea');
    const crosshair = document.getElementById('perfCrosshair');
    const hoverDot = document.getElementById('perfHoverDot');
    const tooltip = document.getElementById('perfTooltip');
    if (hitArea && svg) {
      const zeigePunkt = (i) => {
        const p = pts[i];
        crosshair.setAttribute('x1', p.x.toFixed(1)); crosshair.setAttribute('x2', p.x.toFixed(1));
        crosshair.style.display = ''; hoverDot.style.display = '';
        hoverDot.setAttribute('cx', p.x.toFixed(1)); hoverDot.setAttribute('cy', p.y.toFixed(1));
        tooltip.style.display = '';
        tooltip.style.left = (p.x / B * 100) + '%';
        tooltip.style.top = Math.max(0, p.y - 46) + 'px';
        tooltip.innerHTML = '<div class="perf-tt-val">'+(p.estimated?'≈ ':'')+fmt(p.value).replace('+','')+'</div><div class="perf-tt-date">'+datLabel(p.date)+'</div>';
      };
      const verbergen = () => { crosshair.style.display='none'; hoverDot.style.display='none'; tooltip.style.display='none'; };
      hitArea.addEventListener('pointermove', ev => {
        const rect = svg.getBoundingClientRect();
        const xSvg = (ev.clientX - rect.left) / rect.width * B;
        let nahester = 0, besterAbstand = Infinity;
        pts.forEach((p, i) => { const a = Math.abs(p.x - xSvg); if (a < besterAbstand){ besterAbstand = a; nahester = i; } });
        zeigePunkt(nahester);
      });
      hitArea.addEventListener('pointerleave', verbergen);
    }
  }

  async function ladePerformance(){
    if (!aktivesPortfolioId || !elPerfChart) return;
    const pid = aktivesPortfolioId;
    elPerfChart.innerHTML = '<div class="empty">Lade…</div>';
    try {
      let verlauf = await api('/portfolio/history?portfolioId='+pid+'&range='+perfRange);
      if (!verlauf.length && !perfBackfillVersucht.has(pid)){
        perfBackfillVersucht.add(pid);
        elPerfChart.innerHTML = '<div class="empty">Erstelle geschätzten Verlauf (einmalig, kann ~15s dauern)…</div>';
        try { await api('/portfolio/backfill?portfolioId='+pid, { method:'POST' }); } catch(e){ /* Chart zeigt notfalls nur ab heute an */ }
      }
      if (!perfSnapshotHeute.has(pid)){
        perfSnapshotHeute.add(pid);
        try { await api('/portfolio/snapshot?portfolioId='+pid, { method:'POST' }); } catch(e){}
      }
      verlauf = await api('/portfolio/history?portfolioId='+pid+'&range='+perfRange);
      if (pid !== aktivesPortfolioId) return;
      zeichnePerf(verlauf);
    } catch(e){
      if (pid !== aktivesPortfolioId) return;
      elPerfChart.innerHTML = '<div class="err">Verlauf nicht ladbar: '+esc(e.message)+'</div>';
      if (elPerfSummary) elPerfSummary.innerHTML = '';
    }
  }

  function zeigePortfolioPreisStamp(){
    if (!elPfPreisStamp) return;
    if (!letzterPortfolioCheck){ elPfPreisStamp.textContent = ''; return; }
    const sek = Math.max(0, Math.round((Date.now() - letzterPortfolioCheck) / 1000));
    const zeit = letzterPortfolioCheck.toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
    const vor = sek < 5 ? 'gerade eben' : sek < 60 ? 'vor '+sek+'s' : 'vor '+Math.floor(sek/60)+' Min';
    elPfPreisStamp.textContent = 'Kurse zuletzt aktualisiert: '+zeit+' ('+vor+')';
  }
  setInterval(zeigePortfolioPreisStamp, 1000);

  if (refreshPortfolioBtn) refreshPortfolioBtn.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = 'lädt…';
    try { await ladePortfolio(); }
    finally {
      btn.textContent = 'aktualisiert ✓';
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1200);
    }
  });

  const bitgetSyncBtn = document.getElementById('bitgetSyncBtn');
  const bitgetSyncErr = document.getElementById('bitgetSyncErr');
  if (bitgetSyncBtn) bitgetSyncBtn.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = 'synchronisiere…';
    if (bitgetSyncErr){ bitgetSyncErr.style.display = 'none'; bitgetSyncErr.textContent = ''; }
    try {
      await api('/bitget/sync-balances');
      await api('/bitget/sync-trades');
      await ladePortfolioListe();
      btn.textContent = 'synchronisiert ✓';
    } catch(e){
      btn.textContent = 'Fehler ✗';
      if (bitgetSyncErr){ bitgetSyncErr.style.display = 'block'; bitgetSyncErr.textContent = 'Bitget-Sync fehlgeschlagen: '+e.message; }
    } finally {
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1500);
    }
  });

  const ledgerSyncBtn = document.getElementById('ledgerSyncBtn');
  const ledgerSyncErr = document.getElementById('ledgerSyncErr');
  if (ledgerSyncBtn) ledgerSyncBtn.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = 'synchronisiere…';
    if (ledgerSyncErr){ ledgerSyncErr.style.display = 'none'; ledgerSyncErr.textContent = ''; }
    try {
      const result = await api('/ledger/sync-balances');
      await ladePortfolioListe();
      if (result.errors && result.errors.length){
        btn.textContent = 'teilweise ✗';
        if (ledgerSyncErr){ ledgerSyncErr.style.display = 'block'; ledgerSyncErr.textContent = 'Ledger-Sync teilweise fehlgeschlagen: '+result.errors.map(e=>e.wallet+': '+e.error).join('; '); }
      } else {
        btn.textContent = 'synchronisiert ✓';
      }
    } catch(e){
      btn.textContent = 'Fehler ✗';
      if (ledgerSyncErr){ ledgerSyncErr.style.display = 'block'; ledgerSyncErr.textContent = 'Ledger-Sync fehlgeschlagen: '+e.message; }
    } finally {
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1500);
    }
  });

  async function ladePortfolioListe(){
    try { portfolios = await api('/portfolios'); }
    catch(e){ if (elPfTabs) elPfTabs.innerHTML = '<div class="err">Portfolios nicht ladbar: '+esc(e.message)+'</div>'; return; }
    if (!portfolios.some(p => p.id === aktivesPortfolioId)) {
      aktivesPortfolioId = portfolios.length ? portfolios[0].id : null;
    }
    renderPfTabs();
    ladePortfolio();
  }

  function renderPfTabs(){
    if (!elPfTabs) return;
    elPfTabs.innerHTML = portfolios.map(p =>
      '<button type="button" class="tab'+(p.id===aktivesPortfolioId?' active':'')+'" data-id="'+p.id+'">'+esc(p.name)+'</button>'
    ).join('') + (portfolios.length > 1
      ? '<span class="icon-btn del" id="pfDelBtn" title="Aktives Portfolio löschen" style="margin-left:6px">🗑</span>' : '');
    elPfTabs.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
      aktivesPortfolioId = +btn.dataset.id;
      renderPfTabs();
      ladePortfolio();
    }));
    const delBtn = document.getElementById('pfDelBtn');
    if (delBtn) delBtn.addEventListener('click', async () => {
      if (delBtn.dataset.confirm !== '1'){
        delBtn.dataset.confirm = '1'; delBtn.textContent = '⚠️';
        setTimeout(() => { if (delBtn.dataset.confirm==='1'){ delete delBtn.dataset.confirm; delBtn.textContent='🗑'; } }, 4000);
        return;
      }
      try { await api('/portfolios/'+aktivesPortfolioId, { method:'DELETE' }); await ladePortfolioListe(); }
      catch(e){ alert('Konnte nicht gelöscht werden: '+e.message); }
    });
  }

  const pfNewPortfolioForm = document.getElementById('pfNewPortfolioForm');
  if (pfNewPortfolioForm) pfNewPortfolioForm.addEventListener('submit', async ev => {
    ev.preventDefault();
    const input = document.getElementById('pfNewPortfolioName');
    const name = input.value.trim();
    if (!name) return;
    try {
      const p = await api('/portfolios', { method:'POST', body: JSON.stringify({ name }) });
      input.value = '';
      aktivesPortfolioId = p.id;
      await ladePortfolioListe();
    } catch(e){ alert('Konnte nicht angelegt werden: '+e.message); }
  });

  function panel(h){
    return '<div class="todo-panel" data-id="'+h.id+'">' +
      '<div class="tp-line">' +
        '<input type="number" step="any" class="pf-amount" value="'+(h.amount??'')+'" placeholder="Menge">' +
        '<input type="number" step="any" class="pf-buy" value="'+(h.buyPrice??'')+'" placeholder="Kaufpreis Ø">' +
      '</div>' +
      '<div class="tp-line">' +
        '<input type="text" class="pf-wallet" value="'+esc(h.wallet||'')+'" placeholder="Wallet (optional)">' +
        '<input type="text" class="pf-chain" value="'+esc(h.chain||'')+'" placeholder="Chain (optional)">' +
      '</div>' +
      '<div class="tp-line">' +
        '<button type="button" class="pf-save">Speichern</button>' +
        '<button type="button" class="pf-cancel ghost">Abbrechen</button>' +
        '<span class="te-msg"></span>' +
      '</div>' +
    '</div>';
  }

  function zeile(h, preis, farbe){
    const last = preis && isFinite(preis.last) ? preis.last : null;
    const wert = last!=null ? h.amount*last : null;
    const kosten = h.buyPrice!=null ? h.amount*h.buyPrice : null;
    const pnl = (wert!=null && kosten!=null) ? wert-kosten : null;
    const pnlPct = (pnl!=null && kosten) ? pnl/kosten*100 : null;
    const beAbstandPct = (last!=null && h.buyPrice) ? (last-h.buyPrice)/h.buyPrice*100 : null;
    return '<div class="row" data-id="'+h.id+'">' +
      '<span class="pf-dot" style="background:'+farbe+'"></span>' +
      '<span class="t">'+coinIcon(h.ticker, h.asset)+' '+esc(h.asset)+' <span class="muted">'+fmtAmount(h.amount)+' '+esc(h.ticker)+'</span></span>' +
      (wert!=null ? '<span>'+fmt(wert).replace('+','')+'</span>' : '<span class="muted">kein Kurs</span>') +
      (pnlPct!=null ? '<span class="'+(pnl>=0?'pnl-pos':'pnl-neg')+'">'+(pnlPct>=0?'+':'')+pnlPct.toFixed(1)+'%</span>' : '') +
      '<span class="row-actions">' +
        '<span class="icon-btn pf-edit-toggle" role="button" title="Bearbeiten">✎</span>' +
        '<span class="icon-btn del pf-del" role="button" title="Löschen">🗑</span>' +
      '</span>' +
    '</div>' +
    (h.buyPrice != null
      ? '<div class="muted" style="padding:0 0 6px 0">' +
          'Kurs '+(last!=null?fmt(last).replace('+',''):'–') +
          ' · BE-Preis '+fmt(h.buyPrice).replace('+','') +
          ' · Anfangswert '+fmt(kosten).replace('+','') +
          (pnl!=null ? ' · <span class="'+(pnl>=0?'pnl-pos':'pnl-neg')+'">'+(pnl>=0?'+':'')+fmt(pnl).replace('+','')+'</span>' : '') +
          (beAbstandPct!=null ? ' <span class="'+(beAbstandPct>=0?'pnl-pos':'pnl-neg')+'">('+(beAbstandPct>=0?'+':'')+beAbstandPct.toFixed(1)+'% vom BE)</span>' : '') +
        '</div>'
      : (last!=null ? '<div class="muted" style="padding:0 0 6px 0">Kurs '+fmt(last).replace('+','')+'</div>' : '')) +
    panel(h);
  }

  async function ladePortfolio(){
    if (!aktivesPortfolioId) { elChart.innerHTML = ''; elList.innerHTML = ''; if (elPerfChart) elPerfChart.innerHTML = ''; return; }
    elChart.innerHTML = '<div class="empty">Lade…</div>';
    elList.innerHTML = '<div class="empty">Lade…</div>';
    ladePerformance();
    try { holdings = await api('/portfolio?portfolioId='+aktivesPortfolioId); }
    catch(e){
      elChart.innerHTML = '<div class="err">Portfolio nicht ladbar: '+esc(e.message)+'</div>';
      elList.innerHTML = '';
      return;
    }
    if (!holdings.length){
      elChart.innerHTML = '<div class="empty">Noch keine Coins eingetragen – unten hinzufügen.</div>';
      elList.innerHTML = '<div class="empty">Keine Holdings</div>';
      elStamp.textContent = '';
      if (elPfPreisStamp) elPfPreisStamp.textContent = '';
      return;
    }
    // EIN Sammel-Request fuer alle Coins statt einer Einzelabfrage pro Coin -
    // frueher fuehrte das bei vielen Klicks auf "Aktualisieren" zu CoinGecko-Rate-Limits.
    const preise = {};
    const tickerListe = [...new Set(holdings.map(h => (h.ticker || h.asset).toUpperCase()))];
    try {
      const antwort = await api('/coinprices?tickers=' + encodeURIComponent(tickerListe.join(',')));
      holdings.forEach(h => {
        const t = (h.ticker || h.asset).toUpperCase();
        if (antwort.prices && antwort.prices[t]) preise[h.id] = antwort.prices[t];
      });
    } catch (e) {
      console.warn('Sammel-Kursabfrage fehlgeschlagen:', e.message);
    }
    letzterPortfolioCheck = new Date(); zeigePortfolioPreisStamp();

    // Staub (Restbetraege < 1 $) rausfiltern, damit Dust nicht die Liste zumuellt.
    // Werden nicht geloescht, nur eingeklappt - ueber den Zaehler unten einblendbar.
    const wertVon = h => {
      const p = preise[h.id];
      if (p && isFinite(p.last)) return h.amount*p.last;
      if (h.buyPrice != null) return h.amount*h.buyPrice;
      return null;
    };
    const staub = holdings.filter(h => { const w = wertVon(h); return w != null && w < 1; });
    holdings = holdings.filter(h => { const w = wertVon(h); return w == null || w >= 1; });
    // Groesste zuerst; Holdings ohne Kursdaten ans Ende.
    holdings.sort((a,b) => {
      const wa = wertVon(a), wb = wertVon(b);
      if (wa == null && wb == null) return 0;
      if (wa == null) return 1;
      if (wb == null) return -1;
      return wb - wa;
    });

    let gesamt = 0, gesamtKosten = 0, allePreise = true;
    holdings.forEach(h => {
      const p = preise[h.id];
      if (p && isFinite(p.last)) gesamt += h.amount*p.last; else allePreise = false;
      if (h.buyPrice != null) gesamtKosten += h.amount*h.buyPrice;
    });

    let cursor = 0;
    const stops = [];
    const segmente = [];
    holdings.forEach((h, idx) => {
      const p = preise[h.id];
      const wert = (p && isFinite(p.last)) ? h.amount*p.last : (h.buyPrice!=null ? h.amount*h.buyPrice : 0);
      const anteil = gesamt>0 ? wert/gesamt*100 : (holdings.length ? 100/holdings.length : 0);
      const farbe = FARBEN[idx % FARBEN.length];
      stops.push(farbe+' '+cursor.toFixed(2)+'% '+(cursor+anteil).toFixed(2)+'%');
      segmente.push({ h, anteil, farbe, mitte: cursor + anteil/2 });
      cursor += anteil;
    });
    const gradient = stops.length ? 'conic-gradient('+stops.join(', ')+')' : '#e5e7eb';

    // Ring-Beschriftung: kleine Linien vom Ring nach außen zu Asset+Prozent, wie bei
    // klassischen Asset-Allocation-Grafiken. Sehr kleine Anteile (<2%) werden übersprungen,
    // sonst überlappt sich der Text bei vielen Coins.
    const cx = 150, cy = 150, rRing = 85, rLinie = 95, rText = 122;
    const beschriftungen = segmente.filter(s => s.anteil >= 2).map(s => {
      const winkel = (s.mitte / 100) * 2 * Math.PI;
      const sin = Math.sin(winkel), cos = Math.cos(winkel);
      const x1 = cx + rRing*sin, y1 = cy - rRing*cos;
      const x2 = cx + rLinie*sin, y2 = cy - rLinie*cos;
      const xt = cx + rText*sin, yt = cy - rText*cos;
      const anchor = xt > cx + 4 ? 'start' : xt < cx - 4 ? 'end' : 'middle';
      const dx = anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0;
      return '<line class="donut-label-line" x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'"/>' +
        '<text class="donut-label-text" x="'+(xt+dx).toFixed(1)+'" y="'+(yt-2).toFixed(1)+'" text-anchor="'+anchor+'">'+esc(s.h.asset)+'</text>' +
        '<text class="donut-label-pct" x="'+(xt+dx).toFixed(1)+'" y="'+(yt+10).toFixed(1)+'" text-anchor="'+anchor+'">'+s.anteil.toFixed(1)+'%</text>';
    }).join('');

    const pnlGesamt = gesamt - gesamtKosten;
    const pnlPctGesamt = gesamtKosten ? pnlGesamt/gesamtKosten*100 : null;

    elChart.innerHTML =
      '<div class="donut-wrap">' +
        '<div class="donut-labelbox">' +
          '<div class="donut-outer"><div class="donut" style="background:'+gradient+'"></div>' +
            '<div class="donut-hole"><div class="v">'+fmt(gesamt).replace('+','')+'</div><div class="l">Gesamtwert'+(allePreise?'':' (teilw.)')+'</div></div>' +
          '</div>' +
          '<svg class="donut-labels" viewBox="0 0 300 300">'+beschriftungen+'</svg>' +
        '</div>' +
        '<div class="pf-legend">' +
          holdings.map((h,idx) => {
            const p = preise[h.id];
            const wert = (p && isFinite(p.last)) ? h.amount*p.last : null;
            const anteil = (gesamt>0 && wert!=null) ? (wert/gesamt*100).toFixed(1)+'%' : '–';
            return '<div class="pf-legend-item"><span class="pf-dot" style="background:'+FARBEN[idx%FARBEN.length]+'"></span>' +
              '<span class="t">'+esc(h.asset)+'</span><span class="muted">'+anteil+'</span></div>';
          }).join('') +
          (pnlPctGesamt!=null ? '<div class="muted" style="margin-top:6px">Ø PnL: <span class="'+(pnlGesamt>=0?'pnl-pos':'pnl-neg')+'">'+(pnlPctGesamt>=0?'+':'')+pnlPctGesamt.toFixed(1)+'%</span></div>' : '') +
        '</div>' +
      '</div>';

    elStamp.textContent = holdings.length + ' Coin' + (holdings.length===1?'':'s') + (staub.length ? ' · '+staub.length+' Staub ausgeblendet' : '');

    let staubSichtbar = false;
    function renderListe(){
      elList.innerHTML = holdings.map((h,idx) => zeile(h, preise[h.id], FARBEN[idx%FARBEN.length])).join('') +
        (staubSichtbar ? staub.map((h,idx) => zeile(h, preise[h.id], FARBEN[(holdings.length+idx)%FARBEN.length])).join('') : '') +
        (staub.length ? '<div class="muted" style="padding:8px 0;cursor:pointer" id="pfStaubToggle" role="button">' +
          (staubSichtbar ? '▾ Staub-Positionen wieder ausblenden' : '▸ '+staub.length+' Staub-Position'+(staub.length===1?'':'en')+' anzeigen (< 1 $)') +
          '</div>' : '');
      const staubToggle = document.getElementById('pfStaubToggle');
      if (staubToggle) staubToggle.addEventListener('click', () => { staubSichtbar = !staubSichtbar; renderListe(); });
    }
    renderListe();
  }
  window.ladePortfolio = ladePortfolio;
  window.ladePortfolioListe = ladePortfolioListe;

  elForm.innerHTML =
    '<form class="ntform" id="pfNewForm">' +
      '<input type="text" id="pfAsset" placeholder="Asset (z.B. Solana)" required>' +
      '<input type="text" id="pfTicker" placeholder="Ticker (z.B. SOL)">' +
      '<input type="number" step="any" id="pfAmount" placeholder="Menge" required>' +
      '<input type="number" step="any" id="pfBuyPrice" placeholder="Kaufpreis Ø">' +
      '<input type="text" id="pfWallet" placeholder="Wallet (optional)">' +
      '<input type="text" id="pfChain" placeholder="Chain (optional)">' +
      '<button type="submit" class="btn">Hinzufügen</button>' +
    '</form><div class="err" id="pfErr" style="display:none"></div>';

  document.getElementById('pfNewForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const errEl = document.getElementById('pfErr');
    errEl.style.display = 'none';
    const asset = document.getElementById('pfAsset').value.trim();
    const ticker = document.getElementById('pfTicker').value.trim();
    try {
      await api('/portfolio', { method:'POST', body: JSON.stringify({
        portfolioId: aktivesPortfolioId,
        asset, ticker: ticker || asset,
        amount: parseFloat(document.getElementById('pfAmount').value),
        buyPrice: parseFloat(document.getElementById('pfBuyPrice').value) || null,
        wallet: document.getElementById('pfWallet').value.trim() || null,
        chain: document.getElementById('pfChain').value.trim() || null
      })});
      document.getElementById('pfNewForm').reset();
      ladePortfolio();
    } catch(e){ errEl.textContent = e.message; errEl.style.display = 'block'; }
  });

  document.addEventListener('click', async ev => {
    if (!ev.target.closest('#pfList')) return;

    const editTgl = ev.target.closest('.pf-edit-toggle');
    if (editTgl){
      const row = editTgl.closest('.row');
      const p = row && row.nextElementSibling;
      if (p && p.classList.contains('todo-panel')) p.classList.toggle('on');
      return;
    }

    const del = ev.target.closest('.pf-del');
    if (del){
      const id = +del.closest('.row').dataset.id;
      if (del.dataset.confirm !== '1'){
        del.dataset.confirm = '1'; del.textContent = '⚠️';
        setTimeout(() => { if (del.dataset.confirm==='1'){ delete del.dataset.confirm; del.textContent='🗑'; } }, 4000);
        return;
      }
      delete del.dataset.confirm;
      try {
        await api('/portfolio/'+id, { method:'DELETE' }); await ladePortfolio();
        zeigeUndoToast('Position gelöscht', async () => { await api('/portfolio/'+id+'/restore', { method:'POST' }); await ladePortfolio(); });
      }
      catch(e){ alert('Konnte nicht gelöscht werden: '+e.message); }
      return;
    }

    const cancel = ev.target.closest('.pf-cancel');
    if (cancel){ cancel.closest('.todo-panel').classList.remove('on'); return; }

    const save = ev.target.closest('.pf-save');
    if (save){
      const p = save.closest('.todo-panel');
      const id = p.dataset.id;
      const amount = parseFloat(p.querySelector('.pf-amount').value);
      const buyPrice = parseFloat(p.querySelector('.pf-buy').value);
      const wallet = p.querySelector('.pf-wallet').value.trim();
      const chain = p.querySelector('.pf-chain').value.trim();
      const msg = p.querySelector('.te-msg');
      if (!isFinite(amount)){ msg.textContent = 'Menge fehlt'; msg.className = 'te-msg bad'; return; }
      save.disabled = true; save.textContent = 'speichert…';
      try {
        await api('/portfolio/'+id, { method:'PATCH', body: JSON.stringify({
          amount, buyPrice: isFinite(buyPrice)?buyPrice:null, wallet: wallet||null, chain: chain||null
        })});
        await ladePortfolio();
      } catch(e){ msg.textContent = 'Fehler: '+e.message; msg.className = 'te-msg bad'; save.disabled=false; save.textContent='Speichern'; }
      return;
    }
  });
})();

/* ---------- Ausgaben: monatliche Einnahmen/Ausgaben/Sparen-Uebersicht als Kreisdiagramm,
   im Stil der "Zeig mir deine Ausgaben"-YouTube-Videos. Jaehrliche Posten (z.B. Kfz-Steuer)
   werden fuers Diagramm und die Summen auf den Monat umgerechnet, bleiben in der Liste
   aber mit ihrem echten Jahresbetrag + Frequenz sichtbar. ---------- */
(function(){
  const FARBEN = ['#4f46e5','#059669','#d97706','#dc2626','#0891b2','#7c3aed','#db2777','#65a30d','#0284c7','#ea580c'];
  const elChart = document.getElementById('ausChart');
  const elListe = document.getElementById('ausListe');
  const elStats = document.getElementById('ausStats');
  const elForm = document.getElementById('ausForm');
  if (!elChart || !elListe || !elStats || !elForm) return;

  const TYP_LABEL = { einkommen: 'Einkommen', ausgabe: 'Ausgabe', sparen: 'Sparen' };
  const monatsBetrag = e => e.frequency === 'yearly' ? e.amount / 12 : e.amount;
  // Euro-Betraege immer mit 2 Nachkommastellen (fmtAmount oben ist fuer Krypto-Mengen mit
  // variabler Genauigkeit gedacht und wuerde z.B. "23,2" statt "23,20" anzeigen).
  const euro = n => Number(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  async function laden(){
    let posten;
    try { posten = await api('/expenses'); }
    catch(e){ elChart.innerHTML = elListe.innerHTML = '<div class="empty">Fehler: '+esc(e.message)+'</div>'; return; }
    zeichne(posten);
  }

  function zeichne(posten){
    const einkommen = posten.filter(e => e.typ === 'einkommen');
    const ausgaben = posten.filter(e => e.typ === 'ausgabe');
    const sparen = posten.filter(e => e.typ === 'sparen');

    const sum = liste => liste.reduce((s,e) => s + monatsBetrag(e), 0);
    const einkommenGesamt = sum(einkommen);
    const ausgabenGesamt = sum(ausgaben);
    const sparenGesamt = sum(sparen);
    const rest = einkommenGesamt - ausgabenGesamt - sparenGesamt;

    elStats.innerHTML =
      '<div class="stat"><div class="v" style="color:var(--green)">'+euro(einkommenGesamt)+' €</div><div class="l">Einkommen / Monat</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--red)">'+euro(ausgabenGesamt)+' €</div><div class="l">Ausgaben / Monat</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--accent)">'+euro(sparenGesamt)+' €</div><div class="l">Sparen / Monat</div></div>' +
      '<div class="stat"><div class="v" style="color:'+(rest>=0?'var(--green)':'var(--red)')+'">'+euro(rest)+' €</div><div class="l">Rest / frei verfügbar</div></div>';

    // Kreisdiagramm zeigt Ausgaben + Sparen als Anteile vom Einkommen (nicht das
    // Einkommen selbst als Segment) - plus "Rest", falls am Monatsende noch was übrig
    // bleibt, damit die Segmente zusammen wieder das volle Einkommen ergeben.
    const segmentePosten = ausgaben.concat(sparen).slice().sort((a,b) => monatsBetrag(b) - monatsBetrag(a));
    if (rest > 0.5) segmentePosten.push({ label: 'Rest / frei verfügbar', amount: rest, frequency: 'monthly', typ: 'rest', _istRest: true });

    const basis = einkommenGesamt > 0 ? einkommenGesamt : segmentePosten.reduce((s,e) => s + monatsBetrag(e), 0);
    let cursor = 0;
    const stops = [];
    const segmente = segmentePosten.map((e, idx) => {
      const betrag = monatsBetrag(e);
      const anteil = basis > 0 ? betrag/basis*100 : 0;
      const farbe = e._istRest ? 'var(--line)' : FARBEN[idx % FARBEN.length];
      stops.push(farbe+' '+cursor.toFixed(2)+'% '+(cursor+anteil).toFixed(2)+'%');
      const seg = { e, anteil, farbe, mitte: cursor + anteil/2 };
      cursor += anteil;
      return seg;
    });
    const gradient = stops.length ? 'conic-gradient('+stops.join(', ')+')' : '#e5e7eb';

    const cx = 150, cy = 150, rRing = 85, rLinie = 95, rText = 122;
    // Nur die groessten Segmente kriegen eine Inline-Beschriftung im Kreis - kleine,
    // angular eng benachbarte Segmente (Amazon, Kfz-Versicherung, ...) wuerden sich sonst
    // immer ueberlappen, egal wie stark man sie versetzt (Colins Feedback: "die
    // Beschriftung ist übereinander"). Sie bleiben trotzdem sichtbar, nur eben ueber die
    // Legende rechts (Farbe + Name + %), nicht im Kreis selbst. "Rest / frei verfügbar"
    // wird fuers Kreislabel auf "Rest" verkuerzt, damit der Text nicht aus der 300px
    // breiten Box herausragt (die Legende zeigt weiterhin den vollen Namen).
    const sichtbareLabels = segmente.filter(s => s.anteil >= 8);
    const labelText = s => s.e._istRest ? 'Rest' : s.e.label;
    const beschriftungen = sichtbareLabels.map((s, i) => {
      const winkel = (s.mitte / 100) * 2 * Math.PI;
      const sin = Math.sin(winkel), cos = Math.cos(winkel);
      const x1 = cx + rRing*sin, y1 = cy - rRing*cos;
      const x2 = cx + rLinie*sin, y2 = cy - rLinie*cos;
      const xt = cx + rText*sin, yt = cy - rText*cos;
      const anchor = xt > cx + 4 ? 'start' : xt < cx - 4 ? 'end' : 'middle';
      const dx = anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0;
      return '<line class="donut-label-line" x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'"/>' +
        '<text class="donut-label-text" x="'+(xt+dx).toFixed(1)+'" y="'+(yt-2).toFixed(1)+'" text-anchor="'+anchor+'">'+esc(labelText(s))+'</text>' +
        '<text class="donut-label-pct" x="'+(xt+dx).toFixed(1)+'" y="'+(yt+10).toFixed(1)+'" text-anchor="'+anchor+'">'+s.anteil.toFixed(1)+'%</text>';
    }).join('');

    elChart.innerHTML =
      '<div class="donut-wrap">' +
        '<div class="donut-labelbox">' +
          '<div class="donut-outer"><div class="donut" style="background:'+gradient+'"></div>' +
            '<div class="donut-hole"><div class="v">'+euro(einkommenGesamt)+' €</div><div class="l">Einkommen / Monat</div></div>' +
          '</div>' +
          '<svg class="donut-labels" viewBox="0 0 300 300">'+beschriftungen+'</svg>' +
        '</div>' +
        '<div class="pf-legend">' +
          segmente.map(s => '<div class="pf-legend-item"><span class="pf-dot" style="background:'+s.farbe+'"></span>' +
            '<span class="t">'+esc(s.e.label)+'</span><span class="muted">'+euro(monatsBetrag(s.e))+' € · '+s.anteil.toFixed(1)+'%</span></div>'
          ).join('') +
        '</div>' +
      '</div>';

    // Liste aller Posten (inkl. Einkommen), gruppiert nach Typ, mit Loeschen-Button.
    // Monats- und Jahresbetrag stehen als zwei feste Spalten (statt Fliesstext mit "·"),
    // damit die Zahlen untereinander ausgerichtet sind; "m."/"j." statt "€/Mon."/"€/Jahr"
    // ist kuerzer (Colins Wunsch). zebraZaehler laeuft ueber die gesamte Liste (nicht pro
    // Gruppe), damit jede zweite ECHTE Zeile (nicht die Zwischenueberschriften) abwechselnd
    // eingefaerbt wird - ueber CSS-nth-child ginge das nicht, weil die "Abos"-Zwischenzeilen
    // dazwischen die Zaehlung stoeren wuerden.
    let zebraZaehler = 0;
    function zeileHtml(e, eingezogen){
      const monatswert = e.frequency === 'yearly' ? monatsBetrag(e) : e.amount;
      const jahreswert = e.frequency === 'yearly' ? e.amount : e.amount*12;
      const zebra = (zebraZaehler++ % 2 === 1) ? ' aus-zebra' : '';
      return '<div class="pf-legend-item'+(eingezogen?' aus-eingezogen':'')+zebra+'" data-id="'+e.id+'">' +
        '<span class="t">'+esc(e.label)+'</span>' +
        '<span class="aus-werte"><span class="aus-val">'+euro(monatswert)+' € m.</span><span class="aus-val">'+euro(jahreswert)+' € j.</span></span>' +
        '<button type="button" class="icon-btn aus-del" data-id="'+e.id+'" title="Löschen">🗑</button>' +
      '</div>';
    }
    // Innerhalb von Ausgaben/Sparen werden Posten mit derselben "gruppe" (z.B. "Abos")
    // NICHT zu einer Summe zusammengefasst, sondern nur unter einer eigenen, leicht
    // eingezogenen Zwischenueberschrift gruppiert - jeder Posten bleibt einzeln sichtbar.
    function listeMitGruppenHtml(liste){
      const ohneGruppe = liste.filter(e => !e.gruppe);
      const gruppen = new Map();
      liste.filter(e => e.gruppe).forEach(e => {
        if (!gruppen.has(e.gruppe)) gruppen.set(e.gruppe, []);
        gruppen.get(e.gruppe).push(e);
      });
      let html = ohneGruppe.map(e => zeileHtml(e, false)).join('');
      gruppen.forEach((posten, gruppe) => {
        html += '<div class="muted" style="margin:6px 0 2px 14px;font-size:11.5px">'+esc(gruppe)+'</div>' +
          posten.map(e => zeileHtml(e, true)).join('');
      });
      return html;
    }
    elListe.innerHTML =
      '<div class="muted" style="margin-bottom:4px">Einkommen</div>' + listeMitGruppenHtml(einkommen) +
      '<div class="muted" style="margin:10px 0 4px">Ausgaben</div>' + (listeMitGruppenHtml(ausgaben) || '<div class="empty">Noch keine Ausgaben erfasst.</div>') +
      '<div class="muted" style="margin:10px 0 4px">Sparen</div>' + (listeMitGruppenHtml(sparen) || '<div class="empty">–</div>');

    elListe.querySelectorAll('.aus-del').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Posten wirklich löschen?')) return;
      await api('/expenses/'+btn.dataset.id, { method: 'DELETE' });
      await laden();
    }));
  }

  elForm.addEventListener('submit', async ev => {
    ev.preventDefault();
    const label = document.getElementById('ausNewLabel').value.trim();
    const amount = parseFloat(document.getElementById('ausNewAmount').value.replace(',', '.'));
    const frequency = document.getElementById('ausNewFrequency').value;
    const typ = document.getElementById('ausNewTyp').value;
    const gruppe = document.getElementById('ausNewGruppe').value.trim() || null;
    const msg = document.getElementById('ausMsg');
    if (!label || !isFinite(amount)) { msg.textContent = 'Bitte Bezeichnung und einen gültigen Betrag angeben.'; return; }
    msg.textContent = '';
    try {
      await api('/expenses', { method: 'POST', body: JSON.stringify({ label, amount, frequency, typ, gruppe }) });
      elForm.reset();
      await laden();
    } catch(e){ msg.textContent = 'Fehler: ' + e.message; }
  });

  laden();
  document.querySelector('button[data-page="ausgaben"]').addEventListener('click', laden);
})();

/* Auffrischen nur, wenn der Tab wirklich sichtbar ist und die Trading-Seite offen ist.
   Sonst würde die Datenbank bei einem dauerhaft offenen Tab nie schlafen gehen und
   unnötig Rechenstunden der Gratis-Stufe verbrauchen. */
const AKTUALISIERUNG_MS = 60000;
let letzteAktualisierung = 0;

function tradingSichtbar(){
  const p = document.getElementById('page-trading');
  return document.visibilityState === 'visible' && p && p.classList.contains('active');
}

async function vielleichtAuffrischen(erzwingen){
  if (!erzwingen && !tradingSichtbar()) return;
  if (!erzwingen && Date.now() - letzteAktualisierung < AKTUALISIERUNG_MS - 1000) return;
  letzteAktualisierung = Date.now();
  await renderLivePos();
}

/* Beim Wechsel auf eine Seite deren Daten neu holen. Vorher wurden Historie,
   To-Dos und Marktlage nur ein einziges Mal beim Laden geholt – wer die Seite
   offen liegen liess, sah dort ewig den alten Stand. */
function seiteAuffrischen(id){
  if (id === 'trading'){ vielleichtAuffrischen(); ladeHistorie(); }
  else if (id === 'todos'){ if (window.ladeTodos) window.ladeTodos(); if (window.ladeKalenderMonat) window.ladeKalenderMonat(); }
  else if (id === 'disziplin'){ if (window.ladeReading) window.ladeReading(); }
  else if (id === 'news'){ ladeMacro(); ladeKonjunkturzyklus(); ladeNews(); }
  else if (id === 'uebersicht'){ ladeMacro(); ladeHistorie(); ladeKalender(); ladeOvTrades(); if (window.ladeTodos) window.ladeTodos(); }
  else if (id === 'portfolio'){ if (window.ladePortfolioListe) window.ladePortfolioListe(); }
  else if (id === 'watchlist' || id === 'watchlist-ema50' || id === 'watchlist-mtf'){ if (window.wlLadeFunktionen && window.wlLadeFunktionen[id]) window.wlLadeFunktionen[id](); }
}

// Screenshot per Strg+V/Cmd+V einfuegen, statt zwingend ueber den Datei-Dialog gehen zu
// muessen: solange im Trading-Log ein Trade aufgeklappt ist, geht ein eingefuegtes Bild
// direkt an dessen Screenshot-Bereich - ganz ohne vorherigen Klick auf die "+"-Kachel noetig.
document.addEventListener('paste', ev => {
  const items = (ev.clipboardData && ev.clipboardData.items) || [];
  const bildItem = [...items].find(it => it.type && it.type.startsWith('image/'));
  if (!bildItem) return;
  const datei = bildItem.getAsFile();
  if (!datei) return;
  if (tlOffenId != null) {
    const el = document.getElementById('tl-shots-'+tlOffenId);
    if (el) { ev.preventDefault(); tlLadeScreenshotHoch(tlOffenId, datei, el); return; }
  }
  // Bottom Events: zuerst versuchen, ueber die gerade fokussierte Upload-Kachel
  // herauszufinden, zu welchem Signal eingefuegt werden soll - wichtig seit der
  // Trade-Gesamtansicht, wo pro Signal ein EIGENER Screenshot-Bereich mit der id
  // "wl-trade-gesamt-shots-<id>" existiert statt nur dem alten "wl-shots-<id>" (sonst
  // landete Strg+V dort einfach nirgends, weil dieses Element fuer gruppierte Signale
  // gar nicht mehr existiert). Fallback: die zuletzt aufgeklappte Zeile (wlOffenId).
  const fokusWrap = document.activeElement && document.activeElement.closest('.tl-shots-wrap[id^="wl-"]');
  let zielId = null, zielEl = null;
  if (fokusWrap) {
    const treffer = fokusWrap.id.match(/^wl-(?:trade-gesamt-)?shots-(.+)$/);
    if (treffer) { zielId = treffer[1]; zielEl = fokusWrap; }
  }
  // Die Upload-Kachel kann (Trade-Gesamtansicht: Ordner-Symbol in eigener Fuss-Zeile
  // unten rechts statt im Bilder-Raster) ausserhalb von .tl-shots-wrap liegen - dann
  // ueber ihre eigene data-signal-id statt ueber die Eltern-Kette finden.
  if (!zielEl) {
    const fokusUpload = document.activeElement && document.activeElement.closest('.tl-shot-upload[data-signal-id]');
    if (fokusUpload) {
      zielId = fokusUpload.dataset.signalId;
      zielEl = document.getElementById('wl-trade-gesamt-shots-'+zielId) || document.getElementById('wl-shots-'+zielId);
    }
  }
  if (!zielEl && wlOffenId != null) {
    zielId = wlOffenId;
    zielEl = document.getElementById('wl-shots-'+wlOffenId) || document.getElementById('wl-trade-gesamt-shots-'+wlOffenId);
  }
  if (zielEl) { ev.preventDefault(); wlLadeScreenshotHoch(zielId, datei, zielEl); }
});

document.addEventListener('visibilitychange', () => { if (tradingSichtbar()) vielleichtAuffrischen(); });
document.querySelectorAll('nav.side button[data-page]').forEach(b =>
  b.addEventListener('click', () => seiteAuffrischen(b.dataset.page)));


/* ---------- Ausgaben: Kontoumsaetze (Revolut-CSV) - Monats-/Jahresuebersicht, Kategorien,
   Kategorie x Monat, Top-Haendler, Umsatzliste mit aenderbarer Kategorie. Daten liegen in
   bank_transactions (Import ueber den Button oben oder per SQL), Kategorien kommen vom Server
   (lib/bankKategorien.js + eigene Haendler-Regeln). ---------- */
(function(){
  const wrap = document.getElementById('ausKontoWrap');
  const fixWrap = document.getElementById('ausFixWrap');
  const switchEl = document.getElementById('ausViewSwitch');
  if (!wrap || !fixWrap || !switchEl) return;

  const eur0 = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' €';
  const eur2 = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const MONATE = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
  const monatLabel = k => MONATE[+k.slice(5,7) - 1] + ' ' + k.slice(2,4);
  let daten = null;                // { kategorien, umsaetze }
  let zeitraum = 'l12';            // 'l12' | 'gesamt' | 'YYYY-MM'
  let katFilter = '';              // Kategorie-Filter fuer die Umsatzliste
  let suche = '';
  let fuerAlle = true;
  let geladen = false;

  const kind = u => u.kind;
  function monateListe(){ return [...new Set(daten.umsaetze.map(u => u.datum.slice(0,7)))].sort(); }
  function imZeitraum(u, monate){
    if (zeitraum === 'gesamt') return true;
    if (zeitraum === 'l12') return monate.slice(-12).includes(u.datum.slice(0,7));
    return u.datum.slice(0,7) === zeitraum;
  }
  function summen(liste){
    const s = { einnahmen:0, ausgaben:0, sparen:0, krypto:0, unklar:0, unklarAnzahl:0 };
    liste.forEach(u => {
      if (kind(u) === 'einnahme') s.einnahmen += u.betrag;
      else if (kind(u) === 'ausgabe') s.ausgaben += -u.betrag;
      else if (u.kategorie === 'Sparen (Tagesgeld)') s.sparen += -u.betrag;
      else if (u.kategorie === 'Krypto-Einzahlung') s.krypto += -u.betrag;
      else if (kind(u) === 'unklar') { s.unklar += u.betrag; s.unklarAnzahl++; }
    });
    return s;
  }
  const haendlerName = b => String(b).replace(/^(To|An|Von|Zahlung von)\s+/i, '').trim();

  function render(){
    if (!daten) { wrap.innerHTML = '<div class="empty">Lade…</div>'; return; }
    if (!daten.umsaetze.length) {
      wrap.innerHTML = kopfHtml([]) + '<div class="empty">Noch keine Kontoumsätze – oben „Kontoauszug importieren“ (Revolut-CSV) wählen.</div>';
      verdrahten(); return;
    }
    const monate = monateListe();
    const liste = daten.umsaetze.filter(u => imZeitraum(u, monate));
    const monateImZeitraum = zeitraum === 'gesamt' ? monate : zeitraum === 'l12' ? monate.slice(-12) : [zeitraum];
    const s = summen(liste);
    const nM = Math.max(monateImZeitraum.length, 1);
    const saldo = s.einnahmen - s.ausgaben;

    // Kategorien (nur Ausgaben)
    const kat = new Map();
    liste.filter(u => kind(u) === 'ausgabe').forEach(u => kat.set(u.kategorie, (kat.get(u.kategorie) || 0) + -u.betrag));
    const katSort = [...kat.entries()].sort((a,b) => b[1] - a[1]);
    const maxKat = katSort.length ? katSort[0][1] : 1;

    // Monatsuebersicht (alle Monate, neueste zuerst)
    const proMonat = monate.map(m => ({ m, ...summen(daten.umsaetze.filter(u => u.datum.slice(0,7) === m)) }));
    const maxAusg = Math.max(...proMonat.map(x => x.ausgaben), 1);
    const monatsZeilen = proMonat.slice().reverse().map(x => {
      const aktiv = zeitraum === x.m ? ' class="aw-aktiv"' : '';
      const sal = x.einnahmen - x.ausgaben;
      return '<tr data-monat="'+x.m+'"'+aktiv+' title="Klick: nur diesen Monat anzeigen"><td>'+monatLabel(x.m)+'</td>' +
        '<td class="pnl-pos">'+eur0(x.einnahmen)+'</td><td class="pnl-neg">'+eur0(-x.ausgaben)+'</td>' +
        '<td class="'+(sal>=0?'pnl-pos':'pnl-neg')+'"><b>'+eur0(sal)+'</b></td>' +
        '<td class="muted">'+eur0(x.sparen)+'</td><td class="muted">'+eur0(x.krypto)+'</td>' +
        '<td class="aus-bar-cell"><span class="aus-bar"><i style="width:'+Math.round(x.ausgaben/maxAusg*100)+'%"></i></span></td></tr>';
    }).join('');

    // Heatmap Kategorie x Monat (max. 12 Monate des Zeitraums)
    const hmMonate = monateImZeitraum.slice(-12);
    const hm = new Map(); let hmMax = 1;
    liste.filter(u => kind(u) === 'ausgabe' && hmMonate.includes(u.datum.slice(0,7))).forEach(u => {
      const key = u.kategorie + '|' + u.datum.slice(0,7);
      hm.set(key, (hm.get(key) || 0) + -u.betrag);
    });
    hm.forEach(v => { if (v > hmMax) hmMax = v; });
    const hmZeilen = katSort.map(([k, tot]) => '<tr><td class="aus-hm-kat">'+esc(k)+'</td>' +
      hmMonate.map(m => { const v = hm.get(k+'|'+m) || 0; const a = v ? (0.12 + 0.7 * v / hmMax).toFixed(2) : 0;
        return '<td style="'+(v?'background:rgba(220,38,38,'+a+')':'')+'" class="'+(v?'':'muted')+'">'+(v?Math.round(v):'')+'</td>'; }).join('') +
      '<td><b>'+eur0(tot)+'</b></td></tr>').join('');

    // Top-Haendler
    const hd = new Map();
    liste.filter(u => kind(u) === 'ausgabe').forEach(u => { const n = haendlerName(u.beschreibung); const e = hd.get(n) || { sum:0, n:0, kat:u.kategorie }; e.sum += -u.betrag; e.n++; hd.set(n, e); });
    const topH = [...hd.entries()].sort((a,b) => b[1].sum - a[1].sum).slice(0, 12);

    // Umsatzliste
    const q = suche.trim().toLowerCase();
    const zeilen = liste.filter(u => (!katFilter || u.kategorie === katFilter) && (!q || u.beschreibung.toLowerCase().includes(q)));
    const katOptionen = Object.keys(daten.kategorien);
    const listeHtml = zeilen.slice(0, 300).map(u => '<tr><td class="muted">'+u.datum.split('-').reverse().join('.')+'</td><td>'+esc(u.beschreibung)+'</td>' +
      '<td><select class="aus-kat-sel" data-id="'+u.id+'">'+katOptionen.map(k => '<option value="'+esc(k)+'"'+(k===u.kategorie?' selected':'')+'>'+esc(k)+'</option>').join('')+'</select></td>' +
      '<td class="'+(u.betrag>=0?'pnl-pos':'pnl-neg')+'" style="text-align:right">'+eur2(u.betrag)+'</td></tr>').join('');

    wrap.innerHTML = kopfHtml(monate) +
      (s.unklarAnzahl ? '<div class="aus-warn">⚠ '+s.unklarAnzahl+' Umsätze ('+eur0(s.unklar)+') sind noch keiner Kategorie zugeordnet („Unklar“) und zählen in keiner Summe. Unten in der Liste auf „Unklar“ filtern und zuordnen.</div>' : '') +
      '<div class="stats" style="margin-bottom:14px">' +
        '<div class="stat"><div class="v pnl-pos">'+eur0(s.einnahmen)+'</div><div class="l">Einnahmen</div></div>' +
        '<div class="stat"><div class="v pnl-neg">'+eur0(s.ausgaben)+'</div><div class="l">Ausgaben</div></div>' +
        '<div class="stat"><div class="v '+(saldo>=0?'pnl-pos':'pnl-neg')+'">'+eur0(saldo)+'</div><div class="l">Übrig (Einnahmen − Ausgaben)</div></div>' +
        '<div class="stat"><div class="v">'+eur0(s.ausgaben / nM)+'</div><div class="l">Ø Ausgaben / Monat</div></div>' +
        '<div class="stat"><div class="v">'+eur0(s.sparen)+'</div><div class="l">ins Tagesgeld gespart (netto)</div></div>' +
        '<div class="stat"><div class="v">'+eur0(s.krypto)+'</div><div class="l">Krypto-Einzahlungen</div></div>' +
        '<div class="stat"><div class="v">'+(s.einnahmen>0?Math.round((s.sparen)/s.einnahmen*100)+'%':'–')+'</div><div class="l">Sparquote (Tagesgeld ÷ Einnahmen)</div></div>' +
      '</div>' +
      '<div class="aus-grid">' +
        '<div class="card"><h2>📅 Monatsübersicht</h2><div class="aw-scroll"><table class="aus-table"><thead><tr><th>Monat</th><th>Einnahmen</th><th>Ausgaben</th><th>Übrig</th><th>Gespart</th><th>Krypto</th><th></th></tr></thead><tbody>'+monatsZeilen+'</tbody></table></div></div>' +
        '<div class="card"><h2>🧾 Ausgaben nach Kategorie <span class="sub">'+zeitraumLabel(monateImZeitraum)+'</span></h2>' +
          (katSort.length ? katSort.map(([k, v]) => '<div class="aus-kat-zeile" data-kat="'+esc(k)+'" title="Klick: Umsätze dieser Kategorie anzeigen"><span class="aus-kat-name">'+esc(k)+'</span>' +
            '<span class="aus-bar aus-bar-gross"><i style="width:'+Math.round(v/maxKat*100)+'%"></i></span>' +
            '<span class="aus-kat-wert">'+eur0(v)+'</span><span class="muted aus-kat-pct">'+Math.round(v/s.ausgaben*100)+'% · Ø '+eur0(v/nM)+'/M</span></div>').join('') : '<div class="empty">Keine Ausgaben im Zeitraum</div>') +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:14px"><h2>🔥 Kategorie × Monat <span class="sub">Ausgaben in € – je dunkler, desto mehr</span></h2><div class="aw-scroll"><table class="aus-table aus-hm"><thead><tr><th></th>'+hmMonate.map(m => '<th>'+monatLabel(m)+'</th>').join('')+'<th>Summe</th></tr></thead><tbody>'+hmZeilen+'</tbody></table></div></div>' +
      '<div class="card" style="margin-top:14px"><h2>🏪 Top-Händler <span class="sub">'+zeitraumLabel(monateImZeitraum)+'</span></h2><table class="aus-table"><thead><tr><th>Händler</th><th>Kategorie</th><th>Käufe</th><th>Summe</th></tr></thead><tbody>' +
        topH.map(([n, e]) => '<tr><td>'+esc(n)+'</td><td class="muted">'+esc(e.kat)+'</td><td class="muted">'+e.n+'×</td><td><b>'+eur0(e.sum)+'</b></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="card" style="margin-top:14px"><h2>📋 Alle Umsätze <span class="sub">'+zeilen.length+' im Zeitraum'+(katFilter?' · Kategorie: '+esc(katFilter):'')+'</span></h2>' +
        '<div class="aus-filterzeile"><select id="ausKatFilter"><option value="">alle Kategorien</option>'+katOptionen.map(k => '<option value="'+esc(k)+'"'+(k===katFilter?' selected':'')+'>'+esc(k)+'</option>').join('')+'</select>' +
        '<input type="text" id="ausSuche" placeholder="Suche (Händler…)" value="'+esc(suche)+'" autocomplete="off">' +
        '<label class="wl-check" title="Kategorie-Änderung gilt für alle Umsätze desselben Händlers, auch bei künftigen Importen"><input type="checkbox" id="ausFuerAlle"'+(fuerAlle?' checked':'')+'> Änderung für alle gleichen Händler übernehmen</label></div>' +
        '<div class="aw-scroll" style="max-height:520px;overflow:auto"><table class="aus-table"><thead><tr><th>Datum</th><th>Beschreibung</th><th>Kategorie</th><th style="text-align:right">Betrag</th></tr></thead><tbody>'+listeHtml+'</tbody></table></div>' +
        (zeilen.length > 300 ? '<div class="muted" style="margin-top:6px">Es werden die ersten 300 gezeigt – Zeitraum oder Kategorie eingrenzen.</div>' : '') + '</div>' +
      '<div class="muted" style="margin:10px 0 24px">Umbuchungen zwischen deinen eigenen Konten und der Tagesgeld-Transfer zählen weder als Einnahme noch als Ausgabe. Kategorien sind Vorschläge anhand des Händlernamens – falsche einfach in der Liste ändern.</div>';
    verdrahten();
  }
  function zeitraumLabel(ms){ return ms.length ? (ms.length === 1 ? monatLabel(ms[0]) : monatLabel(ms[0]) + ' – ' + monatLabel(ms[ms.length-1]) + ' ('+ms.length+' Monate)') : ''; }
  function kopfHtml(monate){
    const opts = '<option value="l12"'+(zeitraum==='l12'?' selected':'')+'>Letzte 12 Monate</option><option value="gesamt"'+(zeitraum==='gesamt'?' selected':'')+'>Gesamter Zeitraum</option>' +
      monate.slice().reverse().map(m => '<option value="'+m+'"'+(zeitraum===m?' selected':'')+'>'+monatLabel(m)+'</option>').join('');
    return '<div class="aus-kopf"><label>Zeitraum <select id="ausZeitraum">'+opts+'</select></label>' +
      '<span class="aus-import"><button type="button" class="btn ghost" id="ausImportBtn">⬆ Kontoauszug importieren (Revolut CSV/Excel-Export)</button><input type="file" id="ausImportFile" accept=".csv,text/csv" hidden><span class="muted" id="ausImportMsg"></span></span></div>';
  }
  function verdrahten(){
    const z = document.getElementById('ausZeitraum');
    if (z) z.addEventListener('change', () => { zeitraum = z.value; render(); });
    wrap.querySelectorAll('tr[data-monat]').forEach(tr => tr.addEventListener('click', () => { zeitraum = tr.dataset.monat; render(); }));
    wrap.querySelectorAll('.aus-kat-zeile').forEach(d => d.addEventListener('click', () => { katFilter = d.dataset.kat; render(); document.getElementById('ausKatFilter')?.scrollIntoView({ behavior:'smooth', block:'center' }); }));
    const kf = document.getElementById('ausKatFilter');
    if (kf) kf.addEventListener('change', () => { katFilter = kf.value; render(); });
    const su = document.getElementById('ausSuche');
    if (su) su.addEventListener('input', () => { suche = su.value; const pos = su.selectionStart; render(); const n = document.getElementById('ausSuche'); n.focus(); n.setSelectionRange(pos, pos); });
    const fa = document.getElementById('ausFuerAlle');
    if (fa) fa.addEventListener('change', () => { fuerAlle = fa.checked; });
    wrap.querySelectorAll('.aus-kat-sel').forEach(sel => sel.addEventListener('change', async () => {
      try { await api('/bank/'+sel.dataset.id, { method:'PATCH', body: JSON.stringify({ kategorie: sel.value, fuerAlle }) }); await laden(true); }
      catch(e){ alert('Konnte nicht gespeichert werden: '+e.message); }
    }));
    const ib = document.getElementById('ausImportBtn'), ifile = document.getElementById('ausImportFile'), msg = document.getElementById('ausImportMsg');
    if (ib && ifile) {
      ib.addEventListener('click', () => ifile.click());
      ifile.addEventListener('change', async () => {
        const f = ifile.files[0]; if (!f) return;
        msg.textContent = 'importiere…';
        try {
          const text = await f.text();
          const r = await api('/bank/import', { method:'POST', body: JSON.stringify({ csv: text }) });
          await laden(true);
          const m2 = document.getElementById('ausImportMsg'); if (m2) m2.textContent = r.neu + ' neue Umsätze importiert, ' + r.uebersprungen + ' schon vorhanden.';
        } catch(e){ msg.textContent = 'Fehler: ' + e.message; }
      });
    }
  }
  async function laden(neu){
    if (geladen && !neu) return;
    try { daten = await api('/bank'); geladen = true; } catch(e){ wrap.innerHTML = '<div class="empty">Kontoumsätze konnten nicht geladen werden.</div>'; return; }
    render(); renderIst();
  }
  /* Fixkosten "wie sie das Konto zeigt": Durchschnitt je Kategorie ueber die letzten 12 vollen Monate,
     daneben die selbst eingetragenen Fixkosten (monatlich, Jahresposten /12) zum Vergleich. */
  const IST_MAP = { 'Wohnen':'Miete', 'Versicherungen':'Versicherung', 'Tanken':'Auto: Tanken', 'Kfz-Versicherung':'Auto: Reparatur & Versicherung', 'Kfz-Steuer':'Auto: Reparatur & Versicherung', 'Amazon':'Online-Shopping',
    'Kantine':'Essen & Kantine', 'Müller':'Haushalt & Wohnen', 'Spotify':'Abos & Software', 'Apple Cloud Service':'Abos & Software', 'Claude':'Abos & Software' };
  async function renderIst(){
    const box = document.getElementById('ausIstWrap'); if (!box || !daten || !daten.umsaetze.length) return;
    let eigene = [];
    try { eigene = await api('/expenses'); } catch(e){}
    let monate = monateListe();
    const letzte = daten.umsaetze.reduce((m,u) => u.datum > m ? u.datum : m, '');
    if (+letzte.slice(8,10) < 27) monate = monate.slice(0, -1);   // angefangenen Monat nicht mitzaehlen
    monate = monate.slice(-12); const n = monate.length || 1;
    const kat = new Map();
    daten.umsaetze.filter(u => kind(u) === 'ausgabe' && monate.includes(u.datum.slice(0,7))).forEach(u => {
      const e = kat.get(u.kategorie) || { sum:0, m:new Set() }; e.sum += -u.betrag; e.m.add(u.datum.slice(0,7)); kat.set(u.kategorie, e);
    });
    const eig = new Map();
    eigene.filter(x => x.typ === 'ausgabe').forEach(x => { const c = IST_MAP[x.label]; if (!c) return; eig.set(c, (eig.get(c) || 0) + (x.frequency === 'yearly' ? x.amount / 12 : x.amount)); });
    const zeilen = [...kat.entries()].map(([k, e]) => ({ k, avg: e.sum / n, m: e.m.size })).sort((a,b) => b.avg - a.avg);
    const fix = zeilen.filter(z => z.m >= Math.ceil(n * 0.8));
    const fixSum = fix.reduce((a,z) => a + z.avg, 0), restSum = zeilen.filter(z => z.m < Math.ceil(n * 0.8)).reduce((a,z) => a + z.avg, 0);
    box.innerHTML = '<div class="card" style="margin-top:14px"><h2>🏦 Fixkosten laut Kontoauszug <span class="sub">Ø pro Monat, '+monatLabel(monate[0])+' – '+monatLabel(monate[n-1])+' ('+n+' Monate)</span></h2>' +
      '<div class="muted" style="margin-bottom:8px">Regelmäßig = in mindestens '+Math.ceil(n*0.8)+' von '+n+' Monaten gezahlt. „Dein Eintrag" ist die Summe deiner Posten oben, soweit sie zu der Kategorie passen.</div>' +
      '<table class="aus-table"><thead><tr><th>Kategorie</th><th>Ø / Monat</th><th>Monate</th><th></th><th>Dein Eintrag</th><th>Differenz</th></tr></thead><tbody>' +
      zeilen.map(z => { const e = eig.get(z.k); const reg = z.m >= Math.ceil(n * 0.8);
        return '<tr><td>'+esc(z.k)+'</td><td><b>'+eur0(z.avg)+'</b></td><td class="muted">'+z.m+'/'+n+'</td><td class="muted">'+(reg?'regelmäßig':'unregelmäßig')+'</td>' +
          '<td>'+(e!=null?eur0(e):'<span class="muted">–</span>')+'</td><td class="'+(e==null?'muted':(z.avg-e>20?'pnl-neg':z.avg-e<-20?'pnl-pos':'muted'))+'">'+(e!=null?((z.avg-e>=0?'+':'')+eur0(z.avg-e)):'')+'</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Regelmäßig gesamt</b></td><td><b>'+eur0(fixSum)+'</b></td><td></td><td></td><td></td><td></td></tr>' +
      '<tr><td><b>Unregelmäßig gesamt</b></td><td><b>'+eur0(restSum)+'</b></td><td></td><td></td><td></td><td></td></tr>' +
      '<tr><td><b>Alle Ausgaben</b></td><td><b>'+eur0(fixSum+restSum)+'</b></td><td></td><td></td><td></td><td></td></tr></tfoot></table>' +
      '<div class="muted" style="margin-top:6px">Differenz = Konto minus dein Eintrag (rot: Konto ist mehr als eingetragen). Kfz-Versicherung/-Steuer tauchen hier nicht auf, wenn sie nicht über Revolut laufen.</div></div>';
  }
  laden(false);
  switchEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const konto = b.dataset.ausview === 'konto';
    switchEl.querySelectorAll('button').forEach(x => x.classList.toggle('aktiv', x === b));
    fixWrap.hidden = konto; wrap.hidden = !konto;
    if (konto) { render(); laden(false); }
  }));
})();

ladeMacro(); ladeKonjunkturzyklus(); ladeNews(); ladeHistorie(); ladeKalender(); ladeOvTrades();
renderLivePos().then(() => { letzteAktualisierung = Date.now(); });
setInterval(() => vielleichtAuffrischen(), AKTUALISIERUNG_MS);

/* ---------- News -> BTC-Timeline (zweiter Reiter auf der News-Seite) ----------
   BTC-Tageskurs (wie bei Bottom Events) mit Strichen: oben News, unten Aussagen bekannter
   Personen, jeweils gruen = positiv, rot = negativ. Kurztext steht am Strich, Details beim
   Drueberfahren. Daten: /api/news/events (Tabelle market_events). Darunter die Trefferquote
   je Person (BTC 7/30 Tage nach der Aussage in die angesagte Richtung?). */
(function(){
  const sw = document.getElementById('newsSubSwitch');
  const el = document.getElementById('nevChart');
  const personenEl = document.getElementById('nevPersonen');
  if (!sw || !el) return;
  const TAG = 86400000;
  let events = [], btc = [], btcZ = [], geladen = false, domain = null, startDomain = null;

  function zeigeSub(sub){
    sw.querySelectorAll('button').forEach(b => b.classList.toggle('aktiv', b.dataset.sub === sub));
    document.getElementById('newsSub-uebersicht').hidden = sub !== 'uebersicht';
    document.getElementById('newsSub-timeline').hidden = sub !== 'timeline';
    try { localStorage.setItem('lifeos-news-sub', sub); } catch(e){}
    if (sub === 'timeline') laden();
  }
  sw.querySelectorAll('button').forEach(b => b.addEventListener('click', () => zeigeSub(b.dataset.sub)));

  const tagStr = t => { const d = new Date(t); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  // Schlusskurs des Kalendertags (oder naechster verfuegbarer Tag davor), null wenn ausserhalb der Daten
  function preisAm(t){
    if (!btcZ.length || t > btcZ[btcZ.length-1] + TAG) return null;
    const ziel = new Date(tagStr(t)+'T00:00:00').getTime();
    let lo = 0, hi = btcZ.length - 1, best = -1;
    while (lo <= hi) { const m = (lo+hi) >> 1; if (btcZ[m] <= ziel) { best = m; lo = m+1; } else hi = m-1; }
    return best < 0 ? null : btc[best][1];
  }
  function aenderung(ev, tage){
    const t0 = new Date(ev.ts).getTime(), t1 = t0 + tage * TAG;
    if (t1 > btcZ[btcZ.length-1] + TAG) return null;
    const p0 = preisAm(t0), p1 = preisAm(t1);
    return (p0 && p1) ? (p1 / p0 - 1) * 100 : null;
  }
  const pct = v => v == null ? '–' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1).replace('.', ',') + ' %';
  const pctFarbe = v => v == null ? 'var(--muted)' : v >= 0 ? 'var(--green)' : 'var(--red)';
  const datumZeit = ts => new Date(ts).toLocaleString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });

  async function laden(){
    if (geladen) return;
    try {
      const [ev, neu] = await Promise.all([api('/news/events'), api('/watchlist/btc-recent').catch(() => [])]);
      btc = BTC_DAILY.slice();
      const letztes = btc[btc.length-1][0];
      (neu || []).filter(d => d[0] > letztes).forEach(d => btc.push(d));
      btcZ = btc.map(d => new Date(d[0]+'T00:00:00').getTime());
      events = ev || [];
      const jetzt = btcZ[btcZ.length-1];
      const erstes = events.length ? Math.min(...events.map(e => new Date(e.ts).getTime())) : jetzt;
      startDomain = [Math.min(erstes - 20*TAG, jetzt - 120*TAG), jetzt + 3*TAG];
      domain = startDomain.slice();
      geladen = true;
      render(); renderPersonen();
    } catch(e) { el.innerHTML = '<div class="empty">Fehler beim Laden: '+esc(e.message)+'</div>'; }
  }

  const B = 860, H = 460, PADL = 54, PADR = 16, ROWH = 17, MAXROWS = 4, LABELW = 112;
  function reihen(liste, x){
    // Kurztexte gierig auf Zeilen verteilen, damit sie sich nicht ueberdecken
    const belegt = [];
    liste.forEach(m => {
      let r = MAXROWS - 1;
      for (let k = 0; k < MAXROWS; k++) if (belegt[k] === undefined || m.cx - belegt[k] >= LABELW) { r = k; break; }
      belegt[r] = m.cx; m.row = r;
    });
    return Math.max(1, belegt.length);
  }

  function render(){
    const [minT, maxT] = domain, spanne = maxT - minT;
    const x = t => PADL + (t - minT) / spanne * (B - PADL - PADR);
    const tVonX = px => minT + (px - PADL) / (B - PADL - PADR) * spanne;

    const sicht = events.map((e, i) => ({ e, i, t: new Date(e.ts).getTime() }))
      .filter(m => m.t >= minT && m.t <= maxT).sort((a,b) => a.t - b.t);
    sicht.forEach(m => { m.cx = x(m.t); });
    const oben = sicht.filter(m => m.e.kind !== 'person'), unten = sicht.filter(m => m.e.kind === 'person');
    const rO = reihen(oben), rU = reihen(unten);
    const PADT = 6 + rO * ROWH + 8;
    const AXIS = 22, PLOT_BOTTOM = H - AXIS - (6 + rU * ROWH + 8);

    let a = btcZ.findIndex(t => t >= minT); if (a < 0) a = btcZ.length - 1; a = Math.max(0, a - 1);
    let b = btcZ.length - 1; while (b > 0 && btcZ[b] > maxT) b--; b = Math.min(btcZ.length - 1, b + 1);
    const vis = btc.slice(a, b + 1), visZ = btcZ.slice(a, b + 1);
    const minP = Math.min(...vis.map(d => d[1])), maxP = Math.max(...vis.map(d => d[1]));
    const lo = Math.log(minP * 0.96), hi = Math.log(maxP * 1.04), sp = hi - lo;
    const y = p => PADT + (hi - Math.log(p)) / sp * (PLOT_BOTTOM - PADT);

    const linie = visZ.map((t,k) => (k?'L':'M') + x(t).toFixed(1) + ',' + y(vis[k][1]).toFixed(1)).join(' ');
    const flaeche = linie + ' L' + x(visZ[visZ.length-1]).toFixed(1) + ',' + PLOT_BOTTOM + ' L' + x(visZ[0]).toFixed(1) + ',' + PLOT_BOTTOM + ' Z';

    const step = niceStepNev((maxP - minP) / 5 || maxP * 0.1);
    let gitter = '';
    for (let v = Math.ceil(minP / step) * step; v <= maxP; v += step) {
      const yy = y(v).toFixed(1);
      gitter += '<line class="wl-grid" x1="'+PADL+'" y1="'+yy+'" x2="'+(B-PADR)+'" y2="'+yy+'"/>' +
        '<text class="wl-axis-label-y" x="'+(PADL-8)+'" y="'+(+yy+3)+'" text-anchor="end">'+(v >= 1000 ? Math.round(v/1000)+'k' : Math.round(v))+' $</text>';
    }
    const spanTage = spanne / TAG;
    let tick = new Date(new Date(minT).getFullYear(), new Date(minT).getMonth(), 1);
    const monatsSchritt = spanTage > 720 ? 6 : spanTage > 300 ? 2 : 1;
    while (tick.getTime() <= maxT) {
      const t = tick.getTime();
      if (t >= minT) {
        const xx = x(t).toFixed(1);
        gitter += '<line class="wl-grid-v" x1="'+xx+'" y1="'+PADT+'" x2="'+xx+'" y2="'+(H-AXIS)+'"/>' +
          '<text class="wl-axis-label" x="'+xx+'" y="'+(H-8)+'">'+tick.toLocaleDateString('de-DE',{month:'short',year:'2-digit'})+'</text>';
      }
      tick = new Date(tick.getFullYear(), tick.getMonth() + monatsSchritt, 1);
    }
    if (spanTage < 45) {
      for (let t = new Date(tagStr(minT)+'T00:00:00').getTime(); t <= maxT; t += (spanTage < 15 ? 1 : 7) * TAG) {
        if (t < minT) continue;
        const xx = x(t).toFixed(1);
        gitter += '<line class="wl-grid-v" x1="'+xx+'" y1="'+PADT+'" x2="'+xx+'" y2="'+(H-AXIS)+'" style="opacity:.3"/>' +
          '<text class="wl-axis-label" x="'+xx+'" y="'+(H-8)+'">'+new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})+'</text>';
      }
    }

    let striche = '', labels = '';
    const farbe = m => m.e.sentiment === 'neg' ? 'var(--red)' : 'var(--green)';
    sicht.forEach(m => {
      const p = preisAm(m.t);
      const cy = p ? y(p) : (PADT + PLOT_BOTTOM) / 2;
      const istOben = m.e.kind !== 'person';
      const ly = istOben ? 6 + m.row * ROWH + ROWH : H - AXIS - 6 - rU * ROWH + m.row * ROWH;
      striche += '<line x1="'+m.cx.toFixed(1)+'" y1="'+cy.toFixed(1)+'" x2="'+m.cx.toFixed(1)+'" y2="'+ly.toFixed(1)+'" stroke="'+farbe(m)+'" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity=".85"/>' +
        '<circle cx="'+m.cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="3.2" fill="'+farbe(m)+'"/>';
      const text = istOben ? m.e.title : (m.e.person + ': ' + m.e.title);
      const topPx = istOben ? (6 + m.row * ROWH) : (H - AXIS - 6 - rU * ROWH + m.row * ROWH);
      labels += '<span class="nev-label" data-i="'+m.i+'" style="left:'+(m.cx/B*100).toFixed(2)+'%;top:'+(topPx/H*100).toFixed(2)+'%;border-color:'+farbe(m)+';color:'+farbe(m)+'">'+esc(text)+'</span>';
    });

    const zoom = domain[0] !== startDomain[0] || domain[1] !== startDomain[1];
    el.innerHTML =
      '<div class="wl-toolbar" style="margin-bottom:6px"><span class="muted">'+sicht.length+' von '+events.length+' Einträgen im Ausschnitt</span>' +
        '<span style="margin-left:auto;display:flex;gap:6px">' +
          '<button type="button" class="btn ghost" data-z="90">3 M</button><button type="button" class="btn ghost" data-z="365">1 J</button>' +
          '<button type="button" class="btn ghost" data-z="alle">Alles</button>' +
          (zoom ? '<button type="button" class="btn ghost" data-z="reset">Zurücksetzen</button>' : '') + '</span></div>' +
      '<div class="wl-chart-wrap nev-wrap" id="nevWrap">' +
        '<svg viewBox="0 0 '+B+' '+H+'" preserveAspectRatio="none" class="wl-svg" id="nevSvg">' + gitter +
          '<path class="wl-btc-area" d="'+flaeche+'"/><path class="wl-btc-line" d="'+linie+'"/>' + striche +
          '<rect id="nevSel" class="wl-sel-rect" x="0" y="'+PADT+'" width="0" height="'+(PLOT_BOTTOM-PADT)+'" style="display:none"/>' +
          '<rect id="nevHit" x="'+PADL+'" y="'+PADT+'" width="'+(B-PADL-PADR)+'" height="'+(PLOT_BOTTOM-PADT)+'" fill="transparent" style="cursor:crosshair"/>' +
        '</svg>' + labels +
        '<div class="wl-tooltip nev-tip" id="nevTip" style="display:none"></div>' +
      '</div>' +
      (events.length ? '' : '<div class="empty" style="margin-top:8px">Noch keine News/Aussagen eingetragen – sag Claude einfach, was rein soll.</div>');

    el.querySelectorAll('[data-z]').forEach(btn => btn.addEventListener('click', () => {
      const z = btn.dataset.z, ende = btcZ[btcZ.length-1] + 3*TAG;
      domain = z === 'reset' ? startDomain.slice() : z === 'alle' ? [btcZ[0], ende] : [ende - (+z)*TAG, ende];
      render();
    }));

    const tip = document.getElementById('nevTip');
    el.querySelectorAll('.nev-label').forEach(lab => {
      const ev = events[+lab.dataset.i];
      lab.addEventListener('pointerenter', () => {
        const p0 = preisAm(new Date(ev.ts).getTime());
        tip.innerHTML =
          '<div class="muted" style="font-size:11px">'+datumZeit(ev.ts)+' · '+(ev.kind === 'person' ? 'Aussage' : 'News')+' · <b style="color:'+(ev.sentiment==='neg'?'var(--red)':'var(--green)')+'">'+(ev.sentiment==='neg'?'negativ':'positiv')+'</b></div>' +
          (ev.kind === 'person' ? '<div style="font-weight:600;margin-top:2px">'+esc(ev.person)+'</div>' : '') +
          '<div style="font-weight:600;margin-top:2px">'+esc(ev.title)+'</div>' +
          (ev.details ? '<div style="margin-top:4px">'+esc(ev.details)+'</div>' : '') +
          (ev.source ? '<div class="muted" style="font-size:11px;margin-top:4px">Quelle: '+esc(ev.source)+'</div>' : '') +
          '<div style="margin-top:6px;font-size:11.5px">BTC ≈ '+(p0 ? Math.round(p0).toLocaleString('de-DE')+' $' : '–') +
            ' · 1T <b style="color:'+pctFarbe(aenderung(ev,1))+'">'+pct(aenderung(ev,1))+'</b>' +
            ' · 7T <b style="color:'+pctFarbe(aenderung(ev,7))+'">'+pct(aenderung(ev,7))+'</b>' +
            ' · 30T <b style="color:'+pctFarbe(aenderung(ev,30))+'">'+pct(aenderung(ev,30))+'</b></div>';
        tip.style.display = '';
        tip.style.left = lab.style.left;
        const obenHalb = parseFloat(lab.style.top) < 50;
        tip.style.top = obenHalb ? 'calc('+lab.style.top+' + 22px)' : lab.style.top;
        tip.style.transform = obenHalb ? 'translate(-50%,0)' : 'translate(-50%,-105%)';
        lab.classList.add('nev-aktiv');
      });
      lab.addEventListener('pointerleave', () => { tip.style.display = 'none'; lab.classList.remove('nev-aktiv'); });
      if (ev.url) lab.addEventListener('click', () => window.open(ev.url, '_blank', 'noopener'));
    });

    const svg = document.getElementById('nevSvg'), hit = document.getElementById('nevHit'), sel = document.getElementById('nevSel');
    let start = null;
    const px = ev => { const r = svg.getBoundingClientRect(); return Math.min(Math.max((ev.clientX - r.left) / r.width * B, PADL), B - PADR); };
    hit.addEventListener('pointerdown', ev => { start = px(ev); hit.setPointerCapture(ev.pointerId); sel.style.display = ''; sel.setAttribute('x', start); sel.setAttribute('width', 0); });
    hit.addEventListener('pointermove', ev => { if (start === null) return; const c = px(ev); sel.setAttribute('x', Math.min(start, c)); sel.setAttribute('width', Math.abs(c - start)); });
    hit.addEventListener('pointerup', ev => {
      if (start === null) return;
      const c = px(ev); sel.style.display = 'none';
      if (Math.abs(c - start) > 10) { const n0 = tVonX(Math.min(start, c)), n1 = tVonX(Math.max(start, c)); if (n1 - n0 > 2 * TAG) { domain = [n0, n1]; render(); } }
      start = null;
    });
    hit.addEventListener('dblclick', () => { domain = startDomain.slice(); render(); });
  }
  function niceStepNev(rough){
    const e = Math.floor(Math.log10(rough)), f = rough / Math.pow(10, e);
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * Math.pow(10, e);
  }

  // Trefferquote: lag die Aussage richtig, wenn BTC 7 bzw. 30 Tage spaeter in die angesagte Richtung lief?
  function renderPersonen(){
    const aussagen = events.filter(e => e.kind === 'person');
    if (!aussagen.length) { personenEl.innerHTML = '<div class="empty">Noch keine Aussagen eingetragen</div>'; return; }
    const proPerson = {};
    aussagen.forEach(e => (proPerson[e.person] = proPerson[e.person] || []).push(e));
    const quote = (liste, tage) => {
      const bewertet = liste.map(e => ({ e, v: aenderung(e, tage) })).filter(o => o.v != null && o.v !== 0);
      const richtig = bewertet.filter(o => (o.e.sentiment === 'pos') === (o.v > 0)).length;
      return bewertet.length ? richtig + '/' + bewertet.length + ' <span class="muted">(' + Math.round(richtig / bewertet.length * 100) + ' %)</span>' : '<span class="muted">noch offen</span>';
    };
    const zeilen = Object.keys(proPerson).sort().map(name => {
      const liste = proPerson[name].slice().sort((a,b) => new Date(b.ts) - new Date(a.ts));
      const details = liste.map(e => {
        const v7 = aenderung(e, 7), v30 = aenderung(e, 30);
        return '<div class="nev-aussage"><span class="pf-dot" style="background:'+(e.sentiment==='neg'?'var(--red)':'var(--green)')+'"></span>' +
          '<span class="muted">'+new Date(e.ts).toLocaleDateString('de-DE')+'</span> '+esc(e.title) +
          ' <span class="muted">· 7T</span> <b style="color:'+pctFarbe(v7)+'">'+pct(v7)+'</b> <span class="muted">· 30T</span> <b style="color:'+pctFarbe(v30)+'">'+pct(v30)+'</b></div>';
      }).join('');
      return '<tr><td><b>'+esc(name)+'</b><div>'+details+'</div></td><td>'+liste.length+'</td><td>'+quote(liste, 7)+'</td><td>'+quote(liste, 30)+'</td></tr>';
    }).join('');
    personenEl.innerHTML = '<table class="wl-table nev-tabelle"><thead><tr><th>Person / Aussagen</th><th>Anzahl</th><th>Richtig nach 7 T</th><th>Richtig nach 30 T</th></tr></thead><tbody>'+zeilen+'</tbody></table>' +
      '<div class="muted" style="margin-top:8px;font-size:12px">Richtig = BTC lief in die angesagte Richtung (positiv → höher, negativ → tiefer). Wird erst bewertet, wenn die 7 bzw. 30 Tage vorbei sind.</div>';
  }

  let gespeichert = null;
  try { gespeichert = localStorage.getItem('lifeos-news-sub'); } catch(e){}
  if (gespeichert === 'timeline') zeigeSub('timeline');
})();
