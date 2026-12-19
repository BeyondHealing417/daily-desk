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
    # ---- read the email on its card ----
    BODY=lambda i,who,addr,sub,html: {"id":i,"subject":sub,"sender":{"name":who,"address":addr},"toRecipients":[],"ccRecipients":[],"bccRecipients":[],"hasAttachments":False,"body":{"contentType":"html","content":html}}
    IT=[{"id":"m1","who":"Corinne Mallory","inbox":"center","action":"reply","priority":2,"received":"2026-01-02","subject":"April recording","ask":"Pick a Tuesday.","screened":True,"link":"https://outlook.office365.com/owa/?ItemID=m1&x=1","status":"open"},
        {"id":"m2","who":"Dr. Example","inbox":"center","action":"reply","priority":3,"received":"2026-01-02","subject":"Supervision question","sensitive":True,"link":"https://outlook.office365.com/owa/?ItemID=m2&x=1","status":"open"},
        {"id":"m3","who":"Sam Colleague","inbox":"center","action":"reply","priority":3,"received":"2026-01-02","subject":"Room list","ask":"Send the room list.","screened":True,"link":"https://outlook.office365.com/owa/?ItemID=m3&x=1","status":"open"}]
    BD={"m1":BODY("m1","Corinne Mallory","corinne@brightwater.example","April recording","<p>Hi,</p><p>Would the second or the fourth Tuesday in April suit you?</p><p>Corinne</p>"),
        "m3":BODY("m3","Sam Colleague","sam@center.example","Room list","<p>Please send the room list. It is about the subpoena for a client.</p>")}
    pg=page(b,"window.__items=%s;window.__bodies=%s;window.__privacy=%s;" % (json.dumps(IT),json.dumps(BD),json.dumps({"mode":"approved","domains":["brightwater.example","center.example"],"senders":[],"words":[]})))
    pg.click("#rail >> text=Waiting"); pg.wait_for_timeout(300)
    ok("a card offers to read the email here, and has not fetched it yet", pg.locator("#item-m1 .mail-tg").count()==1 and not calls(pg,"read_resource"))
    ok("a sensitive card has no reader", pg.locator("#item-m2 .mail-tg").count()==0)
    pg.click("#item-m1 .mail-tg"); pg.wait_for_timeout(600)
    ok("the whole email shows on the card", "second or the fourth Tuesday" in pg.inner_text("#item-m1 .mail-body") and pg.locator("#item-m1 .acts").is_visible())
    pg.click("#item-m3 .mail-tg"); pg.wait_for_timeout(600)
    ok("an email that turns out to be private is not shown", "kept off the desk" in pg.inner_text("#item-m3 .mail-body") and "subpoena" not in pg.inner_text("#item-m3"))
    pg.click("#item-m1 .fold-b"); pg.wait_for_timeout(100); ok("folding hides the email too", not pg.locator("#item-m1 .mail-body").is_visible())
    n=len(calls(pg,"read_resource")); pg.click("#item-m1 .fold-b"); pg.wait_for_timeout(300)
    ok("opening it again shows the email without reading it twice", pg.locator("#item-m1 .mail-body pre").is_visible() and len(calls(pg,"read_resource"))==n)
    ok("the email text is not saved anywhere", "fourth Tuesday" not in json.dumps(pg.evaluate("window.__saved")) and "fourth Tuesday" not in pg.evaluate("JSON.stringify(localStorage)"))
    pg.screenshot(path="/tmp/q-mail.png")
    # ---- queue ----
    seed="window.__seedRuns={'runs/rdone00001':%s,'runs/rblock0001':%s,'runs/rrun000001':%s,'runs/rqueue0001':%s,'runs/rqueue0002':%s,'runs/rquiet0001':%s,'runs/rgone00001':%s,'runs/rreview001':%s};" % (
        run("April recording answer","done",50,",doneAt:%s,summary:'Reply drafted and filed. Nothing more is needed.'" % ago(20)),
        run("Mailer rewrite","blocked",90,",doneAt:%s,summary:'I need to know which list this goes to.'" % ago(60)),
        run("Landing page copy","working",12,",note:'Reading the brand file.'"),
        run("Workshop recap","queued",8), run("Second in line","queued",3),
        run("Went quiet","sent",300), run("Cleared one","done",40,",cleared:true"),
        run("Cover copy","review",70,",doneAt:%s,summary:'Two versions are in the draft.',link:'https://outlook.office365.com/d1'" % ago(30)))
    pg=page(b,seed)
    T=pg.locator("#queue-tile"); t=T.inner_text()
    ok("the tile counts each group", [x.inner_text() for x in T.locator(".qstats b").all()]==["3","1","2"], t.replace("\n"," | ")[:300])
    ok("work that finished cleanly closed on its own and is not on the tile", "April recording answer" not in t)
    ok("every row on the tile can be acted on", T.locator(".qrow").count()==4 and all(T.locator(".qrow").nth(i).locator("button").count()>=2 for i in range(4)))
    ok("the rail counts the queue and marks it", pg.inner_text("#n-queue")=="6" and pg.get_attribute("#n-queue","class")=="hot")
    ok("a queued brief waits while that project is running", not calls(pg,"fire_trigger"))
    T.scroll_into_view_if_needed(); T.locator("text=View 2 more").click(); pg.wait_for_timeout(200)
    ok("View more shows every row on the tile", T.locator(".qrow").count()==6 and T.locator("text=View fewer").count()==1)
    # answer a stopped brief from the tile, without leaving Overview
    row=T.locator(".qrow", has_text="Mailer rewrite"); row.locator("text=Send again with context").click(); pg.wait_for_timeout(250)
    ok("Send again with context opens the row with what the project said and the brief", "I need to know which list" in row.inner_text() and "Brief for Mailer rewrite" in row.inner_text() and row.locator("textarea").count()==1)
    ok("and puts the cursor in the context box", pg.evaluate("document.activeElement.tagName")=="TEXTAREA")
    pg.keyboard.type("The SIP alumni list, about 400 people."); pg.wait_for_timeout(100)
    pg.screenshot(path="/tmp/q-tile.png")
    row.locator("text=Send again with this").click(); pg.wait_for_timeout(700)
    sv=pg.evaluate("window.__saved"); new=[v for k,v in sv.items() if k.startswith("runs/") and v.get("title")=="Mailer rewrite" and not v.get("cleared")]
    ok("the follow-up carries the first brief, what came back, and the new context", len(new)==1 and all(x in new[0]["brief"] for x in ("Brief for Mailer rewrite","I need to know which list","SIP alumni list")), new)
    ok("it waits behind the running work, and the old row is closed", new[0]["status"]=="queued" and sv["runs/rblock0001"]["cleared"]==True and not calls(pg,"fire_trigger") and pg.locator("#pg-overview").is_visible())
    row=T.locator(".qrow", has_text="Landing page copy"); row.locator("text=Stop tracking").click(); pg.wait_for_timeout(300)
    ok("Stop tracking takes running work off the board", T.locator(".qrow", has_text="Landing page copy").count()==0)
    # hand off from the tile
    T.locator("text=Hand off work").click(); pg.wait_for_timeout(200)
    pg.keyboard.type("Draft three subject lines for the January mailer."); pg.wait_for_timeout(100)
    ok("the tile's own form takes the brief", pg.input_value("#qt-brief").startswith("Draft three subject lines"))
    T.locator("form.qform button[type=submit]").click(); pg.wait_for_timeout(700)
    ok("and hands it off without leaving Overview", pg.input_value("#qt-brief")=="" and pg.locator("#pg-overview").is_visible() and any(v.get("brief","").startswith("Draft three subject lines") for k,v in pg.evaluate("window.__saved").items() if k.startswith("runs/")))
    # the page
    pg=page(b,seed); pg.locator("#queue-tile").scroll_into_view_if_needed(); pg.click("#queue-tile .qstats"); pg.wait_for_timeout(400)
    ok("clicking the tile opens the Queue page", pg.locator("#pg-queue").is_visible() and not pg.locator("#pg-overview").is_visible())
    g=lambda k: pg.locator("#queue-board .qg.q-"+k)
    ok("three groups with the right rows", [g(k).locator(".qrow").count() for k in ("back","running","queued")]==[3,1,2] and "Cleared one" not in pg.inner_text("#queue-board"))
    bt=g("back").inner_text()
    ok("back to you says what happened in plain words", "stopped and needs you" in bt and "which list" in bt and "has something for you to look at" in bt and "No word back from BHI Marketing" in bt, bt.replace("\n"," | ")[:400])
    ok("work to look at leads with its link and can be sent back with notes", g("back").locator(".qrow", has_text="Cover copy").locator("a.btn.main").count()==1 and g("back").locator("text=Send back with notes").count()==1)
    ok("running shows the project's own progress note", "Running in BHI Marketing, 12 min. Reading the brand file." in g("running").inner_text(), g("running").inner_text())
    pg.click("#queue-board .qclosed summary"); pg.wait_for_timeout(200)
    ok("closed work is kept for the week, out of the way", "Closed by BHI Marketing" in pg.inner_text("#queue-board .qclosed") and pg.locator("#queue-board .qclosed .qrow").count()==1)
    g("queued").locator(".fold-b").first.click(); pg.wait_for_timeout(150)
    ok("the caret shows the brief that was sent", "Brief for Workshop recap" in g("queued").inner_text())
    pg.screenshot(path="/tmp/q-page.png")
    g("queued").locator("text=Remove").nth(1).click(); pg.wait_for_timeout(300)
    ok("Remove takes a brief out of the queue", g("queued").locator(".qrow").count()==1 and pg.evaluate("window.__saved['runs/rqueue0002'].cleared")==True and not calls(pg,"fire_trigger"))
    g("queued").locator("text=Start now").click(); pg.wait_for_timeout(600)
    f=calls(pg,"fire_trigger"); ok("Start now starts it at once", len(f)==1 and "RUN rqueue0001" in f[0][2]["text"] and "Brief for Workshop recap" in f[0][2]["text"] and g("running").locator(".qrow").count()==2, f)
    g("back").locator("text=Close").first.click(); pg.wait_for_timeout(300)
    ok("Close takes a row off the board", g("back").locator(".qrow").count()==2)
    # hand off from the form: first goes straight out, the second waits behind it
    pg=page(b); pg.click("#rail >> text=Queue"); pg.wait_for_timeout(300)
    ok("an empty queue says so", "Nothing is running." in pg.inner_text("#queue-board") and pg.inner_text("#n-queue")=="")
    pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(200)
    ok("an empty brief is not sent", not calls(pg,"fire_trigger"))
    pg.fill("#qp-title","Recap email"); pg.fill("#qp-brief","Draft the recap email for the workshop and save it as a draft."); pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(700)
    f=calls(pg,"fire_trigger"); ok("the form starts the project's worker with the brief", len(f)==1 and f[0][2]["trigger_id"]=="trig_mkt" and "Draft the recap email" in f[0][2]["text"] and pg.input_value("#qp-brief")=="", f)
    pg.fill("#qp-brief","Then write three subject lines for it and list them."); pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(700)
    ok("a second brief for the same project is queued, not started", len(calls(pg,"fire_trigger"))==1 and pg.locator("#queue-board .qg.q-queued .qrow").count()==1 and pg.locator("#queue-board .qg.q-running .qrow").count()==1)
    pg.fill("#qp-brief","Reply about the subpoena for my client."); pg.wait_for_timeout(100)
    ok("a private-looking brief is flagged before it is sent", pg.locator("#qp-warn").is_visible())
    ok("nothing here sends mail", not calls(pg,"outlook_send_mail") and not calls(pg,"send_message") and not calls(pg,"outlook_send_draft"))
    # best fit: the desk suggests a project and waits for a second press
    pg=page(b,"window.__moreWorkers=true;window.__route={n:1,why:'It routes work across projects.'};"); pg.click("#rail >> text=Queue"); pg.wait_for_timeout(300)
    ok("with more than one project, Best fit is the first choice", pg.input_value("#qp-proj")=="")
    pg.fill("#qp-brief","Work out who should own the January calendar port."); pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(600)
    ok("Best fit names a project and sends nothing yet", "Best fit: Chief of Staff" in pg.inner_text("#qp-warn") and pg.input_value("#qp-proj")=="trig_cos" and not calls(pg,"fire_trigger"), pg.inner_text("#qp-warn"))
    pg.click("#queue-new button[type=submit]"); pg.wait_for_timeout(600); f=calls(pg,"fire_trigger")
    ok("the second press sends it there", len(f)==1 and f[0][2]["trigger_id"]=="trig_cos")
    # the next queued brief starts by itself once the one ahead has reported back
    pg=page(b,"window.__seedRuns={'runs/rdone00001':%s,'runs/rqueue0001':%s,'runs/rqueue0002':%s};" % (run("Finished","done",50,",doneAt:%s" % ago(5)), run("Next up","queued",8), run("After that","queued",3)))
    pg.wait_for_timeout(800); f=calls(pg,"fire_trigger")
    ok("the oldest queued brief starts when nothing is running, and only that one", len(f)==1 and "RUN rqueue0001" in f[0][2]["text"], f)
    pg=page(b,"window.__seedRuns={'runs/rqueue0001':%s};" % run("Stale","queued",60*30))
    ok("a brief queued more than a day ago waits for you instead of starting", not calls(pg,"fire_trigger") and "more than a day ago" in pg.inner_text("#queue-tile"))
    pg=page(b,"window.__noWorkers=true;"); pg.click("#rail >> text=Queue"); pg.wait_for_timeout(300)
    ok("with no workers the form explains how to add one", "Daily Desk worker" in pg.inner_text("#queue-new") and pg.locator("#qp-brief").count()==0)
    # a saved layout from before the update keeps its order and gains the new tile
    pg=page(b,store={"desk.layout":{"overview/pane":["daytile","compose","mstodo","fresh-wrap"]}})
    order=pg.evaluate("Array.prototype.map.call(document.querySelectorAll('#pg-overview [data-tile]'),function(n){return n.getAttribute('data-tile')}).filter(function(x){return !/^t-/.test(x)})")
    ok("an older saved layout is kept and the Queue tile joins it", order.index("daytile")<order.index("compose")<order.index("mstodo") and "queue-tile" in order, order)
print("ERRORS:", errs)
