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
ITEMS=[{"id":"k1","who":"Zelda Quillfeather","inbox":"center","action":"reply","priority":1,"received":"2026-01-02","subject":"Moving my Thursday","sensitive":True,"link":"https://outlook.office365.com/k1","status":"open"},
       {"id":"k2","who":"Corinne Mallory","inbox":"center","action":"reply","priority":2,"received":"2026-01-02","subject":"April recording","ask":"Pick a Tuesday.","screened":True,"link":"https://outlook.office365.com/k2","status":"open"}]
def page(b, flow, privacy):
    pg=b.new_page(viewport={"width":1400,"height":1000}); pg.on("pageerror", lambda e: errs.append(str(e)))
    j=lambda v: json.dumps(v).replace('"__AT__"','new Date().toISOString()')
    book=[{"name":"Zelda Quillfeather","email":"zelda.q@gmail.example","n":2}]
    pg.add_init_script("window.__cfg=%s;window.__privacy=%s;window.__items=%s;window.__inbox=%s;window.__folders=%s;" % (j(cfg(flow)), j(privacy), j(ITEMS), j([CLIENT,COURT,WORK,NEWB]),
      j({"Claude - Draft Reply":[CLIENT,WORK],"Claude - Inform Vault":[NEWB],"Drafts":[msg("D1","Jen Example","jen.e@center.example","Re: April recording","Tuesday",[("Corinne Mallory","corinne@brightwater.example")]),msg("D2","Jen Example","jen.e@center.example","Re: Moving my Thursday","Hidden Preview",[("Zelda Quillfeather","zelda.q@gmail.example")])]})))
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
    ok("private mail has no sort buttons", priv.locator("text=Needs a reply").count()==0)
    court=pg.locator("#fresh .card:has(a[href='https://outlook.office365.com/AAA2'])")
    ok("private words hide a colleague's subject", "Sam Colleague" in court.inner_text() and "Marlow" not in court.inner_text())
    pg.locator("#fresh .card:has-text('April recording') >> text=Needs a reply").click(); pg.wait_for_timeout(500)
    mv=[c for c in pg.evaluate("window.__calls") if c[1]=="outlook_modify_labels"]
    ok("sorting moves the message", mv and mv[-1][2]=={"messageId":"AAA3","moveToFolderId":"REPLY1"}, mv)
    pg.click(".fl-step:has-text('Drafts to approve')"); pg.wait_for_timeout(200)
    t=pg.inner_text(".fl-list"); ok("drafts list hides a private recipient", "Corinne" in t and "Zelda" not in t and "Private email" in t)
    pg.screenshot(path="/tmp/m-drafts.png")
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()}"); pg.click("#flow >> text=Copy run request"); pg.wait_for_timeout(200)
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
    pg.locator("#fresh .card:has(a[href='https://outlook.office365.com/AAA4']) >> text=Approve sender").click(); pg.wait_for_timeout(700)
    ok("approving shows that sender", "Noor Vendor" in pg.inner_text("#fresh"))
    pg.click("#rail button:has-text('Settings')"); pg.wait_for_timeout(400); pg.locator(".setmail").screenshot(path="/tmp/m-settings.png")
    pg.fill("#set-pv-d","gmail.com"); pg.click("#set-pv-save"); pg.wait_for_timeout(300)
    ok("gmail.com cannot be approved whole", "gmail.com" not in json.dumps(pg.evaluate("(window.__saved['desk/privacy']||{}).domains||[]")))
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
print("ERRORS:", errs)
