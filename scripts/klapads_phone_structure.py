"""Trouver le conteneur téléphone de la hero et sa structure."""
import json
from playwright.sync_api import sync_playwright

OUT = "/tmp/render/phone_structure.txt"

def main():
    lines = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.goto("https://klapads.com/", wait_until="networkidle", timeout=90000)
        page.wait_for_timeout(3000)

        # Le hero : partie de la page avant la premiere <section> (qui commence a y=793)
        lines.append("=== ENFANTS DIRECTS DE <body> ===")
        body_children = page.evaluate("""() => {
            const out = [];
            Array.from(document.body.children).forEach(el => {
                const r = el.getBoundingClientRect();
                out.push({
                    tag: el.tagName,
                    id: el.id,
                    cls: (typeof el.className === 'string' ? el.className : '').slice(0, 150),
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}
                });
            });
            return out;
        }""")
        lines.append(json.dumps(body_children, indent=2))

        # Trouver l'element contenant .di (dynamic island) => l'ecran du telephone
        # puis remonter les ancetres jusqu'au conteneur telephone
        lines.append("\n=== CHAINE D'ANCETRES DE .di (dynamic island) ===")
        ancestors = page.evaluate("""() => {
            const di = document.querySelector('.di');
            if (!di) return 'PAS DE .di';
            const out = [];
            let el = di;
            while (el && el !== document.body) {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                out.push({
                    tag: el.tagName,
                    id: el.id,
                    cls: (typeof el.className === 'string' ? el.className : '').slice(0, 150),
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    position: cs.position,
                    borderRadius: cs.borderRadius,
                    bg: cs.backgroundColor,
                    overflow: cs.overflow,
                    border: cs.border,
                    boxShadow: cs.boxShadow.slice(0, 120),
                    animation: cs.animation,
                    transform: cs.transform
                });
                el = el.parentElement;
            }
            out.reverse();
            return out;
        }""")
        lines.append(json.dumps(ancestors, indent=2))

        # Structure arborescente du conteneur telephone (le parent qui fait ~260 de large)
        lines.append("\n=== ARBRE DU TELEPHONE ===")
        tree = page.evaluate("""() => {
            const di = document.querySelector('.di');
            if (!di) return 'PAS DE .di';
            // remonter jusqu'a l'element de ~250-280px de large (la coque)
            let phone = di;
            while (phone.parentElement && phone.parentElement !== document.body) {
                const r = phone.getBoundingClientRect();
                if (r.width >= 240 && r.width <= 340 && r.height >= 500) break;
                phone = phone.parentElement;
            }
            const out = [];
            const walk = (el, depth) => {
                if (depth > 10) return;
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                out.push({
                    depth,
                    tag: el.tagName,
                    cls: (typeof el.className === 'string' ? el.className : '').slice(0, 100),
                    id: el.id,
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    bg: cs.backgroundColor,
                    radius: cs.borderRadius,
                    text: (el.children.length === 0 ? (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 100) : '')
                });
                for (const c of el.children) walk(c, depth + 1);
            };
            walk(phone, 0);
            return out;
        }""")
        lines.append(json.dumps(tree, indent=2))

        browser.close()

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(str(l) for l in lines))
    print("OK", OUT)

if __name__ == "__main__":
    main()
