from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width":1400,"height":900}); pg = ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file://" + __import__("os").path.dirname(__import__("os").path.abspath(__file__)) + "/test.html"); pg.wait_for_timeout(1500)
    order = lambda: pg.evaluate("Array.from(document.querySelectorAll('#pg-overview [data-tile]')).map(function(t){return t.getAttribute('data-tile')})")
    print("before:", order())
    # a plain click on the header must not arrange
    pg.set_viewport_size({"width":1400,"height":1300}); pg.wait_for_timeout(300)
    h = pg.locator("#mstodo header h2").bounding_box(); c = pg.locator("#compose header h2").bounding_box()
    pg.mouse.click(h["x"]+5, h["y"]+5); print("arranging after click:", pg.evaluate("document.documentElement.classList.contains('arranging')"))
    pg.mouse.move(h["x"]+5, h["y"]+5); pg.mouse.down(); pg.wait_for_timeout(650)
    print("arranging after hold:", pg.evaluate("document.documentElement.classList.contains('arranging')"))
    pg.mouse.move(c["x"]+200, c["y"]+120, steps=12); pg.wait_for_timeout(200); pg.screenshot(path="/tmp/d-arr.png"); pg.mouse.up(); pg.wait_for_timeout(400)
    print("after drag:", order())
    # stat tiles
    a = pg.locator("#t-open").bounding_box(); d = pg.locator("#t-due").bounding_box()
    pg.mouse.move(a["x"]+20, a["y"]+20); pg.mouse.down(); pg.mouse.move(d["x"]+30, d["y"]+20, steps=10); pg.wait_for_timeout(150); pg.mouse.up()
    print("stats:", order()[:4], "| page still overview:", pg.evaluate("!document.getElementById('pg-overview').hidden"))
    pg.click("#arr-bar button"); pg.wait_for_timeout(200)
    print("off:", pg.evaluate("document.documentElement.classList.contains('arranging')"), "| saved:", pg.evaluate("localStorage.getItem('desk.layout')"))
    w = pg.evaluate("[document.getElementById('mstodo').getBoundingClientRect().width, document.getElementById('compose').getBoundingClientRect().width]"); print("widths todo, compose:", w)
    pg.reload(); pg.wait_for_timeout(1500); print("after reload:", order())
    # things still work after the move
    pg.fill("#todo-in","Layout test"); pg.click("#todo-add"); pg.wait_for_timeout(400); print("todo add ok:", "Layout test" in pg.inner_text("#todo-body"))
    pg.click("#rail button:has-text('Settings')"); pg.click("#set-layout"); pg.click("#rail button:has-text('Overview')"); pg.wait_for_timeout(300); print("reset:", order())
    print("ERRORS:", errs)
