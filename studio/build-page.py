# Folds the built studio into one self-contained page.
import re
h = open('dist-studio/index.html').read()
m = re.search(r'<script type="module"[^>]*src="\./(assets/[^"]+)"></script>', h)
js = open('dist-studio/' + m[1]).read().replace('</script', '<\\/script')
h = h.replace(m[0], '').replace('</body>', '<script type="module">' + js + '</script></body>')
open('dist-studio/page.html', 'w').write(h)
