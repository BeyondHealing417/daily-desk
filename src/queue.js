  /* ---------- the queue: what your projects are working on ----------
     One board for work handed to projects, in three groups: back to you (finished, stopped, or gone
     quiet), running, and queued. It shows as a tile on Overview and as its own page. The Queue page
     also has a form for handing work off directly, without going through the talk bar.
     A queued brief starts when the work ahead of it in the same project reports back, and only while
     a desk is open. Every brief here was sent by the person's own press of a button. */
  var que = { loaded: false, firing: {}, open: {}, formSig: "", busy: false, said: "" };

  function queKind(r){
    var age = Date.now() - +new Date(r.startedAt || r.sentAt || 0);
    if (r.status === "queued") return age < Q_OLD ? "queued" : "back";
    if (r.status === "sending" || r.status === "sent" || r.status === "working") return runActive(r) ? "running" : "back";
    return "back";
  }
  function queNeeds(r){ return r.status !== "done"; }   /* in "back to you": anything but a clean finish needs a decision */
  function queGroups(){
    var g = { back: [], running: [], queued: [] };
    talk.runs.forEach(function(r){
      if (r.cleared || Date.now() - +new Date(r.sentAt || 0) > 14 * 86400000) return;
      g[queKind(r)].push(r);
    });
    g.back.sort(function(a, b){ return (queNeeds(b) - queNeeds(a)) || String(b.doneAt || b.sentAt).localeCompare(String(a.doneAt || a.sentAt)); });
    g.running.sort(function(a, b){ return String(a.startedAt || a.sentAt).localeCompare(String(b.startedAt || b.sentAt)); });
    g.queued.sort(function(a, b){ return String(a.sentAt).localeCompare(String(b.sentAt)); });
    return g;
  }
  function queAgo(iso){
    var at = iso ? new Date(iso) : null; if (!at || isNaN(at)) return "";
    var m = Math.max(0, Math.round((Date.now() - +at) / 60000));
    return m < 1 ? "just now" : m < 60 ? m + " min" : m < 1440 ? Math.round(m / 60) + " hr" : shortDay(at);
  }
  function queLine(r){
    var k = queKind(r), p = r.project;
    if (k === "queued") return "Queued for " + p + ", waiting " + queAgo(r.sentAt);
    if (k === "running") return (r.status === "sending" ? "Starting in " : "Running in ") + p + ", " + queAgo(r.startedAt || r.sentAt) + (r.note ? ". " + r.note : "");
    if (r.status === "done") return "Back from " + p + (r.doneAt ? ", " + queAgo(r.doneAt) : "") + (r.summary ? ". " + r.summary : "");
    if (r.status === "blocked") return p + " stopped and needs you" + (r.summary ? ". " + r.summary : ".");
    if (r.status === "failed") return "Not started in " + p + (r.summary ? ". " + r.summary : ".");
    if (r.status === "queued") return "Queued for " + p + " more than a day ago. Start it or remove it.";
    return "No word back from " + p + " since " + queAgo(r.startedAt || r.sentAt) + ". Open the project to check on it.";
  }
  function queClear(r){ r.cleared = true; runLocal(r); runPut(r).catch(function(){}); }
  function queAgain(r){
    var w = talk.workers.filter(function(x){ return x.id === r.worker; })[0];
    if (!w){ toast({ text: r.project + " has no worker on this account now.", tone: "warn" }); return; }
    doDispatch({ worker: w, title: r.title, brief: r.brief }).then(function(m){ queClear(r); toast({ text: m }); }, function(e){ toast({ text: e.message, tone: "warn" }); });
  }
  function queStart(r){
    if (que.firing[r.id]) return;
    que.firing[r.id] = 1;
    fireRun(r).then(function(m){ toast({ text: m }); }, function(e){ toast({ text: e.message, tone: "warn" }); }).then(function(){ delete que.firing[r.id]; });
  }
  function queBtn(label, cls, run){ var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", function(ev){ ev.stopPropagation(); run(); }); return b; }
  function queRow(r, full){
    var k = queKind(r), tone = k === "back" ? (r.status === "done" ? "done" : "need") : k;
    var li = el("li", "qrow q-" + tone + (full && que.open[r.id] ? " open" : "")), top = el("div", "qtop");
    if (full){
      var c = el("button", "fold-b"); c.type = "button"; c.appendChild(ico("right"));
      c.setAttribute("aria-expanded", que.open[r.id] ? "true" : "false"); c.setAttribute("aria-label", (que.open[r.id] ? "Hide" : "Show") + " the brief for " + (r.title || r.project));
      c.addEventListener("click", function(){ que.open[r.id] = !que.open[r.id]; renderQueue(); });
      top.appendChild(c);
    } else top.appendChild(el("i", "qdot"));
    var w = el("div", "qtext");
    w.appendChild(el("b", "", r.title || "Work for " + r.project));
    w.appendChild(el("small", "", queLine(r)));
    top.appendChild(w);
    if (safeUrl(r.link)) top.appendChild(link("Open", safeUrl(r.link), "btn line"));
    if (full && state.db){
      if (k === "queued" || (k === "back" && r.status === "queued")) top.appendChild(queBtn("Start now", "btn line", function(){ queStart(r); }));
      else if (k === "back" && r.status !== "done") top.appendChild(queBtn("Send again", "btn line", function(){ queAgain(r); }));
      if (k !== "running") top.appendChild(queBtn(k === "queued" ? "Remove" : "Clear", "btn line", function(){ queClear(r); }));
    }
    li.appendChild(top);
    if (full && que.open[r.id]){
      var d = el("div", "qbrief");
      d.appendChild(el("span", "plan-k", "The brief you sent"));
      d.appendChild(el("p", "", r.brief || "No brief was kept for this one."));
      li.appendChild(d);
    }
    return li;
  }
  var QG = [["back", "Back to you", "Nothing is waiting on you."], ["running", "Running", "Nothing is running."], ["queued", "Queued", "Nothing is queued."]];

  function renderQueueTile(g){
    var box = $("queue-tile"); if (!box) return;
    clear(box);
    var n = g.back.length + g.running.length + g.queued.length;
    var head = el("header"), h = el("h2", "", "Queue"); head.appendChild(h);
    var go = queBtn("Open queue", "btn line", function(){ showPage("queue"); }); head.appendChild(go);
    box.appendChild(head);
    var st = el("div", "qstats");
    QG.forEach(function(q){
      var d = el("div", "q-" + q[0] + (g[q[0]].length ? " has" : ""));
      d.appendChild(el("b", "", g[q[0]].length)); d.appendChild(el("span", "", q[1].toLowerCase())); st.appendChild(d);
    });
    box.appendChild(st);
    if (!n){
      box.appendChild(el("p", "fine", talk.workers.length ? "Nothing is running. Work you hand to a project shows here while it runs and when it comes back."
        : "Work you hand to a project shows here while it runs and when it comes back."));
      return;
    }
    var ul = el("ul", "qlist"), rows = g.back.concat(g.running, g.queued);
    rows.slice(0, 4).forEach(function(r){ ul.appendChild(queRow(r, false)); });
    box.appendChild(ul);
    if (rows.length > 4) box.appendChild(el("p", "fine", (rows.length - 4) + " more on the Queue page."));
  }
  function renderQueueBoard(g){
    var box = $("queue-board"); if (!box) return;
    clear(box);
    QG.forEach(function(q){
      var sec = el("section", "qg q-" + q[0]), h = el("h2", "", q[1]); h.appendChild(el("em", "", g[q[0]].length)); sec.appendChild(h);
      if (!g[q[0]].length) sec.appendChild(el("p", "fine", que.loaded || !state.db ? q[2] : "Loading"));
      else { var ul = el("ul", "qlist"); g[q[0]].forEach(function(r){ ul.appendChild(queRow(r, true)); }); sec.appendChild(ul); }
      box.appendChild(sec);
    });
    box.appendChild(el("p", "fine", "A queued brief starts when the work ahead of it in the same project reports back, while your desk is open. Projects draft and prepare. They never send, post or spend."));
  }
  /* hand work off directly: the person writes the brief and presses the button */
  function renderQueueForm(){
    var box = $("queue-new"); if (!box) return;
    var sig = talk.workers.map(function(w){ return w.id; }).join("|") + "/" + talk.workersErr + "/" + (live.mcp ? 1 : 0);
    if (sig === que.formSig && box.firstChild) return;
    var keep = { t: $("q-title") ? $("q-title").value : "", b: $("q-brief") ? $("q-brief").value : "", p: $("q-proj") ? $("q-proj").value : "" };
    que.formSig = sig; clear(box);
    var head = el("header"); head.appendChild(el("h2", "", "Hand off work")); box.appendChild(head);
    if (!talk.workers.length){
      box.appendChild(el("p", "fine", talk.workersErr || "No project on your Claude account has a Daily Desk worker yet. Open a chat inside the project and ask it to create a Daily Desk worker, following Workers in SETUP.md."));
      return;
    }
    var f = el("form", "qform");
    var sel = el("select"); sel.id = "q-proj"; sel.setAttribute("aria-label", "Project");
    talk.workers.forEach(function(w){ var o = el("option", "", w.project); o.value = w.id; sel.appendChild(o); });
    if (keep.p) sel.value = keep.p;
    var ti = el("input"); ti.type = "text"; ti.id = "q-title"; ti.maxLength = 80; ti.placeholder = "A short name for this work"; ti.setAttribute("aria-label", "Name"); ti.value = keep.t;
    var ta = el("textarea"); ta.id = "q-brief"; ta.rows = 4; ta.maxLength = 1500; ta.placeholder = "What should the project do, and what should come back to you?"; ta.setAttribute("aria-label", "Brief"); ta.value = keep.b;
    var warn = el("small", "warn"); warn.id = "q-warn"; warn.hidden = true; warn.textContent = "This brief mentions something that looks private. Check it before you send it.";
    ta.addEventListener("input", function(){ warn.hidden = !(ta.value.trim() && privateWords(ta.value)); });
    var go = el("button", "btn main", "Hand off"); go.type = "submit";
    var r1 = el("div", "qform-r"); r1.appendChild(sel); r1.appendChild(ti);
    var r2 = el("div", "qform-r end"); r2.appendChild(warn); r2.appendChild(go);
    f.appendChild(r1); f.appendChild(ta); f.appendChild(r2);
    f.addEventListener("submit", function(ev){
      ev.preventDefault();
      var w = talk.workers.filter(function(x){ return x.id === sel.value; })[0], brief = ta.value.trim(), title = ti.value.trim();
      if (!w || que.busy) return;
      if (brief.length < 10){ toast({ text: "Write a sentence or two about what you want back.", tone: "warn" }); ta.focus(); return; }
      que.busy = true; go.disabled = true;
      doDispatch({ worker: w, title: title || brief.split(/[.\n]/)[0].slice(0, 80), brief: brief }).then(function(m){
        ti.value = ""; ta.value = ""; warn.hidden = true; toast({ text: m });
      }, function(e){ toast({ text: e.message, tone: "warn" }); }).then(function(){ que.busy = false; go.disabled = false; });
    });
    box.appendChild(f);
  }
  function renderQueue(){
    var g = queGroups(), needs = g.back.filter(queNeeds).length, n = g.back.length + g.running.length + g.queued.length;
    renderQueueTile(g); renderQueueBoard(g); renderQueueForm();
    setCount("n-queue", n || "", needs > 0);
  }
  /* start the next queued brief for any project that has nothing running */
  function queuePump(){
    if (!live.mcp || !state.db || !que.loaded) return;
    var first = {};
    talk.runs.filter(function(r){ return !r.cleared && queKind(r) === "queued"; })
      .sort(function(a, b){ return String(a.sentAt).localeCompare(String(b.sentAt)); })
      .forEach(function(r){ if (!first[r.project]) first[r.project] = r; });
    Object.keys(first).forEach(function(p){
      var r = first[p];
      if (que.firing[r.id] || talk.runs.some(function(x){ return x.project === p && !x.cleared && x.id !== r.id && runActive(x); })) return;
      que.firing[r.id] = 1;
      /* read it again first: another open desk window may have started it already */
      state.db.doc("runs/" + r.id).get().then(function(snap){
        var d = snap && snap.exists ? snap.data() : null;
        if (!d || d.status !== "queued" || d.cleared === true) return;
        return fireRun(r).then(function(){}, function(){});
      }, function(){}).then(function(){ delete que.firing[r.id]; });
    });
  }
  (function(){
    var t = $("queue-tile");
    if (t) t.addEventListener("click", function(ev){
      if (arr.on || (ev.target.closest && ev.target.closest("button, a"))) return;
      showPage("queue");
    });
  })();
  setInterval(function(){ renderQueue(); queuePump(); }, 30000);
  setTimeout(renderQueue, 0);
