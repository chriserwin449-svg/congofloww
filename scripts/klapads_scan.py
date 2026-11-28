"""Captures d'écran + surveillance mutations DOM + scan exhaustif pills/badges/bannières."""
import json
from playwright.sync_api import sync_playwright

HERO_PNG = "/tmp/render/klapads-hero.png"
PHONE_PNG = "/tmp/render/klapads-phone.png"
OUT = "/tmp/render/scan_dump.txt"

def main():
    lines = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.goto("https://klapads.com/", wait_until="networkidle", timeout=90000)
        page.wait_for_timeout(3000)

        # ---------- Surveillance mutations pendant 12s (bannières dynamiques) ----------
        page.evaluate("""() => {
            window.__muts = [];
            const obs = new MutationObserver(list => {
                for (const m of list) {
                    if (m.type === 'childList') {
                        for (const n of m.addedNodes) {
                            if (n.nodeType === 1) window.__muts.push({type: 'added', tag: n.tagName, cls: n.className && String(n.className).slice(0, 80), html: n.outerHTML && n.outerHTML.slice(0, 400)});
                        }
                    } else if (m.type === 'attributes') {
                        window.__muts.push({type: 'attr', tag: m.target.tagName, attr: m.attributeName, val: String(m.target.getAttribute(m.attributeName)).slice(0, 200)});
                    }
                }
            });
            obs.observe(document.querySelector('header.hero'), {subtree: true, childList: true, attributes: true, characterData: true});
        }""")
        page.wait_for_timeout(12000)
        muts = page.evaluate("() => window.__muts")
        lines.append(f"=== MUTATIONS pendant 12s : {len(muts)} ===")
        for m in muts[:60]:
            lines.append(json.dumps(m, ensure_ascii=False))

        # ---------- Capture 1 : hero entière ----------
        page.screenshot(path=HERO_PNG, clip={"x": 0, "y": 0, "width": 1366, "height": 900})
        lines.append(f"\nCapture hero: {HERO_PNG}")

        # ---------- Capture 2 : élément téléphone seul (.iph conteneur) ----------
        iph = page.locator("header.hero .iph")
        iph.screenshot(path=PHONE_PNG)
        lines.append(f"Capture téléphone (.iph): {PHONE_PNG}")

        # Capture 3 (bonus) : .flow entier (téléphone + panneau générer + flèche)
        page.locator("header.hero .flow").screenshot(path="/tmp/render/klapads-flow.png")

        # ---------- Scan exhaustif : tout élément de la hero avec radius>8, fond opaque ou texte court ----------
        scan = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('header.hero *').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width < 4 || r.height < 4) return;
                const cs = getComputedStyle(el);
                const radius = parseFloat(cs.borderRadius) || 0;
                const opaque = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || (cs.backgroundImage !== 'none' && !cs.backgroundImage.includes('gradient'));
                const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
                const isLeaf = el.children.length <= 2;
                if ((radius > 8 || opaque) && isLeaf && text.length < 60 && text.length > 0) {
                    out.push({
                        tag: el.tagName, cls: String(el.className).slice(0, 60),
                        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                        radius: cs.borderRadius, bg: cs.backgroundColor.slice(0, 120),
                        bgImg: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 150) : 'none',
                        color: cs.color, fs: cs.fontSize, fw: cs.fontWeight,
                        padding: cs.padding, animation: cs.animationName !== 'none' ? cs.animation : 'none',
                        transform: cs.transform !== 'none' ? cs.transform.slice(0, 80) : 'none',
                        text: text.slice(0, 60),
                        insidePhone: !!el.closest('.dev')
                    });
                }
            });
            return out;
        }""")
        lines.append("\n=== SCAN EXHAUSTIF pills/badges/opaque avec texte court dans la hero ===")
        lines.append(json.dumps(scan, indent=2, ensure_ascii=False))

        # ---------- Le panneau .gen (chip flottant principal) : styles détaillés ----------
        gen_styles = page.evaluate("""() => {
            const sels = ['.gen-col', '.gen', '.gen-in', '.gen-ico', '.gen-type', '.gen-btn', '.gen-out', '.gen-out li', '.gen-out li span', '.gen-out li b', '.gen-out li i'];
            const out = {};
            for (const s of sels) {
                const el = document.querySelector('header.hero ' + s);
                if (!el) { out[s] = 'ABSENT'; continue; }
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                out[s] = {
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    position: cs.position, bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 200),
                    border: cs.border, radius: cs.borderRadius, boxShadow: cs.boxShadow.slice(0, 200),
                    color: cs.color, fs: cs.fontSize, fw: cs.fontWeight, padding: cs.padding, margin: cs.margin,
                    animation: cs.animation !== 'none' ? cs.animation : 'none',
                    transform: cs.transform !== 'none' ? cs.transform.slice(0, 100) : 'none',
                    display: cs.display, gap: cs.gap, text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 100)
                };
            }
            return out;
        }""")
        lines.append("\n=== STYLES PANNEAU .gen (chip flottant à gauche du téléphone) ===")
        lines.append(json.dumps(gen_styles, indent=2, ensure_ascii=False))

        # ---------- Flèche arrow3d : styles ----------
        arrow = page.evaluate("""() => {
            const el = document.querySelector('header.hero .arrow3d');
            if (!el) return 'ABSENT';
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return {rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    position: cs.position, animation: cs.animation, w: cs.width, h: cs.height,
                    margin: cs.margin, transform: cs.transform.slice(0, 80)};
        }""")
        lines.append("\n=== STYLES .arrow3d ===")
        lines.append(json.dumps(arrow, indent=2, ensure_ascii=False))

        # ---------- Les .ed (12 bordures 3D) et .b1-.b4 (boutons) ----------
        edb = page.evaluate("""() => {
            const pick = (sel) => {
                const el = document.querySelector(sel);
                if (!el) return 'ABSENT';
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                return {rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                        position: cs.position, inset: {t: cs.top, l: cs.left, r: cs.right, b: cs.bottom},
                        w: cs.width, h: cs.height, bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 150),
                        radius: cs.borderRadius, animation: cs.animationName !== 'none' ? cs.animation : 'none',
                        zIndex: cs.zIndex, opacity: cs.opacity};
            };
            return {ed: pick('.dev .ed'), b1: pick('.dev .b1'), b2: pick('.dev .b2'), b3: pick('.dev .b3'), b4: pick('.dev .b4')};
        }""")
        lines.append("\n=== STYLES .ed / .b1-.b4 ===")
        lines.append(json.dumps(edb, indent=2, ensure_ascii=False))

        # ---------- Autres téléphones dans la page (contexte, pour vérifier que la hero est vUgcHero) ----------
        others = page.evaluate("""() => Array.from(document.querySelectorAll('.iph')).map(el => ({
            dataPh: el.getAttribute('data-ph'),
            rect: (() => { const r = el.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; })(),
            inHero: !!el.closest('header.hero'),
            text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 120)
        }))""")
        lines.append("\n=== TOUS LES .iph DE LA PAGE ===")
        lines.append(json.dumps(others, indent=2, ensure_ascii=False))

        browser.close()

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(str(l) for l in lines))
    print("OK:", OUT)

if __name__ == "__main__":
    main()
