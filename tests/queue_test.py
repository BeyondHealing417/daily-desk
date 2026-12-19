"""Folding cards on Waiting on you, and the queue of work handed to projects. Example data only."""
import json, os
from playwright.sync_api import sync_playwright
U="file://"+os.path.dirname(os.path.abspath(__file__))+"/test.html"
errs=[]
def ok(name, cond, extra=""):
    print(("pass " if cond else "FAIL ")+name, extra)
    if not cond: errs.append(name)
def page(b, extra="", store=None):
    pg=b.new_page(viewport={"width":1400,"height":1000}); pg.on("pageerror", lambda e: errs.append(str(e)))
    pre="".join("try{localStorage.setItem(%s,%s)}catch(e){};" % (json.dumps(k), json.dumps(json.dumps(v))) for k,v in (store or {}).items())
    pg.add_init_script(pre+extra)
    pg.goto(U); pg.wait_for_timeout(4200); return pg
calls=lambda pg,t: [c for c in pg.evaluate("window.__calls") if c[1]==t]
ago=lambda m: "new Date(Date.now()-%d*60000).toISOString()" % m
def run(title,status,sent,extra=""): return "{project:'BHI Marketing',worker:'trig_mkt',title:%s,brief:'Brief for %s',status:'%s',sentAt:%s,startedAt:%s%s}" % (json.dumps(title),title,status,ago(sent),ago(sent),extra)
with sync_playwright() as p:
    b=p.chromium.launch()
    # ---- fold cards ----
    pg=page(b); pg.click("#rail >> text=Waiting"); pg.wait_for_timeout(300)
    c=lambda i: pg.locator("#item-"+i)
    ok("every open card has a caret, and starts open", pg.locator("#list .card .fold-b").count()==5 and pg.locator("#list .card.folded").count()==0)
    ok("cleared cards have no caret", pg.locator("#cleared .fold-b").count()==0)
    c("i2").locator(".fold-b").click(); pg.wait_for_timeout(150)
    ok("folded shows the top row only", "folded" in c("i2").get_attribute("class") and not c("i2").locator(".ask").is_visible() and not c("i2").locator(".acts").is_visible() and c("i2").locator(".who").is_visible())
    ok("folded keeps the wait and the due date on the top row", c("i2").locator(".pill").is_visible() and c("i2").locator(".fold-due").is_visible() and "Due" in c("i2").locator(".row").first.inner_text())
    ok("an open card shows its due date where it was", not c("i3").locator(".fold-due").count() and not c("i2").locator(".row").nth(1).is_visible())
    ok("the caret says what it does", c("i2").locator(".fold-b").get_attribute("aria-expanded")=="false" and "Show details for Alma Morrow"==c("i2").locator(".fold-b").get_attribute("aria-label"))
    c("i4").locator(".fold-b").focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(150)
    ok("the caret works from the keyboard", "folded" in c("i4").get_attribute("class"))
    pg.reload(); pg.wait_for_timeout(4200); pg.click("#rail >> text=Waiting"); pg.wait_for_timeout(300)
    ok("the desk remembers each card", pg.locator("#list .card.folded").count()==2 and "folded" in c("i2").get_attribute("class"))
    pg.click("#fold-sw >> text=Fold all"); pg.wait_for_timeout(200)
    ok("Fold all folds everything but priority 1", pg.locator("#list .card.folded").count()==4 and "folded" not in c("i1").get_attribute("class"))
    ok("a private card folds without showing more", "Supervision" not in c("i5").locator(".row").first.inner_text())
    pg.screenshot(path="/tmp/q-fold.png")
    c("i1").locator(".fold-b").click(); pg.wait_for_timeout(150)
    ok("a priority 1 card can still be folded by hand", pg.locator("#list .card.folded").count()==5 and pg.locator("#fold-sw >> text=Open all").count()==1)
    pg.click("#fold-sw >> text=Open all"); pg.wait_for_timeout(200)
    ok("Open all opens every card", pg.locator("#list .card.folded").count()==0 and pg.locator("#fold-sw >> text=Fold all").count()==1)
    # pinned cards sit at the very top, above older priority 1 mail
    D="function(n){var d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}"
    pg=page(b,"var dd=%s;window.__items=[{id:'a',who:'Old One',inbox:'center',action:'reply',priority:1,received:dd(-9),subject:'Older',status:'open'},{id:'b',who:'Ledger Bank',inbox:'center',action:'do',priority:1,received:dd(-1),subject:'Exception',status:'open',pin:true},{id:'c',who:'Low',inbox:'center',action:'reply',priority:3,received:dd(-20),subject:'Low',status:'open'}];" % D, {"desk.cardFoldAll":True})
    pg.click("#rail >> text=Waiting"); pg.wait_for_timeout(300)
    ids=pg.evaluate("Array.prototype.map.call(document.querySelectorAll('#list .card'),function(n){return n.id})")
    ok("a pinned card is first", ids==["item-b","item-a","item-c"], ids)
    ok("with Fold all on, priority 1 and pinned cards start open and the rest start folded", [("folded" in pg.locator("#"+i).get_attribute("class")) for i in ids]==[False,False,True])
    # ---- queue ----
    seed="window.__seedRuns={'runs/rdone00001':%s,'runs/rblock0001':%s,'runs/rrun000001':%s,'runs/rqueue0001':%s,'runs/rqueue0002':%s,'runs/rquiet0001':%s,'runs/rgone00001':%s};" % (
        run("April recording answer","done",50,",doneAt:%s,summary:'Draft saved in Outlook.',link:'https://outlook.office365.com/d1'" % ago(20)),
        run("Mailer rewrite","blocked",90,",doneAt:%s,summary:'I need to know which list this goes to.'" % ago(60)),
        run("Landing page copy","working",12,",note:'Reading the brand file.'"),
        run("Workshop recap","queued",8), run("Second in line","queued",3),
        run("Went quiet","sent",300), run("Cleared one","done",40,",cleared:true"))
    pg=page(b,seed)
    t=pg.inner_text("#queue-tile")
    ok("the tile counts each group", [x.inner_text() for x in pg.locator("#queue-tile .qstats b").all()]==["3","1","2"], t.replace("\n"," | ")[:300])
    ok("the tile lists what needs you first, then finished work", pg.locator("#queue-tile .qrow").count()==4 and pg.locator("#queue-tile .qrow").first.get_attribute("class").find("q-need")>-1 and "2 more" in t)
    ok("the rail counts the queue and marks it", pg.inner_text("#n-queue")=="6" and pg.get_attribute("#n-queue","class")=="hot")
    ok("a queued brief waits while that project is running", not calls(pg,"fire_trigger"))
    pg.locator("#queue-tile").scroll_into_view_if_needed(); pg.screenshot(path="/tmp/q-tile.png")
    pg.click("#queue-tile .qstats"); pg.wait_for_timeout(400)
    ok("clicking the tile opens the Queue page", pg.locator("#pg-queue").is_visible() and not pg.locator("#pg-overview").is_visible())
    g=lambda k: pg.locator("#queue-board .qg.q-"+k)
    ok("three groups with the right rows", [g(k).locator(".qrow").count() for k in ("back","running","queued")]==[3,1,2] and "Cleared one" not in pg.inner_text("#queue-board"))
    bt=g("back").inner_text()
    ok("back to you says what happened in plain words", "stopped and needs you" in bt and "which list" in bt and "Back from BHI Marketing" in bt and "No word back from BHI Marketing" in bt, bt.replace("\n"," | ")[:400])
    ok("running shows the project's own progress note", "Running in BHI Marketing, 12 min. Reading the brand file." in g("running").inner_text(), g("running").inner_text())
    ok("running work has no buttons to press", g("running").locator(".qrow button:not(.fold-b)").count()==0)
    g("queued").locator(".fold-b").first.click(); pg.wait_for_timeout(150)
    ok("the caret shows the brief that was sent", "Brief for Workshop recap" in g("queued").inner_text())
    pg.screenshot(path="/tmp/q-page.png", full_page=True)
    g("queued").locator("text=Remove").nth(1).click(); pg.wait_for_timeout(300)
    ok("Remove takes a brief out of the queue", g("queued").locator(".qrow").count()==1 and pg.evaluate("window.__saved['runs/rqueue0002'].cleared")==True and not calls(pg,"fire_trigger"))
    g("queued").locator("text=Start now").click(); pg.wait_for_timeout(600)
    f=calls(pg,"fire_trigger"); ok("Start now starts it at once", len(f)==1 and "RUN rqueue0001" in f[0][2]["text"] and "Brief for Workshop recap" in f[0][2]["text"] and g("running").locator(".qrow").count()==2, f)
    g("back").locator("text=Send again").first.click(); pg.wait_for_timeout(600)
    sv=pg.evaluate("window.__saved")
    new=[v for k,v in sv.items() if k.startswith("runs/") and v.get("title")=="Mailer rewrite" and not v.get("cleared")]
    ok("Send again queues a fresh copy behind the running work and clears the old one", len(new)==1 and new[0]["status"]=="queued" and sv["runs/rblock0001"]["cleared"]==True and len(calls(pg,"fire_trigger"))==1, new)
    g("back").locator("text=Clear").first.click(); pg.wait_for_timeout(300)
    ok("Clear takes finished work off the board", g("back").locator(".qrow").count()==1)
    # hand off from the form: first goes straight out, the second waits behind it
    pg=page(b); pg.click("#rail >> text=Queue"); pg.wait_for_timeout(300)
    ok("an empty queue says so", "Nothing is running." in pg.inner_text("#queue-board") and pg.inner_text("#n-queue")=="")
    pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(200)
    ok("an empty brief is not sent", not calls(pg,"fire_trigger"))
    pg.fill("#q-title","Recap email"); pg.fill("#q-brief","Draft the recap email for the workshop and save it as a draft."); pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(700)
    f=calls(pg,"fire_trigger"); ok("the form starts the project's worker with the brief", len(f)==1 and f[0][2]["trigger_id"]=="trig_mkt" and "Draft the recap email" in f[0][2]["text"] and pg.input_value("#q-brief")=="", f)
    pg.fill("#q-brief","Then write three subject lines for it and list them."); pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(700)
    ok("a second brief for the same project is queued, not started", len(calls(pg,"fire_trigger"))==1 and pg.locator("#queue-board .qg.q-queued .qrow").count()==1 and pg.locator("#queue-board .qg.q-running .qrow").count()==1)
    pg.fill("#q-brief","Reply about the subpoena for my client."); pg.wait_for_timeout(100)
    ok("a private-looking brief is flagged before it is sent", pg.locator("#q-warn").is_visible())
    ok("nothing here sends mail", not calls(pg,"outlook_send_mail") and not calls(pg,"send_message"))
    # the next queued brief starts by itself once the one ahead has reported back
    pg=page(b,"window.__seedRuns={'runs/rdone00001':%s,'runs/rqueue0001':%s,'runs/rqueue0002':%s};" % (run("Finished","done",50,",doneAt:%s" % ago(5)), run("Next up","queued",8), run("After that","queued",3)))
    pg.wait_for_timeout(800); f=calls(pg,"fire_trigger")
    ok("the oldest queued brief starts when nothing is running, and only that one", len(f)==1 and "RUN rqueue0001" in f[0][2]["text"], f)
    pg=page(b,"window.__seedRuns={'runs/rqueue0001':%s};" % run("Stale","queued",60*30))
    ok("a brief queued more than a day ago waits for you instead of starting", not calls(pg,"fire_trigger") and "more than a day ago" in pg.inner_text("#queue-tile"))
    pg=page(b,"window.__noWorkers=true;"); pg.click("#rail >> text=Queue"); pg.wait_for_timeout(300)
    ok("with no workers the form explains how to add one", "Daily Desk worker" in pg.inner_text("#queue-new") and pg.locator("#q-brief").count()==0)
    # a saved layout from before the update keeps its order and gains the new tile
    pg=page(b,store={"desk.layout":{"overview/pane":["daytile","compose","mstodo","fresh-wrap"]}})
    order=pg.evaluate("Array.prototype.map.call(document.querySelectorAll('#pg-overview [data-tile]'),function(n){return n.getAttribute('data-tile')}).filter(function(x){return !/^t-/.test(x)})")
    ok("an older saved layout is kept and the Queue tile joins it", order.index("daytile")<order.index("compose")<order.index("mstodo") and "queue-tile" in order, order)
print("ERRORS:", errs)
