# V1.5 §9 — TESTS de la carte : sans clé (état), hors ligne, liste,
# et AVEC UN MOCK google.maps (exécute le vrai code des marqueurs/regroupement).
import json
from playwright.sync_api import sync_playwright

STATE = {'lang': 'fr', 'user': {'id': 'u1', 'name': 'A B', 'email': 'a@b.cd', 'city': 'Kinshasa',
         'username': 'a.k', 'since': 1, 'color': '#9B1C28'}, 'users': [], 'events': []}
URL = 'file:///home/z/my-project/download/congoflow.html#/app/map'

# MOCK google.maps : assez complet pour exécuter initGoogle (markers, overlay,
# clustering, idle) sans réseau — teste NOTRE code, pas celui de Google.
MOCK = """
window.google = {
  maps: {
    Map: class {
      constructor(el, o) { this.el = el; this.o = o; this._ls = {}; this.center = o.center; this.zoom = o.zoom; }
      getZoom() { return this.zoom || 12; }
      getBounds() { const c = this.center || { lat: -4.44, lng: 15.27 };
        return { contains: p => Math.abs(p.lat - c.lat) < 2 && Math.abs(p.lng - c.lng) < 2,
                 getSouthWest: () => ({ lat: () => c.lat - 2, lng: () => c.lng - 2 }),
                 getNorthEast: () => ({ lat: () => c.lat + 2, lng: () => c.lng + 2 }) }; }
      panTo(p) { this.center = p; }
      setZoom(z) { this.zoom = z; }
      addListener(ev, fn) { (this._ls[ev] = this._ls[ev] || []).push(fn); return { remove: () => {} }; }
      fire(ev) { (this._ls[ev] || []).forEach(f => f()); }
    },
    Marker: class { constructor(o) { this.o = o; } setMap() {} },
    Circle: class { constructor(o) {} },
    SymbolPath: { CIRCLE: 0 },
    LatLng: class { constructor(a, b) { this.a = a; this.b = b; } },
    OverlayView: class {
      setMap(m) { this._map = m; setTimeout(() => { this.onAdd && this.onAdd(); this.draw && this.draw(); }, 30); }
      getPanes() { return { floatPane: document.body }; }
      getProjection() {
        const c = (this._map && this._map.center) || { lat: -4.44, lng: 15.27 };
        return {
          fromLatLngToContainerPixel: ll => ({ x: (ll.b - c.lng) * 8000 + 200, y: (c.lat - ll.a) * 8000 + 400 }),
          fromLatLngToDivPixel: ll => ({ x: (ll.b - c.lng) * 8000 + 200, y: (c.lat - ll.a) * 8000 + 400 }),
        };
      }
    },
  }
};
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    # ——— 1) SANS CLÉ : état « Clé de carte manquante », PAS de fausse carte ———
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True)
    ctx.add_init_script("localStorage.setItem('congoflow_v1', " + json.dumps(json.dumps(STATE)) + ");")
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)[:120]))
    page.goto(URL, wait_until='load')
    page.wait_for_selector('.app-main', timeout=8000)
    page.wait_for_timeout(1600)
    m = page.evaluate("""() => ({
      missing: !!document.querySelector('.map-missing'),
      title: (document.querySelector('.map-missing h3') || {textContent: ''}).textContent.trim(),
      listBtn: !!document.querySelector('#mmList'),
      fakeSvg: !!document.querySelector('.nb2-map svg rect'),   // ancienne fausse carte
      barBtns: document.querySelectorAll('.nb2-bar button').length,
      filters: document.querySelectorAll('.nb2-filters, .nb2-f').length,
    })""")
    print('SANS CLÉ :', json.dumps(m, ensure_ascii=False))
    # bouton « Voir la liste » depuis l'état manquant
    page.click('#mmList')
    page.wait_for_timeout(900)
    lst = page.evaluate("() => ({ listItems: document.querySelectorAll('.nb2-li').length })")
    print('→ clic « Voir la liste » :', lst)
    page.screenshot(path='/tmp/render/v15-map-nokey.png')

    # ——— 2) HORS CONNEXION ———
    ctx.set_offline(True)
    page.reload()
    page.wait_for_selector('.app-main', timeout=8000)
    page.wait_for_timeout(1200)
    off = page.evaluate("() => ({ offline: !!document.querySelector('.map-missing') && (document.querySelector('.map-missing h3')||{textContent:''}).textContent.includes('connexion') })")
    ctx.set_offline(False)
    print('HORS CONNEXION :', off)

    # ——— 3) AVEC CLÉ (mock google) : marqueurs, regroupement, panneau, tiroir ———
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True)
    ctx2.add_init_script(MOCK + "localStorage.setItem('congoflow_v1', " + json.dumps(json.dumps(STATE)) + "); localStorage.setItem('cf_map_key', 'AIzaMOCKKEY123');")
    page2 = ctx2.new_page()
    errs2 = []
    page2.on('pageerror', lambda e: errs2.append(str(e)[:120]))
    page2.goto(URL, wait_until='load')
    page2.wait_for_selector('.app-main', timeout=8000)
    page2.wait_for_timeout(2200)
    m2 = page2.evaluate("""() => {
      const gmk = document.querySelectorAll('.gmk');
      return {
        markers: gmk.length,
        titles: [...gmk].slice(0, 3).map(x => (x.querySelector('.gmk-title')||{textContent:''}).textContent.trim().slice(0, 22)),
        flames: document.querySelectorAll('.gmk-flame').length,
        moreLabels: [...document.querySelectorAll('.gmk-title em')].map(x => x.textContent.trim()).slice(0, 2),
      };
    }""")
    print('CARTE (mock google) :', json.dumps(m2, ensure_ascii=False))
    # clic sur un marqueur → panneau tiroir (peek) avec boutons
    if m2['markers']:
        page2.evaluate("() => document.querySelector('.gmk').click()")
        page2.wait_for_timeout(700)
        m3 = page2.evaluate("""() => {
          const p = document.querySelector('#mapPanel');
          return {
            open: p && !p.classList.contains('hidden'),
            snap: p ? p.dataset.snap : null,
            isMob: p ? p.classList.contains('mob') : null,
            title: (p && p.querySelector('.mp-body h3') || {textContent:''}).textContent.trim().slice(0, 24),
            actions: p ? [...p.querySelectorAll('.mp-actions .btn')].map(x => x.textContent.trim()) : [],
            route: p ? (p.querySelector('a[href*=dir]')||{href:''}).href.slice(0, 60) : '',
          };
        }""")
        print('PANNEAU MARQUEUR :', json.dumps(m3, ensure_ascii=False))
        # tiroir : glisser vers le haut → half puis full
        grip = page2.locator('#mpGrip')
        box = grip.bounding_box()
        if box:
            page2.mouse.move(box['x'] + 180, box['y'] + 8)
            page2.mouse.down()
            page2.mouse.move(box['x'] + 180, box['y'] - 120, steps=8)
            page2.mouse.up()
            page2.wait_for_timeout(500)
            snap = page2.evaluate("() => document.querySelector('#mapPanel').dataset.snap")
            print('TIROIR glissé vers le haut → snap :', snap)
    # desktop : panneau à gauche
    ctx3 = b.new_context(viewport={'width': 1366, 'height': 900})
    ctx3.add_init_script(MOCK + "localStorage.setItem('congoflow_v1', " + json.dumps(json.dumps(STATE)) + "); localStorage.setItem('cf_map_key', 'AIzaMOCKKEY123');")
    page3 = ctx3.new_page()
    page3.goto(URL, wait_until='load')
    page3.wait_for_selector('.app-main', timeout=8000)
    page3.wait_for_timeout(2000)
    page3.evaluate("() => document.querySelector('.gmk') && document.querySelector('.gmk').click()")
    page3.wait_for_timeout(700)
    m4 = page3.evaluate("""() => {
      const p = document.querySelector('#mapPanel');
      const r = p ? p.getBoundingClientRect() : null;
      return { desk: p ? p.classList.contains('desk') : null, w: r ? Math.round(r.width) : 0, left: r ? Math.round(r.left) : -1, fullH: r ? Math.round(r.height) : 0 };
    }""")
    print('PANNEAU ORDINATEUR (gauche, 380-420 px, pleine hauteur) :', m4)
    print('ERREURS JS :', (errs[:2] + errs2[:2]) if (errs or errs2) else 'aucune')
    b.close()
