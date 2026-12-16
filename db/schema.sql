-- Life OS Web – Schema v1
CREATE TABLE IF NOT EXISTS trades (
  id SERIAL PRIMARY KEY,
  asset TEXT NOT NULL,
  ticker TEXT,
  trade_name TEXT,
  side TEXT NOT NULL DEFAULT 'Long',
  entry1 NUMERIC,
  entry2 NUMERIC,
  size1 NUMERIC,
  size2 NUMERIC,
  sl NUMERIC,
  tp NUMERIC,
  exit_price NUMERIC,
  pnl NUMERIC,
  funding_fees NUMERIC,
  strategy TEXT,
  risk_usd NUMERIC,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  source TEXT DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE trades ADD COLUMN IF NOT EXISTS realized_pnl NUMERIC DEFAULT 0;
-- tf: Timeframe-Badges fuers Trading-Log, z.B. ["4H"] oder ["3D","1W"] bei mehreren.
-- Rein informativ, wie Colins Notion-Tabelle (dort ein Multi-Select). Als TEXT[] statt
-- einem einzelnen TEXT, damit ein Trade mehrere Timeframes gleichzeitig haben kann.
ALTER TABLE trades ADD COLUMN IF NOT EXISTS tf TEXT;
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns WHERE table_name = 'trades' AND column_name = 'tf') = 'text' THEN
    ALTER TABLE trades ALTER COLUMN tf TYPE TEXT[] USING (
      CASE WHEN tf IS NULL OR btrim(tf) = '' THEN NULL ELSE ARRAY[tf] END
    );
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_trades_open ON trades ((exit_price IS NULL));
-- trade_type: regular | mistake - war der Trade nach eigener Strategie geplant, oder
-- eigentlich ein Fehlgriff (nicht die eigene Strategie, haette so nicht genommen werden
-- sollen)? NULL = noch nicht bewertet. Rein informativ fuers Trading-Log.
ALTER TABLE trades ADD COLUMN IF NOT EXISTS trade_type TEXT;
-- deleted_at: "weiches" Loeschen statt sofort endgueltig - siehe Undo-Toast im Frontend
-- (public/app.js `zeigeUndoToast`) und die Aufraeum-Routine in lib/softDelete.js.
ALTER TABLE trades ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
-- notiz_setup / notiz_lektion: zweigeteilte Trade-Beschreibung - "Setup & Fehler" links,
-- "Richtig erkannt & Lektion" rechts (ersetzt das anfangs einspaltige "notiz"-Feld, damit
-- das Textfeld nicht riesig hoch wird, wenn beide Themen reingeschrieben werden).
ALTER TABLE trades ADD COLUMN IF NOT EXISTS notiz_setup TEXT;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS notiz_lektion TEXT;
-- Einmalige Migration: falls die alte "notiz"-Spalte noch existiert, ihren Inhalt ins linke
-- Feld (Setup & Fehler) uebernehmen und die Spalte danach entfernen. Der IF-EXISTS-Check
-- macht das sicher wiederholbar - beim naechsten Start (Spalte dann schon weg) passiert nichts mehr.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trades' AND column_name = 'notiz'
  ) THEN
    UPDATE trades SET notiz_setup = notiz WHERE notiz IS NOT NULL AND notiz_setup IS NULL;
    ALTER TABLE trades DROP COLUMN notiz;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  thema TEXT,
  prio TEXT,
  notiz TEXT,
  due_date DATE,
  done BOOLEAN NOT NULL DEFAULT false,
  done_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE todos ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS macro_status (
  id INTEGER PRIMARY KEY DEFAULT 1,
  ffr NUMERIC, ffr_date TEXT,
  ty NUMERIC, ty_date TEXT,
  inflation NUMERIC, cpi_date TEXT,
  real_rate NUMERIC,
  note TEXT,
  updated_at TIMESTAMPTZ,
  CONSTRAINT single_row CHECK (id = 1)
);
ALTER TABLE macro_status ADD COLUMN IF NOT EXISTS prev_ffr NUMERIC;
ALTER TABLE macro_status ADD COLUMN IF NOT EXISTS prev_ty NUMERIC;
ALTER TABLE macro_status ADD COLUMN IF NOT EXISTS prev_inflation NUMERIC;
ALTER TABLE macro_status ADD COLUMN IF NOT EXISTS prev_real_rate NUMERIC;

-- Konjunkturzyklus-Einordnung fuer die "News"-Seite: manueller Schnappschuss
-- (Claude recherchiert und setzt phase/progress/quadrant per Web-Recherche, kein
-- automatischer Datenfeed), analog zu macro_status. Wird per PUT aktualisiert,
-- wenn sich die Lage merklich aendert.
CREATE TABLE IF NOT EXISTS cycle_status (
  id INTEGER PRIMARY KEY DEFAULT 1,
  phase TEXT,            -- 'aufschwung' | 'boom' | 'abschwung' | 'tief'
  phase_progress NUMERIC, -- 0..1, Position innerhalb der Phasen-Arc (0=Anfang, 1=Ende der Phase)
  quadrant TEXT,          -- 'reflation' | 'recovery' | 'overheat' | 'stagflation'
  headline TEXT,          -- kurzer Einzeiler fuer die Mitte des Rads
  note TEXT,              -- laengere Einordnung/Erklaerung
  updated_at TIMESTAMPTZ,
  CONSTRAINT single_row_cycle CHECK (id = 1)
);
INSERT INTO cycle_status (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO macro_status (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS news (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  url TEXT,
  source TEXT,
  category TEXT,
  sentiment TEXT,
  importance NUMERIC,
  in_focus BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_reading (
  id INTEGER PRIMARY KEY DEFAULT 1,
  content_md TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT single_row_reading CHECK (id = 1)
);
INSERT INTO daily_reading (id, content_md) VALUES (1, '') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS portfolios (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO portfolios (name) SELECT 'Portfolio 1' WHERE NOT EXISTS (SELECT 1 FROM portfolios);

CREATE TABLE IF NOT EXISTS portfolio (
  id SERIAL PRIMARY KEY,
  asset TEXT NOT NULL,
  ticker TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  buy_price NUMERIC,
  wallet TEXT,
  chain TEXT,
  notiz TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE portfolio ADD COLUMN IF NOT EXISTS portfolio_id INTEGER REFERENCES portfolios(id) DEFAULT 1;
-- Seit wann dieser Bestand tatsaechlich gehalten wird (optional). Ohne das nimmt die
-- Verlaufs-Schaetzung in /portfolio/backfill sonst die JETZIGEN Bestaende und
-- multipliziert sie mit Kursen aus Zeiten, in denen der Coin noch gar nicht gehalten
-- wurde - das Portfolio sieht dann faelschlich schon vor dem eigentlichen Kauf werthaltig aus.
ALTER TABLE portfolio ADD COLUMN IF NOT EXISTS held_since DATE;
ALTER TABLE portfolio ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Performance-Verlauf: ein Wert pro Portfolio pro Tag. "estimated=true" heisst
-- rueckwirkend geschaetzt (aktuelle Bestaende x historische Kurse), "false" ist ein
-- echter, am jeweiligen Tag aufgenommener Snapshot. UNIQUE macht beides ueber
-- ON CONFLICT wiederholbar (mehrfacher Aufruf am selben Tag legt keine Duplikate an).
CREATE TABLE IF NOT EXISTS portfolio_snapshots (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  taken_at DATE NOT NULL,
  value_usd NUMERIC NOT NULL,
  estimated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(portfolio_id, taken_at)
);

-- Double-Bottom-Watchlist (urspruenglich aus Obsidian importiert, jetzt im Dashboard
-- direkt pflegbar). "status": worked | be | failed, NULL = noch nicht bewertet.
CREATE TABLE IF NOT EXISTS watchlist_signals (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  label TEXT,
  asset TEXT NOT NULL,
  tf TEXT,
  notiz TEXT,
  status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Detailfelder zum Setup: event_typ single|double, mtf = Timeframe-Code
-- (1=Only 1 TF, 2=2 TF ABER 12H+1D/Achtung, 4=2 TF normal, 3=3 TF - siehe
-- WL_MTF_LABEL/wlMtfWarnBadgeHtml in public/app.js und mtfOrNull in routes/watchlist.js),
-- multi_asset = Signal auf mehreren Assets gleichzeitig, form = bottom|bogen.
ALTER TABLE watchlist_signals ALTER COLUMN status DROP NOT NULL;
ALTER TABLE watchlist_signals ALTER COLUMN status DROP DEFAULT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS event_typ TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS mtf INTEGER;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS multi_asset BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS form TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS details TEXT;
-- trade_id: frei vergebene Nummer/Kennung. Mehrere Signale mit derselben trade_id
-- gehoeren zu EINEM Trade (z.B. dasselbe Setup auf 3D, 1W und 2W) und werden in den
-- Ergebnis-Zahlen nur einmal gezaehlt.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS trade_id TEXT;
-- note: Setup-Qualitaet A++ | A+ | A | B (bewertet das Signal, nicht den Ausgang)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS note TEXT;
-- Chart-Eigenschaften, aus denen (plus eigener Einschaetzung) die Note entsteht:
-- marktphase   uptrend | downtrend | ranging
-- pattern      valid | clean | choppy          (Qualitaet der Struktur)
-- candles      choppy | decent | gap | mini    (Kerzenbild am Boden; mini = Doji/Hammer/Shooting Star)
-- div_lokal    leicht | rsi | stark | none | hidden  (lokale RSI-Divergenz)
-- div_struktur leicht | rsi | stark | none | hidden  (strukturelle RSI-Divergenz)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS marktphase TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS pattern TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS candles TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS div_lokal TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS div_struktur TEXT;
-- pivot_level  perfekt | nicht_perfekt   (trifft das Signal ein bereits bestehendes
--              Pivot-Level exakt, oder liegt es minimal hoeher/tiefer?)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS pivot_level TEXT;
-- Backtest-Auswertung des theoretischen Trades (separat vom Live-Ergebnis "status"):
-- ergebnis_detail    noch_nicht_bewertet | target_erreicht | be_2r | stop_loss |
--                    kein_entry | kein_trade_rr | setup_invalidiert | verlauf_unklar
-- zielmethode        measured_move | ema50 | doji_level | horizontaler_widerstand |
--                    rr_3r | manuelles_ziel | kein_ziel
-- entry_simulation   direkter_entry | limit_theoretisch_gefuellt | limit_nicht_gefuellt |
--                    entry_schlechtes_rr | kein_regelkonformer_entry | nicht_eindeutig
-- kursverlauf        direkt_target | unter_entry_dann_target | 2r_dann_zurueck |
--                    direkt_stop | laenger_seitwaerts_stop | laenger_seitwaerts_hoch |
--                    laenger_seitwaerts_runter | entry_nie_erreicht |
--                    stop_target_gleiche_kerze | sonstiger_verlauf
--                    (laenger_seitwaerts ist das alte, nicht mehr waehlbare Vorgaenger-
--                    Feld - bleibt serverseitig gueltig fuer bereits gespeicherte Werte)
-- kein_trade_grund   rr_schlecht | langer_docht | sl_zu_weit | ziel_zu_nah |
--                    keine_htf_bestaetigung | pattern_nicht_sauber | divergenz_fehlte | sonstiger_grund
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS ergebnis_detail TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS zielmethode TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS entry_simulation TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS kursverlauf TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS kein_trade_grund TEXT;
-- analysiert: Colin hat dieses Signal komplett zu Ende analysiert (gruener Haken ganz
-- links in der Tabelle) - unabhaengig vom Trade-Ergebnis, reiner Bearbeitungsstatus.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS analysiert BOOLEAN NOT NULL DEFAULT false;
-- uhrzeit: Kerzen-Close des Signals. Standard 02:00 = Tageschart-Close; 12:00 = 12H-Close
-- mitten am Tag; kuerzere Timeframes werden von Hand eingetragen. NULL = unbekannt.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS uhrzeit TIME;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
-- regelkonform: unabhaengig vom Ergebnis (status) - hat das Setup zum Zeitpunkt des
-- Signals tatsaechlich die eigenen Entry-Kriterien erfuellt (MTF-Konfluenz, Multi-Asset,
-- saubere Pivot-Candles etc.)? NULL = noch nicht bewertet (zaehlt in Statistiken wie
-- "ja", damit bestehende Eintraege nicht rueckwirkend rausfallen), true = ja, false =
-- nein - dann greift regelkonform_grund. Trennt "waere ein Win gewesen" von "war
-- ueberhaupt ein Trade, den das System haette generieren sollen".
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS regelkonform BOOLEAN;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS regelkonform_grund TEXT;
-- regelkonform_klaerung: dritter Zustand "in Klaerung" (noch offen, ob regelkonform).
-- Dann ist regelkonform NULL - zaehlt also nicht als "nicht regelkonform".
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS regelkonform_klaerung BOOLEAN NOT NULL DEFAULT false;
-- level_gebrochen_gehalten: das Pivot-Level wurde zwischenzeitlich gebrochen (z.B.
-- mehrere 3D-Kerzen schlossen darunter), hat am Ende aber trotzdem als Boden gehalten.
-- Eigene Statistik, um einzuschaetzen, wie oft ein "Bruch" sich im Nachhinein als
-- Fakeout statt als echte Invalidierung herausstellt.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS level_gebrochen_gehalten BOOLEAN NOT NULL DEFAULT false;
-- nur_bestaetigung: das Signal ist kein eigenstaendiges, regelkonformes Setup, sondern
-- bestaetigt nur eine groessere/andere Bewegung (z.B. kein eindeutiges Pivot-Level,
-- choppy Candles, oder das Pattern ist zu kurz - keine oder nur eine Kerze zwischen den
-- beiden Tiefpunkten). Getrennt von "status" (Ergebnis): status wird trotzdem immer so
-- eingetragen, als haette man nach Standardregeln gehandelt (Win/BE/Lose), damit man
-- auch bei nicht genommenen Bestaetigungssignalen sieht, ob es am Ende funktioniert haette.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS nur_bestaetigung BOOLEAN NOT NULL DEFAULT false;
-- mtf_gleiches_level: nur relevant bei MTF >= 2 - haben die beteiligten Timeframes
-- (z.B. 12H und 1D) tatsaechlich dasselbe Pivot-Level getroffen, oder weicht es leicht
-- ab (z.B. weil 12H und 1D wegen unterschiedlicher Candle-Closes nicht exakt denselben
-- Tiefpunkt bilden)? NULL = noch nicht bewertet, true = ja, false = nein/abweichend.
-- Von Colin anhand seines HBAR-Setups angefordert (12H+1D-Signal hatte kein identisches
-- Level, siehe [[mtf-confluence-strategy]]).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS mtf_gleiches_level BOOLEAN;
-- limit_moeglich: unabhaengig von entry_simulation (siehe ENTRY_SIMULATION in
-- routes/watchlist.js) - waere ein Limit-Order WEITER UNTEN/OBEN als der direkte Preis
-- trotzdem gefuellt worden? Bewusst ein eigenes Feld statt Teil von entry_simulation,
-- weil z.B. "Nachkauf moeglich" (kein eigenstaendiger Entry mehr sinnvoll) UND "Limit
-- waere nicht gefuellt worden" gleichzeitig zutreffen koennen (Colins Gold-Trade: ging
-- nur minimal runter, dann schnell hoch - Nachkauf ja, tieferes Limit nein).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS limit_moeglich BOOLEAN;
-- strategie: welche Setup-Art das Signal ist - eigene Seite im Dashboard je Strategie
-- (Bottom Events / 50er-EMA-Retests / Multi-Timeframe-Bottoms / FVG), aber dieselbe Tabelle
-- und dieselben Felder, da sich Tracking-Logik (Status, Note, Screenshots, Trade-Gruppierung)
-- ueber alle Strategien hinweg gleicht. Bestehende Eintraege sind alle 'double_bottom'.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS strategie TEXT NOT NULL DEFAULT 'double_bottom';
-- boden_typ: nur fuer Bottom-Events relevant - unterscheidet strukturell zwei Boden-Arten,
-- vor allem im 1W/1M-Chart sichtbar: basisboden = langgezogene Seitwaerts-Akkumulation auf
-- gleichem Level ueber viele Wochen/Monate mit mehreren Touches, bevor es dreht;
-- w_pattern = kompakter, scharfer Doppelboden ueber wenige Kerzen (klassisches W).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS boden_typ TEXT;
-- guter_spot_kauf: Signal ist (noch) kein valides, regelkonformes MTF-Setup (z.B. nur
-- ein einzelnes 1W/2W-Signal ohne Bestaetigung auf weiteren Timeframes), waere aber im
-- Nachhinein trotzdem ein guter Spot-Einkaufspreis gewesen - unabhaengig davon, ob es
-- am Ende der absolute Boden war. Getrennt von regelkonform/status, damit man spaeter
-- auswerten kann, wie oft "kein regelkonformes Setup, aber guter Spot-Preis" zutrifft.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS guter_spot_kauf BOOLEAN NOT NULL DEFAULT false;
-- spot_kauf_preis: optionale Notiz zum Spot-Einkaufspreis (Freitext statt NUMERIC, da
-- Colin hier oft auch kurz einen Bereich/Kommentar notieren will, nicht nur eine Zahl).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS spot_kauf_preis TEXT;
-- news: eigenes, von "details" getrenntes Freitext-Feld fuer kurze Markt-News zu einem
-- Trade (bisher stand alles zusammen im "Details"-Feld der Trade-Gesamtansicht - Colins
-- Wunsch, das zu trennen). Wie "details" wird derselbe Text beim Speichern in ALLE
-- Signale desselben Trades geschrieben (siehe wl-trade-gesamt-save in app.js), bislang
-- nur fuer die Bottom-Events-Seite sichtbar (STRATEGIE === 'double_bottom').
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS news TEXT;
-- ziel_datum: Tag, an dem das Preisziel bzw. 3R erreicht wurde. Gilt pro TRADE: wie
-- details/news wird es in alle Signale derselben Trade-ID geschrieben. Die Dauer in Tagen
-- rechnet das Frontend ab dem fruehesten Signal des Trades (wlZielTage in app.js).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS ziel_datum DATE;
-- Umbau 22.11.2026 (Colin): Trade-Felder (Ergebnis, Regelkonform, Note, MTF, Entry, Ausgang,
-- Zielmethode, Kursverlauf, Frueh-Entry ...) werden in der Trade-Gesamtansicht EINMAL gepflegt
-- und in alle Signale derselben Trade-ID geschrieben. Pro Signal bleibt nur die Chart-Struktur
-- plus signal_rolle: vorsignal (vor dem Entry) | entry (Signal, bei dem eingestiegen wird)
-- | bestaetigung (kam nach dem Entry dazu).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS signal_rolle TEXT;
-- Frueh-Entry-Test: waere ein Entry schon moeglich gewesen, als 1 TF bestaetigt und das 2. TF
-- sichtbar, aber noch unbestaetigt war? + dessen hypothetisches Ergebnis (Vergleich in der Auswertung).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS frueh_entry_moeglich BOOLEAN;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS frueh_entry_ergebnis TEXT;
-- ziel_text: Freitext fuer Zielmethode "Manuelles Ziel" (welches Ziel genau).
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS ziel_text TEXT;
-- FVG (25.11.2026): ein FVG-Eintrag buendelt mehrere Timeframe-Signale mit genauer Uhrzeit,
-- z.B. [{"tf":"15m","zeit":"10:15"},{"tf":"30m","zeit":"10:30"}]; tf enthaelt dann "15m + 30m".
-- entry_zeit = Entry-Zeitpunkt (YYYY-MM-DDTHH:MM), sl_tf = Timeframe der Vektor-Kerze fuer den Stop-Loss.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS fvg_signale JSONB;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS entry_zeit TEXT;
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS sl_tf TEXT;
-- vektor_tfs: Timeframes mit ordentlicher Vektor-Bruchkerze, z.B. ["5m","15m","1H"]
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS vektor_tfs JSONB;
-- rr: geplantes Risk:Reward des Trades (FVG: Minimum 3R, z.B. 4 bei gutem TP-Ziel)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS rr NUMERIC;
-- exit_zeit: wann der Trade in TP / SL / Break-even gelaufen ist (YYYY-MM-DDTHH:MM)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS exit_zeit TEXT;

-- Trading-Log: Verlauf von Entry/SL/TP-Anpassungen je Trade, damit man im Nachhinein
-- sehen kann, wie eine Position im Zeitverlauf nachjustiert wurde (z.B. SL hochgezogen).
CREATE TABLE IF NOT EXISTS trade_events (
  id SERIAL PRIMARY KEY,
  trade_id INTEGER NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  field TEXT NOT NULL CHECK (field IN ('entry','sl','tp')),
  value NUMERIC NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Freitext-Anmerkung fuer manuell (per Claude, wenn Colin einen neuen Screenshot
  -- schickt) eingetragene Punkte, z.B. "Teilverkauf 50% bei 1.42" oder "Position
  -- aufgestockt". Bei automatisch vom Trigger geloggten Aenderungen bleibt sie leer.
  note TEXT
);
CREATE INDEX IF NOT EXISTS idx_trade_events_trade ON trade_events (trade_id, field, changed_at);

-- Automatisches Protokollieren: jede tatsaechliche Aenderung an entry1/entry2/sl/tp wird als
-- neuer Trade-Event gespeichert - egal ob sie ueber das Dashboard-Formular oder per direktem
-- SQL-Update (z.B. wenn Colin einen Screenshot schickt und die Position von Hand angepasst
-- wird) passiert. Beim Anlegen eines Trades wird der Startwert gleich als erster Punkt
-- gespeichert, sonst haette das Log am Anfang keine Linie zum Einzeichnen. entry2 (zweiter
-- Einstieg/Nachkauf) faellt mit unter 'entry', damit die Entry-Linie auch Nachkaeufe zeigt.
CREATE OR REPLACE FUNCTION trg_trade_log_change() RETURNS trigger AS $$
BEGIN
  IF NEW.entry1 IS NOT NULL AND NEW.entry1 IS DISTINCT FROM OLD.entry1 THEN
    INSERT INTO trade_events (trade_id, field, value) VALUES (NEW.id, 'entry', NEW.entry1);
  END IF;
  IF NEW.entry2 IS NOT NULL AND NEW.entry2 IS DISTINCT FROM OLD.entry2 THEN
    INSERT INTO trade_events (trade_id, field, value) VALUES (NEW.id, 'entry', NEW.entry2);
  END IF;
  IF NEW.sl IS NOT NULL AND NEW.sl IS DISTINCT FROM OLD.sl THEN
    INSERT INTO trade_events (trade_id, field, value) VALUES (NEW.id, 'sl', NEW.sl);
  END IF;
  IF NEW.tp IS NOT NULL AND NEW.tp IS DISTINCT FROM OLD.tp THEN
    INSERT INTO trade_events (trade_id, field, value) VALUES (NEW.id, 'tp', NEW.tp);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trades_log_change ON trades;
CREATE TRIGGER trades_log_change AFTER UPDATE ON trades FOR EACH ROW EXECUTE FUNCTION trg_trade_log_change();

CREATE OR REPLACE FUNCTION trg_trade_log_initial() RETURNS trigger AS $$
BEGIN
  IF NEW.entry1 IS NOT NULL THEN INSERT INTO trade_events (trade_id, field, value, changed_at) VALUES (NEW.id, 'entry', NEW.entry1, NEW.opened_at); END IF;
  IF NEW.entry2 IS NOT NULL THEN INSERT INTO trade_events (trade_id, field, value, changed_at) VALUES (NEW.id, 'entry', NEW.entry2, NEW.opened_at); END IF;
  IF NEW.sl IS NOT NULL THEN INSERT INTO trade_events (trade_id, field, value, changed_at) VALUES (NEW.id, 'sl', NEW.sl, NEW.opened_at); END IF;
  IF NEW.tp IS NOT NULL THEN INSERT INTO trade_events (trade_id, field, value, changed_at) VALUES (NEW.id, 'tp', NEW.tp, NEW.opened_at); END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trades_log_initial ON trades;
CREATE TRIGGER trades_log_initial AFTER INSERT ON trades FOR EACH ROW EXECUTE FUNCTION trg_trade_log_initial();

-- Trading-Log: Screenshots statt automatisch gezeichnetem Chart. Colin zeichnet seine
-- Analyse (Entry/SL/TP, Marken) selbst in TradingView ein, macht einen Screenshot und
-- laedt den hier hoch - das ersetzt den Versuch, TradingView im Dashboard nachzubauen.
CREATE TABLE IF NOT EXISTS trade_screenshots (
  id SERIAL PRIMARY KEY,
  trade_id INTEGER NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  image_data BYTEA NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_trade_screenshots_trade ON trade_screenshots (trade_id, uploaded_at);
-- deleted_at: weiches Loeschen wie bei den anderen Tabellen (Rueckgaengig-Toast), damit ein
-- versehentlich geloeschter Screenshot nicht sofort unwiderruflich weg ist.
ALTER TABLE trade_screenshots ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
-- sort_order: Drag&Drop-Reihenfolge der Bilder (Colin will eine falsche Upload-
-- Reihenfolge korrigieren koennen, ohne Bilder loeschen+neu hochladen zu muessen).
-- NULL = noch nie umsortiert, faellt per "NULLS LAST" ans Ende hinter die bereits
-- einsortierten Bilder und faellt dann auf uploaded_at/id zurueck (altes Verhalten).
ALTER TABLE trade_screenshots ADD COLUMN IF NOT EXISTS sort_order INTEGER;

-- Bottom-Events-Screenshots: analog zu trade_screenshots, damit man bei einem Watchlist-
-- Signal ebenfalls eigene TradingView-Screenshots ablegen kann (zu viele/falsche lassen
-- sich ueber die dazugehoerige DELETE-Route wieder entfernen).
CREATE TABLE IF NOT EXISTS watchlist_screenshots (
  id SERIAL PRIMARY KEY,
  signal_id INTEGER NOT NULL REFERENCES watchlist_signals(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  image_data BYTEA NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_watchlist_screenshots_signal ON watchlist_screenshots (signal_id, uploaded_at);
ALTER TABLE watchlist_screenshots ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
-- sort_order: siehe trade_screenshots weiter oben, gleiches Prinzip.
ALTER TABLE watchlist_screenshots ADD COLUMN IF NOT EXISTS sort_order INTEGER;

-- Monatliche Ausgaben/Einnahmen-Uebersicht (eigene Seite, Kreisdiagramm wie bei den
-- "Zeig mir deine Ausgaben"-YouTube-Videos). typ: einkommen | ausgabe | sparen.
-- frequency: monthly | yearly (jaehrliche Posten wie Kfz-Steuer werden im UI auf den
-- Monat umgerechnet). Validierung der beiden Felder erfolgt in JS (routes/expenses.js),
-- wie bei den anderen Enum-aehnlichen Feldern in diesem Projekt.
CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  label TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly',
  typ TEXT NOT NULL DEFAULT 'ausgabe',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
-- gruppe: optionale lose Gruppierung innerhalb von "Ausgabe"/"Sparen" (z.B. "Abos" fuer
-- Spotify/Apple Cloud/Claude) - fasst die Posten in der Liste nur optisch/eingezogen
-- zusammen, rechnet sie aber NICHT zu einer Summe zusammen (jeder Posten bleibt einzeln
-- sichtbar, inkl. im Kreisdiagramm).
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS gruppe TEXT;

-- fear_greed: Crypto Fear & Greed Index (0-100) zum Zeitpunkt des Signals - optional, nicht bei
-- jedem Signal/Asset relevant (Colin: z.B. 16 = extreme Angst am Signal vom 30.06.). Dient der
-- Auswertung, ob Boeden eher bei extremer Angst entstehen.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS fear_greed INTEGER;

-- Kontoumsaetze (Revolut-Kontoauszug als CSV importiert) fuer die Ausgaben-Analyse. Nur die
-- Rohdaten werden gespeichert; die Kategorie wird beim Auslesen aus lib/bankKategorien.js,
-- den eigenen Haendler-Regeln (bank_regeln) bzw. einer manuellen Zuordnung (kategorie) bestimmt.
-- hash verhindert Doppelimporte, wenn sich Auszuege ueberschneiden.
CREATE TABLE IF NOT EXISTS bank_transactions (
  id SERIAL PRIMARY KEY,
  datum DATE NOT NULL,
  beschreibung TEXT NOT NULL,
  bank_kategorie TEXT,
  betrag NUMERIC NOT NULL,
  waehrung TEXT NOT NULL DEFAULT 'EUR',
  konto TEXT,
  kategorie TEXT,
  hash TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bank_tx_datum ON bank_transactions (datum);
CREATE TABLE IF NOT EXISTS bank_regeln (
  id SERIAL PRIMARY KEY,
  muster TEXT UNIQUE NOT NULL,
  kategorie TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- market_events: News und Aussagen bekannter Personen mit exaktem Zeitpunkt, fuer die
-- BTC-Timeline auf der News-Seite (zweiter Reiter). kind = 'news' (Marker oben) oder
-- 'person' (Marker unten); sentiment = 'pos' | 'neg' (gruener/roter Strich). Wird NICHT
-- wie die news-Tabelle bei jedem Update geleert - die Historie soll bleiben.
CREATE TABLE IF NOT EXISTS market_events (
  id SERIAL PRIMARY KEY,
  ts TIMESTAMPTZ NOT NULL,
  kind TEXT NOT NULL DEFAULT 'news',
  person TEXT,
  title TEXT NOT NULL,
  details TEXT,
  sentiment TEXT NOT NULL DEFAULT 'pos',
  url TEXT,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- boden_1h: bei 4H-Signalen - gab es zusaetzlich einen Boden auf dem 1H-Timeframe? ('ja'/'nein', NULL = nicht angegeben)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS boden_1h TEXT;

-- level_gruppe: pro Signal A/B/C/D - Signale eines Trades mit gleichem Buchstaben liegen auf demselben Pivot-Level (ersetzt mtf_gleiches_level)
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS level_gruppe TEXT;

-- level_bruch: Staerke des zwischenzeitlichen Level-Bruchs ('minimal' = Close nur knapp unter dem
-- Pivot, 'deutlich' = Close klar darunter). NULL bei level_gebrochen_gehalten=true = Staerke offen.
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS level_bruch TEXT;

-- mtf_signale: MTF-Bottoms (15m/30m/1H) je Timeframe {tf, level, zeit, status, frueh}
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS mtf_signale JSONB;

-- entry_order: wie der Entry ausgefuehrt wurde ('limit' | 'market')
ALTER TABLE watchlist_signals ADD COLUMN IF NOT EXISTS entry_order TEXT;
