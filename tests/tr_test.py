import json
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1440,"height":1000})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file://" + __import__("os").path.dirname(__import__("os").path.abspath(__file__)) + "/test.html"); pg.wait_for_timeout(2600)
    def shot(sel,path):
        try: pg.locator(sel).first.screenshot(path=path, timeout=5000)   # a picture for the person running the test; never a reason to fail
        except Exception: pass
    T=lambda s: pg.locator(s).first.inner_text().replace("\n"," | ")[:400]
    calls=lambda: pg.evaluate("window.__calls.filter(c=>/^todo_(play|stage|step|wait)/.test(c[1])).map(c=>[c[1],c[2]])")
    print("strip:", T("#tr-box"))
    shot("#tr-box","/tmp/tr1.png")
    # open first card, check step 3
    pg.click(".pcard:has-text('Backwards') >> .ptog"); pg.wait_for_timeout(300)
    shot(".pcard:has-text('Backwards')","/tmp/tr2.png")
    pg.locator(".pcard:has-text('Backwards') >> .sitem >> nth=2 >> input[type=checkbox]").check(); pg.wait_for_timeout(400)
    print("after step check:", calls()[-1], "|", T(".pcard:has-text('Backwards') >> .sbar"))
    # add a step
    pg.fill(".pcard:has-text('Backwards') >> .sadd input", "Send the calendar to Jen"); pg.press(".pcard:has-text('Backwards') >> .sadd input","Enter"); pg.wait_for_timeout(400)
    print("add:", calls()[-1])
    # mark the new step waiting on Jen
    pg.locator(".pcard:has-text('Backwards') >> .sitem >> nth=3").hover()
    pg.click(".pcard:has-text('Backwards') >> .sitem >> nth=3 >> button[aria-label='Mark as waiting on someone']"); pg.wait_for_timeout(200)
    pg.fill(".wform input >> nth=0","Jen"); print("hint:", T(".whint")); pg.fill(".wform input >> nth=1","review the calendar"); pg.click(".wform button[type=submit]"); pg.wait_for_timeout(500)
    print("wait:", calls()[-1], "| toast:", T("#toasts"))
    # stage set by hand
    pg.click(".pcard:has-text('Backwards') >> .sseg >> nth=3"); pg.wait_for_timeout(400)
    print("stage:", calls()[-1], "|", T(".pcard:has-text('Backwards') >> .phand"))
    # second card: no steps, stale, propose
    c2=".pcard:has-text('EMDR Basic')"
    print("card2:", T(c2))
    pg.click(c2+" >> .ptog"); pg.wait_for_timeout(200)
    pg.click(c2+" >> .btn.spark"); pg.wait_for_timeout(500)
    shot(c2,"/tmp/tr3.png")
    pg.locator(c2+" >> .prow >> nth=1 >> input[type=checkbox]").uncheck()
    pg.click(c2+" >> text=Add these steps"); pg.wait_for_timeout(900)
    print("proposed added:", [c for c in calls() if c[0]=="todo_step_add"][-2:], "|", T(c2+" >> .sbar"))
    # park card 2
    pg.click(c2+" >> button[aria-label^='Park it']") ; pg.wait_for_timeout(500)
    print("park:", calls()[-1], "| play count:", T("#tr-box .seg"))
    # put t3 in play from the list
    pg.locator(".trow2:has-text('heartbeat')").hover()
    pg.click(".trow2:has-text('heartbeat') >> button.playb"); pg.wait_for_timeout(500)
    print("play:", calls()[-1], "| cards:", pg.locator(".pcard").count())
    # views
    pg.click("#tr-box .seg button:has-text(\"I'm waiting on\")"); pg.wait_for_timeout(200); print("them:", T("#tr-box"))
    shot("#tr-box","/tmp/tr4.png")
    pg.click("#tr-box .seg button:has-text('Waiting on me')"); pg.wait_for_timeout(200); print("me:", T("#tr-box"))
    # jen tab mini bar
    pg.click("#todo-tabs button:has-text('Jen')"); pg.wait_for_timeout(200); print("jen:", T("#todo-body"), pg.locator("#todo-body .mbar").count())
    # copy for claude
    pg.click("#tr-box .seg button:has-text('In play')"); pg.wait_for_timeout(200)
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()}")
    pg.click(".pcard:has-text('Backwards') >> button[aria-label^='Copy for Claude']"); pg.wait_for_timeout(300)
    c=pg.evaluate("window.__clip||''"); print("brief:", repr(c[c.find("WHERE IT STANDS"):][:900]) if c else "none")
    print("hello:", T("#hello-sub"))
    pg.screenshot(path="/tmp/tr5.png")
    # narrow
    pg.set_viewport_size({"width":820,"height":1000}); pg.wait_for_timeout(400); shot("#mstodo","/tmp/tr6.png")
print("ERRORS:", errs)
