#!/usr/bin/env python3
# V1.5 §10 — Mesures de performance en « 4G lente » (400 kbps / 400 ms RTT,
# CPU ×4) : FCP, LCP, CLS, poids transféré. Compare l'ANCIENNE version
# (V1.4 en ligne) et la NOUVELLE (V1.5 locale, servie en HTTP).
import subprocess, time, os, signal, sys
from playwright.sync_api import sync_playwright

BUILD = '/home/z/my-project/download/congoflow.html'
OLD = 'https://congoflow-on.vercel.app/'
# 4G lente (Chrome) : 400 kbps descendant, 400 kbps montant, 400 ms RTT
SLOW4G = {'offline': False, 'latency': 400, 'downloadThroughput': 50 * 1024, 'uploadThroughput': 50 * 1024}

srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '--bind', '127.0.0.1',
                        '--directory', os.path.dirname(BUILD)],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)

# capture LCP/CLS via observeurs posés AVANT la navigation
INIT = """
window.__m = { lcp: 0, cls: 0 };
try {
  new PerformanceObserver(l => { const e = l.getEntries(); if (e.length) window.__m.lcp = e[e.length-1].startTime; })
    .observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => { l.getEntries().forEach(e => window.__m.cls += e.value); })
    .observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
"""

def measure(ctx, url, label):
    page = ctx.new_page()
    page.add_init_script(INIT)
    client = ctx.new_cdp_session(page)
    client.send('Network.enable')
    client.send('Network.emulateNetworkConditions', SLOW4G)
    client.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    page.goto(url, wait_until='load', timeout=300000)
    page.wait_for_timeout(3000)
    m = page.evaluate("""() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const fcp = (performance.getEntriesByType('paint').find(p => p.name === 'first-contentful-paint') || {}).startTime;
      return {
        kb: Math.round((nav.transferSize || 0) / 1024),
        fcp: Math.round(fcp || 0),
        lcp: Math.round(window.__m.lcp || 0),
        cls: (window.__m.cls || 0).toFixed(3),
      };
    }""")
    print(f'{label:26s} transfert {m["kb"]:>6} Ko | FCP {m["fcp"]/1000:>5.1f} s | LCP {m["lcp"]/1000:>5.1f} s | CLS {m["cls"]}')
    page.close()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True)
    try:
        measure(ctx, OLD, 'V1.4 (en ligne, 4G lente)')
    except Exception as e:
        print('V1.4 en ligne :', str(e)[:90])
    measure(ctx, 'http://127.0.0.1:8123/congoflow.html#/', 'V1.5 (locale, 4G lente)')
    # deuxième passage à chaud (cache navigateur) = l'expérience d'un retour visiteur
    measure(ctx, 'http://127.0.0.1:8123/congoflow.html#/', 'V1.5 (2e visite, cache)')
    ctx.close()
    b.close()

srv.send_signal(signal.SIGTERM)
print('Budgets §10 : affichage utile < 2,5 s • landing < 400 Ko hors images différées • polices < 120 Ko • aucune vidéo auto')
