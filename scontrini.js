'use strict';
/* Dal testo letto in una foto o in uno screenshot alla spesa: totale, valuta, data, negozio, voci, oppure un elenco di movimenti.
   Conti puri, senza interfaccia (prove in test/scontrini.test.js). La lettura delle immagini è in fondo: tesseract.js sul telefono, niente esce di qui. */
(function (g) {
  const VALUTE = { EUR: ['€', 'Euro', 2], JPY: ['¥', 'Yen', 0], USD: ['$', 'Dollari USA', 2], GBP: ['£', 'Sterline', 2], CHF: ['CHF', 'Franchi svizzeri', 2], KRW: ['₩', 'Won', 0], CNY: ['CN¥', 'Yuan', 2], HKD: ['HK$', 'Dollari di Hong Kong', 2], TWD: ['NT$', 'Dollari di Taiwan', 0], THB: ['฿', 'Baht', 2], SGD: ['S$', 'Dollari di Singapore', 2], AUD: ['A$', 'Dollari australiani', 2] };
  const SIMB = { '€': 'EUR', EUR: 'EUR', EURO: 'EUR', '¥': 'JPY', JPY: 'JPY', '円': 'JPY', US$: 'USD', $: 'USD', USD: 'USD', '£': 'GBP', GBP: 'GBP', CHF: 'CHF', '₩': 'KRW', KRW: 'KRW', '원': 'KRW', 'CN¥': 'CNY', CNY: 'CNY', RMB: 'CNY', '元': 'CNY', HK$: 'HKD', HKD: 'HKD', NT$: 'TWD', TWD: 'TWD', '฿': 'THB', THB: 'THB', S$: 'SGD', SGD: 'SGD', A$: 'AUD', AUD: 'AUD' };
  const CUR = 'HK\\$|NT\\$|US\\$|S\\$|A\\$|CN¥|€|¥|\\$|£|₩|฿|円|元|원|EURO?|JPY|USD|GBP|CHF|KRW|CNY|RMB|HKD|TWD|THB|SGD|AUD';
  const NUM = "\\d{1,3}(?:[.,'’]\\s?\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d{1,2})?(?!\\d)";
  const TOT = /合計|総計|総額|お会計|ご請求|領収金額|お支払い?金額|\bTOTAL[EI]?\b|IMPORTO (TOTALE|PAGATO)|DA PAGARE|HAI PAGATO|YOU PAID|AMOUNT (PAID|DUE)/i;
  const NO = /小計|SUB\s?-?\s?TOTAL|消費税|内税|外税|税額|税率|\bTAX\b|\bIVA\b|IMPONIBILE|釣|\bCHANGE\b|\bRESTO\b|預|現金|CONTANT|\bCASH\b|残高|\bSALDO\b|BALANCE|ポイント|\bPOINTS?\b|\bPUNTI\b|対象|割引|値引|SCONTO|DISCOUNT|電話|\bTEL\b|登録|COMMISSION|\bFEE\b/i;
  const RICEVUTA = /小計|消費税|内税|対象|領収|レシート|お釣|お預|点数|電話|\bTEL\b|SUB\s?-?\s?TOTAL|\bIVA\b|SCONTRINO|DOCUMENTO COMMERCIALE|RECEIPT|\bTAX\b/i;
  const VUOTI = /^(stato|status|carta|card|tasso|exchange|rate|completat|completed|in attesa|pending|transazion|transaction|moviment|attivit|activity|dettagl|detail|note?\b|categori|visa|mastercard|maestro|apple pay|google pay|pagament|payment|pagato|paid|indietro|fatto|done|condivid|share|scarica|download|ricevuta|receipt|aggiungi|add\b|dividi|split|saldo|balance|bilancio|cerca|search|conto\b|account|home\b|hub\b|invia|commission|fee\b|nessuna|no fee|importo|amount|totale|total|data\b|date\b|ora\b|time\b|oggi|ieri|today|yesterday|riferimento|reference|id\b|numero|number|contatta|get help|help|assistenza|escludi|altro\b|more\b)/i;
  const NOTI = [
    [/セブン|7.?eleven|seven.?eleven/i, '7-Eleven', 'cibo'], [/ファミリ.?マ.?ト|fami[l1i]y.?mart/i, 'FamilyMart', 'cibo'], [/ロ.ソン|\blawson/i, 'Lawson', 'cibo'], [/ミニストップ|ministop/i, 'Ministop', 'cibo'],
    [/スタ.バックス|starbucks/i, 'Starbucks', 'cibo'], [/マクドナルド|mcdonald/i, "McDonald's", 'cibo'], [/一蘭|ichiran/i, 'Ichiran', 'cibo'], [/一風堂|ippudo/i, 'Ippudo', 'cibo'], [/すき家|sukiya\b/i, 'Sukiya', 'cibo'], [/吉野家|yoshinoya/i, 'Yoshinoya', 'cibo'], [/松屋|matsuya\b/i, 'Matsuya', 'cibo'], [/サイゼリヤ|saizeriya/i, 'Saizeriya', 'cibo'], [/スシロ|sushiro/i, 'Sushiro', 'cibo'], [/くら寿司|kura.?sushi/i, 'Kura Sushi', 'cibo'], [/魚べい|uobei/i, 'Uobei', 'cibo'], [/ドト.ル|doutor/i, 'Doutor', 'cibo'],
    [/ドン.?キホ.?テ|don.?quijote|\bdonki/i, 'Don Quijote', 'shopping'], [/ユニクロ|uniqlo/i, 'Uniqlo', 'shopping'], [/無印良品|\bmuji\b/i, 'Muji', 'shopping'], [/ダイソ|daiso/i, 'Daiso', 'shopping'], [/ヨドバシ|yodobashi/i, 'Yodobashi Camera', 'shopping'], [/ビックカメラ|bic.?camera/i, 'Bic Camera', 'shopping'], [/ポケモンセンタ|pok[eé]mon.?center/i, 'Pokémon Center', 'shopping'], [/マツモトキヨシ|matsumoto.?kiyoshi/i, 'Matsumoto Kiyoshi', 'shopping'],
    [/チームラボ|team.?lab/i, 'teamLab', 'attivita'], [/スカイツリ|skytree/i, 'Tokyo Skytree', 'attivita'],
    [/\bsuica\b|\bpasmo\b|\bicoca\b/i, 'Ricarica Suica', 'trasporti'], [/東京メトロ|tokyo.?metro/i, 'Tokyo Metro', 'trasporti'], [/タクシ|\btaxi\b|\buber\b|\bdidi\b/i, 'Taxi', 'trasporti'], [/JR東日本|JR東海|JR西日本|\bjr.?(east|west|central)\b/i, 'JR', 'trasporti']
  ];
  const TIPI = [[/ラ.メン|らーめん|つけ麺|中華そば/, 'Ramen', 'cibo'], [/寿司|鮨|すし/, 'Sushi', 'cibo'], [/居酒屋/, 'Izakaya', 'cibo'], [/焼肉/, 'Yakiniku', 'cibo'], [/珈琲|カフェ|コ.ヒ/, 'Caffè', 'cibo'], [/うどん|そば/, 'Udon e soba', 'cibo'], [/薬局|ドラッグ/, 'Farmacia', 'shopping'], [/拝観|入場|入館/, 'Ingresso', 'attivita'], [/ホテル|旅館/, 'Hotel', 'alloggio'], [/食堂|レストラン|定食/, 'Ristorante', 'cibo'], [/ス.パ/, 'Supermercato', 'cibo']];
  const CATP = [['trasporti', /taxi|uber|metro\b|suica|pasmo|icoca|shinkansen|tren[oi]|\bbus\b|autobus|limousine|benzina|parchegg|aere[oi]|volo|traghett|noleggi|monorotaia|monorail|deposito bagagli|coin locker/i], ['alloggio', /hotel|ryokan|airbnb|booking|ostello|hostel|tassa di soggiorno|alloggi/i], ['attivita', /teamlab|muse[oi]|museum|tempi[oi]|santuario|ingress|bigliett|onsen|sent[oō]\b|karaoke|disney|universal|tower|torre|skytree|escursion|\btour\b|sala giochi|arcade|gigo|cinema|kimono|partita|stadio|sauna|concerto|discotec|\bclub\b/i], ['shopping', /uniqlo|quijote|donki|bic camera|yodobashi|pok[eé]mon|souvenir|regal|\bmuji\b|daiso|\bloft\b|\bhands\b|nintendo|animate|farmaci|negozio|maglie|vestit|scarpe|manga|sim\b|esim/i], ['cibo', /ristor|ramen|sushi|cena|pranzo|colazion|\bbar\b|caff|coffee|izakaya|konbini|eleven|lawson|family\s?mart|gelat|birr|vino|sak[eè]|starbucks|mcdonald|yoshinoya|sukiya|matsuya|udon|soba|tempura|yakitori|yakiniku|gyoza|takoyaki|okonomiyaki|spesa|supermercat|snack|panin|pizza|dolc|matcha|bevande|acqua|aperitiv|cocktail|autogrill|ichiran|uobei/i]];

  /* «1.234,50», «5,880», «2 320»: il separatore seguito da tre cifre è delle migliaia */
  function numero(t, valuta) {
    let s = String(t == null ? '' : t).normalize('NFKC').replace(/[\s'’]/g, '').replace(/[^\d.,-]/g, '');
    const neg = s[0] === '-'; s = s.replace(/-/g, ''); if (!/\d/.test(s)) return NaN;
    const m = s.match(/^(.*?)(?:[.,](\d{0,2}))?$/), dec = m[2] || '', int = (m[1] || '0').replace(/[.,]/g, '');
    const v = (VALUTE[valuta] || VALUTE.EUR)[2] === 0 ? +int : +(int + '.' + (dec || '0'));
    return neg ? -v : v;
  }
  const pulisci = r => r.normalize('NFKC').replace(/[−–—]/g, '-').replace(/\\/g, '¥').replace(/(^|[^A-Za-z])[YyV]\s?¥/g, '$1¥').replace(/(^|[^A-Za-z])[Yy](?=\s?\d)/g, '$1¥')
    .replace(/([\u3040-\u30ff\u4e00-\u9fff])\s+(?=[\u3040-\u30ff\u4e00-\u9fff])/g, '$1').replace(/\s+/g, ' ').trim();
  const MESI = { gen: 1, jan: 1, feb: 2, mar: 3, apr: 4, mag: 5, may: 5, giu: 6, jun: 6, lug: 7, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, ott: 10, oct: 10, nov: 11, dic: 12, dec: 12 };
  const iso = (a, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
  const sposta = (o, n) => { const d = new Date(o + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  function trovaData(r, oggi) {
    let m;
    const anno = (mm, dd) => { const a = +oggi.slice(0, 4), t = Date.parse(oggi); return [a - 1, a, a + 1].map(y => iso(y, mm, dd)).filter(Boolean).sort((x, y) => Math.abs(Date.parse(x) - t) - Math.abs(Date.parse(y) - t))[0] || ''; };
    if (m = r.match(/(20\d\d)\s?[年/.-]\s?(\d{1,2})\s?[月/.-]\s?(\d{1,2})/)) return iso(+m[1], +m[2], +m[3]);
    if (m = r.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d|\d\d)\b/)) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; if (m[3].length === 2 && +m[1] >= 25 && +m[1] <= 28 && +m[3] > 28) return iso(2000 + +m[1], +m[2], +m[3]); return +m[2] > 12 ? iso(y, +m[1], +m[2]) : iso(y, +m[2], +m[1]); }
    if (m = r.match(/\b(\d{1,2})\s?月\s?(\d{1,2})\s?日/)) return anno(+m[1], +m[2]);
    if (m = r.match(/\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?(?:\s+(20\d\d))?/i)) { const k = MESI[m[2].toLowerCase()]; if (k) return m[3] ? iso(+m[3], k, +m[1]) : anno(k, +m[1]); }
    if (m = r.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})\b(?:,?\s+(20\d\d))?/i)) { const k = MESI[m[1].toLowerCase()]; if (k) return m[3] ? iso(+m[3], k, +m[2]) : anno(k, +m[2]); }
    if (/^\W*(oggi|today)\b/i.test(r)) return oggi;
    if (/^\W*(ieri|yesterday)\b/i.test(r)) return sposta(oggi, -1);
    return '';
  }
  const maschera = r => r.replace(/(20\d\d)\s?[年/.-]\s?\d{1,2}\s?[月/.-]\s?\d{1,2}日?/g, ' ').replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, ' ').replace(/\d{1,2}\s?月\s?\d{1,2}\s?日/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ').replace(/\b0\d{1,4}-\d{1,4}-\d{3,4}\b/g, ' ').replace(/\d+([.,]\d+)?\s?%/g, ' ').replace(/\b\d+-\d+(-\d+)?\b(?!\s?(€|円))/g, ' ');
  const lettere = s => (s.match(/[A-Za-zÀ-ÿ\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;

  function righe(testo, base) {
    const re = new RegExp(`([-+]?)\\s?(${CUR})?\\s?([-+]?)\\s?(${NUM})\\s?(${CUR})?(?![A-Za-z])`, 'gi');
    return String(testo || '').split(/\r?\n/).map(pulisci).filter(r => r).map(t => {
      const m = maschera(t), am = []; let x, nome = m;
      re.lastIndex = 0;
      while ((x = re.exec(m))) {
        const s = (x[2] || x[5] || '').toUpperCase(), v = SIMB[s] || '', segno = x[1] || x[3] || '';
        if (!v && x[4].replace(/\D/g, '').length > 7) continue;
        const val = numero(x[4], v || base), dec = /[.,]\d{2}$/.test(x[4]), mig = /[.,]\s?\d{3}(\D|$)/.test(x[4]), fine = !/[A-Za-z\u3040-\u9fff\d]{3}/.test(m.slice(re.lastIndex).replace(/軽|税|\*/g, ''));
        if (val > 0) am.push({ v, val, segno, forte: !!v || (segno && dec), debole: fine && (dec || mig || val >= 10), grezzo: x[4], i: x.index });
        nome = nome.replace(x[0], ' ');
      }
      nome = nome.replace(/[|_~^*=<>{}[\]]+/g, ' ').replace(/\s+/g, ' ').replace(/^[^A-Za-z0-9À-ÿ\u3040-\u30ff\u4e00-\u9fff]+|[^A-Za-z0-9À-ÿ\u3040-\u30ff\u4e00-\u9fff)]+$/g, '').trim();
      return { t, am, nome };
    });
  }
  function noto(t) { const c = t.replace(/[^\S\n]+/g, ' '), u = t.replace(/[^\S\n]+/g, ''); for (const [re, n, k] of NOTI) if (re.test(c) || (!re.source.includes('\\b') && re.test(u))) return { titolo: n, cat: k }; return null; }
  /* «SUSHI ZANMAI TSUKIJI» diventa «Sushi Zanmai Tsukiji» */
  const garbo = t => t.length > 4 && t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? t.toLowerCase().replace(/(^|[\s('’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s+(Spa|Srl|Snc|Sas|Kk)$/, '') : t;
  function categoria(t) { const n = noto(t); if (n) return n.cat; for (const [k, re] of CATP) if (re.test(t)) return k; return ''; }
  const nomeBuono = s => lettere(s) >= 3 && !VUOTI.test(s) && !NO.test(s) && !TOT.test(s) && !/東京都|京都市|大阪市|[都道府県].*[区市]|〒|領収|レシート|P\.?\s?IVA|^(via|viale|piazza)\s|https?:|www\./i.test(s);

  function capisci(testo, opz) {
    const oggi = (opz && opz.oggi) || new Date().toISOString().slice(0, 10), giap = /[\u3040-\u30ff]|円|合計/.test(testo) || /¥|\\\d/.test(testo) && !/€/.test(testo);
    const base = giap ? 'JPY' : (opz && opz.valuta) || 'EUR', L = righe(testo, base), tutto = L.map(r => r.t).join('\n');
    const out = { tipo: 'singolo', valuta: base, totale: 0, euro: 0, data: '', titolo: '', cat: '', voci: [], altri: [], movimenti: [] };
    let tasso = 0;
    L.forEach(r => { // «1 € = ¥182,95» è il cambio, non un importo
      if (/=/.test(r.t) || /tasso|cambio|exchange rate/i.test(r.t)) { const m = r.t.match(/¥\s?(\d{2,3}[.,]\d{1,4})/); if (m) tasso = +m[1].replace(',', '.'); r.am = []; r.nome = ''; r.cambio = true; }
      r.data = trovaData(r.t, oggi);
    });
    L.forEach((r, i) => { const p = L[i - 1]; r.no = NO.test(r.t) || (p && !p.am.length && NO.test(p.t) && lettere(r.nome) < 2); r.tot = TOT.test(r.t) && !/小計|SUB/i.test(r.t) || (p && !p.am.length && TOT.test(p.t) && !NO.test(p.t) && lettere(r.nome) < 2); if (r.tot && !/消費税|内税|TAX|IVA/i.test(r.t)) r.no = false; });
    const ricevuta = RICEVUTA.test(tutto);

    if (!ricevuta) { // elenco di movimenti: nome e importo sulla stessa riga, sotto l'altra valuta
      const M = []; let g = '';
      L.forEach((r, i) => {
        const a = r.am.filter(x => x.forte), solo = r.data && !a.length;
        if (solo && lettere(r.nome) < 12) g = r.data;
        if (r.no || r.cambio || !a.length) return;
        const u = M[M.length - 1];
        if (nomeBuono(r.nome) || (lettere(r.nome) >= 2 && !VUOTI.test(r.nome) && noto(r.t))) M.push({ nome: r.nome, t: r.t, a, data: r.data || g, i });
        else if (u && i - u.i <= 2 && !u.a.some(x => x.v === a[0].v)) u.a.push(...a);
      });
      const V = M.map(m => { const e = m.a.find(x => x.v === 'EUR'), o = m.a.find(x => x.v && x.v !== 'EUR'), p = o || e || m.a[0], n = noto(m.t); let eu = o && e ? e.val : 0; if (eu && o.v === 'JPY' && o.val / eu < 20) eu = eu / 100; return { titolo: n ? n.titolo : garbo(m.nome.slice(0, 80)), importo: p.val, valuta: p.v || base, euro: eu, data: m.data || '', cat: (n && n.cat) || categoria(m.nome) || 'altro', entrata: p.segno === '+' }; });
      if (V.length >= 2) { out.tipo = 'elenco'; out.movimenti = V; return out; }
    }

    const C = []; L.forEach((r, i) => r.am.forEach(a => { if (a.forte || a.debole) C.push({ ...a, v: a.v || '', i, r }); }));
    const conta = {}; C.forEach(c => { const k = c.val; conta[k] = (conta[k] || 0) + 1; });
    out.data = (L.find(r => r.data) || {}).data || '';
    let T = null;
    if (ricevuta) {
      out.tipo = 'scontrino';
      const buoni = C.filter(c => !c.r.no), val = C.map(c => c.val), mx = Math.max(0, ...buoni.map(c => c.val));
      const punti = c => (c.r.tot ? 100 : 0) + (conta[c.val] > 1 ? 25 : 0) + (val.some(a => a > c.val && val.includes(Math.round((a - c.val) * 100) / 100) && C.some(z => z.val === a && z.i > c.i)) ? 40 : 0) + (c.val === mx ? 30 : 0) + (c.v ? 5 : 0) + c.i / 1000;
      T = buoni.sort((a, b) => punti(b) - punti(a))[0] || null;
    } else {
      const buoni = C.filter(c => !c.r.no && c.forte), e = buoni.find(c => c.v === 'EUR'), o = buoni.find(c => c.v && c.v !== 'EUR');
      T = buoni.find(c => c.r.tot) || o || e || buoni[0] || C.filter(c => !c.r.no).sort((a, b) => b.val - a.val)[0] || null;
      if (T && e && T.v !== 'EUR' && T !== e) { out.euro = e.val; if (T.v === 'JPY' && T.val / e.val < 20) out.euro = e.val / 100; }
      else if (T && T.v === 'JPY' && tasso) out.euro = Math.round(T.val / tasso * 100) / 100;
    }
    if (T) {
      out.totale = T.val; out.valuta = T.v || base;
      if (ricevuta) L.slice(0, T.i).forEach(r => { const a = r.am[r.am.length - 1]; if (!a || r.no || r.tot || r.data || r.am.length > 2 || !(a.forte || a.debole) || lettere(r.nome) < 2 || a.val >= T.val || /[都道府県].*[区市]/.test(r.t)) return; const nome = garbo(r.nome.replace(/\s*[軽※].{0,3}$/, '').slice(0, 60)); if (lettere(nome) >= 2) out.voci.push({ nome, importo: a.val }); });
    }
    out.altri = [...new Set(C.filter(c => c.val !== out.totale && (c.v || base) === out.valuta && c.val >= (VALUTE[out.valuta][2] ? 0.5 : 10)).map(c => c.val))].sort((a, b) => b - a).slice(0, 5);
    const n = noto(L.slice(0, 8).map(r => r.t).join('\n')) || noto(tutto);
    if (n) { out.titolo = n.titolo; out.cat = n.cat; }
    else {
      const vicino = !ricevuta && T ? L.map((r, i) => [Math.abs(i - T.i), r]).filter(([, r]) => !r.am.length && !r.data && nomeBuono(r.nome)).sort((a, b) => a[0] - b[0])[0] : null;
      const primo = vicino ? vicino[1] : L.slice(0, ricevuta ? 6 : L.length).find(r => (!r.am.length || !ricevuta) && nomeBuono(r.nome));
      const tipo = TIPI.find(([re]) => re.test(tutto)), nome = primo ? primo.nome : '';
      if (tipo && (!nome || /[\u3040-\u9fff]/.test(nome))) { out.titolo = tipo[1]; out.cat = tipo[2]; } else out.titolo = garbo(nome.slice(0, 80));
    }
    out.cat = out.cat || categoria(out.titolo + ' ' + tutto) || 'altro';
    return out;
  }
  /* la stessa spesa già segnata da qualcun altro: stesso importo e valuta, a un giorno di distanza al massimo */
  function doppione(o, lista) {
    return lista.find(s => s.k !== o.k && s.modo !== 'rimborso' && (s.ov || s.valuta) === o.valuta && Math.abs((s.oi || s.importo) - o.importo) < 0.005 && Math.abs(Date.parse(s.data || o.data) - Date.parse(o.data || s.data || 0)) <= 864e5) || null;
  }

  /* ---- lettura delle immagini, solo nel browser ---- */
  const DIR = 'vendor/ocr/'; let W = null, spegni = 0;
  const url = p => new URL(DIR + p, document.baseURI).href;
  const carica = () => g.Tesseract ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = url('tesseract.min.js'); s.onload = ok; s.onerror = no; document.head.append(s); });
  async function lavoratore(avanza) {
    if (W) return W;
    await carica();
    W = await g.Tesseract.createWorker(['eng', 'jpn'], 1, { workerPath: url('worker.min.js'), corePath: url('').replace(/\/$/, ''), langPath: url('').replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (W && m.status === 'recognizing text') avanza && avanza(m.progress); } });
    await W.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' });
    return W;
  }
  /* sfondo uniforme e testo scuro: regge ombre, carta termica sbiadita e schermate scure */
  function prepara(b) {
    const w0 = b.width, h0 = b.height, k = Math.min(2, 1500 / w0, 4200 / h0), w = Math.round(w0 * k), h = Math.round(h0 * k), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(b, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), a = d.data, G = new Uint8Array(w * h); let m = 0;
    for (let p = 0; p < G.length; p++) { G[p] = (a[p * 4] * 77 + a[p * 4 + 1] * 150 + a[p * 4 + 2] * 29) >> 8; m += G[p]; }
    if (m / G.length < 110) for (let p = 0; p < G.length; p++) G[p] = 255 - G[p];
    const S = new Float64Array((w + 1) * (h + 1)), R = Math.round(w / 28);
    for (let y = 0; y < h; y++) { let r = 0; for (let q = 0; q < w; q++) { r += G[y * w + q]; S[(y + 1) * (w + 1) + q + 1] = S[y * (w + 1) + q + 1] + r; } }
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
      const x0 = Math.max(0, q - R), x1 = Math.min(w, q + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1), med = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const v = Math.max(0, Math.min(255, 255 - (med * 0.93 - G[y * w + q]) * 4)), n = (y * w + q) * 4; a[n] = a[n + 1] = a[n + 2] = v;
    }
    x.putImageData(d, 0, 0); return c;
  }
  async function leggi(file, avanza) {
    clearTimeout(spegni);
    const b = await createImageBitmap(file), l = await lavoratore(avanza), r = await l.recognize(prepara(b)); b.close && b.close();
    spegni = setTimeout(() => { const w = W; W = null; w && w.terminate(); }, 120000);
    return r.data.text;
  }
  g.SCONTRINI = { VALUTE, numero, capisci, categoria, doppione, leggi };
})(typeof window !== 'undefined' ? window : globalThis);
