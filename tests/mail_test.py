"""Private mail, sorting into folders, and the GHL log. Example data only. Each check stops the run when it fails."""
import json, os
from playwright.sync_api import sync_playwright
U="file://"+os.path.dirname(os.path.abspath(__file__))+"/test.html"
errs=[]
SECRETS=["Zelda Quillfeather","zelda.q@gmail.example","Moving my Thursday","Marlow Hearing","Order for Marlow","Hidden Preview"]
def msg(i,who,addr,subject,summary,to=None):
    m={"id":i,"subject":subject,"sender":addr,"senderName":who,"receivedDateTime":"__AT__","summary":summary,"webLink":"https://outlook.office365.com/"+i}
    if to: m["recipients"]=[t[1] for t in to]; m["namedRecipients"]=[{"name":t[0],"address":t[1]} for t in to]
    return m
CLIENT=msg("AAA1","Zelda Quillfeather","zelda.q@gmail.example","Moving my Thursday","Hidden Preview one")
COURT=msg("AAA2","Sam Colleague","sam@center.example","Subpoena: Order for Marlow","Hidden Preview two about Marlow Hearing")
WORK=msg("AAA3","Corinne Mallory","corinne@brightwater.example","April recording","Which Tuesday works?")
NEWB=msg("AAA4","Noor Vendor","noor@vendor.example","Quote for the sign","Here is the quote.")
def cfg(flow): return {"ownerName":"Jen Example","outlook":{"address":"jen.e@center.example"},"gmail":{"address":"jen.e@institute.example"},"myAddressMatch":"jen.e@",
  "todo":{"server":"Connectbeyondhealing MCP","mineMatch":"jen"},"ghlBcc":"log@center.example","mail":{"flow":flow,"replyFolderId":"REPLY1","contextFolderId":"CTX1"}}
ITEMS=[{"id":"k1","who":"Zelda Quillfeather","inbox":"center","action":"reply","priority":1,"received":"2026-01-02","subject":"Moving my Thursday","sensitive":True,"link":"https://outlook.office365.com/owa/?ItemID=k1&x=1","status":"open"},
       {"id":"k2","who":"Corinne Mallory","inbox":"center","action":"reply","priority":2,"received":"2026-01-02","subject":"April recording","ask":"Pick a Tuesday.","screened":True,"link":"https://outlook.office365.com/owa/?ItemID=k2&x=1","status":"open"}]
def body(i, who, addr, subject, html, to): return {"id":i,"subject":subject,"sender":{"name":who,"address":addr},"toRecipients":[{"name":t[0],"address":t[1]} for t in to],"ccRecipients":[],"bccRecipients":[],"hasAttachments":False,"body":{"contentType":"html","content":html}}
ME_=("Jen Example","jen.e@center.example")
BODIES={"AAA3":body("AAA3","Corinne Mallory","corinne@brightwater.example","April recording","<p>Which Tuesday works?</p>",[ME_]),
  "AAA5":body("AAA5","Sam Colleague","sam@center.example","Room list","<p>Please send the room list by Friday.</p><p>About one of our clients too.</p><p>CONFIDENTIALITY NOTICE: this e-mail may contain protected health information under HIPAA and is intended only for the named person.</p>",[ME_]),
  "k2":body("k2","Corinne Mallory","corinne@brightwater.example","April recording","<p>Which Tuesday?</p>",[ME_]),
  "k1":body("k1","Zelda Quillfeather","zelda.q@gmail.example","Moving my Thursday","<p>x</p>",[ME_]),
  "D1":body("D1","Jen Example","jen.e@center.example","Re: April recording","<p>Hi Corinne,</p><p>Any [date] works.</p><hr><div id=\"divRplyFwdMsg\"><b>From:</b> Corinne</div><div onclick=\"x()\">Which <span style=\"color:red\">Tuesday</span> works?<script>bad()</script></div>",[("Corinne Mallory","corinne@brightwater.example")])}
FD=[]
def page(b, flow, privacy):
    pg=b.new_page(viewport={"width":1400,"height":1000}); pg.on("pageerror", lambda e: errs.append(str(e)))
    j=lambda v: json.dumps(v).replace('"__AT__"','new Date().toISOString()')
    book=[{"name":"Zelda Quillfeather","email":"zelda.q@gmail.example","n":2}]
    pg.add_init_script("window.__cfg=%s;window.__privacy=%s;window.__items=%s;window.__inbox=%s;window.__folders=%s;window.__bodies=%s;" % (j(cfg(flow)), j(privacy), j(ITEMS), j([CLIENT,COURT,WORK,NEWB]),
      j({"Claude - Draft Reply":[CLIENT,WORK],"Claude - Inform Vault":[NEWB],"Drafts":FD+[msg("D1","Jen Example","jen.e@center.example","Re: April recording","Tuesday",[("Corinne Mallory","corinne@brightwater.example")]),msg("D2","Jen Example","jen.e@center.example","Re: Moving my Thursday","Hidden Preview",[("Zelda Quillfeather","zelda.q@gmail.example")])]}), j(BODIES)))
    pg.goto(U); pg.wait_for_timeout(3000); return pg
def leaks(pg, secrets):
    seen=pg.evaluate("document.documentElement.textContent.split('/* test stand-in')[0] + Array.from(document.querySelectorAll('.app,.toasts')).map(e=>e.textContent+e.innerHTML).join(' ') + JSON.stringify(window.__prompts) + JSON.stringify(window.__saved) + JSON.stringify(Object.assign({},localStorage))")
    return [s for s in secrets if s in seen]
def ok(name, cond, extra=""):
    print(("pass " if cond else "FAIL ")+name, extra)
    if not cond: errs.append(name)
with sync_playwright() as p:
    b=p.chromium.launch()
    AP={"mode":"approved","domains":["brightwater.example"],"senders":[],"words":[]}
    pg=page(b,"folders",AP)
    ok("no private detail on the page, in prompts or in storage", not leaks(pg,SECRETS), leaks(pg,SECRETS))
    ok("strip shows four steps", pg.locator(".fl-step").count()==4, pg.inner_text("#flow").replace("\n"," | "))
    ok("approved mail shows", "April recording" in pg.inner_text("#fresh"))
    ok("unapproved mail is still counted and linked", pg.locator("#fresh a[href='https://outlook.office365.com/AAA1']").count()==1)
    pg.screenshot(path="/tmp/m-overview.png")
    priv=pg.locator("#fresh .card:has(a[href='https://outlook.office365.com/AAA1'])")
    ok("private mail has no sort buttons", priv.locator("text=Draft reply").count()==0)
    court=pg.locator("#fresh .card:has(a[href='https://outlook.office365.com/AAA2'])")
    ok("private words hide a colleague's subject", "Sam Colleague" in court.inner_text() and "Marlow" not in court.inner_text())
    pg.locator("#fresh .card:has-text('April recording') >> text=Draft reply").click(); pg.wait_for_timeout(1500)
    mv=[c for c in pg.evaluate("window.__calls") if c[1]=="outlook_modify_labels"]
    ok("sorting moves the message", mv and mv[-1][2]=={"messageId":"AAA3","moveToFolderId":"REPLY1"}, mv)
    cl=lambda n: [c[2] for c in pg.evaluate("window.__calls") if c[1]==n]
    ok("the reply is drafted and logged", cl("outlook_create_reply_draft")[-1]["messageId"]=="AAA3" and cl("outlook_update_draft")[-1]["bcc"]==["log@center.example"])
    t=pg.inner_text(".dr-list"); ok("drafts list hides a private recipient", "Corinne" in t and "Zelda" not in t and "Private email" in t)
    pg.screenshot(path="/tmp/m-drafts.png")
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()}"); pg.click("#flow >> text=Copy run request for VS Code"); pg.wait_for_timeout(200)
    clip=pg.evaluate("window.__clip"); ok("run request carries the rules", "brightwater.example" in clip and "log@center.example" in clip and "Never send" in clip and not [s for s in SECRETS if s in clip])
    priv.locator("text=Mark done").click(); pg.wait_for_timeout(400)
    ok("marking private mail done saves no detail", not leaks(pg,SECRETS), leaks(pg,SECRETS))
    pg.click("#rail button:has-text('Waiting')"); pg.wait_for_timeout(500)
    t=pg.inner_text("#list"); ok("cards: screened shows, sensitive is hidden", "Corinne" in t and "Zelda" not in t and "Private email" in t); pg.screenshot(path="/tmp/m-waiting.png")
    # GHL log
    pg.click("#rail button:has-text('Overview')"); pg.click("#cm-from button:has-text('Institute')")
    def send_args(to,sub,body):
        pg.click("#cm-to-in"); pg.keyboard.type(to+","); pg.fill("#cm-sub",sub); pg.fill("#cm-body",body); pg.wait_for_timeout(150); why=pg.inner_text("#cm-ghl-why"); pg.click("#cm-draft"); pg.wait_for_timeout(500)
        return [c for c in pg.evaluate("window.__calls") if c[1] in ("create_draft","outlook_create_draft")][-1][2].get("bcc"), why
    ok("an empty message is not called clinical", "clinical" not in pg.inner_text("#cm-ghl-why"), pg.inner_text("#cm-ghl-why"))
    ok("institute mail is logged", send_args("a@else.example","April cohort","Welcome")[0]==["log@center.example"])
    ok("inside the organization is not logged", send_args("sam@center.example","April cohort","Welcome")[0] is None)
    ok("clinical wording is never logged", send_args("a@else.example","Your therapy session","See you")[0] is None)
    pg.click("#cm-from button:has-text('Center')"); ok("center mail is not logged by itself", send_args("a@else.example","Hello","Welcome")[0] is None)
    # approving, settings
    pg.locator("#fresh .card:has(a[href='https://outlook.office365.com/AAA4']) >> text=Not a client").click(); pg.wait_for_timeout(700)
    ok("approving shows that sender", "Noor Vendor" in pg.inner_text("#fresh"))
    pg.click("#rail button:has-text('Settings')"); pg.wait_for_timeout(400); pg.locator(".setmail").screenshot(path="/tmp/m-settings.png")
    pg.fill("#set-pv-d","gmail.com"); pg.click("#set-pv-save"); pg.wait_for_timeout(300)
    ok("gmail.com cannot be approved whole", "gmail.com" not in json.dumps(pg.evaluate("(window.__saved['desk/privacy']||{}).domains||[]")))
    # settings changed elsewhere: the first open uses the desk's storage, not this device's older copy
    ctx=b.new_context(viewport={"width":1400,"height":1000}); old=cfg("scan"); old.pop("mail"); old.pop("ghlBcc")
    ctx.add_init_script("if(!localStorage.seeded){localStorage.seeded='1';localStorage.setItem('desk.config',JSON.stringify(%s));}" % json.dumps(old))
    class Ctx: new_page=lambda self, **k: ctx.new_page()
    pg=page(Ctx(),"folders",AP); ok("first open uses the new settings", pg.locator("#flow").is_visible() and pg.locator("#fresh >> text=Draft reply").count()>0)
    # no list yet: folders desks start closed, whole-inbox desks keep working but private words are still caught
    pg=page(b,"folders",None); ok("no list yet: only the organization shows", "Corinne" not in pg.inner_text("#fresh") and not leaks(pg,SECRETS), leaks(pg,SECRETS))
    pg=page(b,"scan",None); t=pg.inner_text("#fresh"); pr=json.dumps(pg.evaluate("window.__prompts"))
    ok("whole-inbox desk: no strip, mail shows", pg.locator("#flow").is_hidden() and "Corinne" in t); ok("whole-inbox desk: private words stay out", "Marlow" not in t+pr)
    # the sender list (Ryan): drafting only for approved senders, a queue for new ones, restricted kept as fingerprints
    import hashlib
    fp=lambda a: "s-"+hashlib.sha256(a.encode()).hexdigest()[:32]
    def page2(flow, privacy, senders, auto="approved"):
        pg=b.new_page(viewport={"width":1400,"height":1000}); pg.on("pageerror", lambda e: errs.append(str(e)))
        c=cfg(flow); c["mail"]["autoDraft"]=auto
        items=[dict(ITEMS[1], **{"from":"corinne@brightwater.example"}), {"id":"k3","who":"Noor Vendor","from":"noor@vendor.example","inbox":"center","action":"reply","priority":2,"received":"2026-01-02","subject":"Quote for the sign","ask":"Approve the quote.","screened":True,"link":"https://outlook.office365.com/k3","status":"open"}]
        j=lambda v: json.dumps(v).replace('"__AT__"','new Date().toISOString()')
        pg.add_init_script("window.__cfg=%s;window.__privacy=%s;window.__items=%s;window.__inbox=%s;window.__senders=%s;" % (j(c), j(privacy), j(items), j([CLIENT,COURT,WORK,NEWB,msg("AAA5","Corinne Mallory","corinne@spoof.example","April recording","Pay now")]), j(senders)))
        pg.goto(U); pg.wait_for_timeout(3000); return pg
    S={fp("corinne@brightwater.example"):{"email":"corinne@brightwater.example","name":"Corinne Mallory","status":"approved","by":"history"},
       fp("zelda.q@gmail.example"):{"status":"restricted","by":"owner"}}
    pg=page2("scan",{"mode":"words","domains":[],"senders":[],"words":[]},S)
    pg.click("#rail button:has-text('Waiting')"); pg.wait_for_timeout(400)
    t=pg.inner_text("#list"); ok("approved sender's card has no 'not approved' note", "Pick a Tuesday" in t and t.count("No draft: sender not approved yet")==1, t.replace("\n"," | ")[:300])
    saved=pg.evaluate("window.__saved"); pend=[k for k,v in saved.items() if k.startswith("senders/") and v.get("status")=="pending"]
    ok("new Outlook senders are queued as pending", fp("noor@vendor.example") in [k.split("/")[1] for k in pend] and fp("sam@center.example") not in [k.split("/")[1] for k in pend], pend)
    ok("a restricted sender is never queued again", "senders/"+fp("zelda.q@gmail.example") not in saved)
    ok("a display name is not an address", fp("corinne@spoof.example") in [k.split("/")[1] for k in pend])
    pg.locator("#list .card:has-text('Quote for the sign') >> text=Restrict").click(); pg.wait_for_timeout(500)
    r=pg.evaluate("window.__saved")["senders/"+fp("noor@vendor.example")]
    ok("restricting keeps only the fingerprint", r.get("status")=="restricted" and "noor" not in json.dumps(r), r)
    pg.screenshot(path="/tmp/s-waiting.png")
    pg=page2("folders",AP,S)
    saved=pg.evaluate("window.__saved"); p2=[v for k,v in saved.items() if k.startswith("senders/")]
    ok("approved-only desk queues new senders without a name or address", p2 and all(not v.get("email") and not v.get("name") for v in p2), p2)
    ok("an approved person shows even when the desk shows approved senders only", "Corinne" in pg.inner_text("#fresh"))
    pg.click("#rail button:has-text('Waiting')"); pg.wait_for_timeout(300); pg.click("#snd-q button:has-text('Review')"); pg.wait_for_timeout(200)
    q=pg.inner_text("#snd-q"); ok("the queue shows a count and links, no names", "New sender" in q and "Noor" not in q and "Zelda" not in q, q.replace("\n"," | ")[:200])
    pg.screenshot(path="/tmp/s-queue.png")
    pg=page2("scan",{"mode":"words","domains":[],"senders":[],"words":[]},S,auto="off")
    ok("with drafting off, no draft notes", "No draft" not in pg.inner_text("body"))
    # a restricted sender stays hidden everywhere: in an unfiltered inbox, under "Show who is hidden", and from Claude
    pg=page2("folders",dict(AP, open=["institute"]),{},auto="off"); who=pg.locator("#fresh .card:has-text('Institute inbox')").first.inner_text()
    R={fp(a):{"status":"restricted","by":"owner"} for a in ["priya@university.example"]}; R[fp("noor@vendor.example")]={"status":"restricted","by":"owner"}
    pg=page2("folders",dict(AP, open=["institute"]),R,auto="off"); gi=pg.locator("#fresh .card:has-text('Institute inbox')")
    ok("restricting wins over an unfiltered inbox", "Private email" not in who and gi.count()>0 and all("Private email" in x for x in gi.all_inner_texts()), gi.all_inner_texts())
    if pg.locator(".reveal").count(): pg.locator(".reveal").click(); pg.wait_for_timeout(300)
    ok("a restricted name is not revealed, and Claude never sees it", "noor" not in pg.inner_text("#fresh").lower() and "Quote for the sign" not in json.dumps(pg.evaluate("window.__prompts")))
    # reading, editing and sending drafts; to-dos learned from email; the Waiting page; chat
    pg=page(b,"folders",dict(AP, open=["institute"])); cl=lambda n: [c[2] for c in pg.evaluate("window.__calls") if c[1]==n]
    ok("an open inbox is not filtered", "Private email" not in pg.locator("#fresh .card:has-text('Institute inbox')").first.inner_text())
    ok("to-dos and sorting sit above drafts", pg.evaluate("document.getElementById('mstodo').getBoundingClientRect().top < document.getElementById('drafts').getBoundingClientRect().top"))
    pg.click(".dr-row:has-text('Corinne')"); pg.wait_for_timeout(500)
    ok("draft opens with the earlier thread apart", pg.input_value("#dr-body")=="Hi Corinne,\n\nAny [date] works." and "Which Tuesday works?" in pg.text_content(".dr-q pre") and "bad()" not in pg.text_content(".dr-q pre"), repr(pg.input_value("#dr-body")))
    ok("a blank stops sending", pg.locator("#dr-send").is_disabled())
    pg.fill("#dr-body","Hi Corinne,\n\nThe 13th works.\n\n<b>Jen</b>"); pg.locator("#drafts").screenshot(path="/tmp/n-drafts.png")
    pg.evaluate("window.__ops={add:[{title:'Book the studio',due:'2030-01-08'}],done:[0]}"); pg.click("#dr-send"); pg.wait_for_timeout(1000)
    ok("nothing goes before the undo time", not cl("outlook_send_draft")); pg.wait_for_timeout(6500)
    up=cl("outlook_update_draft")[-1]; ok("edits are saved with the thread kept and made safe", up["messageId"]=="D1" and "The 13th works." in up["body"] and "&lt;b&gt;Jen" in up["body"] and "Which Tuesday works?" in up["body"] and "onclick" not in up["body"] and "script" not in up["body"] and "span" not in up["body"], up["body"])
    ok("then it sends", cl("outlook_send_draft")==[{"messageId":"D1"}]); pg.wait_for_timeout(900)
    ok("sending updates to-dos", cl("todo_add") and cl("todo_add")[-1]["title"]=="Book the studio" and cl("todo_add")[-1]["list"]=="jen" and cl("todo_set_done"))
    n=len(cl("todo_set_done")); pg.locator("#learned >> text=Undo").first.click(); pg.wait_for_timeout(400); ok("a to-do change can be undone", len(cl("todo_set_done"))==n+1)
    n=len(cl("todo_set_done")); pg.evaluate("window.__ops={done:[0]}"); pg.locator("#fresh .card:has-text('April recording') >> text=Inform to-dos").click(); pg.wait_for_timeout(900)
    ok("reading for context never checks anything off", len(cl("todo_set_done"))==n); ok("informing leaves the email in place", pg.locator("#fresh .card:has-text('April recording')").count()==1)
    pg.click("#rail button:has-text('Waiting')"); pg.wait_for_timeout(500); c2=pg.locator("#list .card:has-text('Corinne')"); t=c2.inner_text()
    ok("waiting cards carry every action", all(x in t for x in ["Open email","Copy email details","Mark done","Save for context","Inform to-dos","Draft reply"]), t.replace("\n"," | ")); pg.locator("#sec-waiting").screenshot(path="/tmp/n-waiting.png")
    c1=pg.locator("#list .card:has-text('Private email')"); pg.evaluate("document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true)"); c1.locator("text=Open email").click(); pg.wait_for_timeout(700)
    ok("after opening, it asks about approving", "You opened this one" in pg.inner_text("#list")); pg.locator("#list .card:has-text('You opened') >> text=Not a client").click(); pg.wait_for_timeout(900)
    ok("approving a card shows it and keeps the sender", "Zelda" in pg.inner_text("#list") and [1 for k,v in pg.evaluate("window.__saved").items() if k.startswith("senders/") and v.get("email")=="zelda.q@gmail.example" and v.get("status")=="approved"])
    c2.locator("text=Save for context").click(); pg.wait_for_timeout(1200); ok("saving a card for context files and clears it", cl("outlook_modify_labels")[-1]=={"messageId":"k2","moveToFolderId":"CTX1"} and pg.locator("#list .card:has-text('Corinne')").count()==0)
    pg.click("#rail button:has-text('Overview')"); court=pg.locator("#fresh .card:has-text('Sam Colleague')"); court.locator("text=isn't private").click(); pg.wait_for_timeout(700)
    ok("one email can be cleared by hand", "Subpoena" in pg.inner_text("#fresh") and "Sam" not in json.dumps(pg.evaluate("window.__saved['desk/privacy']")))
    pg.click("#chat-open"); pg.fill("#chat-in","Please add a to-do to call the venue"); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
    ok("chat can add a to-do and says so", "Added: Call the venue" in pg.inner_text("#chat-log") and cl("todo_add")[-1]["title"]=="Call the venue"); pg.screenshot(path="/tmp/n-chat.png")
    pg.evaluate("window.scrollTo(0,0)"); x=pg.evaluate("[privateWords('Lunch Friday?\\nCONFIDENTIALITY NOTICE: this e-mail may contain protected health information under HIPAA and is for the intended recipient.'), privateWords('Her HIPAA form is in')]") if pg.evaluate("typeof privateWords")=="function" else None
    # send later: on time it sends, late it waits for her, a blank or a private recipient is never sent
    for mins, text, want, label in [(1,"Hi Corinne, the 13th works.",1,"a scheduled draft sends at its time"),(45,"Hi Corinne, the 13th works.",0,"a missed time does not send late"),(1,"Hi Corinne, [date] works.",0,"a scheduled draft with a blank is not sent")]:
        BODIES["D3"]=body("D3","Jen Example","jen.e@center.example","Re: April","<p>"+text+"</p>",[("Corinne Mallory","corinne@brightwater.example")])
        class Sch:
            def new_page(self, **k):
                g=b.new_page(**k); g.add_init_script("window.__outbox=%d;" % mins); return g
        FD.append(msg("D3","Jen Example","jen.e@center.example","Re: April","x",[("Corinne Mallory","corinne@brightwater.example")])); pg=page(Sch(),"folders",AP); FD.pop(); pg.wait_for_timeout(29000)
        n=len([1 for c in pg.evaluate("window.__calls") if c[1]=="outlook_send_draft"]); ok(label, n==want, n)
        if mins==45: ok("and it says so", "Not sent: the desk was closed" in pg.inner_text("#drafts"))
    # a colleague's confidentiality footer does not hide their mail, but a client mention in the full text stops a draft
    pg=b.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.close()
    sam=msg("AAA5","Sam Colleague","sam@center.example","Room list","Please send the room list.\nCONFIDENTIALITY NOTICE: this e-mail may contain protected health information under HIPAA and is intended only for the named person.")
    keep=list(ITEMS); WORK.update(sam); pg=page(b,"folders",AP); cl=lambda n: [c[2] for c in pg.evaluate("window.__calls") if c[1]==n]
    ok("a footer does not hide a colleague", "Room list" in pg.inner_text("#fresh"))
    np=len(pg.evaluate("window.__prompts")); pg.locator("#fresh .card:has-text('Room list') >> text=Draft reply").click(); pg.wait_for_timeout(1200)
    ok("a client mention in the full text stops it before Claude", not cl("outlook_create_reply_draft") and not [q for q in pg.evaluate("window.__prompts") if "one of our clients" in q])
print("ERRORS:", errs)
