"""Extraction complète : outerHTML du téléphone, bannières dans l'écran,
chips flottants autour, keyframes CSS."""
import json
from playwright.sync_api import sync_playwright

OUT_HTML = "/tmp/render/dev_outerhtml.txt"
OUT_DETAILS = "/tmp/render/details_dump.txt"

def main():
    details = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1366, "height": 900})
        page.goto("https://klapads.com/", wait_until="networkidle", timeout=90000)
        page.wait_for_timeout(3000)

        # ---------- 1. outerHTML complet du téléphone (.dev) ----------
        dev_html = page.evaluate("() => document.querySelector('header.hero .dev') ? document.querySelector('header.hero .dev').outerHTML : document.querySelector('.dev').outerHTML")
        with open(OUT_HTML, "w", encoding="utf-8") as f:
            f.write(dev_html)
        details.append(f"=== .dev outerHTML : {len(dev_html)} caractères (écrit dans {OUT_HTML}) ===")

        # aussi le conteneur .flow (le téléphone + ses chips flottants)
        flow_html = page.evaluate("() => document.querySelector('header.hero .flow').outerHTML")
        with open("/tmp/render/flow_outerhtml.txt", "w", encoding="utf-8") as f:
            f.write(flow_html)
        details.append(f"=== .flow outerHTML : {len(flow_html)} caractères (écrit dans /tmp/render/flow_outerhtml.txt) ===")

        # ---------- 2. Styles calculés de tous les éléments du téléphone ----------
        def style_dump(sel, label):
            data = page.evaluate("""(sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                const g = (k) => cs.getPropertyValue(k);
                return {
                    selector: sel,
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    display: cs.display, position: cs.position,
                    inset: {top: cs.top, right: cs.right, bottom: cs.bottom, left: cs.left},
                    margin: cs.margin, padding: cs.padding,
                    width: cs.width, height: cs.height,
                    background: cs.background.slice(0, 400),
                    color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
                    fontFamily: cs.fontFamily.slice(0, 120), lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing,
                    borderRadius: cs.borderRadius, border: cs.border,
                    boxShadow: cs.boxShadow, backdropFilter: cs.backdropFilter || g('backdrop-filter') || g('-webkit-backdrop-filter'),
                    animation: cs.animation, transition: cs.transition, transform: cs.transform,
                    opacity: cs.opacity, zIndex: cs.zIndex, overflow: cs.overflow, textAlign: cs.textAlign,
                    backgroundImage: g('background-image').slice(0, 300),
                    customVars: (() => { const o = {}; for (const s of el.style) o[s] = el.style.getPropertyValue(s); return o; })()
                };
            }""", sel)
            details.append(f"\n=== STYLES {label} ({sel}) ===")
            details.append(json.dumps(data, indent=2, ensure_ascii=False))

        for sel, label in [
            (".dev", "téléphone flottant"),
            (".dev .fr", "cadre du téléphone"),
            (".dev .bez", "bezel"),
            (".dev .scr", "écran"),
            (".dev .vid", "vidéo dans l'écran"),
            (".dev .scrim", "scrim overlay"),
            (".dev .di", "dynamic island"),
            (".dev .sb", "status bar"),
            (".dev .tt", "onglets TikTok en haut d'écran"),
            (".dev .rc", "colonne d'actions à droite (likes)"),
            (".dev .bt", "texte bas d'écran (@camille)"),
            (".dev .nv", "barre de navigation bas d'écran"),
            (".dev .hi", "barre home indicator"),
        ]:
            style_dump(sel, label)

        # ---------- 3. Bannières dans l'écran : recherche exhaustive ----------
        # Cherche dans .scr tous les éléments qui ressemblent à un bandeau/pill/badge
        in_screen = page.evaluate("""() => {
            const scr = document.querySelector('.dev .scr');
            if (!scr) return 'PAS DE .scr';
            const scrR = scr.getBoundingClientRect();
            const out = [];
            scr.querySelectorAll('*').forEach(el => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                if (r.width < 20 || r.height < 8) return;
                // candidats "bannière" : largeur > 60% écran et hauteur < 60px, OU pill (radius>10 et h<40), OU fond non transparent
                const wide = r.width > scrR.width * 0.55 && r.height < 60;
                const pill = parseFloat(cs.borderRadius) > 10 && r.height < 45 && r.width > 40;
                const hasBg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none';
                const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
                if (wide || (pill && hasBg) || (pill && text)) {
                    out.push({
                        tag: el.tagName,
                        cls: (typeof el.className === 'string' ? el.className : ''),
                        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                        posInScreen: {
                            fromTopPx: Math.round(r.top - scrR.top),
                            fromBottomPx: Math.round(scrR.bottom - r.bottom),
                            fromLeftPct: +((r.left - scrR.left) / scrR.width * 100).toFixed(1),
                            widthPctOfScreen: +(r.width / scrR.width * 100).toFixed(1)
                        },
                        bg: cs.backgroundColor,
                        backgroundImage: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 250) : 'none',
                        color: cs.color,
                        fontSize: cs.fontSize, fontWeight: cs.fontWeight,
                        radius: cs.borderRadius,
                        padding: cs.padding,
                        animation: cs.animation !== 'none' ? cs.animation : 'none',
                        text: text.slice(0, 120),
                        html: el.outerHTML.slice(0, 1500)
                    });
                }
            });
            return out;
        }""")
        details.append("\n=== CANDIDATS BANNIÈRES DANS L'ÉCRAN (.scr) ===")
        details.append(json.dumps(in_screen, indent=2, ensure_ascii=False))

        # ---------- 4. Chips flottants autour du téléphone ----------
        # Éléments dans .flow / .stage mais HORS de .dev
        chips = page.evaluate("""() => {
            const dev = document.querySelector('.dev');
            const flow = dev.closest('.flow') || dev.parentElement;
            const devR = dev.getBoundingClientRect();
            const out = [];
            const walk = (root) => {
                for (const el of root.querySelectorAll('*')) {
                    if (dev.contains(el)) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 10 || r.height < 10 || r.width > 400) continue;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
                    const overlaps = !(r.right < devR.left - 5 || r.left > devR.right + 5 || r.bottom < devR.top - 5 || r.top > devR.bottom + 5);
                    // ne garder que les éléments proches du téléphone (qui le chevauchent ou sont à moins de 60px)
                    const near = Math.max(0, Math.max(devR.left - r.right, r.left - devR.right)) < 60 && Math.max(0, Math.max(devR.top - r.bottom, r.top - devR.bottom)) < 60;
                    if (!overlaps && !near) continue;
                    // ignorer les conteneurs sans style propre : garder ceux avec fond/animation/texte
                    if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' && !text && cs.animationName === 'none' && cs.backgroundImage === 'none') continue;
                    out.push({
                        tag: el.tagName,
                        cls: (typeof el.className === 'string' ? el.className : ''),
                        rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                        position: cs.position,
                        inset: {top: cs.top, left: cs.left, right: cs.right, bottom: cs.bottom},
                        bg: cs.backgroundColor,
                        backgroundImage: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 250) : 'none',
                        color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
                        radius: cs.borderRadius, padding: cs.padding, border: cs.border,
                        boxShadow: cs.boxShadow.slice(0, 200),
                        animation: cs.animation !== 'none' ? cs.animation : 'none',
                        text: text.slice(0, 100),
                        html: el.outerHTML.slice(0, 1200)
                    });
                }
            };
            walk(flow);
            return out;
        }""")
        details.append("\n=== CHIPS FLOTTANTS AUTOUR DU TÉLÉPHONE (dans .flow, hors .dev) ===")
        details.append(json.dumps(chips, indent=2, ensure_ascii=False))

        # Aussi : enfants directs de .flow pour voir la structure
        flow_children = page.evaluate("""() => {
            const dev = document.querySelector('.dev');
            const flow = dev.closest('.flow');
            return Array.from(flow.children).map(el => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                return {
                    tag: el.tagName, cls: el.className,
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    position: cs.position, animation: cs.animation,
                    text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 100)
                };
            });
        }""")
        details.append("\n=== ENFANTS DIRECTS DE .flow ===")
        details.append(json.dumps(flow_children, indent=2, ensure_ascii=False))

        # Et les enfants de .stage (hors .flow)
        stage_children = page.evaluate("""() => {
            const stage = document.querySelector('header.hero .stage');
            if (!stage) return 'PAS DE .stage';
            return Array.from(stage.children).map(el => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                return {
                    tag: el.tagName, cls: (typeof el.className === 'string' ? el.className : ''),
                    rect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)},
                    position: cs.position, animation: cs.animation,
                    text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 150)
                };
            });
        }""")
        details.append("\n=== ENFANTS DIRECTS DE .stage ===")
        details.append(json.dumps(stage_children, indent=2, ensure_ascii=False))

        # ---------- 5. Keyframes CSS ----------
        keyframes = page.evaluate("""() => {
            const wanted = new Set();
            // toutes les animations utilisées dans la zone hero
            document.querySelectorAll('header.hero *').forEach(el => {
                const cs = getComputedStyle(el);
                if (cs.animationName && cs.animationName !== 'none') wanted.add(cs.animationName);
            });
            const found = {};
            for (const sheet of document.styleSheets) {
                let rules;
                try { rules = sheet.cssRules; } catch (e) { continue; }
                if (!rules) continue;
                const scan = (ruleList) => {
                    for (const rule of ruleList) {
                        if (rule.type === CSSRule.WEBKIT_KEYFRAMES_RULE || rule.type === 7 || (rule.cssText && rule.cssText.startsWith('@keyframes'))) {
                            if (rule.name && wanted.has(rule.name)) {
                                found[rule.name] = rule.cssText;
                            }
                        } else if (rule.cssRules) {
                            scan(rule.cssRules);
                        }
                    }
                };
                scan(rules);
            }
            return {used: Array.from(wanted), found};
        }""")
        details.append("\n=== KEYFRAMES utilisés dans la hero ===")
        details.append("Animations détectées: " + json.dumps(keyframes["used"]))
        for name, css in keyframes["found"].items():
            details.append(f"\n--- @keyframes {name} ---\n{css}")

        # En plus : chercher les keyframes hov/float/bob explicitement dans toutes les feuilles
        extra = page.evaluate("""() => {
            const names = ['hov', 'float', 'bob', 'spin', 'pulse', 'rise', 'pop', 'in', 'slide', 'drift'];
            const found = {};
            for (const sheet of document.styleSheets) {
                let rules;
                try { rules = sheet.cssRules; } catch (e) { continue; }
                if (!rules) continue;
                const scan = (ruleList) => {
                    for (const rule of ruleList) {
                        const isKf = rule.type === 7 || (rule.cssText && rule.cssText.startsWith('@keyframes'));
                        if (isKf) {
                            const n = rule.name || '';
                            if (names.some(w => n.toLowerCase().includes(w))) {
                                found[n] = rule.cssText;
                            }
                        } else if (rule.cssRules) scan(rule.cssRules);
                    }
                };
                scan(rules);
            }
            return found;
        }""")
        details.append("\n=== KEYFRAMES SUPPLÉMENTAIRES (noms contenant hov/float/bob/spin/pulse/rise/pop/in/slide/drift) ===")
        for name, css in extra.items():
            details.append(f"\n--- @keyframes {name} ---\n{css}")

        browser.close()

    with open(OUT_DETAILS, "w", encoding="utf-8") as f:
        f.write("\n".join(str(d) for d in details))
    print("Détails écrits:", OUT_DETAILS)
    print("dev outerHTML:", len(dev_html), "caractères")

if __name__ == "__main__":
    main()
