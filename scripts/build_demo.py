"""Export only the in-browser sample editor, without sign-in or server calls."""
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "rowforge/static"
OUT = ROOT / "site"


def main():
    OUT.mkdir(exist_ok=True)
    html = (SRC / "index.html").read_text().split('<dialog id="account"')[0]
    html = html.replace('/static/', './').replace('href="/"', 'href="./"')
    left = html.index('<div class="access">')
    right = html.index('<a class="brand"', left)
    html = html[:left] + '''
    <div class="access"><a href="https://github.com/AnishChinnam/rowforge"
       style="color:#252925;line-height:40px">Source code</a></div>''' + html[right:]
    html = html.replace('<p class="story-footer"></p>',
                        '<p style="color:#404941">Interactive sample. Edits stay in your browser.</p>')
    (OUT / "index.html").write_text(html + '</div></body></html>')
    code = (SRC / "app.js").read_text()
    sample = code[code.index("const sampleRows ="):code.index("validateSample();\ndocument.querySelectorAll('[data-open]") + len('validateSample();')]
    (OUT / "app.js").write_text("const $ = id => document.getElementById(id);\n" + sample)
    for name in ("local-csv.js", "cover.js", "motion.js", "motion.css", "display.ttf", "display-OFL.txt", "entrance.js", "frontend-notices.txt", "grid.js", "grid.css", "grid-icons.woff2", 'studio.css', 'style.css', 'icon.svg', 'manrope.woff2', 'Manrope-LICENSE.txt'):
        copyfile(SRC / name, OUT / name)
    (OUT / '.nojekyll').touch()


if __name__ == '__main__':
    main()
