# Prove nel browser (telefono 390 px) con dati finti: nessun errore e le funzioni principali al loro posto.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
PORT = 8799
OK = []; KO = []
def ck(c, n): (OK if c else KO).append(n); print(('ok   ' if c else 'FAIL ') + n)
PROP = "{'2026-12-29':{'AbCdEfGhIjKlMnOpQrSt12':{autore:'Daniele',uid:'x',t:Date.now(),titolo:'Discoteca ZeroTokyo',luogo:'Kabukicho, Shinjuku',nota:'consigliata',fascia:'sera',link:'https://www.instagram.com/reel/abc',lat:35.6955,lng:139.7005}}}"
async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 390, 'height': 844})
            await ctx.add_init_script("localStorage.setItem('bij:nome','\"Angelo\"');localStorage.setItem('bij:stile','\"esri\"');localStorage.setItem('bij:ora','2026-12-29 14:00')")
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
            await pg.click('.gform summary'); await pg.fill('[name=codice]', 'https://x.it/#gruppo=ABCDEFGHJKMX'); await pg.click('[data-gform] button'); await pg.wait_for_timeout(2500)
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
            await pg.fill('[data-docform] [name=nota]', 'PNR SEGRETO'); await pg.click('[data-docform] [type=submit]'); await pg.wait_for_selector('.driga', timeout=8000)
            dump = await pg.evaluate('JSON.stringify(S)')
            ck('SEGRETO' not in dump and 'JVBER' not in dump and '"parti":1' in dump, 'nel database il file e le note sono cifrati')
            await pg.click('.driga[data-doc]'); await pg.wait_for_selector('.bfile canvas', timeout=15000)
            ck('PNR SEGRETO' in await pg.inner_text('#bigl'), 'documento riaperto: PDF e note in chiaro'); await pg.click('[data-bchiudi]')
            await pg.click('#piu'); await pg.click('[data-richiesta]'); await pg.fill('[data-ricform] textarea', 'Mappa più grande'); await pg.click('[data-ricform] [type=submit]'); await pg.wait_for_timeout(300)
            ck('Mappa più grande' in await pg.evaluate('JSON.stringify(S)'), 'richiesta per l\'app inviata')
            await pg.click('#piu'); await pg.click('[data-tappa]'); await pg.fill('#pform [name=ora]', '18:30'); await pg.fill('#pform [name=titolo]', 'Sauna'); await pg.click('#pform [type=submit]'); await pg.wait_for_timeout(400)
            ck('"ok":true' in await pg.evaluate("JSON.stringify(S.k.proposte)"), 'tappa aggiunta subito al programma')
            ck(not err, 'nessun errore alla fine ' + '; '.join(err[:3]))
            await b.close()
    finally:
        srv.terminate()
    print(f'{len(OK)} ok, {len(KO)} falliti'); sys.exit(1 if KO else 0)
asyncio.run(main())
