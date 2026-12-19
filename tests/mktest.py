import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
h=open(R+'dist/index.html').read().replace('window.claude','(window.__fake||window.claude)')
i=h.index('<script>\nfunction deskMain')
h=h[:i]+'<script>\n'+open(R+'tests/fake.js').read()+'\n</script>\n'+h[i:]
open(R+'tests/test.html','w').write(h)
