"""Talking to the desk and handing work to a project. Example data only."""
import json, os
from playwright.sync_api import sync_playwright
U="file://"+os.path.dirname(os.path.abspath(__file__))+"/test.html"
errs=[]
def ok(name, cond, extra=""):
    print(("pass " if cond else "FAIL ")+name, extra)
    if not cond: errs.append(name)
def msg(i,who,addr,subject,summary): return {"id":i,"subject":subject,"sender":addr,"senderName":who,"receivedDateTime":"__AT__","summary":summary,"webLink":"https://outlook.office365.com/"+i}
INBOX=[msg("AAA1","Zelda Quillfeather","zelda.q@gmail.example","Moving my Thursday","Hidden Preview one"),
       msg("AAA2","Sam Colleague","sam@center.example","Subpoena: Order for Marlow","Hidden Preview two"),
       msg("AAA3","Corinne Mallory","corinne@brightwater.example","April recording","Which Tuesday works?")]
def page(b, extra=""):
    pg=b.new_page(viewport={"width":1400,"height":1000}); pg.on("pageerror", lambda e: errs.append(str(e)))
    j=lambda v: json.dumps(v).replace('"__AT__"','new Date().toISOString()')
    pg.add_init_script("window.__privacy=%s;window.__inbox=%s;%s" % (j({"mode":"approved","domains":["brightwater.example"],"senders":[],"words":[]}), j(INBOX), extra))
    pg.goto(U); pg.wait_for_timeout(4200); return pg
calls=lambda pg,t: [c for c in pg.evaluate("window.__calls") if c[1]==t]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=page(b)
    ok("the bar shows with a microphone", pg.locator("#talk .talk-mic").count()==1 and pg.locator("#talk-in").is_visible())
    pg.click(".talk-mic"); pg.wait_for_timeout(200)
    ok("listening shows in the field", "go through my email" in pg.input_value("#talk-in"), pg.input_value("#talk-in"))
    pg.click(".talk-mic"); pg.wait_for_timeout(700)
    t=pg.inner_text("#talk"); ok("stopping sends what was said and the desk answers", "go through my email" in t and "Two need you" in t)
    pr=[x for x in pg.evaluate("window.__prompts") if "You are the voice of" in x][-1]
    ok("the prompt has allowed mail and a project", "April recording" in pr and "BHI Marketing" in pr)
    ok("no private mail in the prompt", not [s for s in ("Zelda","zelda.q","Moving my Thursday","Marlow","Hidden Preview") if s in pr])
    ok("the prompt says private mail exists, by count only", '"privateMailNotShown":3' in pr.replace(" ",""))
    ok("plan lists three steps, the unknown project is dropped", pg.locator(".plan-row").count()==3, pg.inner_text(".plan").replace("\n"," | ")[:300])
    ok("nothing runs before the button", not calls(pg,"fire_trigger") and not calls(pg,"todo_add"))
    pg.screenshot(path="/tmp/t-plan.png")
    pg.locator(".plan-row textarea").fill("Work out which Tuesday in April suits the recording. Edited by hand.")
    pg.click(".plan >> text=Do these"); pg.wait_for_timeout(1500)
    f=calls(pg,"fire_trigger"); ok("the worker is started once with the edited brief", len(f)==1 and f[0][0]=="Claude Code Remote" and f[0][2]["trigger_id"]=="trig_mkt" and "Edited by hand" in f[0][2]["text"] and "runs/r" in f[0][2]["text"], f)
    a=calls(pg,"todo_add"); ok("the to-do is added to my list with a due date", len(a)==1 and a[0][2].get("due")=="2027-01-04" and a[0][2].get("list")=="bridger", a)
    ok("the email is in the composer, not sent", pg.input_value("#cm-sub")=="April recording" and not calls(pg,"outlook_send_mail") and not calls(pg,"send_message"))
    runs=[v for k,v in pg.evaluate("window.__saved").items() if k.startswith("runs/")]
    ok("a run is recorded as sent", len(runs)==1 and runs[0]["status"]=="sent" and runs[0]["project"]=="BHI Marketing", runs)
    ok("answers are not read aloud unless turned on", not pg.evaluate("window.__spoken||[]"))
    pg.screenshot(path="/tmp/t-done.png")
    # typed, with speaking on, and a brief that looks private
    pg=page(b, "window.__talk={say:'I can hand that over.',actions:[{type:'dispatch',project:0,title:'Records request',brief:'Reply about the subpoena for my client.'}]};")
    pg.click(".talk-sp"); pg.fill("#talk-in","hand the records thing to marketing"); pg.press("#talk-in","Enter"); pg.wait_for_timeout(700)
    ok("a private-looking brief is flagged", "looks private" in pg.inner_text(".plan"))
    ok("answers are read aloud when turned on", pg.evaluate("window.__spoken||[]")==["I can hand that over."])
    pg.click(".plan >> text=Not now"); pg.wait_for_timeout(200); ok("Not now drops the plan and starts nothing", pg.locator(".plan").count()==0 and not calls(pg,"fire_trigger"))
    # results coming back, and no workers
    pg=page(b, "window.__noWorkers=true;window.__seedRuns={'runs/rabc12345':{project:'BHI Marketing',worker:'trig_mkt',title:'Answer the April recording question',status:'done',sentAt:new Date().toISOString(),doneAt:new Date().toISOString(),summary:'Draft saved in Outlook.',link:'https://outlook.office365.com/d1'}};")
    t=pg.inner_text("#queue-tile"); ok("a finished run shows with its result on the Queue tile", "Closed this week" in pg.inner_text("#queue-board") or "closed this week" in t and "Draft saved in Outlook" in t, t.replace("\n"," | ")[:200])
    pg.fill("#talk-in","hi"); pg.press("#talk-in","Enter"); pg.wait_for_timeout(700)
    pr=[x for x in pg.evaluate("window.__prompts") if "You are the voice of" in x][-1]; ok("with no workers the prompt lists no projects", '"projects":[]' in pr.replace(" ",""))
print("ERRORS:", errs)
