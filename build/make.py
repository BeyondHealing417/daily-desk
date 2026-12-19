import re, json
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
S=R+'src/'
js=open(S+'app.js').read()
def rep(a,b,n=1):
    global js
    assert js.count(a)==n,(a[:70],js.count(a)); js=js.replace(a,b)
icon=re.search(r'  var ICON = (\{.*?\});\n',js,re.S).group(1)
# 1. shell replaces the old chrome block
a=js.index('  /* ---------- app chrome'); b=js.index('  /* installed as an app')
shell=open(S+'shell.js').read().replace('__ICON__',icon)
js=js[:a]+'  var MS365 = "Microsoft 365", GMAIL = "Gmail";\n'+open(S+'mailflow.js').read()+open(S+'senders.js').read()+shell+open(S+'assist.js').read()+js[b:]
# 2. new to-do renderer
a=js.index('  /* which lists are folded open'); b=js.index('  /* quiet is the desk keeping itself current: same reads')
js=js[:a]+open(S+'todo_render.js').read()+js[b:]
rep('lid = $("todo-list").value;','lid = live.todoTab;')
# 4. undo on clearing a card and on checking off a to-do
rep('''    state.db.doc("items/" + it.id).update(patch).catch(function(){
      btn.disabled = false;
      showNote("That change did not save. Check your connection and try again.");
    });''','''    state.db.doc("items/" + it.id).update(patch).then(function(){
      if (status !== "done") return;
      toast({ text: "Cleared: " + (it.who || "that email") + ".", action: { label: "Undo", run: function(){
        state.db.doc("items/" + it.id).update({ status: "open", doneAt: "", doneBy: "", keepOpen: true }).catch(function(){});
      } } });
    }, function(){
      btn.disabled = false;
      showNote("That change did not save. Check your connection and try again.");
    });''')
rep('''      t.done = done; t.doneAt = Date.now(); live.todo.at = new Date().toISOString(); saveTodo();''','''      t.done = done; t.doneAt = Date.now(); live.todo.at = new Date().toISOString(); saveTodo();
      if (list.own) doneCount(done ? 1 : -1);
      if (done && !cb.undo) toast({ text: "Checked off: " + t.title, action: { label: "Undo", run: function(){ setTask(list, t, false, { undo: true }); } } });''')
# 4b. the target button replaces the Choose for today text buttons
m=re.search(r'    if \(!done && state\.db\)\{\n      var chosen = todayList\(\)\.some\(function\(t\)\{ return t\.itemId === it\.id; \}\);.*?acts\.appendChild\(pick\);\n    \}\n',js,re.S); assert m
js=js.replace(m.group(0),'    if (!done && !it.masked) acts.appendChild(focusBtn({ text: (it.who || "") + ": " + (it.sensitive ? (it.subject || "") : (it.subject || it.ask || "")), itemId: it.id, link: safeUrl(it.link) }));\n')
m=re.search(r'    if \(state\.db\)\{\n      var chosen = todayList\(\)\.some\(function\(x\)\{ return x\.itemId === "fresh:" \+ f\.key; \}\);.*?acts\.appendChild\(pick\);\n    \}\n',js,re.S); assert m
js=js.replace(m.group(0),'')
rep("    if (state.db){\n      var dn = el(\"button\", \"btn done\", \"Mark done\");","    if (f.show === \"all\" && !(t && t.sensitive && pvMode() === \"approved\")) acts.appendChild(focusBtn({ text: f.who + \": \" + f.subject, itemId: \"fresh:\" + f.key, link: f.link }));\n    if (state.db){\n      var dn = el(\"button\", \"btn done\", \"Mark done\");")
rep('function render(){ renderStamp(); renderFocus(); renderTiles();','function render(){ renderStamp(); renderFocus(); renderCal(); renderTiles();')
# 3. tiles count up
rep('function render(){ renderStamp(); renderFocus(); renderCal(); renderTiles();','function render(){ renderStamp(); renderFocus(); renderCal(); renderTiles(); ["t-open","t-old","t-draft","t-due"].forEach(function(id){ var n = $(id).firstElementChild; if (n) countTo(n, +n.textContent || 0); });')
# 4c. rocks ride along with the To Do reads
rep('    else if (now - (live.todoReadAt || 0) >= (soon ? 15000 : 55000)) loadTodo(false, true);','    else if (now - (live.todoReadAt || 0) >= (soon ? 15000 : 55000)) loadTodo(false, true);\n    if (now - (eos.readAt || 0) >= (soon ? 15000 : 55000)) loadRocks(true);\n    if (now - (cal2.readAt || 0) >= (soon ? 4000 : 55000)) loadCal();')
rep('      if (!mcp) return;\n      loadTodo();','      if (!mcp) return;\n      loadTodo(); loadRocks(); loadCal();')
rep('function render(){ renderStamp(); renderFocus(); renderCal(); renderTiles();','function render(){ renderStamp(); renderFocus(); renderCal(); renderEos(); renderDay(); renderTiles();')
rep('    if (quiet) loadTodo(false, true); else loadTodo(true);','    if (quiet) loadTodo(false, true); else { loadTodo(true); loadCal(); loadRocks(); }')
# 4d. Mark done on new mail: an Institute thread stays gone after a reload, and is marked read in Gmail
rep("      if (!at && known[\"institute|\" + norm(m.subject)]) return;","      var ghit = known[\"institute|\" + norm(m.subject)];\n      if (!at && ghit) return;\n      if (ghit && ghit.status === \"done\" && ghit.doneAt && at && at <= new Date(ghit.doneAt)) return;   /* done there too */")
rep("    }).then(function(){ dropFresh(f); }, function(){\n      btn.disabled = false; showNote(\"That change did not save. Check your connection and try again.\");","    }).then(function(){\n      dropFresh(f);\n      if (f.inbox === \"institute\" && f.threadId && live.mcp) live.mcp.callTool(\"Gmail\", \"unlabel_thread\", { threadId: f.threadId, labelIds: [\"UNREAD\"] }).then(function(){}, function(){});\n      toast({ text: f.show === \"all\" && !t.sensitive ? \"Done: \" + f.subject : \"Done.\", ms: 5000, link: f.link ? { label: \"Open email\", url: f.link } : null });\n    }, function(){\n      btn.disabled = false; showNote(\"That change did not save. Check your connection and try again.\");")
# 5. new mail wording, the address book, the status strip
rep('''$("fresh-h").textContent = "New since the sweep (" + list.length + ")";''','''$("fresh-h").textContent = (folderFlow() ? "To sort (" : "New mail (") + list.length + ")";''')
rep('''"Read live from your inboxes. The next sweep turns these into cards and drafts."''','''(folderFlow() ? "The newest mail in your inbox. Send each one to your reply or context folder, or mark it done." : "Read live from your inboxes. The next sweep reads each one in full and writes the drafts.")''')
rep('''    parseEos();
    var times''','''    parseEos();
    bookHarvest();
    var times''')
rep('''      db.doc("desk/todo").onSnapshot(function(snap){''','''      db.doc("desk/book2").onSnapshot(function(snap){
        state.book = snap.exists ? snap.data() : null; bookLoad();
      }, function(){});
      db.doc("desk/mail-links").onSnapshot(function(snap){ mlLoad(snap.exists ? snap.data() : null); }, function(){});
      db.doc("desk/todo").onSnapshot(function(snap){''')
# 6. the to-do tracker
assert js.count('  /* installed as an app')==1
js=js.replace('  /* installed as an app', open(S+'tracker.js').read()+'  /* installed as an app',1)
rep("""                   note: typeof t.notes === "string" ? t.notes.replace(/\\r\\n/g, "\\n").replace(/\\n{3,}/g, "\\n\\n").trim().slice(0, 4000) : "" };""","""                   note: typeof t.notes === "string" ? t.notes.replace(/\\r\\n/g, "\\n").replace(/\\n{3,}/g, "\\n\\n").trim().slice(0, 4000) : "",
                   tr: cleanTr(t.tracker) };""")
rep("""      live.todo = { at: new Date().toISOString(), lists: out };""","""      live.todo = { at: new Date().toISOString(), lists: out };
      live.waits = cleanWaits(got.waits);""")
rep("""    L.push("WHERE THE CONTEXT IS");""","""    trBriefLines(t).forEach(function(x){ L.push(x); });
    L.push("WHERE THE CONTEXT IS");""")
rep("""      if (live.fresh.length) bits.push(live.fresh.length + " new");""","""      if (live.fresh.length) bits.push(live.fresh.length + " new");
      var wme = typeof waitingOnMe === "function" && live.todo ? waitingOnMe().length : 0;
      if (wme) bits.push(wme + (wme === 1 ? " person is" : " people are") + " waiting on you for a to-do");
      var nplay = typeof inPlay === "function" ? inPlay().length : 0;
      if (nplay) bits.push(nplay + " in play");""")
rep("""      live.todoTab = l.id; live.editing = ""; renderTodo();""","""      live.todoTab = l.id; live.editing = ""; renderTodo();""",0) if False else None
rep('width: 1180, height: 860, minWidth: 760, minHeight: 560','width: 1320, height: 900, minWidth: 780, minHeight: 560')
rep('''    live.busy = true; renderLive();''','''    live.busy = true; renderLive();''',0) if False else None
head=open(S+'head.html').read()
css=open(S+'base.css').read()+open(S+'skin.css').read()
html=head+'<style>\n'+css+'</style>\n</head>\n'+open(S+'body.html').read()+'\n<script>\n'+js+'</script>\n</body>\n</html>\n'


h=html
def r(a,b,n=1):
    global h
    assert h.count(a)==n,(a[:80],h.count(a)); h=h.replace(a,b)
# ---- one file for everyone: settings come from each desk's storage ----
VERSION=open(R+'VERSION').read().strip()
assert h.count('  /* installed as an app')==1
h=h.replace('  /* installed as an app', open(S+'fold.js').read()+open(S+'talk.js').read()+open(S+'queue.js').read()+open(S+'update.js').read()+'  /* installed as an app',1)
r('<script>\n(function(){\n  var ACTS = [["all","All"]','<script>\nfunction deskMain(){\n(function(){\n  var ACTS = [["all","All"]')
tail='})();\n</script>\n</body>\n</html>\n'
assert h.endswith(tail)
h=h[:-len(tail)]+'})();\n}\n</script>\n<script>\n'+open(S+'boot.js').read().replace('__VERSION__',VERSION)+'</script>\n</body>\n</html>\n'
assert '—' not in h, 'em dash in output'
for bad in ['alkenstien','1ELBrKXT','AQMkAGZh','Label_1']: assert bad not in h, bad
import hashlib, json
os.makedirs(R+'dist',exist_ok=True)
open(R+'dist/index.html','w').write(h)
caps={"db":{"rules":[{"path":"","read":"admin","write":"admin"}]},"desktop":{},"sample":{},"mcp":{"servers":[
 {"server":"Microsoft 365","tools":["outlook_email_search","outlook_modify_labels","outlook_send_mail","outlook_create_draft","outlook_create_reply_draft","outlook_create_reply_all_draft","outlook_update_draft","outlook_send_draft","read_resource","search_people","outlook_calendar_search"]},
 {"server":"Gmail","tools":["search_threads","get_thread","label_thread","unlabel_thread","send_message","create_draft","get_message","list_drafts","get_draft","update_draft"]},
 {"server":"Google Calendar","tools":["list_events","list_calendars"]},
 {"server":"Google Sheets","tools":["get_values"]},
 {"server":"YOUR TO DO CONNECTOR","tools":["todo_lists","todo_add","todo_edit","todo_set_done","todo_stage","todo_step_add","todo_step_edit","todo_step_remove","todo_wait","todo_play","eos_rocks","eos_rock_add","eos_rock_edit","eos_pebble_add","eos_pebble_edit","eos_pebble_remove","desk_release"]},
 {"server":"Claude Code Remote","tools":["list_triggers","fire_trigger"]}]}}
caps["dictation"]={}; caps["tts"]={}
open(R+'dist/capabilities.json','w').write(json.dumps(caps,indent=2)+'\n')
open(R+'dist/SHA256SUMS','w').write(''.join(hashlib.sha256(open(R+'dist/'+f,'rb').read()).hexdigest()+'  '+f+'\n' for f in ['index.html','capabilities.json']))
print('built',VERSION,len(h))
