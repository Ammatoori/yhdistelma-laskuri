from pathlib import Path
import json

root = Path("_site")
index = root / "index.html"
jsfile = root / "app.js"
cssfile = root / "style.css"
swfile = root / "sw.js"
manifestfile = root / "manifest.webmanifest"

def replace_once(text, old, new, label):
    assert old in text, f"Cannot locate {label}"
    return text.replace(old, new, 1)

html = index.read_text(encoding="utf-8")
html = replace_once(html, "<title>Lasten lääkelaskuri</title>", "<title>Lääke- ja infuusiolaskuri</title>", "title")
html = replace_once(html, "<h1>Lasten lääkelaskuri</h1>", "<h1>Lääke- ja infuusiolaskuri</h1>", "heading")
html = replace_once(html, "<p>Annokset & nestetarve</p>", "<p>Lääkeannokset · nestetarve · infuusio</p>", "subtitle")
html = replace_once(html, "TESTIVERSIO · EI KLIINISEEN KÄYTTÖÖN", "ITSENÄINEN TESTIVERSIO · EI KLIINISEEN KÄYTTÖÖN", "test warning")
html = replace_once(html, 'data-tab="fluid" aria-selected="false">Nestetarve / infuusio</button>',
                    'data-tab="fluid" aria-selected="false">Nestetarve</button><button class="tab" data-tab="infusion" aria-selected="false">Jatkuva infuusio</button>', "tabs")
infusion = """<section id="infusionTab" class="panel content hidden">
<div class="sectionhead"><h2>Jatkuva infuusio</h2><span class="muted">Erillinen infuusiolaskuri</span></div>
<p class="smallnote">Paino tulee yläosan Paino-kentästä. Syötä joko nopeus tai tavoiteannos.</p>
<label class="field">Infuusiolääke<select id="infDrug"><option value="">Valitse lääke...</option></select></label>
<p class="inf-meta" id="infDetails"></p>
<div class="inf-fields"><label class="field">Nopeus (ml/h)<input type="text" inputmode="decimal" id="infRate" placeholder="esim. 2,5" autocomplete="off"></label>
<label class="field">Tavoiteannos <span id="infDoseUnit"></span><input type="text" inputmode="decimal" id="infDose" placeholder="esim. 0,1" autocomplete="off"></label></div>
<p class="smallnote">Kun muokkaat toista kenttää, toinen tyhjennetään.</p>
<p id="infError" role="alert" class="error"></p>
<div id="infResult" aria-live="polite"></div>
<button type="button" class="inf-clear" id="infClear">Tyhjennä infuusiokentät</button>
<p class="disclaimer">Infuusiolääkkeiden vahvuudet ja annosvälit ovat peräisin Infuusiolaskuri_PWA-projektista; niitä ei ole riippumattomasti varmennettu kliiniseen käyttöön. Tarkista valmiste, laimennus ja annosraja riippumattomasta lääkeohjeesta.</p>
</section>
"""
html = replace_once(html, '<section class="source">', infusion + '<section class="source">', "infusion section")
html = replace_once(html, '<script type="module" src="./app.js"></script>',
                    '<script type="module" src="./app.js"></script><script type="module" src="./infusion.js"></script>', "infusion script")
html = replace_once(html, "Lasten lääkelaskuri · tarkistusversio", "Yhdistelmälaskuri · itsenäinen testiversio", "footer")
index.write_text(html, encoding="utf-8")

js = jsfile.read_text(encoding="utf-8")
js = replace_once(js, "lasten-settings", "yhdistelma-settings", "local storage namespace")
old_tabs = "$('fluidTab').classList.toggle('hidden',b.dataset.tab!=='fluid');renderFluid()"
new_tabs = "$('fluidTab').classList.toggle('hidden',b.dataset.tab!=='fluid');$('infusionTab').classList.toggle('hidden',b.dataset.tab!=='infusion');renderFluid()"
js = replace_once(js, old_tabs, new_tabs, "tab navigation")
jsfile.write_text(js, encoding="utf-8")

css = cssfile.read_text(encoding="utf-8")
css += """
.tabs .tab{min-width:0}
@media(max-width:410px){.tabs{gap:4px}.tabs .tab{font-size:11px;padding:10px 4px}}
.inf-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.inf-fields input{width:100%;box-sizing:border-box}
.inf-meta{font-size:14px;font-weight:650;color:var(--muted)}
.inf-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.inf-results .tile{min-width:0}
.inf-warning{padding:12px;background:var(--redbg);color:var(--red);font-weight:800;border-radius:12px}
.inf-clear{margin:12px 0;padding:10px;border-radius:10px;background:var(--accentlight);color:var(--text);border:1px solid var(--line);font-weight:700}
@media(max-width:360px){.inf-fields{grid-template-columns:1fr}}
"""
cssfile.write_text(css, encoding="utf-8")

manifest = json.loads(manifestfile.read_text(encoding="utf-8"))
manifest.update(name="Lääke- ja infuusiolaskuri – itsenäinen testiversio",
                short_name="Yhdistelmälaskuri",
                description="Lasten annoslaskuri, nestetarve ja jatkuva infuusio samassa erillisessä PWA-testiversiossa",
                id="./?app=yhdistelma-v1", start_url="./", scope="./")
manifestfile.write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")

sw = swfile.read_text(encoding="utf-8")
import re
sw, n = re.subn(r"lasten-laakelaskuri-v\d+", "yhdistelma-laskuri-v01", sw, count=1)
assert n == 1, "SW cache name not found"
sw = replace_once(sw, "'./app.js'", "'./app.js','./infusion.js'", "infusion offline asset")
sw = replace_once(sw, "k=>k!==CACHE", "k=>k.startsWith('yhdistelma-laskuri-')&&k!==CACHE", "isolated cache cleanup")
swfile.write_text(sw, encoding="utf-8")
(root / "infusion.js").write_bytes(Path("infusion.js").read_bytes())
(root / ".nojekyll").write_text("", encoding="utf-8")
print("Standalone three-tab site prepared without altering original applications")
