# Prove nel browser (telefono 390 px) con dati finti: nessun errore e le funzioni principali al loro posto.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
PORT = 8799
OK = []; KO = []
def ck(c, n): (OK if c else KO).append(n); print(('ok   ' if c else 'FAIL ') + n)
PROP = "{'2026-12-29':{'AbCdEfGhIjKlMnOpQrSt12':{autore:'Daniele',uid:'x',t:Date.now(),titolo:'Discoteca ZeroTokyo',luogo:'Kabukicho, Shinjuku',nota:'consigliata',fascia:'sera',link:'https://www.instagram.com/reel/abc',lat:35.6955,lng:139.7005}}}"
async def tema(b):
    # tema scuro: scelta in Info, automatico nel browser (segue il telefono) e nell'app (a orario), mappa, biglietti sempre chiari
    import json
    from datetime import datetime
    stile = lambda c: json.dumps({'version': 8, 'glyphs': 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', 'sources': {}, 'layers': [{'id': 'background', 'type': 'background', 'paint': {'background-color': c}}]})
    U = f'http://localhost:{PORT}/index.html'
    async def nuovo(app=False, ora='2026-12-29T14:00:00+09:00', rete=True, **k):
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Tokyo', service_workers='block', **k)
        await ctx.clock.install(time=datetime.fromisoformat(ora))
        await ctx.add_init_script(("window.BIJAndroid={stato:()=>'default',versione:()=>99,condivisi:()=>'[]',ricordato:()=>'',config(){},programma(){},visto(){},ricorda(){}};" if app else '') + "localStorage.setItem('bij:nome','\"Angelo\"');localStorage.setItem('bij:senza','true')")
        await ctx.route(lambda u: 'localhost' not in u, lambda r: r.abort())
        async def ofm(r):
            if '/dark' in r.request.url and not rete: await r.abort()
            else: await r.fulfill(body=stile('#000' if '/dark' in r.request.url else '#fff'), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        await ctx.route('https://tiles.openfreemap.org/styles/**', ofm)
        pg = await ctx.new_page(); pg.err = []; pg.on('pageerror', lambda e: pg.err.append(str(e)))
        await pg.goto(U + '#info'); await pg.wait_for_selector('.temi'); return ctx, pg
    T_ = "document.documentElement.dataset.tema"; SF = "T.map?.getStyle()?.layers[0]?.paint['background-color']"
    chiaro = "getComputedStyle(document.body).backgroundColor=='rgb(252, 251, 248)'"
    ctx, pg = await nuovo(color_scheme='dark')
    ck(await pg.evaluate(T_) == 'chiaro' and await pg.evaluate(chiaro), 'tema: resta chiaro finché non si sceglie')
    await pg.wait_for_function("T.map&&!!T.map.getLayer('rotta')"); await pg.click('[data-tema-k=scuro]')
    ck(await pg.evaluate(T_) == 'scuro' and not await pg.evaluate(chiaro) and await pg.get_attribute('[data-tema-k=scuro]', 'aria-pressed') == 'true', 'tema scuro: cambia subito')
    await pg.wait_for_function(SF + "=='#171410'", timeout=8000); ck(True, 'tema scuro: la mappa passa a Notte')
    await pg.reload(); await pg.wait_for_selector('.temi'); ck(await pg.evaluate(T_) == 'scuro', 'tema scuro: resta dopo la chiusura')
    ck(await pg.evaluate("getComputedStyle(document.querySelector('#bigl')).getPropertyValue('--bg').trim()") == '#fcfbf8', 'tema scuro: i biglietti a schermo pieno restano chiari')
    await pg.click('[data-tema-k=chiaro]'); await pg.wait_for_function(SF + "=='#fff'", timeout=8000); ck(await pg.evaluate(chiaro), 'tema: si torna al chiaro, mappa compresa')
    await pg.click('[data-tema-k=auto]'); a = await pg.evaluate(T_); await pg.emulate_media(color_scheme='light'); await pg.wait_for_timeout(100)
    ck(a == 'scuro' and await pg.evaluate(T_) == 'chiaro' and 'telefono' in await pg.inner_text('[data-tema-k=auto]') and not pg.err, 'automatico nel browser: segue il telefono ' + '; '.join(pg.err[:2])); await ctx.close()
    ctx, pg = await nuovo(app=True, ora='2026-12-29T16:58:00+09:00', color_scheme='light'); await pg.click('[data-tema-k=auto]'); a = await pg.evaluate(T_)
    await pg.clock.run_for(180000); ck(a == 'chiaro' and await pg.evaluate(T_) == 'scuro' and '17' in await pg.inner_text('[data-tema-k=auto]') and not pg.err, "automatico nell'app: scuro dalle 17 " + '; '.join(pg.err[:2])); await ctx.close()
    ctx, pg = await nuovo(rete=False); await pg.evaluate("localStorage.setItem('bij:tema','\"scuro\"')"); await pg.reload(); await pg.wait_for_function("T.map&&T.map.getLayer('rotta')&&" + SF + "=='#fff'", timeout=8000)
    ck(await pg.evaluate(T_) == 'scuro', 'mappa scura mai scaricata e niente rete: si apre quella chiara'); await ctx.close()
async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 390, 'height': 844})
            await ctx.add_init_script("localStorage.setItem('bij:nome','\"Angelo\"');localStorage.setItem('bij:stile','\"esri\"');localStorage.setItem('bij:ora','2026-12-29 14:00');if(!sessionStorage.getItem('chiuso'))localStorage.setItem('bij:senza','true')")
            await ctx.route('**/firebasejs/**', lambda r: r.abort())  # mai il database vero del gruppo
            pg = await ctx.new_page(); err = []
            pg.on('pageerror', lambda e: err.append(str(e)))
            U = f'http://localhost:{PORT}/index.html'
            for h in ['home', 'g1', 'g3', 'g8', 'piano', 'spese', 'info', 'diario']:
                await pg.goto(U + '#' + h); await pg.wait_for_timeout(700)
            ck(not err, 'nessun errore nelle pagine ' + '; '.join(err[:3]))
            await pg.goto(U + '#home'); await pg.wait_for_timeout(800)
            ck(await pg.locator('.oggi').count() == 1, 'scheda Oggi durante il viaggio')
            await pg.evaluate("T.setProp(" + PROP + ")"); await pg.wait_for_timeout(300)
            await pg.goto(U + '#info'); await pg.goto(U + '#home'); await pg.wait_for_timeout(600)
            ck(await pg.locator('.pscroll .pcard').count() == 1, 'home: proposte attive a scorrimento')
            await pg.goto(U + '#g4'); await pg.wait_for_timeout(800)
            t = await pg.inner_text('.prop')
            ck('Discoteca' in t and 'Servono 4' in t and 'Manca il voto' in t, 'proposta completata: tipo, voti mancanti')
            ck('Nella giornata' in t, 'proposta: come si incastra nella giornata')
            await pg.click('.prop', position={'x': 20, 'y': 200}); await pg.wait_for_timeout(400)
            ck(await pg.evaluate("document.querySelector('#sheet').classList.contains('on')"), 'scheda della proposta si apre')
            ck(await pg.locator('#sheet .porain').count() == 1, 'scheda della proposta: orario modificabile')
            await pg.go_back(); await pg.wait_for_timeout(300)
            ck(not await pg.evaluate("document.querySelector('#sheet').classList.contains('on')") and (await pg.evaluate('location.hash')) == '#g4', 'indietro chiude la scheda e resta sul giorno')
            await pg.goto(U + '#g3'); await pg.wait_for_timeout(600)
            await pg.click('[data-taxi]'); await pg.wait_for_timeout(300)
            ck('ここへ行ってください' in await pg.inner_text('#sheet'), 'schermata per il tassista')
            await pg.goto(U + '#g8'); await pg.wait_for_timeout(500)
            ck(await pg.locator('.sond').count() == 1, 'sondaggio sul giorno da decidere')
            await pg.goto(U + '#piano'); await pg.wait_for_timeout(500)
            ck(await pg.locator('.ptabs [role=tab]').count() == 4, 'Pianifica con 4 schede')
            await pg.goto(U + '#mappa'); await pg.wait_for_timeout(2500)
            ck(await pg.evaluate("!!document.querySelector('#dsel')&&T.map&&!!T.map.getLayer('rotta')"), 'mappa con selettore giorni e percorso')
            # documenti: codice finto, database finto in memoria, file cifrati davvero
            cod = 'ABCDEFGHJKMN'
            QR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
            fissi = [dict(id=f'x{i}', tipo='treno', data='2027-01-03', titolo='Shinkansen Tokyo → Kyoto', treno='Hikari 637', da='Tokyo', a='Kyoto', daJa='東京', aJa='京都', parte='09:36', arriva='12:12', carrozza='14', posto=f'16-{c}', prenotazione='1', codice='AA', qr=QR, orig=QR, chi=n) for i, (c, n) in enumerate([('B', 'Angelo'), ('C', 'Luigi')])]
            import base64, json
            b64 = await pg.evaluate("async([c,o])=>{const k=await CIFRA.deriva(c);return CIFRA.cifraJ(k.chiave,o)}", [cod, fissi])
            await ctx.route('**/data/documenti.bin', lambda r: r.fulfill(body=base64.b64decode(b64), content_type='application/octet-stream'))
            await pg.goto(U + '?d#documenti'); await pg.wait_for_timeout(700)
            await pg.fill('[name=codice]', 'https://x.it/#gruppo=ABCDEFGHJKMX'); await pg.click('[data-gform] [type=submit]'); await pg.wait_for_timeout(2500)
            ck(await pg.locator('.kippu').count() == 0 and await pg.locator('[data-gform]').count() == 1, 'link sbagliato: documenti chiusi')
            await pg.goto(U + '?e#gruppo=' + cod); await pg.wait_for_selector('.kippu', timeout=15000)
            ck('16-B' in await pg.inner_text('.kippu') and '16-C' not in await pg.inner_text('.kippu'), 'link del gruppo: vedo il mio biglietto')
            await pg.click('.kippu [data-doc]'); await pg.wait_for_timeout(300)
            ck(await pg.locator('#bigl.on .bqr img').count() == 1, 'biglietto a schermo pieno'); await pg.go_back(); await pg.wait_for_timeout(300)
            ck(await pg.locator('#bigl.on').count() == 0, 'indietro chiude il biglietto')
            await pg.evaluate('''()=>{const S={},A=[],get=p=>p.split('/').reduce((o,k)=>o==null?o:o[k],S),put=(p,v)=>{const K=p.split('/'),u=K.pop();let o=S;for(const k of K)o=o[k]=o[k]||{};if(v===null)delete o[u];else o[u]=v;A.forEach(([q,f])=>f({val:()=>JSON.parse(JSON.stringify(get(q)??null))}))};let n=0;window.S=S;
              T.setFB({uid:'u1',db:1,ref:p=>'k/'+p,Db:{ref:(d,p)=>p,push:p=>{const key='id'+(++n);return Object.assign(new String(p+'/'+key),{key})},set:async(p,v)=>put(String(p),v),update:async(p,o)=>{for(const k in o)put(p+'/'+k,o[k])},get:async p=>({val:()=>get(p)??null}),onValue:(p,f)=>{A.push([p,f]);f({val:()=>get(p)??null})}}})}''')
            pdf = open(os.path.join(os.path.dirname(__file__), 'prova.pdf'), 'rb').read()
            await pg.click('[data-docnuovo]'); await pg.set_input_files('[data-docform] [name=file]', {'name': 'carta-imbarco.pdf', 'mimeType': 'application/pdf', 'buffer': pdf})
            await pg.fill('[data-docform] [name=nota]', 'PNR SEGRETO'); await pg.click('[data-docform] [type=submit]'); await pg.wait_for_selector('.driga[data-doc]', timeout=8000); await pg.wait_for_function("JSON.stringify(S).includes('\"parti\":1')", timeout=8000)
            dump = await pg.evaluate('JSON.stringify(S)')
            ck('SEGRETO' not in dump and 'JVBER' not in dump and '"parti":1' in dump, 'nel database il file e le note sono cifrati')
            await pg.click('.driga[data-doc]'); await pg.wait_for_selector('.bfile canvas', timeout=15000)
            ck('PNR SEGRETO' in await pg.inner_text('#bigl'), 'documento riaperto: PDF e note in chiaro'); await pg.click('[data-bchiudi]')
            await pg.click('#piu'); await pg.click('[data-richiesta]'); await pg.fill('[data-ricform] textarea', 'Mappa più grande'); await pg.click('[data-ricform] [type=submit]'); await pg.wait_for_timeout(300)
            ck('Mappa più grande' in await pg.evaluate('JSON.stringify(S)'), 'richiesta per l\'app inviata')
            await pg.click('#piu'); await pg.click('[data-tappa]'); await pg.fill('#pform [name=ora]', '18:30'); await pg.fill('#pform [name=titolo]', 'Sauna'); await pg.click('#pform [type=submit]'); await pg.wait_for_timeout(400)
            ck('"ok":true' in await pg.evaluate("JSON.stringify(S.k.proposte)"), 'tappa aggiunta subito al programma')
            # password del gruppo, percorso, prenotazione, avviso
            base = 'k/'; ing = await pg.evaluate("async([p,c])=>{const w=await CIFRA.deriva(p),k=await CIFRA.deriva(c);return CIFRA.cifraJ(w.chiave,{...k,codice:c})}", ['Sakura99', cod])
            await ctx.route('**/data/ingresso.bin', lambda r: r.fulfill(body=base64.b64decode(ing), content_type='application/octet-stream'))
            await pg.evaluate("sessionStorage.setItem('chiuso','1');localStorage.removeItem('bij:gruppo');localStorage.removeItem('bij:senza')"); await pg.goto(U + '?p'); await pg.wait_for_selector('.entrata', timeout=8000)
            await pg.fill('.entrata input', 'sbagliata'); await pg.click('.entrata [type=submit]'); await pg.wait_for_timeout(2500); ck(await pg.locator('#login.on .entrata').count() == 1, 'password sbagliata: resta fuori')
            await pg.fill('.entrata input', 'sakura99'); await pg.click('.entrata [type=submit]'); await pg.wait_for_function("T.GRU&&!document.querySelector('#login.on')", timeout=15000); ck(True, 'password giusta: dentro, maiuscole indifferenti')
            await pg.click('.rapide [data-percorso]'); await pg.click('[data-meta]'); await pg.wait_for_selector('.popt', timeout=15000); ck(await pg.locator('.popt').count() >= 2 and 'min' in await pg.inner_text('.popt.top'), 'percorso: opzioni con tempi'); await pg.click('#sheet [data-chiudi]')
            await pg.click('#piu'); await pg.click('.pgrid [data-pren]'); await pg.fill('[data-prform] [name=titolo]', 'Cena Gonpachi'); await pg.fill('[data-prform] [name=ora]', '20:30'); await pg.fill('[data-prform] [name=cod]', 'GNP-1'); await pg.click('[data-prform] summary'); await pg.fill('[data-prform] [name=imp]', '42000'); await pg.click('[data-prform] [type=submit]'); await pg.wait_for_timeout(400)
            ck('GNP-1' in await pg.inner_text('#view') and await pg.evaluate("T.speseL().some(s=>s.titolo=='Cena Gonpachi'&&s.ov=='JPY'&&s.oi==42000)"), 'prenotazione: nel programma con codice, e nelle spese in yen')
            await pg.goto(U + '#home'); await pg.click('.rapide [data-avviso]'); await pg.click('[data-frase="Aspettatemi"]'); await pg.click('[data-avform] [type=submit]'); await pg.wait_for_timeout(300); ck('Aspettatemi' in await pg.inner_text('.avv'), 'avviso al gruppo in cima alla pagina')
            await pg.reload(); await pg.wait_for_timeout(800); ck('Aspettatemi' in await pg.inner_text('.avv'), 'senza rete l\'avviso resta in attesa')
            await pg.evaluate('''()=>{const S={};window.S2=S;T.setFB({uid:'u1',db:1,ref:p=>'k/'+p,Db:{ref:(d,p)=>p,set:async(p,v)=>{S[p]=v},update:async()=>{},get:async()=>({val:()=>null}),onValue:()=>{}}})}'''); await pg.wait_for_timeout(500)
            K = await pg.evaluate("Object.entries(S2).map(([k,v])=>[k,!!(v&&v.uid)])"); ck(any('/commenti/avvisi/' in k and u for k, u in K) and any(k.startswith('k/proposte/') and u for k, u in K) and any('/spunte/' in k and not u for k, u in K), 'tornata la rete: avviso, tappa e codice partono da soli')
            await pg.evaluate("for(const k of Object.keys(localStorage))if(/coda|db:spese/.test(k))localStorage.removeItem(k)")
            # spese: senza database, poi con quello finto; lettura vera di un'immagine
            await pg.goto(U + '?f#spese'); await pg.wait_for_timeout(700)
            async def nuova(imp, tit, val=None):
                await pg.click('.spazioni [data-spesa]'); await pg.wait_for_selector('#sform')
                if val: await pg.select_option('#sform [name=valuta]', val)
                await pg.fill('#sform [name=importo]', imp); await pg.fill('#sform [name=titolo]', tit)
            sp = "T.speseL().map(s=>[s.titolo,s.oi,s.ov,s.importo,s.valuta,s.modo,s.cat,JSON.stringify(s.per),s.attesa])"
            await nuova('8.820', 'Cena ramen'); await pg.click('#sform [type=submit]'); await pg.wait_for_timeout(200)
            L = await pg.evaluate(sp); ck(len(L) == 1 and L[0][1] == 8820 and L[0][6] == 'cibo' and L[0][8], 'spesa senza rete: resta in attesa sul telefono')
            await pg.reload(); await pg.wait_for_timeout(700); ck(len(await pg.evaluate(sp)) == 1, 'spesa in attesa ancora lì dopo la chiusura')
            await nuova('8820', 'Ramen'); await pg.click('#sform [type=submit]'); await pg.wait_for_timeout(150)
            ck(await pg.locator('.sdop:visible').count() == 1 and len(await pg.evaluate(sp)) == 1, 'doppione segnalato prima di salvare'); await pg.click('#sform [data-chiudi]')
            await pg.evaluate("localStorage.setItem('bij:tassi',JSON.stringify({t:Date.now(),r:{JPY:180,USD:1.25}}))"); await pg.reload(); await pg.wait_for_timeout(700)
            await nuova('50', 'Uber', 'USD'); await pg.click('#sform [type=submit]'); await pg.wait_for_timeout(200)
            L = [x for x in await pg.evaluate(sp) if x[0] == 'Uber'][0]; ck(L[1:5] == [50, 'USD', 40, 'EUR'] and L[6] == 'trasporti', 'dollari: originale tenuto, conti in euro')
            await nuova('1000', 'Birre', 'JPY'); await pg.click('.smodo label:nth-child(4)'); await pg.fill('[data-vn]', 'Birra'); await pg.fill('[data-vi]', '800'); await pg.click('.voce [data-vc=Luca]'); await pg.click('[data-vpiu]')
            v2 = pg.locator('.voce').nth(1); await v2.locator('[data-vi]').fill('200'); await v2.locator('[data-vc=Dario]').click(); await pg.click('#sform [type=submit]'); await pg.wait_for_timeout(200)
            L = [x for x in await pg.evaluate(sp) if x[0] == 'Birre'][0]; ck(L[5] == 'importi' and L[7] == '{"Luca":800,"Dario":200}', 'divisa per voci dello scontrino')
            await pg.click('.spesa:has-text("Cena ramen")'); await pg.fill('#sform [name=importo]', '9000'); await pg.click('#sform [type=submit]'); await pg.wait_for_timeout(200)
            L = await pg.evaluate("T.speseL().filter(s=>s.titolo=='Cena ramen').map(s=>[s.oi,s.cambio])"); ck(len(L) == 1 and L[0][0] == 9000 and 100 < L[0][1] < 400, 'modifica: importo nuovo, stesso cambio')
            ck(await pg.evaluate("document.querySelector('#sheet').scrollWidth<=innerWidth"), 'il modulo non scorre di lato')
            await pg.set_input_files('.spazioni [data-spfoto]', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'banca.png')); await pg.wait_for_selector('#sform', timeout=60000)
            ck(await pg.input_value('#sform [name=importo]') == '5.880' and await pg.input_value('#sform [name=euro]') == '32,14' and await pg.input_value('#sform [name=titolo]') == 'Uobei', 'screenshot della banca letto: yen, euro e nome')
            await pg.click('#sform [data-chiudi]'); await pg.click('[data-sptab=saldi]'); await pg.click('[data-salda]'); ck(await pg.locator('#sform.rimbo .srb:visible').count() == 1, 'saldare apre il rimborso già compilato'); await pg.click('#sform [data-chiudi]')
            ck(not err, 'nessun errore alla fine ' + '; '.join(err[:3]))
            await tema(b)
            await b.close()
    finally:
        srv.terminate()
    print(f'{len(OK)} ok, {len(KO)} falliti'); sys.exit(1 if KO else 0)
asyncio.run(main())
