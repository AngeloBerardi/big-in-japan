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
            b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
            ctx = await b.new_context(viewport={'width': 390, 'height': 844})
            await ctx.add_init_script("localStorage.setItem('bij:nome','\"Angelo\"');localStorage.setItem('bij:stile','\"esri\"');localStorage.setItem('bij:ora','2026-12-29 14:00')")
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
            ck(await pg.locator('#sheet .porario input[type=time]').count() == 1, 'scheda della proposta: orario modificabile')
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
            ck(not err, 'nessun errore alla fine ' + '; '.join(err[:3]))
            await b.close()
    finally:
        srv.terminate()
    print(f'{len(OK)} ok, {len(KO)} falliti'); sys.exit(1 if KO else 0)
asyncio.run(main())
