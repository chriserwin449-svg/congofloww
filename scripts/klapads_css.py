"""Extraction des variables CSS --rx/--ry/--rz et des règles CSS d'origine."""
import json
from playwright.sync_api import sync_playwright

OUT = "/tmp/render/css_rules.txt"

def main():
    lines = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.goto("https://klapads.com/", wait_until="networkidle", timeout=90000)
        page.wait_for_timeout(3000)

        # ---------- Variables CSS du téléphone ----------
        vars_dump = page.evaluate("""() => {
            const out = {};
            for (const sel of ['.iph', '.dev', '.fr', '.bez', '.scr']) {
                const el = document.querySelector('header.hero ' + sel);
                if (!el) { out[sel] = 'ABSENT'; continue; }
                const cs = getComputedStyle(el);
                out[sel] = {
                    '--rx': cs.getPropertyValue('--rx').trim(),
                    '--ry': cs.getPropertyValue('--ry').trim(),
                    '--rz': cs.getPropertyValue('--rz').trim(),
                    '--fs': cs.getPropertyValue('--fs').trim(),
                    fontSize: cs.fontSize,
                    width: cs.width, height: cs.height,
                    aspectRatio: cs.aspectRatio
                };
            }
            return out;
        }""")
        lines.append("=== VARIABLES CSS (--rx/--ry/--rz etc.) ===")
        lines.append(json.dumps(vars_dump, indent=2))

        # ---------- Règles CSS d'origine pour les classes clés ----------
        css_rules = page.evaluate("""() => {
            const wanted = ['.iph', '.dev', '.fr', '.bez', '.scr', '.vid', '.scrim', '.di', '.sb',
                             '.tt', '.rc', '.bt', '.nv', '.hi', '.plus', '.ed', '.b1', '.b2', '.b3', '.b4',
                             '.flow', '.stage', '.gen-col', '.gen', '.gen-in', '.gen-ico', '.gen-type',
                             '.gen-btn', '.gen-out', '.arrow3d', 'header.hero', '.hero.dark'];
            const found = {};
            const push = (selector, cssText) => {
                if (!found[selector]) found[selector] = [];
                found[selector].push(cssText);
            };
            for (const sheet of document.styleSheets) {
                let rules;
                try { rules = sheet.cssRules; } catch (e) { continue; }
                if (!rules) continue;
                const scan = (ruleList, media) => {
                    for (const rule of ruleList) {
                        if (rule.media) { scan(rule.cssRules, rule.media.mediaText); continue; }
                        if (!rule.selectorText) continue;
                        for (const w of wanted) {
                            // matcher .sb mais pas .sb-x ; gérer les sélecteurs composés
                            const parts = rule.selectorText.split(',').map(s => s.trim());
                            for (const part of parts) {
                                const cls = '.' + part.split('.').pop().split(':')[0].split('[')[0].trim();
                                // on veut les règles qui ciblent exactement cette classe (dernier sélecteur simple)
                                if (part === w || part.endsWith(' ' + w) || part === 'header.hero ' + w || part.endsWith('.hero ' + w)) {
                                    push(w, (media ? '@media ' + media + ' { ' : '') + rule.cssText + (media ? ' }' : ''));
                                    break;
                                }
                            }
                        }
                    }
                };
                scan(rules, null);
            }
            return found;
        }""")
        lines.append("\n=== RÈGLES CSS ORIGINALES ===")
        for sel, rules in css_rules.items():
            lines.append(f"\n----- {sel} -----")
            for r in rules:
                lines.append(r)

        browser.close()

    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(str(l) for l in lines))
    print("OK:", OUT, "-", sum(len(str(l)) + 1 for l in lines), "caractères")

if __name__ == "__main__":
    main()
