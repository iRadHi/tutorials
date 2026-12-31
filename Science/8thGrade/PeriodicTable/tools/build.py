"""python tools/build.py  -> bundle index.html + js into publish/index.html (one file to share)"""
import os, re
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def publish():
    html = open(os.path.join(HERE, 'index.html'), encoding='utf-8').read()
    def inline(m):
        js = open(os.path.join(HERE, m.group(1)), encoding='utf-8').read()
        return '<script>\n' + js.replace('</script', r'<\/script') + '\n</script>'
    out = re.sub(r'<script src="([a-z]+\.js)"></script>', inline, html)
    os.makedirs(os.path.join(HERE, 'publish'), exist_ok=True)
    open(os.path.join(HERE, 'publish', 'index.html'), 'w', encoding='utf-8').write(out)
    print('publish/index.html written', len(out))

publish()
