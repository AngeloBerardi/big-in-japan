# Big in Japan

Sito compagno del viaggio Tokyo, terme e Kyoto (26 dicembre 2026 – 9 gennaio 2027).

- `index.html`, `app.js`: l'app (Leaflet, nessuna build).
- `data/viaggio.json`: programma giorno per giorno. Niente codici di prenotazione qui: il repository è pubblico.
- `data/stazioni.json`: stazioni e linee di Tokyo, Kyoto e Nara da [open-data-jp-railway-stations](https://github.com/piuccio/open-data-jp-railway-stations).
- Proposte e pollici: Firebase Realtime Database, percorso `viaggi/<chiave>`. La chiave è in `app.js`, quindi questi dati vanno considerati leggibili da chiunque trovi il repository.
- Documenti, codici, avvisi e segnalazioni: ramo segreto `viaggi/<ramo>`, vedi sotto.

Mappe © OpenStreetMap, CARTO, Esri, OpenRailwayMap. Foto da Wikipedia e Wikimedia Commons.

## App Android

`android/` è un contenitore a tutto schermo (WebView, senza barra dell'indirizzo) che apre il sito. Il workflow `.github/workflows/android.yml` la compila a ogni modifica di `android/` e la pubblica nella release `android`:
https://github.com/AngeloBerardi/big-in-japan/releases/download/android/big-in-japan.apk

La chiave di firma non è nel repository: il workflow usa i segreti `ANDROID_KEYSTORE` e `ANDROID_KEYSTORE_PASSWORD` se ci sono, altrimenti la release in bozza `firma` (la vede solo chi può scrivere qui). Non pubblicarla e non cancellarla: con un'altra chiave l'app andrebbe reinstallata.

L'app è solo un contenitore: ogni modifica al sito arriva a tutti alla prima apertura con la rete. Il ponte `BIJAndroid` offre già file, fotocamera, «Condividi», luminosità, notifiche e aggiornamento di sé stessa (`Aggiorna.java`: legge `versione:` nelle note della release `android`). Toccate `android/` solo se serve davvero.

## Password, documenti e avvisi

Il repository è pubblico: biglietti, QR, codici di prenotazione e carte d'imbarco non vanno mai qui in chiaro, nemmeno nei commit o nei log delle Actions.

- Si entra una volta sola con la password del gruppo (mai scritta qui). `data/ingresso.bin` contiene, cifrati con la password, la chiave AES-GCM e il ramo segreto del database: `cifra.js` li ricava con PBKDF2. I vecchi link `#gruppo=…` valgono ancora.
- Il file è pubblico e la password è corta: tiene fuori i curiosi, non chi ci prova sul serio. Per cambiarla: `python3 tools/cifra-documenti.py --password`.
- `data/documenti.bin`: biglietti fissi, cifrati con `tools/cifra-documenti.py`.
- `viaggi/<ramo>/documenti` e `file`: documenti caricati dall'app, con file e note cifrati sul telefono.
- `viaggi/<ramo>/commenti/avvisi`: avvisi al gruppo (in cima all'app per 12 ore; la posizione è l'ultima riga, `@lat,lng`).
- `viaggi/<ramo>/commenti/app`: problemi e idee sull'app. Le risposte stanno in `data/risposte.json`: `{"<id>": {"stato": "fatta|lavoro|no|domanda", "testo": "…"}}`.
- `viaggi/<ramo>/spunte/<id tappa>`: stato e codice delle prenotazioni. La tappa sta tra le proposte, senza codice.
- Quello che si scrive senza rete resta in `bij:coda-gen` e parte da solo.

## Aggiornamenti

Il repository deve restare pubblico: con il piano gratuito GitHub spegne Pages se diventa privato, e l'app smette di aprirsi. Per riaccenderlo: Settings > Pages > Deploy from a branch > `main` > `/ (root)`, poi un push.

Quello che va su `main` arriva da solo a tutti: l'app controlla all'apertura, quando torna in primo piano, quando torna la rete e ogni 30 minuti, poi si ricarica se nessuno sta scrivendo o mostrando un biglietto.

## Tema chiaro e scuro

Si sceglie in Info → Tema e resta sul telefono (`bij:tema`: `chiaro`, `scuro`, `auto`; di base chiaro). Le regole sono in cima a `index.html` (`TEMA`), i colori nelle variabili di `:root[data-tema=scuro]`.

- L'automatico segue il telefono nel browser; nell'app va a orario (17–7), perché la WebView dichiara sempre il tema chiaro.
- Testo su fondo pieno: `--on-ink` sopra `--ink`, bianco sopra `--ver-f`, `--ok-f`, `--no-f`. Mai `#fff` sopra `--ink`.
- I biglietti (`#bigl`, `.kippu`) restano sempre chiari: il QR deve leggersi ai tornelli.
- La mappa passa a «Notte»; la scelta fatta col tema scuro si ricorda a parte (`bij:stile-notte`).

## Spese

- `spese.js`: conti puri. `scontrini.js`: dal testo di uno scontrino o di uno screenshot a importo, valuta, data, nome, voci o elenco di movimenti; la lettura usa tesseract.js in `vendor/ocr/` (inglese e giapponese), sul telefono e anche senza rete.
- Nel database le spese restano in EUR o JPY. Un'altra valuta si salva convertita in euro, con l'originale in fondo alla nota: `testo§{"v":"USD","i":45,"c":1.085,"f":1}` (`f`: c'è la foto dello scontrino, cifrata in `file/sp-<id>` nel ramo segreto).
- Le spese scritte senza rete restano in `bij:coda-spese` e partono da sole.
- `vendor/` sta in una cache a parte (`bij-vendor-1`): se cambiate una libreria, cambiate quel nome.

A ogni modifica del sito aumentate `V` in `sw.js` e lanciate `python test/e2e.py`.

Design rifinito con il metodo [unslop](https://github.com/heydamir/unslop) di Damir Sokolovsky (CC BY 4.0).
