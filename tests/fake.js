/* test stand-in for the Claude runtime: example data only */
(function(){
  var now = new Date(); function iso(d){ return new Date(now.getTime() + d * 86400000).toISOString(); } function day(d){ return iso(d).slice(0, 10); }
  var docs = {
    "desk/latest": { date: day(0), generatedLabel: "7:12 AM", generatedAt: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 12).toISOString(), counts: { center: 41, institute: 18, noise: 37 },
      deadlines: [{ date: day(1), label: "Workbook podcast recording", who: "Corinne" }, { date: day(3), label: "Retreat agenda due", who: "Jen" }, { date: day(9), label: "Publisher proofs back", who: "Harbor Press" }],
      calendar: [{ date: day(1), time: "9:00", title: "Notes from the Hall, episode 4", owner: "Bridger", status: "Scheduled" }, { date: day(4), title: "SIP consultation reel", owner: "Jen", status: "Draft", flag: true }],
      eos: { asOf: "12/12", rocks: [{ title: "Daily mailing list live in GHL", progress: "70%" }], todos: [{ what: "Send Northline the Q1 budget", due: day(2), owner: "Bridger" }] },
      infra: { date: day(-1), summary: "9 of 10 systems green", failures: [{ t: "Failed charges worked", d: "1 unresolved" }], warnings: [], news: [] },
      fyi: ["Talita is out Thursday.", "The mailer went to 4,212 people."], links: {}, protectNotes: {} },
    "desk/focus": { date: day(0), today: [{ id: "a", text: "Grief article: section 3", done: true }, { id: "b", text: "Reply to the publisher", done: false }], protect: [{ id: "grief", text: "The grief article with Jen and Caleb", note: "", thread: "grief article" }] },
    "desk/people": { list: [{ name: "Jen Savage", email: "jen@example.org" }, { name: "Ryan Savage", email: "ryan@example.org" }, { name: "Caleb Example", email: "caleb@example.org" }] },
    "desk/book": { list: [{ name: "Corinne Mallory", email: "corinne@brightwater.example", n: 4 }, { name: "Chris Okafor", email: "alma@harborpress.example", n: 1 }] }
  };
  var items = [
    { id: "i1", who: "Corinne Mallory", org: "Brightwater Wellness", inbox: "center", action: "reply", priority: 1, received: day(-6), subject: "Podcast for forthcoming Workbook", ask: "Pick one of two Tuesday recording slots and confirm the episode angle.", link: "https://outlook.office365.com/x", draftLink: "https://outlook.office365.com/d", status: "open", sidebarFirst: "Jen" },
    { id: "i2", who: "Alma Morrow", org: "Harbor Press", inbox: "institute", action: "decide", priority: 2, received: day(-3), subject: "Cover copy, second pass", ask: "Approve the revised back-cover paragraph or send edits by Friday.", link: "https://mail.google.com/x", draftLink: "https://mail.google.com/d", status: "open", due: day(3) },
    { id: "i3", who: "Milo Pratt", org: "Northline", inbox: "center", action: "do", priority: 2, received: day(-2), subject: "EMDR Basic landing page CTA", ask: "Change the button to I'm interested and tell Milo when it is live.", link: "https://outlook.office365.com/y", status: "open" },
    { id: "i4", who: "Talita Knodell", inbox: "center", action: "schedule", priority: 3, received: day(-1), subject: "January facilitator orientation", ask: "Offer two times in the week of January 11.", link: "https://outlook.office365.com/z", status: "open" },
    { id: "i5", who: "Dr. Example", inbox: "institute", action: "reply", priority: 3, received: day(-1), subject: "Supervision question", sensitive: true, link: "https://mail.google.com/s", status: "open" },
    { id: "i6", who: "Vercel", inbox: "institute", action: "reply", priority: 3, received: day(0), subject: "Deployment summary", ask: "", status: "done", doneAt: iso(0), doneBy: "bridger" }
  ];
  if (window.__noConfig !== true) docs["desk/config"] = { ownerName: "Bridger Falkenstien", outlook: { address: "bridger.f@center.example", adsFolderId: "ADS" },
    gmail: { address: "bridger.f@institute.example", adsLabelId: "Label_1" }, todo: { server: "Connectbeyondhealing MCP", mineMatch: "bridger" }, eosSheet: { id: "SHEET", ownerMatch: "bridger" } };
  if (window.__cfg) Object.keys(window.__cfg).forEach(function(k){ docs["desk/config"][k] = window.__cfg[k]; });
  if (window.__privacy) docs["desk/privacy"] = window.__privacy;
  if (window.__seedRuns) Object.keys(window.__seedRuns).forEach(function(k){ docs[k] = window.__seedRuns[k]; });
  if (window.__senders) Object.keys(window.__senders).forEach(function(k){ docs["senders/" + k] = window.__senders[k]; });
  if (window.__outbox) docs["desk/outbox"] = { list: [{ key: "o|D3", at: new Date(Date.now() - window.__outbox * 60000).toISOString() }] };
  if (window.__items) items = window.__items;
  window.__saved = {}; window.__prompts = [];
  var subs = [];
  function snap(path){ var d = docs[path]; return { exists: !!d, data: function(){ return d; }, metadata: { fromCache: false } }; }
  var db = {
    doc: function(path){ return {
      onSnapshot: function(cb){ setTimeout(function(){ cb(snap(path)); }, 30); },
      get: function(){ return new Promise(function(res){ setTimeout(function(){ res(snap(path)); }, 20); }); },
      set: function(d){ docs[path] = d; window.__saved[path] = d; window.__writes.push(["set", path]); return Promise.resolve(); },
      update: function(patch){ var id = path.split("/")[1]; items.forEach(function(i){ if (i.id === id) Object.keys(patch).forEach(function(k){ i[k] = patch[k]; }); }); window.__writes.push(["update", path, patch]); fire(); return Promise.resolve(); }
    }; },
    collection: function(name){
      if (name && name !== "items") return { onSnapshot: function(cb){ setTimeout(function(){ cb({ docs: Object.keys(docs).filter(function(k){ return k.indexOf(name + "/") === 0; }).map(function(k){ return { id: k.slice(name.length + 1), data: function(){ return docs[k]; } }; }), metadata: { fromCache: false } }); }, 30); } };
      return { onSnapshot: function(cb){ subs.push(cb); setTimeout(fire, 30); } }; }
  };
  function fire(){ subs.forEach(function(cb){ cb({ docs: items.map(function(i){ return { id: i.id, data: function(){ return i; } }; }), metadata: { fromCache: false } }); }); }
  var lists = { connected: true, canEdit: true, asOf: Date.now(), syncError: null, read: { synced: true, waitedMs: 0, current: true }, lists: [
    { key: "bridger", name: "Bridger - EOS To Do", kind: "todo", asOf: Date.now(), error: "", tasks: [
      { id: "t1", title: "Backwards-plan sales campaigns from the next upcoming training", due: day(-7), important: false, notes: "Direction from the budget discussion. Source: ownership meeting. See https://example.org/doc" },
      { id: "t2", title: "Change the EMDR Basic landing page CTA and tell Milo", due: day(-6), important: true, notes: "" },
      { id: "t3", title: "Review and merge the heartbeat pull requests", due: day(0), important: false, notes: "" },
      { id: "t4", title: "Fix Rocks in the EOS dashboard", due: day(1), important: false, notes: "" },
      { id: "t5", title: "Website: change Caroline's surname", due: day(4), important: false, notes: "" },
      { id: "t6", title: "WeMind: set up the beta group in GHL", due: day(22), important: false, notes: "" },
      { id: "t7", title: "Suicide Prevention listing: remove the old date line", due: "", important: false, notes: "" } ] },
    { key: "jen", name: "Jen - EOS To Do", kind: "todo", asOf: Date.now(), error: "", tasks: [{ id: "j1", title: "Leadership retreat schedule", due: day(1), important: false, notes: "" }, { id: "j2", title: "Build the 2027 SIP implementation plan", due: day(1), important: false, notes: "" }] },
    { key: "ryan", name: "Ryan - EOS To Do", kind: "todo", asOf: Date.now(), error: "", tasks: [{ id: "r1", title: "Confirm the 2027 budget at the retreat", due: day(3), important: true, notes: "" }] },
    { key: "unassigned", name: "Unassigned To Dos", kind: "todo", asOf: Date.now(), error: "", tasks: [] },
    { key: "interest", name: "Interest List", kind: "interest", asOf: Date.now(), error: "", tasks: [{ id: "n1", title: "SIP 2027: pricing and package structure", due: "", important: false, notes: "" }] } ] };
  var mail = {
    "Microsoft 365.outlook_email_search.in": [{ id: "m1", subject: "Quick question about the January cohort", receivedDateTime: iso(0), sender: "dana@clinic.example", senderName: "Dana Whitfield", summary: "Could we move our group's start by a week?", webLink: "https://outlook.office365.com/m1" },
      { id: "m2", subject: "Riverside: your weekly recap", receivedDateTime: iso(0), sender: "marcom@riverside.fm", senderName: "Riverside", summary: "See what you made", webLink: "https://outlook.office365.com/m2" }],
    "Microsoft 365.outlook_email_search.sent": [{ id: "s1", subject: "Re: January facilitator orientation", receivedDateTime: iso(-2), sentDateTime: iso(-2), sender: "owner@center.example", toRecipients: [{ emailAddress: { name: "Talita Knodell", address: "talita@example.org" } }] }],
    "Gmail.search_threads": [{ id: "abc123", messages: [{ sender: "Priya Raman <priya@university.example>", subject: "Guest lecture invitation", snippet: "We would love to have you speak in March.", date: iso(0) }] }]
  };
  window.__calls = []; window.__writes = [];

  /* a small stand-in for the dashboard's tracker */
  var H = 3600000, T = Date.now();
  window.__tr = {
    t1: { inPlay: true, inPlayAt: T - 30 * H, lastMovedAt: T - 3 * H, steps: [
      { id: "s1", title: "List the trainings with dates in the next 90 days", done: true },
      { id: "s2", title: "Get the seat counts from Talita", done: false, wait: { who: "Talita", what: "seat counts per training", since: T - 26 * H } },
      { id: "s3", title: "Draft the campaign calendar", done: false } ], ref: "BH-1216-03", outcome: "Every training has a sales campaign that starts far enough ahead." },
    t2: { inPlay: true, inPlayAt: T - 80 * H, lastMovedAt: T - 80 * H, steps: [] },
    t3: { inPlay: false, steps: [{ id: "s9", title: "Read the PRs", done: true }] },
    j1: { forFor: null, steps: [{ id: "j1s", title: "Send the agenda", done: true }, { id: "j2s", title: "Book the room", done: false }] },
    r1: { steps: [{ id: "r1a", title: "Confirm the numbers with Bridger", done: false, wait: { who: "Bridger", what: "the paid ads line", since: T - 50 * H } }] }
  };
  function stageOf(o){
    if (o.stageSet) return o.stageSet;
    var st = o.steps || [];
    if (!st.length) return o.wait ? "waiting" : "not_started";
    var open = st.filter(function(x){ return !x.done; });
    if (!open.length) return "finished";
    if (open.every(function(x){ return x.wait; })) return "waiting";
    if (open.length === st.length && !open.some(function(x){ return x.wait; })) return "not_started";
    if (open.length === 1) return "almost_done";
    return "in_progress";
  }
  function view(id){
    var o = window.__tr[id] = window.__tr[id] || { steps: [] };
    return { stage: stageOf(o), stageByHand: !!o.stageSet, steps: (o.steps || []).map(function(x){ return { id: x.id, title: x.title, done: !!x.done, wait: x.wait ? { who: x.wait.who, what: x.wait.what, since: x.wait.since, handoff: null } : null }; }),
             wait: o.wait || null, inPlay: !!o.inPlay, inPlayAt: o.inPlayAt || null, lastMovedAt: o.lastMovedAt || null, ref: o.ref || "", outcome: o.outcome || "", linked: [], unclear: [], forTask: o.forTask || null };
  }
  function trLists(){
    var waits = [];
    lists.lists.forEach(function(l){ l.tasks.forEach(function(t){
      t.tracker = view(t.id);
      t.tracker.steps.forEach(function(x){ if (x.wait) waits.push({ taskId: t.id, list: l.key, task: t.title, stepId: x.id, step: x.title, who: x.wait.who, what: x.wait.what, since: x.wait.since, handoff: null, owner: /jen|ryan|bridger/i.test(x.wait.who) }); });
    }); });
    lists.waits = waits;
    return lists;
  }
  function trAns(id){
    var title = ""; lists.lists.forEach(function(l){ l.tasks.forEach(function(t){ if (t.id === id) title = t.title; }); });
    return { id: id, title: title, list: "bridger", due: "", tracker: view(id) };
  }
  function trTool(t, i){
    var o = window.__tr[i.task_id] = window.__tr[i.task_id] || { steps: [] }; o.steps = o.steps || [];
    o.lastMovedAt = Date.now();
    if (window.__trOff) throw { code: "unknown tool" };
    if (t === "todo_play"){ o.inPlay = i.in_play; o.inPlayAt = i.in_play ? Date.now() : null; }
    if (t === "todo_stage"){ o.stageSet = i.stage === "auto" ? "" : i.stage; }
    if (t === "todo_step_add"){ var m = /\[waiting on ([^:\]]+):\s*([^\]]*)\]\s*$/.exec(i.title); o.steps.push({ id: "s" + Date.now() + Math.random().toString(36).slice(2, 5), title: i.title.replace(/\s*\[waiting on[^\]]*\]\s*$/, ""), done: false, wait: m ? { who: m[1], what: m[2], since: Date.now() } : null }); o.stageSet = ""; }
    if (t === "todo_step_edit") o.steps.forEach(function(x){ if (x.id === i.step_id){ if (i.title !== undefined) x.title = i.title; if (i.done !== undefined){ x.done = i.done; if (i.done) x.wait = null; } o.stageSet = ""; } });
    if (t === "todo_step_remove"){ o.steps = o.steps.filter(function(x){ return x.id !== i.step_id; }); o.stageSet = ""; }
    var made = null;
    if (t === "todo_wait"){
      if (i.step_id === "task"){ o.wait = i.who ? { who: i.who, what: i.what || "", since: Date.now(), handoff: null } : null; o.stageSet = i.who ? "waiting" : ""; }
      else o.steps.forEach(function(x){ if (x.id === i.step_id) x.wait = i.who ? { who: i.who, what: i.what || "", since: Date.now() } : null; });
      if (/^(jen|ryan)/i.test(i.who || "")){ var k = /^jen/i.test(i.who) ? "jen" : "ryan"; made = { id: "h" + Date.now(), list: k, title: "For Bridger: " + (i.what || "help") };
        lists.lists.forEach(function(l){ if (l.key === k) l.tasks.push({ id: made.id, title: made.title, due: day(3), important: false, notes: "" }); }); }
    }
    var a = trAns(i.task_id); if (t === "todo_wait") a.handoffCreated = made; return a;
  }
  function call(s, t, i){
    window.__calls.push([s, t, i]);
    if (t === "todo_lists") return trLists();
    if (t === "list_triggers") return window.__noWorkers ? { triggers: [] } : { triggers: [{ id: "trig_mkt", name: "Daily Desk worker: BHI Marketing", enabled: true }, { id: "trig_off", name: "Daily Desk worker: Old", enabled: false }, { id: "trig_x", name: "Morning sweep", enabled: true }].concat(window.__moreWorkers ? [{ id: "trig_cos", name: "Daily Desk worker: Chief of Staff", enabled: true }] : []).concat(window.__noUpdater ? [] : [{ id: "trig_upd", name: "Daily Desk updater", enabled: true }]) };
    if (t === "fire_trigger") return { session_id: "cse_test" };
    if (t === "desk_release") return { version: window.__release || "1.0.0", notes: "Test notes for the new version.", publishedAt: "2026-12-19" };
    if (/^todo_(play|stage|step_add|step_edit|step_remove|wait)$/.test(t)) return trTool(t, i);
    if (t.indexOf("eos_") === 0) return fakeEos(t, i);
    if (t === "todo_set_done") return { id: i.task_id, title: "x", done: i.done };
    if (t === "todo_add") return { id: "new" + Date.now(), title: i.title, list: i.list };
    if (t === "todo_edit") return { id: i.task_id, title: i.title || "kept", due: i.due === undefined ? day(0) : i.due, important: i.important === true };
    if (t === "outlook_email_search" && window.__folders && i.folderName && i.folderName !== "Sent Items") return window.__folders[i.folderName] || [];
    if (t === "outlook_email_search" && window.__inbox && !i.folderName) return window.__inbox;
    if (t === "read_resource"){ var id = decodeURIComponent(i.uri.split("/").pop()), b = (window.__bodies || {})[id]; return b ? JSON.parse(JSON.stringify(b)) : {}; }
    if (t === "outlook_create_reply_draft" || t === "outlook_create_reply_all_draft") return { id: "NEWDRAFT1", webLink: "https://outlook.office365.com/newdraft" };
    if (t === "outlook_update_draft" || t === "outlook_send_draft" || t === "update_draft") return { id: i.messageId || i.draftId, ok: true };
    if (t === "list_drafts") return { drafts: window.__gdrafts || [] };
    if (t === "get_message") return (window.__gmsgs || {})[i.messageId] || {};
    if (t === "outlook_modify_labels") return { id: i.messageId, ok: true };
    if (t === "outlook_email_search") return mail["Microsoft 365.outlook_email_search." + (i.folderName ? "sent" : "in")];
    if (t === "search_threads" && i.view === "THREAD_VIEW_IDS_ONLY") return { threads: [{ id: "g-" + (i.query.indexOf("sent") > -1 ? "s" : "i") }] };
    if (t === "get_thread") return { id: i.threadId, messages: [{ id: "m1", threadId: i.threadId, sender: "bridger.f@institute.example", toRecipients: ["sonia.t.example@gmail.example"], labelIds: ["SENT"], addressDisplayNames: [{ emailAddress: "sonia.t.example@gmail.example", displayName: "Sonia Institute" }] }] };
    if (t === "search_threads") return mail["Gmail.search_threads"];
    if (t === "outlook_calendar_search"){
      var n = new Date(), dk = i.afterDateTime.slice(0, 10), hh = function(m){ var x = n.getHours() * 60 + n.getMinutes() + m; return dk + "T" + ("0" + Math.floor(x / 60)).slice(-2) + ":" + ("0" + x % 60).slice(-2) + ":00.0000000"; };
      return [{ subject: "Northline strategy call", start: { dateTime: hh(30), timeZone: "Central Standard Time" }, end: { dateTime: hh(90), timeZone: "Central Standard Time" }, showAs: "busy", isAllDay: false, isCancelled: false, calendarOwnerResponse: "accepted", webLink: "https://outlook.office365.com/cal1" },
              { subject: "Staff Gathering", start: { dateTime: hh(150), timeZone: "Central Standard Time" }, end: { dateTime: hh(210), timeZone: "Central Standard Time" }, showAs: "tentative", isAllDay: false, isCancelled: false, calendarOwnerResponse: "notResponded" },
              { subject: "Canceled: Weekly Owner's Meeting", start: { dateTime: hh(10), timeZone: "x" }, end: { dateTime: hh(50), timeZone: "x" }, showAs: "free", isCancelled: true }];
    }
    if (t === "list_calendars") return { calendars: [{ id: "bridger.f@institute.example", summary: "bridger.f@institute.example" }, { id: "c_sp@group.calendar.google.com", summary: "SimplePractice-Bridger" }, { id: "jen@x.example", summary: "jen@x.example" }, { id: "c_spj@group.calendar.google.com", summary: "SimplePractice-Jen" }] };
    if (t === "list_events" && i.calendarId && i.calendarId.indexOf("c_sp@") === 0){
      var n3 = new Date(); return { events: [{ summary: "A.H. Appointment", status: "confirmed", htmlLink: "https://www.google.com/calendar/event?eid=9", start: { dateTime: new Date(n3.getTime() + 240 * 60000).toISOString() }, end: { dateTime: new Date(n3.getTime() + 290 * 60000).toISOString() } }] };
    }
    if (t === "list_events" && i.calendarId && i.calendarId.indexOf("bridger") < 0) return { events: [{ summary: "SHOULD NOT SHOW", status: "confirmed", start: { dateTime: new Date().toISOString() }, end: { dateTime: new Date(Date.now() + 3600000).toISOString() } }] };
    if (t === "list_events"){
      var n2 = new Date(), iso = function(m){ return new Date(n2.getTime() + m * 60000).toISOString(); };
      return { summary: "x", events: [
        { summary: "Podcast Recording", status: "confirmed", htmlLink: "https://www.google.com/calendar/event?eid=1", start: { dateTime: iso(100) }, end: { dateTime: iso(130) }, attendees: [{ self: true, responseStatus: "accepted" }] },
        { summary: "Northline Strategy Call", status: "confirmed", start: { dateTime: iso(30).slice(0, 17) + "00.000Z" }, end: { dateTime: iso(90).slice(0, 17) + "00.000Z" } },
        { summary: "Declined thing", status: "confirmed", start: { dateTime: iso(5) }, end: { dateTime: iso(400) }, attendees: [{ self: true, responseStatus: "declined" }] },
        { summary: "Retreat week", status: "confirmed", start: { date: i.startTime.slice(0, 10) }, end: { date: i.endTime.slice(0, 10) } } ] };
    }
    if (t === "search_people") return [{ displayName: "Christopher Dale", mail: "cdale@beyondhealingcenter.example", userPrincipalName: "cdale@beyondhealingcenter.example" }];
    if (t === "outlook_send_mail") return { ok: true };
    if (t === "outlook_create_draft") return { id: "d1", webLink: "https://outlook.office365.com/draft1" };
    if (t === "send_message") return { id: "g1" };
    if (t === "create_draft") return { id: "g2", viewUrl: "https://mail.google.com/draft2" };
    if (t === "get_values") return { values: [] };
    return {};
  }
  var mcp = {
    callTool: function(s, t, i){ return new Promise(function(res){ setTimeout(function(){ res({ payload: call(s, t, i) }); }, 60); }); },
    watchTool: function(s, t, i, h){ setTimeout(function(){ h({ type: "data", result: { payload: call(s, t, i), cache: { storedAt: new Date().toISOString() } } }); }, 80); },
    listTools: function(){ return Promise.resolve({ servers: [] }); }
  };
  var sample = function(turns, o){
    window.__prompts.push(JSON.stringify(turns)); var ts = (o && o.tools) || [], add = ts.filter(function(x){ return x.name === "add_todo"; })[0];
    if (/add a to-do/i.test(turns[turns.length - 1].content) && add) return Promise.resolve(add.execute({ title: "Call the venue", due: day(2) }, {})).then(function(r){ o.onText({ text: "Done. " + r, delta: "" }); return { text: "Done. " + r, truncated: false }; });
    return Promise.resolve({ text: "You have two drafts to approve.", truncated: false });
  };
  sample.json = function(p){
    window.__prompts.push(p);
    window.__samples = (window.__samples || []).concat([p.slice(0, 60)]);
    if (/^Pick the project best suited/.test(p)) return Promise.resolve(window.__route || { n: 0, why: "It is marketing copy." });
    if (/You are the voice of/.test(p)) return Promise.resolve(window.__talk || { say: "Two need you. I can hand the recording question to BHI Marketing and add a to-do for Monday.", actions: [
      { type: "dispatch", project: 0, title: "Answer the April recording question", brief: "Work out which Tuesday in April suits the recording and draft a reply for Bridger to send." },
      { type: "todo", title: "Confirm the April recording date", due: "2027-01-04" },
      { type: "compose", from: "center", to: ["corinne@brightwater.example"], subject: "April recording", body: "Tuesday the 6th works." },
      { type: "dispatch", project: 7, title: "No such project", brief: "x" }] });
    if (/You keep the to-do list/.test(p)) return Promise.resolve(window.__ops || {});
    if (/^Draft a reply/.test(p)) return Promise.resolve(window.__reply || { private: false, institute: true, replyAll: false, reply: "Hi Corinne,\n\nTuesday works.\n\nWarmly,\nJen" });
    if (/^Rewrite this email/.test(p)) return Promise.resolve({ text: "Shorter version." });
    if (/break one to-do into steps/.test(p)) return Promise.resolve(["Write the new CTA line", "Update the page in WordPress", "Tell Milo the change is live [waiting on Milo: confirmation]"]);
    if (/which of his to-dos his email is about/.test(p)) return Promise.resolve([{ todo: 0, mail: 0, kind: "waiting_on_you", reason: "Asks for the campaign dates you owe.", confidence: 0.9 }]);
    return Promise.resolve({ rows: [] }); };
  var dict = { cb: {}, onPartial: function(f){ this.cb.p = f; }, onFinal: function(f){ this.cb.f = f; }, onState: function(f){ this.cb.s = f; },
    start: function(){ var d = this; d.cb.s({ state: "listening" }); setTimeout(function(){ d.cb.f({ text: window.__say || "let's go through my email" }); }, 50); return Promise.resolve(); },
    stop: function(){ this.cb.s({ state: "idle", reason: "stopped" }); return Promise.resolve(); } };
  var tts = { speak: function(t){ window.__spoken = (window.__spoken || []).concat([t]); return Promise.resolve(); }, stop: function(){} };
  window.__fake = { use: function(n){ return Promise.resolve(n === "db" ? db : n === "mcp" ? mcp : n === "sample" ? sample : n === "dictation" ? dict : n === "tts" ? tts : null); } };
})();

var __rocks = [
  { id: "r1", title: "BHI- Launch and Promote 2027 Calendar", owner: "Bridger", quarter: "2026-Q4", status: "on_track", complete: false, progress: 33, updatedAt: 1, pebbles: [{ id: "p1", title: "Publish the calendar page", done: true, notes: "" }, { id: "p2", title: "Announce to the daily list", done: false, notes: "" }, { id: "p3", title: "Brief Northline on the paid test", done: false, notes: "" }] },
  { id: "r2", title: "BHI- SIP Curriculum Revisions and Training Restructuring", owner: "Jen", quarter: "2026-Q4", status: "off_track", complete: false, progress: 25, updatedAt: 1, pebbles: [{ id: "p4", title: "Outline the combined format", done: true, notes: "" }, { id: "p5", title: "Revise module two", done: false, notes: "" }, { id: "p6", title: "x", done: false, notes: "" }, { id: "p7", title: "y", done: false, notes: "" }] },
  { id: "r3", title: "BHI- LMS Migration for all courses from MN to GHL", owner: "Ryan", quarter: "2026-Q4", status: "none", complete: false, progress: 0, updatedAt: 1, pebbles: [] }
];
function fakeEos(t, i){
  function prog(r){ r.progress = r.pebbles.length ? Math.round(r.pebbles.filter(function(p){ return p.done; }).length / r.pebbles.length * 100) : r.progress; return JSON.parse(JSON.stringify(r)); }
  function rockOf(pid){ return __rocks.filter(function(r){ return r.pebbles.some(function(p){ return p.id === pid; }); })[0]; }
  if (t === "eos_rocks") return { asOf: Date.now(), you: "Bridger Falkenstien", current: "2026-Q4", next: "2027-Q1", quarters: ["2026-Q4"], rocks: JSON.parse(JSON.stringify(__rocks)) };
  var r;
  if (t === "eos_rock_add"){ r = { id: "r" + Date.now(), title: i.title, owner: i.owner, quarter: i.quarter, status: "none", complete: false, progress: 0, updatedAt: 1, pebbles: [] }; __rocks.push(r); return prog(r); }
  if (t === "eos_rock_edit"){ r = __rocks.filter(function(x){ return x.id === i.rock_id; })[0]; ["title", "owner", "status", "complete"].forEach(function(k){ if (i[k] !== undefined) r[k] = i[k]; }); return prog(r); }
  if (t === "eos_pebble_add"){ r = __rocks.filter(function(x){ return x.id === i.rock_id; })[0]; r.pebbles.push({ id: "p" + Date.now(), title: i.title, done: false, notes: "" }); return prog(r); }
  r = rockOf(i.pebble_id);
  if (t === "eos_pebble_edit"){ r.pebbles.forEach(function(p){ if (p.id === i.pebble_id){ if (i.title !== undefined) p.title = i.title; if (i.done !== undefined) p.done = i.done; } }); return prog(r); }
  if (t === "eos_pebble_remove"){ r.pebbles = r.pebbles.filter(function(p){ return p.id !== i.pebble_id; }); return prog(r); }
}
