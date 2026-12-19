import os
from playwright.sync_api import sync_playwright
U="file://"+os.path.dirname(os.path.abspath(__file__))+"/test.html"
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={"width":1300,"height":900}); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("window.__noConfig = true;")
    pg.goto(U); pg.wait_for_timeout(1200)
    print("setup shown:", pg.locator(".setup").count(), "| desk started:", pg.evaluate("!!document.querySelector('#todo-tabs button')"))
    pg.screenshot(path="/tmp/setup.png")
    pg.fill(".setup-f >> nth=0 >> input","Jen Savage"); pg.fill(".setup-f >> nth=1 >> input","jen.savage@center.example")
    pg.click(".setup-card button[type=submit]"); pg.wait_for_timeout(2500)
    print("after save:", pg.locator(".setup").count(), pg.evaluate("document.title"), pg.evaluate("JSON.stringify(CONFIG.myAddressMatch)+' '+CONFIG.todo.mineMatch+' '+CONFIG.doneBy"))
    print("writes:", [w for w in pg.evaluate("window.__writes") if "config" in w[1] or "meta" in w[1]])
    pg2=b.new_page(viewport={"width":1300,"height":900}); pg2.on("pageerror", lambda e: errs.append(str(e)))
    pg2.add_init_script("window.__release = '99.0.0';")
    pg2.goto(U); pg2.wait_for_timeout(9500)
    print("banner:", pg2.locator("#upd").is_visible(), pg2.locator("#upd").inner_text().replace("\n"," | "))
    pg2.evaluate("navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()}")
    pg2.click("#upd .btn"); pg2.wait_for_timeout(300); print("clip:", pg2.evaluate("window.__clip"))
    pg2.screenshot(path="/tmp/upd.png")
print("ERRORS:", errs)
