"""Rebuild the two standalone entry points, or a single optional output path."""
from pathlib import Path
from base64 import b64encode
import sys

root = Path(__file__).resolve().parent
src = root / 'src'

def read(path):
    return (src / path).read_text(encoding='utf-8')

css = read('style.css')
for marker, font in [('REGULAR', '400Regular'), ('BOLD', '700Bold')]:
    encoded = b64encode((src / 'fonts' / (font + '.woff')).read_bytes()).decode()
    css = css.replace('FONT_' + marker, encoded)
css += '\n/*\n' + read('fonts/OFL.txt') + '\n*/'
names = 'terrain engine forecast charts flora sprites landscape art app lab map'.split()
script = '\n'.join('\n// --- ' + f + '.js ---\n' + read(f + '.js') for f in names)
assert '</script' not in script.lower()
html = read('template.html').replace('/*INLINE_STYLES*/', css).replace('/*INLINE_SCRIPT*/', script)
outputs = [Path(sys.argv[1])] if len(sys.argv) > 1 else [root / 'Main.html', root / 'index.html']
for out in outputs:
    out.write_bytes(html.encode('utf-8'))
    print(out.name, out.stat().st_size)
