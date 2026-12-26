# Big in Japan

Sito compagno del viaggio Tokyo, terme e Kyoto (26 dicembre 2026 – 9 gennaio 2027).

- `index.html`, `app.js`: l'app (Leaflet, nessuna build).
- `data/viaggio.json`: programma giorno per giorno. Niente codici di prenotazione qui: il repository è pubblico.
- `data/stazioni.json`: stazioni e linee di Tokyo, Kyoto e Nara da [open-data-jp-railway-stations](https://github.com/piuccio/open-data-jp-railway-stations).
- Proposte e pollici: Firebase Realtime Database, percorso `viaggi/<chiave>`. La chiave è in `app.js`, quindi questi dati vanno considerati leggibili da chiunque trovi il repository.
- Documenti e richieste: ramo segreto `viaggi/<ramo>`, vedi sotto.

Mappe © OpenStreetMap, CARTO, Esri, OpenRailwayMap. Foto da Wikipedia e Wikimedia Commons.

## App Android

`android/` è un contenitore a tutto schermo (WebView, senza barra dell'indirizzo) che apre il sito. Il workflow `.github/workflows/android.yml` la compila a ogni modifica di `android/` e la pubblica nella release `android`:
https://github.com/AngeloBerardi/big-in-japan/releases/download/android/big-in-japan.apk

La chiave di firma non è nel repository: il workflow usa i segreti `ANDROID_KEYSTORE` e `ANDROID_KEYSTORE_PASSWORD` se ci sono, altrimenti la release in bozza `firma` (la vede solo chi può scrivere qui). Non pubblicarla e non cancellarla: con un'altra chiave l'app andrebbe reinstallata.

L'app è solo un contenitore: ogni modifica al sito arriva a tutti alla prima apertura con la rete. Il ponte `BIJAndroid` offre già file, fotocamera, «Condividi», luminosità, notifiche e aggiornamento di sé stessa (`Aggiorna.java`: legge `versione:` nelle note della release `android`). Toccate `android/` solo se serve davvero.

## Documenti e codice del gruppo

Il repository è pubblico: biglietti, QR, codici di prenotazione e carte d'imbarco non vanno mai qui in chiaro, nemmeno nei commit o nei log delle Actions.

- Si entra toccando il link del gruppo (`#gruppo=…`), che contiene il codice. Dal codice (12 caratteri, mai scritto qui) `cifra.js` ricava la chiave AES-GCM e il ramo segreto del database.
- `data/documenti.bin`: biglietti fissi, cifrati con `tools/cifra-documenti.py`.
- `viaggi/<ramo>/documenti` e `file`: documenti caricati dall'app, con file e note cifrati sul telefono.
- `viaggi/<ramo>/richieste`: modifiche chieste dal gruppo. Le risposte stanno in `data/risposte.json`: `{"<id>": {"stato": "fatta|lavoro|no|domanda", "testo": "…"}}`.

## Spese

- `spese.js`: conti puri. `scontrini.js`: dal testo di uno scontrino o di uno screenshot a importo, valuta, data, nome, voci o elenco di movimenti; la lettura usa tesseract.js in `vendor/ocr/` (inglese e giapponese), sul telefono e anche senza rete.
- Nel database le spese restano in EUR o JPY. Un'altra valuta si salva convertita in euro, con l'originale in fondo alla nota: `testo§{"v":"USD","i":45,"c":1.085,"f":1}` (`f`: c'è la foto dello scontrino, cifrata in `file/sp-<id>` nel ramo segreto).
- Le spese scritte senza rete restano in `bij:coda-spese` e partono da sole.
- `vendor/` sta in una cache a parte (`bij-vendor-1`): se cambiate una libreria, cambiate quel nome.

A ogni modifica del sito aumentate `V` in `sw.js` e lanciate `python test/e2e.py`.

Design rifinito con il metodo [unslop](https://github.com/heydamir/unslop) di Damir Sokolovsky (CC BY 4.0).
