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
    pg2.click("#upd .btn"); pg2.wait_for_timeout(600)
    f=[c for c in pg2.evaluate("window.__calls") if c[1]=="fire_trigger"]
    print("one click starts the updater:", f)
    if not (len(f)==1 and f[0][2]["trigger_id"]=="trig_upd" and "99.0.0" in f[0][2]["text"] and "Updating now" in pg2.inner_text("#upd")): errs.append("update click")
    pg3=b.new_page(viewport={"width":1300,"height":900}); pg3.add_init_script("window.__release = '99.0.0';window.__noUpdater=true;")
    pg3.goto(U); pg3.wait_for_timeout(9500); pg3.evaluate("navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()}")
    pg3.click("#upd .btn"); pg3.wait_for_timeout(600); print("no updater: copied", bool(pg3.evaluate("window.__clip")))
    if not pg3.evaluate("window.__clip") or [c for c in pg3.evaluate("window.__calls") if c[1]=="fire_trigger"]: errs.append("update fallback")
    pg2.screenshot(path="/tmp/upd.png")
print("ERRORS:", errs)
