"""Exploration de la hero section de klapads.com pour localiser le téléphone flottant."""
import json
from playwright.sync_api import sync_playwright

OUT = "/tmp/render/explore_dump.txt"

def main():
    lines = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.goto("https://klapads.com/", wait_until="networkidle", timeout=90000)
        page.wait_for_timeout(3000)

        # 1. Structure générale : la première section (hero)
        lines.append("=== SECTIONS <section> ===")
        sections = page.eval_on_selector_all("section", """els => els.slice(0, 5).map((el, i) => ({
            idx: i,
            id: el.id,
            classes: el.className,
            rect: el.getBoundingClientRect().toJSON(),
            textSnippet: (el.innerText || '').replace(/\\n+/g, ' | ').slice(0, 200)
        }))""")
        lines.append(json.dumps(sections, indent=2, ensure_ascii=False))

        # 2. Chercher des images de téléphone / device / mockup
        lines.append("\n=== IMAGES (src contenant phone/device/mockup/iphone) ===")
        imgs = page.eval_on_selector_all("img", """els => els.map(el => ({
            src: el.src,
            alt: el.alt,
            classes: el.className,
            rect: el.getBoundingClientRect().toJSON()
        })).filter(o => /phone|device|mockup|iphone|mobile/i.test(o.src + ' ' + o.alt + ' ' + o.classes))""")
        lines.append(json.dumps(imgs, indent=2, ensure_ascii=False))

        # 3. Chercher des éléments par classe contenant phone/device/mockup
        lines.append("\n=== ELEMENTS avec classe phone/device/mockup ===")
        els = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('*').forEach(el => {
                const cls = (typeof el.className === 'string') ? el.className : '';
                if (/phone|device|mockup|iphone/i.test(cls)) {
                    const r = el.getBoundingClientRect();
                    out.push({
                        tag: el.tagName, cls: cls.slice(0, 200), id: el.id,
                        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                        visible: r.width > 0 && r.height > 0,
                        inViewportY: r.top < 900 && r.bottom > 0
                    });
                }
            });
            return out.slice(0, 60);
        }""")
        lines.append(json.dumps(els, indent=2, ensure_ascii=False))

        # 4. Chercher les animations float
        lines.append("\n=== ELEMENTS avec animation contenant float ===")
        floats = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('*').forEach(el => {
                const cs = getComputedStyle(el);
                const anim = cs.animationName + ' ' + cs.getPropertyValue('animation');
                if (/float/i.test(anim)) {
                    const r = el.getBoundingClientRect();
                    out.push({
                        tag: el.tagName,
                        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 200),
                        animation: cs.animation,
                        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}
                    });
                }
            });
            return out.slice(0, 40);
        }""")
        lines.append(json.dumps(floats, indent=2, ensure_ascii=False))

        # 5. Éléments positionnés absolute/fixed dans la zone hero (y < 900)
        lines.append("\n=== ELEMENTS absolute/fixed dans viewport (candidats chips flottants) ===")
        absels = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('body *').forEach(el => {
                const cs = getComputedStyle(el);
                if ((cs.position === 'absolute' || cs.position === 'fixed') && el.offsetParent !== null) {
                    const r = el.getBoundingClientRect();
                    if (r.top < 900 && r.bottom > 0 && r.width > 5 && r.width < 500 && r.height > 5 && r.height < 200) {
                        out.push({
                            tag: el.tagName,
                            cls: (typeof el.className === 'string' ? el.className : '').slice(0, 150),
                            position: cs.position,
                            z: cs.zIndex,
                            rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                            text: (el.innerText || '').replace(/\\n+/g, ' ').slice(0, 80),
                            bg: cs.backgroundColor
                        });
                    }
                }
            });
            return out.slice(0, 80);
        }""")
        lines.append(json.dumps(absels, indent=2, ensure_ascii=False))

        # 6. Aperçu du HTML de la hero
        lines.append("\n=== HERO SECTION outerHTML (tronqué 4000) ===")
        hero_html = page.evaluate("""() => {
            const sec = document.querySelector('section') ||
                        document.querySelector('header') ||
                        document.querySelector('main');
            return sec ? sec.outerHTML : 'NOT FOUND';
        }""")
        lines.append(hero_html[:4000])

        browser.close()

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(str(l) for l in lines))
    print("Dump écrit dans", OUT, "-", len("\n".join(str(l) for l in lines)), "caractères")

if __name__ == "__main__":
    main()
