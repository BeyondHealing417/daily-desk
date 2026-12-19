  /* ---------- shell: pages, rail, settings, toasts, status, quick actions ---------- */
  var ICON = __ICON__;
  ICON.gear = "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z\"/>";
  ICON.left = "<path d=\"M15 6l-6 6 6 6\"/>"; ICON.right = "<path d=\"M9 6l6 6-6 6\"/>";
  ICON.copy = "<rect x=\"9\" y=\"9\" width=\"11\" height=\"11\" rx=\"2.5\"/><path d=\"M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15\"/>";
  ICON.queue = "<path d=\"M4 6h11M4 12h11M4 18h6\"/><path d=\"M16 14.5l5 3-5 3z\"/>";
  ICON.up = "<path d=\"M6 15l6-6 6 6\"/>"; ICON.down = "<path d=\"M6 9l6 6 6-6\"/>";
  var LEAF = "M20 4C10 4 4 9 4 16c0 1.5.3 2.8.8 4C6 14 10 10 16 8c-5 3-8 7-9.5 12.5 1 .3 2 .5 3 .5C16 21 20 15 20 4z";
  var PAGES = [
    { id: "overview", label: "Overview", icon: "grid", fixed: true },
    { id: "mail", label: "Waiting", long: "Waiting on you", icon: "clock", count: "n-wait" },
    { id: "queue", label: "Queue", long: "Queue: work handed to your projects", icon: "queue", count: "n-queue" },
    { id: "focus", label: "Focus", icon: "target", count: "n-today" },
    { id: "calendar", label: "Calendar", icon: "calendar", count: "n-dates" },
    { id: "eos", label: "EOS", icon: "flag" },
    { id: "infra", label: "Systems", long: "Infrastructure", icon: "server" },
    { id: "settings", label: "Settings", icon: "gear", fixed: true, foot: true }
  ];
  function ico(name){
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "i"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = ICON[name] || "";
    return s;
  }
  function byUrgency(a, b){ return (a.priority || 3) - (b.priority || 3) || String(a.received).localeCompare(String(b.received)); }
  function firstName(s){ return String(s || "").trim().split(/[\s,<@]/)[0] || "them"; }
  function setCount(id, text, hot){ var n = $(id); if (!n) return; n.textContent = text ? String(text) : ""; n.className = hot ? "hot" : ""; }
  function store(key, val){
    try {
      if (val === undefined){ var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e){}
    return null;
  }
  function all(sel){ return document.querySelectorAll ? Array.prototype.slice.call(document.querySelectorAll(sel)) : []; }
  all(".ks-i").forEach(function(n){ n.appendChild(ico("search")); });
  all(".plane").forEach(function(n){ n.appendChild(ico("plane")); });
  $("refresh").appendChild(ico("refresh"));

  /* toasts: every action says what it did, and offers Undo where there is one */
  function toast(o){
    var box = $("toasts"), t = el("div", "toast " + (o.tone || "")), ms = o.ms || 4200, timer = 0, gone = false;
    t.appendChild(el("p", "", o.text));
    function close(){
      if (gone) return; gone = true; clearTimeout(timer);
      if (t.classList) t.classList.add("out");
      setTimeout(function(){ if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }
    if (o.link && safeUrl(o.link.url)){ var a = link(o.link.label, o.link.url, ""); t.appendChild(a); }
    if (o.action){
      var b = el("button", "", o.action.label); b.type = "button";
      b.addEventListener("click", function(){ close(); o.action.run(); });
      t.appendChild(b);
    }
    var x = el("button", "tx", "×"); x.type = "button"; x.setAttribute("aria-label", "Dismiss");
    x.addEventListener("click", function(){ close(); if (o.onDismiss) o.onDismiss(); });
    t.appendChild(x);
    if (!o.sticky){
      var bar = el("u"); bar.style.animationDuration = ms + "ms"; t.appendChild(bar);
      timer = setTimeout(function(){ close(); if (o.onDone) o.onDone(); }, ms);
    }
    box.appendChild(t);
    return { close: close };
  }
  var noteToast = null;
  showNote = function(text){
    if (noteToast){ noteToast.close(); noteToast = null; }
    if (text) noteToast = toast({ text: text, tone: "warn", ms: 9000 });
  };

  /* numbers count up to their value, and glide when it changes */
  function countTo(node, to){
    if (!node) return;
    to = +to || 0;
    if (node._busy && node._to === to){ node.textContent = Math.round(node._v); return; }
    var from = typeof node._v === "number" ? node._v : 0;
    if (from === to || prefs.motion === "reduced" || typeof requestAnimationFrame !== "function"){ node._v = to; node.textContent = to; return; }
    var start = 0, dur = node._seen ? 600 : 1100; node._seen = true; node._to = to;
    function tick(now){
      if (node._to !== to) return;
      if (!start) start = now;
      var k = Math.min(1, (now - start) / dur), v = from + (to - from) * (1 - Math.pow(1 - k, 4));
      node._v = v; node.textContent = Math.round(v);
      if (k < 1) requestAnimationFrame(tick); else { node._v = to; node._busy = false; }
    }
    node._busy = true; node.textContent = Math.round(from);
    requestAnimationFrame(tick);
  }

  /* a sliding thumb behind the chosen option of a segmented control */
  function placeThumb(box){
    if (!box || !box.querySelector) return;
    var on = box.querySelector('[aria-pressed="true"],[aria-selected="true"]');
    var th = box.querySelector(".seg-thumb");
    if (!th){ th = el("span", "seg-thumb"); box.insertBefore(th, box.firstChild); if (box._tx){ th.style.width = box._tw + "px"; th.style.transform = "translateX(" + box._tx + "px)"; } }
    if (!on){ th.style.width = "0px"; return; }
    var w = on.offsetWidth, x = on.offsetLeft;
    function set(){ th.style.width = w + "px"; th.style.transform = "translateX(" + x + "px)"; }
    if (box._tx !== undefined && typeof requestAnimationFrame === "function") requestAnimationFrame(set); else set();
    box._tx = x; box._tw = w;
  }
  function segBtn(label, on, run, count){
    var b = el("button", "", label); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
    if (count !== undefined && count !== null && count !== "") b.appendChild(el("i", "", count));
    b.addEventListener("click", run);
    return b;
  }

  /* settings, kept on this device */
  var prefs = store("desk.prefs") || {};
  var TINTS = [["clear", "Clear"], ["smoke", "Smoke"], ["deep", "Deep"]];
  var ACCENTS = [["clay", "#dd9a63", "Clay"], ["green", "#7fb39c", "Green"], ["blue", "#83b5bc", "Blue"], ["gold", "#e1b151", "Gold"]];
  function applyPrefs(){
    var h = document.documentElement;
    if (!h || !h.setAttribute) return;
    h.setAttribute("data-accent", prefs.accent || "clay");
    h.setAttribute("data-tint", prefs.tint || "smoke");
    if (prefs.motion === "reduced") h.setAttribute("data-motion", "reduced"); else h.removeAttribute("data-motion");
    if (h.style && h.style.setProperty) h.style.setProperty("--blur-amt", (typeof prefs.blur === "number" ? prefs.blur : 22) + "px");
  }
  function savePrefs(){ store("desk.prefs", prefs); applyPrefs(); renderSettings(); }
  function navOrder(){
    var saved = prefs.nav && Array.isArray(prefs.nav.order) ? prefs.nav.order : [];
    var mid = PAGES.filter(function(p){ return !p.fixed; });
    mid.sort(function(a, b){
      var ia = saved.indexOf(a.id), ib = saved.indexOf(b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return mid;
  }
  function navOff(id){ return !!(prefs.nav && prefs.nav.off && prefs.nav.off[id]); }
  function renderSettings(){
    var ab = $("set-accent"); clear(ab);
    ACCENTS.forEach(function(a){
      var b = el("button"); b.type = "button"; b.style.background = a[1]; b.title = a[2]; b.setAttribute("aria-label", a[2] + " accent");
      b.setAttribute("aria-pressed", (prefs.accent || "clay") === a[0] ? "true" : "false");
      b.addEventListener("click", function(){ prefs.accent = a[0]; savePrefs(); });
      ab.appendChild(b);
    });
    var tb = $("set-tint"); clear(tb);
    TINTS.forEach(function(t){ tb.appendChild(segBtn(t[1], (prefs.tint || "smoke") === t[0], function(){ prefs.tint = t[0]; savePrefs(); })); });
    placeThumb(tb);
    var blur = typeof prefs.blur === "number" ? prefs.blur : 22, sl = $("set-blur");
    sl.value = blur; if (sl.style && sl.style.setProperty) sl.style.setProperty("--p", (blur / 40 * 100) + "%");
    $("set-blur-n").textContent = blur + " px. Lower is clearer, higher is frostier.";
    $("set-motion").setAttribute("aria-checked", prefs.motion === "reduced" ? "true" : "false");
    var ul = $("set-pages"); clear(ul);
    var mid = navOrder();
    mid.forEach(function(p, n){
      var li = el("li");
      var tg = el("button", "toggle"); tg.type = "button"; tg.setAttribute("role", "switch"); tg.setAttribute("aria-checked", navOff(p.id) ? "false" : "true");
      tg.setAttribute("aria-label", "Show " + (p.long || p.label) + " in the left bar"); tg.appendChild(el("i"));
      tg.addEventListener("click", function(){
        prefs.nav = prefs.nav || {}; prefs.nav.off = prefs.nav.off || {};
        prefs.nav.off[p.id] = !prefs.nav.off[p.id]; savePrefs(); buildRail();
      });
      li.appendChild(tg); li.appendChild(el("span", "", p.long || p.label));
      [["up", -1], ["down", 1]].forEach(function(d){
        var b = el("button", "mv"); b.type = "button"; b.appendChild(ico(d[0]));
        b.setAttribute("aria-label", "Move " + (p.long || p.label) + " " + d[0]);
        b.disabled = n + d[1] < 0 || n + d[1] >= mid.length;
        b.addEventListener("click", function(){
          var ids = mid.map(function(x){ return x.id; }), t = ids[n]; ids[n] = ids[n + d[1]]; ids[n + d[1]] = t;
          prefs.nav = prefs.nav || {}; prefs.nav.order = ids; savePrefs(); buildRail();
        });
        li.appendChild(b);
      });
      ul.appendChild(li);
    });
    $("set-sig-c").value = (prefs.sig && prefs.sig.center) || ""; $("set-sig-i").value = (prefs.sig && prefs.sig.institute) || "";
    renderMailSet();
    $("set-sig-c-l").textContent = inboxName("center"); $("set-sig-i-l").textContent = inboxName("institute");
  }
  $("set-blur").addEventListener("input", function(){ prefs.blur = +$("set-blur").value || 0; store("desk.prefs", prefs); applyPrefs(); renderSettings(); });
  $("set-motion").addEventListener("click", function(){ prefs.motion = prefs.motion === "reduced" ? "" : "reduced"; savePrefs(); });
  [["set-sig-c", "center"], ["set-sig-i", "institute"]].forEach(function(p){
    $(p[0]).addEventListener("change", function(){ prefs.sig = prefs.sig || {}; prefs.sig[p[1]] = $(p[0]).value.slice(0, 1500); store("desk.prefs", prefs); });
  });
  function inboxName(key){ return typeof inboxLabel === "function" ? inboxLabel(key) : (key === "institute" ? "Institute" : "Center"); }

  /* one page at a time */
  var page = { cur: "" };
  function pageOf(node){
    while (node && node.getAttribute){ var p = node.getAttribute("data-page"); if (p) return p; node = node.parentNode; }
    return "";
  }
  function showPage(id, quiet){
    if (!PAGES.some(function(p){ return p.id === id; })) id = "overview";
    var changed = page.cur !== id; page.cur = id;
    PAGES.forEach(function(p){
      var n = $("pg-" + p.id); if (!n) return;
      n.hidden = p.id !== id;
      if (p.id === id && changed && n.classList){ n.classList.remove("enter"); void n.offsetWidth; n.classList.add("enter"); }
    });
    if (changed){ var sc = $("scroller"); if (sc) sc.scrollTop = 0; store("desk.page", id); }
    markRail();
    if (id === "settings") renderSettings();
    if (id === "mail") placeThumb($("acts"));
    if (id === "calendar") renderCal();
    if (id === "eos"){ renderEos(); if (Date.now() - (eos.readAt || 0) > 15000) loadRocks(true); }
    if (id === "overview"){ placeThumb($("todo-tabs")); placeThumb($("cm-from")); }
  }
  function goTo(id, flash){
    var t = $(id); if (!t) return;
    var pg = pageOf(t); if (pg) showPage(pg);
    if (t.hidden) return;
    if (String(t.tagName).toLowerCase() === "details") t.open = true;
    var p = t.closest ? t.closest("details") : null; if (p) p.open = true;
    if (t.scrollIntoView && !t.getAttribute("data-page")) t.scrollIntoView({ block: "start" });
    if (flash && t.classList){ t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); }
  }
  var railBtns = {};
  function buildRail(){
    var rail = $("rail"); clear(rail); railBtns = {};
    rail.appendChild(el("span", "rail-ind"));
    function add(p){
      var b = el("button", "rb"); b.type = "button"; b.title = p.long || p.label;
      b.appendChild(ico(p.icon)); b.appendChild(el("span", "", p.label));
      if (p.count){ var em = el("em"); em.id = p.count; b.appendChild(em); }
      b.addEventListener("click", function(){ showPage(p.id); });
      railBtns[p.id] = b; rail.appendChild(b);
    }
    add(PAGES[0]);
    navOrder().forEach(function(p){ if (!navOff(p.id)) add(p); });
    rail.appendChild(el("span", "rail-gap"));
    PAGES.filter(function(p){ return p.foot; }).forEach(add);
    markRail();
    if (typeof renderChrome === "function" && state.loaded !== undefined) renderChrome();
  }
  function markRail(){
    var ind = $("rail").querySelector ? $("rail").querySelector(".rail-ind") : null, on = railBtns[page.cur];
    Object.keys(railBtns).forEach(function(k){ if (railBtns[k].classList) railBtns[k].classList.toggle("on", k === page.cur); });
    if (!ind) return;
    if (on){ ind.style.opacity = "1"; ind.style.transform = "translateY(" + on.offsetTop + "px)"; }
    else ind.style.opacity = "0";
  }
  all("[data-go]").forEach(function(b){ b.addEventListener("click", function(){ goTo(b.getAttribute("data-go")); }); });

  /* what the desk is reading, when it last read it, and what is broken */
  function ago(t){
    if (!t) return "";
    var m = Math.round((Date.now() - +t) / 60000);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : clock(new Date(+t));
  }
  function renderHealth(){
    var box = $("health"); if (!box) return; clear(box);
    function chip(name, cls, text, why){
      var c = el("span", "hl " + cls); c.appendChild(el("i")); c.appendChild(el("b", "", name));
      if (text) c.appendChild(document.createTextNode(text));
      c.title = why || ""; box.appendChild(c);
    }
    if (!live.started) return;
    if (!live.mcp){ chip("Not live", "warn", "in this view", "This view cannot reach your mail or To Do. Open the desk in the Claude app to see it live."); }
    else {
      specs().map(function(s){ return s[0]; }).filter(function(k){ return k === "oIn" || k === "gIn"; }).forEach(function(k){
        var name = inboxName(k === "gIn" ? "institute" : "center"), err = live.err[k], at = live.at[k] ? +live.at[k] : 0;
        var stale = at && Date.now() - at > 7 * 60000;
        if (err) chip(name, "bad", "not reading", "The last read of this inbox failed (" + err + "). The desk keeps trying every two minutes.");
        else if (!at) chip(name, "", "reading", "");
        else chip(name, stale ? "warn" : "ok", ago(at), stale ? "This inbox has not been read for a while. Press the refresh button." : "Read " + ago(at) + ". Checked every two minutes while the desk is in view.");
      });
      var doc = live.todo, behind = doc ? doc.lists.filter(function(l){ return l.behind; }).map(function(l){ return l.name; }) : [];
      if (live.todoErr && !live.todoLive) chip("To Do", "bad", "not reading", "The To Do connector answered: " + live.todoErr + ". Showing the last saved copy.");
      else if (!live.todoLive) chip("To Do", "", "reading", "");
      else if (!live.todoEdit) chip("To Do", "warn", "read only", "The dashboard's Microsoft connection needs reconnecting. Lists can be read but not changed.");
      else if (behind.length) chip("To Do", "warn", behind.length + " list behind", "Microsoft did not answer for: " + behind.join(", ") + ". Showing the last good copy of those.");
      else chip("To Do", "ok", ago(live.todoReadAt), "All lists read " + ago(live.todoReadAt) + ". Checked every minute while the desk is in view.");
      if (cal2.err) chip("Calendars", "bad", "not reading", "Today's calendars: " + cal2.err + ". The clock tile is not counting meetings.");
      else if (cal2.part) chip("Calendars", "warn", cal2.part + " missing", "Your " + cal2.part + " calendar could not be read (" + (cal2.part === "Google" ? cal2.src.g.err : cal2.src.o.err) + "), so the clock tile may be missing meetings.");
      else if (cal2.at) chip("Calendars", "ok", ago(cal2.at), "Google and Outlook calendars read " + ago(cal2.at) + ". Checked every minute while the desk is in view, and each time you come back to it.");
      if (eos.err) chip("Rocks", "bad", "not reading", eos.err + ".");
      else if (eos.doc) chip("Rocks", "ok", ago(eos.at), "Rocks read " + ago(eos.at) + " from the EOS dashboard. Checked every minute while the desk is in view.");
    }
    var st = sweepTime();
    if (st){
      var hrs = (Date.now() - +st) / 3600000, wk = new Date().getDay(), late = hrs > (wk === 1 ? 76 : wk === 0 || wk === 6 ? 80 : 28);
      chip("Sweep", late ? "warn" : "ok", daysBetween(st, new Date()) === 0 ? clock(st) : shortDay(st),
        late ? "The morning sweep has not run when expected. Cards and drafts may be out of date." : "The sweep reads whole threads, decides what is waiting on you and writes reply drafts.");
    }
  }

  function renderChrome(){
    var now = new Date(), open = openItems().slice().sort(byUrgency);
    var drafts = open.filter(function(i){ return safeUrl(i.draftLink); });
    var hr = now.getHours();
    $("hello").textContent = (hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening") + ". " + now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    var bits = [];
    if (!state.loaded) bits.push("Loading your desk");
    else {
      bits.push(open.length ? open.length + " waiting on you" : "Nothing is waiting on you");
      if (drafts.length) bits.push(drafts.length + (drafts.length === 1 ? " draft" : " drafts") + " ready to send");
      if (live.fresh.length) bits.push(live.fresh.length + " new");
      var nsnd = sndOn() ? sndList("pending").length : 0;
      if (nsnd) bits.push(nsnd + (nsnd === 1 ? " new sender" : " new senders") + " to review");
      var chosenNow = todayList();
      if (chosenNow.length) bits.push(chosenNow.filter(function(t){ return t.done; }).length + " of " + chosenNow.length + " chosen for today done");
    }
    $("hello-sub").textContent = bits.join(". ") + ".";
    var cta = $("cta"), top = drafts[0] || open.filter(function(i){ return safeUrl(i.link) && !i.masked; })[0] || open.filter(function(i){ return safeUrl(i.link); })[0];
    if (top){
      cta.href = safeUrl(top.draftLink) || safeUrl(top.link); cta.target = "_blank"; cta.rel = "noopener";
      cta.removeAttribute("aria-disabled");
      $("cta-a").textContent = drafts[0] ? "Open next draft" : "Open the top email";
      $("cta-b").textContent = drafts[0] ? "Send it to " + firstName(top.who) : top.masked ? "Read it in your inbox" : "Start with " + firstName(top.who);
    } else {
      cta.removeAttribute("href"); cta.setAttribute("aria-disabled", "true");
      $("cta-a").textContent = $("cta-b").textContent = state.loaded ? "All clear" : "Loading";
    }
    if (folderFlow() && state.loaded){
      /* here the button follows the order she works in: approve what is drafted, then sort */
      var nd = draftList().filter(function(r){ return r.show === "all" && !(live.sent || {})[r.key] && +r.at > Date.now() - 21 * 86400000; }).length, ns = live.fresh.length;
      cta.removeAttribute("target"); cta.href = nd ? "#drafts" : ns ? "#fresh-wrap" : "#"; cta.removeAttribute("aria-disabled");
      if (!nd && !ns){ cta.removeAttribute("href"); cta.setAttribute("aria-disabled", "true"); }
      $("cta-a").textContent = $("cta-b").textContent = nd ? "Review " + nd + (nd === 1 ? " draft" : " drafts") : ns ? "Sort " + ns + (ns === 1 ? " email" : " emails") : "All clear";
      cta.onclick = function(ev){ ev.preventDefault(); if (nd || ns) goTo(nd ? "drafts" : "fresh-wrap"); };
    }
    var oldest = open.reduce(function(m, i){ return Math.max(m, waitDays(i)); }, 0);
    var chosen = todayList();
    setCount("n-today", chosen.length ? chosen.filter(function(t){ return t.done; }).length + "/" + chosen.length : "");
    setCount("n-wait", open.length, oldest >= 5);
    var dl = (state.desk && Array.isArray(state.desk.deadlines)) ? state.desk.deadlines : [];
    setCount("n-dates", dl.filter(function(d){ var day = parseDay(d.date); if (!day) return false; var n = daysBetween(now, day); return n >= 0 && n <= 7; }).length);
    renderHealth();
    placeThumb($("acts"));
  }

  /* quick actions: Command K or the search button */
  var pal = { rows: [], sel: 0 };
  function palRows(q){
    q = q.trim().toLowerCase();
    var rows = [], open = openItems().slice().sort(byUrgency), d = state.desk || {};
    function hit(s){ return !q || String(s).toLowerCase().indexOf(q) > -1; }
    function add(group, label, icon, run, url, hint){ if (hit(label + " " + (hint || ""))) rows.push({ group: group, label: label, icon: icon, run: run, url: url, hint: hint || "" }); }
    add("Quick actions", "Write an email", "mail", function(){ showPage("overview"); $("cm-to-in").focus(); });
    var dr = open.filter(function(i){ return safeUrl(i.draftLink); })[0];
    if (dr) add("Quick actions", "Open next draft", "plane", null, safeUrl(dr.draftLink), dr.who);
    if (!$("todo-f").hidden) add("Quick actions", "Add a to-do", "plus", function(){ showPage("overview"); $("todo-in").focus(); });
    add("Quick actions", "Open the calendar", "calendar", function(){ showPage("calendar"); });
    add("Quick actions", "Choose something for today", "target", function(){ showPage("focus"); $("today-in").focus(); });
    if (live.mcp) add("Quick actions", "Read everything again now", "refresh", function(){ refresh(false); });
    add("Quick actions", "Open Microsoft To Do", "external", null, "https://to-do.office.com/tasks/");
    add("Quick actions", "Open the EOS dashboard", "external", null, "https://eos.connectbeyondhealing.com");
    if (d.links && safeUrl(d.links.calendar)) add("Quick actions", "Open the content calendar", "external", null, safeUrl(d.links.calendar));
    PAGES.forEach(function(p){ add("Go to", p.long || p.label, p.icon, function(){ showPage(p.id); }); });
    if (q.length >= 2){
      open.forEach(function(i){
        var text = (i.who || "") + " " + (i.sensitive ? "" : (i.subject || "") + " " + (i.ask || ""));
        if (text.toLowerCase().indexOf(q) > -1 && rows.length < 40) rows.push({ group: "Waiting on you", label: i.who || "Unknown sender", icon: "mail", hint: i.sensitive ? "" : (i.subject || ""), run: function(){ state.act = "all"; state.person = ""; render(); goTo("item-" + i.id, true); } });
      });
      var doc = live.todo || state.todo;
      (doc && Array.isArray(doc.lists) ? doc.lists : []).forEach(function(l){
        (l.tasks || []).forEach(function(t){
          if (String(t.title).toLowerCase().indexOf(q) > -1 && rows.length < 40) rows.push({ group: "To-dos", label: t.title, icon: "check", hint: l.name, run: function(){ live.todoTab = l.id; showPage("overview"); renderTodo(); } });
        });
      });
      bookFind(q, 5).forEach(function(p){
        rows.push({ group: "People", label: "Write to " + (p.name || p.email), icon: "mail", hint: p.email, run: function(){ showPage("overview"); addPerson("to", p); $("cm-sub").focus(); } });
      });
    }
    return rows;
  }
  function drawPal(){
    var box = $("pk-list"); clear(box);
    pal.rows = palRows($("pk-in").value);
    if (pal.sel >= pal.rows.length) pal.sel = Math.max(0, pal.rows.length - 1);
    if (!pal.rows.length){ box.appendChild(el("div", "pk-none", "Nothing matches. Try a name, a subject or a page.")); return; }
    var group = "";
    pal.rows.forEach(function(r, n){
      if (r.group !== group){ group = r.group; box.appendChild(el("div", "pk-g", group)); }
      var b = el(r.url ? "a" : "button", "pk" + (n === pal.sel ? " sel" : ""));
      if (r.url){ b.href = r.url; b.target = "_blank"; b.rel = "noopener"; } else b.type = "button";
      b.appendChild(ico(r.icon)); b.appendChild(el("span", "", r.label));
      if (r.hint) b.appendChild(el("small", "", r.hint));
      b.addEventListener("click", function(){ closePal(); if (r.run) r.run(); });
      b.addEventListener("mousemove", function(){ if (pal.sel !== n){ pal.sel = n; markPal(); } });
      r.node = b; box.appendChild(b);
    });
  }
  function markPal(){
    pal.rows.forEach(function(r, n){ if (r.node) r.node.className = "pk" + (n === pal.sel ? " sel" : ""); });
    var cur = pal.rows[pal.sel]; if (cur && cur.node && cur.node.scrollIntoView) cur.node.scrollIntoView({ block: "nearest" });
  }
  function openPal(){
    var dlg = $("palette"); if (dlg.open) return;
    $("pk-in").value = ""; pal.sel = 0; drawPal();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    $("pk-in").focus();
  }
  function closePal(){ var dlg = $("palette"); if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  $("kopen").addEventListener("click", openPal);
  $("pk-in").addEventListener("input", function(){ pal.sel = 0; drawPal(); });
  $("pk-in").addEventListener("keydown", function(ev){
    if (ev.key === "ArrowDown"){ ev.preventDefault(); pal.sel = Math.min(pal.rows.length - 1, pal.sel + 1); markPal(); }
    else if (ev.key === "ArrowUp"){ ev.preventDefault(); pal.sel = Math.max(0, pal.sel - 1); markPal(); }
    else if (ev.key === "Enter"){ ev.preventDefault(); var r = pal.rows[pal.sel]; if (r && r.node) r.node.click(); }
  });
  $("palette").addEventListener("click", function(ev){ if (ev.target === $("palette")) closePal(); });
  document.addEventListener("keydown", function(ev){
    if ((ev.metaKey || ev.ctrlKey) && String(ev.key).toLowerCase() === "k"){ ev.preventDefault(); if ($("palette").open) closePal(); else openPal(); }
  });
  try { if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "")) $("kkey").textContent = "Ctrl K"; } catch (e){}

  /* ---------- people the desk knows: everyone who has written to you or whom you have written to ---------- */
  var book = { map: {}, dirty: false, saved: 0 };
  var EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  function cleanEmail(s){ var m = EMAIL.exec(String(s || "")); return m ? m[0].toLowerCase() : ""; }
  function bookAdd(name, email, weight, open){
    email = cleanEmail(email);
    if (!email || isMine(email) || NOISE.test(email) || !bookable(email, open)) return;
    name = String(name || "").replace(/<[^>]*>/g, "").replace(/["']/g, "").trim();
    if (cleanEmail(name) === email || name.indexOf("@") > -1) name = "";
    var p = book.map[email];
    if (!p){ p = book.map[email] = { name: name.slice(0, 80), email: email, n: 0 }; book.dirty = true; }
    if (name && !p.name){ p.name = name.slice(0, 80); book.dirty = true; }
    if (open && !p.open){ p.open = true; book.dirty = true; }
    if (weight){ p.n += weight; }
  }
  function isMine(email){ return ME.test(email); }
  /* one Outlook message: its sender and everyone it was addressed to */
  function bookMsg(m, weight){
    bookAdd(m.senderName, m.sender, 0);
    (Array.isArray(m.namedRecipients) ? m.namedRecipients : []).forEach(function(x){ if (x && typeof x === "object") bookAdd(x.name, x.address, weight || 0); });
    (Array.isArray(m.recipients) ? m.recipients : []).forEach(function(x){ if (typeof x === "string") bookAdd("", x, weight || 0); });
  }
  /* Gmail's search previews can alter addresses, so nothing from them goes in the book */
  function bookHarvest(){
    if (!pv.loaded) return;
    var before = Object.keys(book.map).length;
    harvest(live.raw.oIn, isOMsg).forEach(function(m){ bookMsg(m, 0); });
    harvest(live.raw.oSent, isOMsg).forEach(function(m){ bookMsg(m, 1); });
    state.people.forEach(function(p){ bookAdd(p.name, p.email, 0); if (book.map[cleanEmail(p.email)]) book.map[cleanEmail(p.email)].team = true; });
    if (Object.keys(book.map).length !== before) book.dirty = true;
    bookSave(); bookBackfill(); gmailFill();
  }
  function bookSave(){
    if (!book.dirty || !state.db || Date.now() - book.saved < 30000) return;
    book.dirty = false; book.saved = Date.now();
    var list = Object.keys(book.map).map(function(k){ return book.map[k]; })
      .sort(function(a, b){ return (b.n || 0) - (a.n || 0); }).slice(0, 400)
      .map(function(p){ var o = { name: p.name || "", email: p.email, n: p.n || 0 }; if (p.open) o.open = true; return o; });
    state.db.doc("desk/book2").set({ list: list, updatedAt: new Date().toISOString() }).catch(function(){});
  }
  function bookFind(q, max){
    q = String(q || "").trim().toLowerCase(); if (!q) return [];
    var out = [];
    Object.keys(book.map).forEach(function(k){
      var p = book.map[k], name = (p.name || "").toLowerCase(), score = -1;
      if (name.indexOf(q) === 0 || p.email.indexOf(q) === 0) score = 3;
      else if (name.split(/\s+/).some(function(w){ return w.indexOf(q) === 0; })) score = 2;
      else if (name.indexOf(q) > -1 || p.email.indexOf(q) > -1) score = 1;
      if (score > 0) out.push({ p: p, s: score * 100 + (p.team ? 50 : 0) + Math.min(40, p.n || 0) });
    });
    return out.sort(function(a, b){ return b.s - a.s; }).slice(0, max || 7).map(function(x){ return x.p; });
  }

  /* ---------- new email: written here, sent from the mailbox you pick ---------- */
  var cm = store("desk.compose") || {};
  cm.to = Array.isArray(cm.to) ? cm.to : []; cm.cc = Array.isArray(cm.cc) ? cm.cc : [];
  cm.from = cm.from === "institute" && GADDR ? "institute" : "center";
  var sug = { rows: [], sel: 0, field: "to", timer: 0, q: "" };
  function cmSave(){
    cm.subject = $("cm-sub").value; cm.body = $("cm-body").value;
    store("desk.compose", { from: cm.from, to: cm.to, cc: cm.cc, subject: cm.subject, body: cm.body });
    cmStatus(); renderGhl();
  }
  function cmStatus(text){
    var words = String($("cm-body").value || "").trim();
    $("cm-status").textContent = text || (cm.sending ? "Sending" : (cm.to.length || words ? "Kept on this device until you send or discard it." : ""));
    $("cm-send").disabled = !!cm.sending || !live.mcp;
    $("cm-draft").disabled = !!cm.sending || !live.mcp;
    if (!live.mcp && live.started) $("cm-status").textContent = "Sending needs the desk to be live. Open it in the Claude app.";
  }
  function renderFrom(){
    var box = $("cm-from"); clear(box);
    var opts = [["center", inboxName("center")]]; if (GADDR) opts.push(["institute", inboxName("institute")]);
    opts.forEach(function(o){ box.appendChild(segBtn(o[1].replace(/\s*inbox$/i, ""), cm.from === o[0], function(){ cm.from = o[0]; renderFrom(); cmSave(); })); });
    box.title = "Sends from " + (cm.from === "institute" ? GADDR : "your Outlook mailbox");
    placeThumb(box);
  }
  function renderPeople(field){
    var box = $("cm-" + field), input = $("cm-" + field + "-in");
    all("#cm-" + field + " .cm-chip").forEach(function(n){ n.parentNode.removeChild(n); });
    cm[field].forEach(function(p, n){
      var c = el("span", "cm-chip"); c.title = p.email;
      c.appendChild(el("span", "", p.name || p.email));
      var x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove " + (p.name || p.email));
      x.addEventListener("click", function(){ cm[field].splice(n, 1); renderPeople(field); cmSave(); });
      c.appendChild(x); box.insertBefore(c, input);
    });
    input.placeholder = field === "to" && !cm.to.length ? "Start typing a name" : "";
  }
  function addPerson(field, p){
    var email = cleanEmail(p.email); if (!email) return false;
    if (!cm[field].some(function(x){ return x.email === email; })) cm[field].push({ name: p.name || "", email: email });
    $("cm-" + field + "-in").value = ""; hideSug(); renderPeople(field); cmSave();
    return true;
  }
  function hideSug(){ $("cm-sug").hidden = true; sug.rows = []; sug.q = ""; clearTimeout(sug.timer); }
  function drawSug(){
    var box = $("cm-sug"); clear(box);
    box.hidden = !sug.rows.length;
    sug.rows.forEach(function(p, n){
      var b = el("button", "cm-opt" + (n === sug.sel ? " sel" : "")); b.type = "button"; b.setAttribute("role", "option");
      b.appendChild(el("span", "", p.name || p.email)); if (p.name) b.appendChild(el("small", "", p.email));
      b.addEventListener("mousedown", function(ev){ ev.preventDefault(); addPerson(sug.field, p); $("cm-" + sug.field + "-in").focus(); });
      box.appendChild(b);
    });
  }
  function lookUp(field){
    var q = $("cm-" + field + "-in").value.trim(); sug.field = field; sug.q = q;
    if (!q){ hideSug(); return; }
    var taken = {}; cm.to.concat(cm.cc).forEach(function(p){ taken[p.email] = 1; });
    sug.rows = bookFind(q, 7).filter(function(p){ return !taken[p.email]; }); sug.sel = 0; drawSug();
    clearTimeout(sug.timer);
    /* the Microsoft directory and contacts, for people who have not written lately */
    if (q.length >= 2 && live.mcp && !live.noPeople) sug.timer = setTimeout(function(){
      live.mcp.callTool(MS365, "search_people", { query: q, limit: 8 }).then(function(r){
        if (sug.q !== q || $("cm-" + field + "-in").value.trim() !== q) return;
        var found = harvest(r && r.payload, function(o){ return typeof o.displayName === "string" && (typeof o.mail === "string" || typeof o.userPrincipalName === "string"); });
        found.forEach(function(o){
          var email = cleanEmail(o.mail || o.userPrincipalName); if (!email || taken[email] || isMine(email)) return;
          bookAdd(o.displayName, email, 0);
          if (!sug.rows.some(function(p){ return p.email === email; }) && sug.rows.length < 8) sug.rows.push(book.map[email] || { name: o.displayName, email: email });
        });
        drawSug();
      }, function(e){ if (/forbid|scope|denied/i.test(String((e && (e.code || e.message)) || ""))) live.noPeople = true; });
    }, 280);
  }
  ["to", "cc"].forEach(function(field){
    var input = $("cm-" + field + "-in");
    input.addEventListener("input", function(){ lookUp(field); });
    input.addEventListener("blur", function(){ setTimeout(function(){ commitTyped(field); hideSug(); }, 120); });
    input.addEventListener("keydown", function(ev){
      if (ev.key === "ArrowDown" && sug.rows.length){ ev.preventDefault(); sug.sel = (sug.sel + 1) % sug.rows.length; drawSug(); }
      else if (ev.key === "ArrowUp" && sug.rows.length){ ev.preventDefault(); sug.sel = (sug.sel - 1 + sug.rows.length) % sug.rows.length; drawSug(); }
      else if (ev.key === "Enter" || ev.key === "Tab" || ev.key === "," || ev.key === ";"){
        if (sug.rows.length && ev.key !== "," && ev.key !== ";"){ ev.preventDefault(); addPerson(field, sug.rows[sug.sel]); }
        else if (input.value.trim()){ if (commitTyped(field) || ev.key !== "Tab") ev.preventDefault(); }
        else if (ev.key !== "Tab") ev.preventDefault();
      }
      else if (ev.key === "Backspace" && !input.value && cm[field].length){ cm[field].pop(); renderPeople(field); cmSave(); }
      else if (ev.key === "Escape") hideSug();
    });
    $("cm-" + field).addEventListener("click", function(ev){ if (ev.target === $("cm-" + field)) input.focus(); });
  });
  function commitTyped(field){
    var input = $("cm-" + field + "-in"), v = input.value.trim(); if (!v) return false;
    var email = cleanEmail(v);
    if (email && email.length === v.replace(/[<>,;\s]/g, "").length){ return addPerson(field, book.map[email] || { name: "", email: email }); }
    var one = bookFind(v, 2);
    if (one.length === 1) return addPerson(field, one[0]);
    return false;
  }
  $("cm-cc-b").addEventListener("click", function(){ $("cm-cc-row").hidden = false; $("cm-cc-b").hidden = true; $("cm-cc-in").focus(); });
  $("cm-sub").addEventListener("input", cmSave); $("cm-body").addEventListener("input", cmSave);
  $("cm-clear").addEventListener("click", function(){
    var keep = { from: cm.from, to: cm.to.slice(), cc: cm.cc.slice(), subject: $("cm-sub").value, body: $("cm-body").value };
    if (!keep.to.length && !keep.cc.length && !keep.subject && !keep.body) return;
    cmReset();
    toast({ text: "Draft discarded.", action: { label: "Undo", run: function(){ cm.from = keep.from; cm.to = keep.to; cm.cc = keep.cc; cmFill(keep.subject, keep.body); } } });
  });
  function cmFill(subject, body){
    $("cm-sub").value = subject || ""; $("cm-body").value = body || "";
    $("cm-cc-row").hidden = !cm.cc.length; $("cm-cc-b").hidden = !!cm.cc.length;
    renderFrom(); renderPeople("to"); renderPeople("cc"); cmSave();
  }
  function cmReset(){ cm.to = []; cm.cc = []; cm.ghl = null; cmFill("", ""); }
  function cmMessage(kind){
    commitTyped("to"); commitTyped("cc");
    var subject = $("cm-sub").value.trim(), body = $("cm-body").value.replace(/\s+$/, "");
    if ($("cm-to-in").value.trim() || $("cm-cc-in").value.trim()) return { err: "One of the names is not an email address yet. Pick a suggestion or type the full address." };
    if (kind === "send" && !cm.to.length) return { err: "Add at least one person to send to." };
    if (kind === "send" && !subject) return { err: "Add a subject before sending." };
    if (kind === "send" && !body) return { err: "The message is empty." };
    var sig = (prefs.sig && prefs.sig[cm.from]) || "";
    if (sig) body = body + "\n\n" + sig;
    return { bcc: ghlState().on ? [cleanEmail(CONFIG.ghlBcc)] : [], from: cm.from, to: cm.to.map(function(p){ return p.email; }), cc: cm.cc.map(function(p){ return p.email; }), subject: subject, body: body, names: cm.to.map(function(p){ return p.name || p.email; }) };
  }
  function cmCall(m, kind){
    var args, tool, server;
    if (m.from === "institute"){
      server = GMAIL; tool = kind === "send" ? "send_message" : "create_draft";
      args = { to: m.to, subject: m.subject, body: m.body };
      if (m.cc.length) args.cc = m.cc;
    } else {
      server = MS365; tool = kind === "send" ? "outlook_send_mail" : "outlook_create_draft";
      args = { subject: m.subject || (kind === "send" ? "" : "(no subject)"), body: m.body || " ", bodyType: "text" };
      if (m.to.length) args.to = m.to;
      if (m.cc.length) args.cc = m.cc;
    }
    if (m.bcc.length) args.bcc = m.bcc;
    return live.mcp.callTool(server, tool, args).then(function(r){ return r && r.payload; });
  }
  function cmWhy(e){
    var code = String((e && (e.code || (e.error && e.error.code) || e.message)) || "error");
    var all = code + " " + String((e && (e.message || (e.error && e.error.message))) || "");
    if (/Mail\.Send|missing scope|forbidden/i.test(all)) return "Microsoft has not given Claude permission to send from this mailbox. An administrator has to approve it";
    if (/declar|not_allowed|denied|consent|unknown_tool|tool_not/i.test(code)) return "this desk is not allowed to do that yet (" + code.slice(0, 60) + ")";
    return code.slice(0, 90);
  }
  $("cm-send").addEventListener("click", function(){
    if (cm.sending || !live.mcp) return;
    var m = cmMessage("send");
    if (m.err){ toast({ text: m.err, tone: "warn" }); return; }
    var who = m.names.slice(0, 2).join(" and ") + (m.names.length > 2 ? " and " + (m.names.length - 2) + " more" : "");
    cm.sending = true; cmStatus("Sending in a moment");
    /* a few seconds to change your mind: nothing leaves until the toast runs out */
    toast({ text: "Sending to " + who + (m.bcc.length ? ", logged to GHL," : "") + " from " + inboxName(m.from).replace(/\s*inbox$/i, "") + ".", ms: 6000,
      action: { label: "Undo", run: function(){ cm.sending = false; cmStatus("Not sent. Your message is still here."); } },
      onDismiss: function(){ cm.sending = false; cmStatus("Not sent. Your message is still here."); },
      onDone: function(){
        cmStatus("Sending");
        cmCall(m, "send").then(function(){
          cm.sending = false;
          cm.to.concat(cm.cc).forEach(function(p){ bookAdd(p.name, p.email, 3); }); book.dirty = true; bookSave();
          cmReset();
          toast({ text: "Sent to " + who + ".", ms: 5000 });
        }, function(e){
          cm.sending = false; cmStatus("Not sent. Your message is still here.");
          toast({ text: "That did not send: " + cmWhy(e) + ". Your message is still here. Save as draft puts it in your mailbox.", tone: "bad", ms: 12000 });
        });
      } });
  });
  $("cm-draft").addEventListener("click", function(){
    if (cm.sending || !live.mcp) return;
    var m = cmMessage("draft");
    if (m.err){ toast({ text: m.err, tone: "warn" }); return; }
    if (!m.to.length && !m.subject && !m.body){ toast({ text: "There is nothing to save yet.", tone: "warn" }); return; }
    cm.sending = true; cmStatus("Saving the draft");
    cmCall(m, "draft").then(function(p){
      cm.sending = false;
      var got = harvest(p, function(o){ return typeof o.webLink === "string" || typeof o.viewUrl === "string"; })[0] || {};
      var url = safeUrl(got.webLink) || safeUrl(got.viewUrl);
      cmReset();
      toast({ text: "Draft saved in your " + inboxName(m.from).replace(/\s*inbox$/i, "") + " mailbox.", ms: 9000, link: url ? { label: "Open draft", url: url } : null });
    }, function(e){
      cm.sending = false; cmStatus();
      toast({ text: "The draft did not save: " + cmWhy(e) + ". Your message is still here.", tone: "bad", ms: 12000 });
    });
  });

  /* ---------- choose for today, from anywhere ---------- */
  function chosenToday(itemId){ return !!itemId && todayList().some(function(t){ return t.itemId === itemId; }); }
  function removeToday(itemId){ saveFocus(todayList().filter(function(t){ return t.itemId !== itemId; }), protectList().slice()); }
  function focusBtn(entry){
    var on = chosenToday(entry.itemId), b = el("button", "fbtn" + (on ? " on" : "")); b.type = "button";
    b.appendChild(ico("target"));
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", (on ? "Chosen for today. Remove: " : "Choose for today: ") + entry.text);
    b.setAttribute("data-tip", on ? "Chosen for today. Click to remove" : "Choose for today");
    b.disabled = !state.db;
    b.addEventListener("click", function(ev){
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (chosenToday(entry.itemId)){ removeToday(entry.itemId); return; }
      if (todayList().length >= 3){ toast({ text: "Three is the limit for today. Finish or remove one first.", tone: "warn", action: { label: "Open Focus", run: function(){ showPage("focus"); } } }); return; }
      addToday(entry);
      toast({ text: "Chosen for today: " + entry.text, ms: 3200, action: { label: "Undo", run: function(){ removeToday(entry.itemId); } } });
    });
    return b;
  }

  /* ---------- focus: three slots, what is worth considering, protected work ---------- */
  renderFocus = function(){
    var tl = $("today-l"), pl = $("protect-l"); clear(tl); clear(pl);
    var today = todayList(), protect = protectList(), doneN = today.filter(function(e){ return e.done; }).length;
    $("fx-head").textContent = !today.length ? "Nothing chosen yet" : doneN === today.length ? "All " + today.length + " done" : doneN + " of " + today.length + " done";
    $("fx-sub").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + ". " + (3 - today.length ? (3 - today.length) + (3 - today.length === 1 ? " slot" : " slots") + " open." : "All three slots are taken.");
    var rv = $("fx-ring").querySelector ? $("fx-ring").querySelector(".ring-v") : null;
    if (rv && rv.style) rv.style.strokeDashoffset = String(94.25 * (1 - (today.length ? doneN / today.length : 0)));
    $("fx-ring-n").textContent = today.length ? doneN + "/" + today.length : "";
    for (var n = 0; n < 3; n++){
      (function(e, n){
        var li = el("li", "slot" + (e ? (e.done ? " done" : "") : " open"));
        li.appendChild(el("span", "slot-n", String(n + 1)));
        if (!e){ li.appendChild(el("span", "slot-t", state.loaded ? "Open" : "Loading")); tl.appendChild(li); return; }
        var t = el("span", "slot-t"), u = safeUrl(e.link);
        if (u){ var a = el("a", "", e.text); a.href = u; a.target = "_blank"; a.rel = "noopener"; t.appendChild(a); } else t.appendChild(document.createTextNode(e.text || ""));
        li.appendChild(t);
        var cb = el("input"); cb.type = "checkbox"; cb.checked = !!e.done; cb.setAttribute("aria-label", "Done: " + e.text);
        cb.addEventListener("change", function(){
          saveFocus(todayList().map(function(x){ return x.id === e.id ? { id: x.id, text: x.text, itemId: x.itemId || "", link: x.link || "", done: !x.done } : x; }), protectList().slice());
        });
        li.appendChild(cb);
        var x = el("button", "x", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove: " + e.text);
        x.addEventListener("click", function(){ saveFocus(todayList().filter(function(y){ return y.id !== e.id; }), protectList().slice()); });
        li.appendChild(x);
        tl.appendChild(li);
      })(today[n], n);
    }
    var notes = (state.desk && state.desk.protectNotes) || {};
    if (!protect.length) pl.appendChild(el("li", "prot-none", state.loaded ? "Nothing here yet. Add the work you want the desk to leave alone." : "Loading"));
    protect.forEach(function(e){
      var li = el("li"), body = el("div");
      var u = safeUrl(e.link), title = el("b");
      if (u){ var a = el("a", "", e.text); a.href = u; a.target = "_blank"; a.rel = "noopener"; title.appendChild(a); } else title.textContent = e.text || "";
      body.appendChild(title);
      var sub = live.notes[e.id] || (typeof notes[e.id] === "string" && notes[e.id]) || e.note || "";
      if (sub) body.appendChild(el("small", "", sub));
      li.appendChild(body);
      li.appendChild(focusBtn({ text: e.text, itemId: "protect:" + e.id, link: u }));
      var x = el("button", "x", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove: " + e.text);
      x.addEventListener("click", function(){ saveFocus(todayList().slice(), protectList().filter(function(y){ return y.id !== e.id; })); });
      li.appendChild(x);
      pl.appendChild(li);
    });
    var sg = $("fx-sug"); clear(sg);
    var now = new Date(), cands = [];
    var doc = live.todo || state.todo, mine = doc && Array.isArray(doc.lists) ? doc.lists.filter(function(l){ return l.own; })[0] || doc.lists[0] : null;
    /* someone waiting on him comes first, then work already in play that has a next step */
    (mine ? mine.tasks || [] : []).filter(function(t){ return !t.done && typeof waitedOn === "function" && waitedOn(t); }).slice(0, 3).forEach(function(t){
      cands.push({ kind: "Waited on", text: stripOwner(t.title), sub: t.tr && t.tr.forTask ? "A hand-off someone is waiting on" : "Someone is waiting on you for this", hot: true, itemId: "todo:" + t.id, link: "" });
    });
    (typeof inPlay === "function" ? inPlay() : []).filter(function(t){ return nextStep(t); }).slice(0, 2).forEach(function(t){
      cands.push({ kind: "In play", text: nextStep(t), sub: "Next step on " + stripOwner(t.title), itemId: "step:" + t.id + ":" + t.tr.steps.filter(function(x){ return !x.done && !x.wait; })[0].id, link: "" });
    });
    (mine ? mine.tasks || [] : []).filter(function(t){ return !(typeof waitedOn === "function" && waitedOn(t)); }).filter(function(t){ var d = parseDay(t.due); return !t.done && d && daysBetween(d, now) >= 0; }).slice(0, 4).forEach(function(t){
      var d = parseDay(t.due), late = daysBetween(d, now);
      cands.push({ kind: "To-do", text: t.title, sub: late ? late + (late === 1 ? " day overdue" : " days overdue") : "Due today", hot: late > 0, itemId: "todo:" + (t.id || t.title), link: "" });
    });
    openItems().slice().sort(byUrgency).filter(function(i){ return !i.masked && (i.priority || 3) <= 2; }).slice(0, 4).forEach(function(i){
      cands.push({ kind: "Email", text: (i.who || "") + ": " + (i.sensitive ? (i.subject || "") : (i.subject || i.ask || "")), sub: "Waiting " + waitDays(i) + (waitDays(i) === 1 ? " day" : " days"), hot: waitDays(i) >= 5, itemId: i.id, link: safeUrl(i.draftLink) || safeUrl(i.link) });
    });
    calEntries({ dates: true, content: true }).filter(function(e){ return daysBetween(now, parseDay(e.date)) === 0; }).slice(0, 2).forEach(function(e){
      cands.push({ kind: "Today", text: e.title, sub: e.sub || "On the calendar today", itemId: "cal:" + e.date + ":" + e.title, link: "" });
    });
    var seenC = {};
    cands = cands.filter(function(c){ if (seenC[c.itemId]) return false; seenC[c.itemId] = true; return !chosenToday(c.itemId); }).slice(0, 7);
    if (!cands.length) sg.appendChild(el("li", "prot-none", state.loaded ? "Nothing pressing that is not already chosen." : "Loading"));
    cands.forEach(function(c){
      var li = el("li"), body = el("div");
      body.appendChild(el("b", "", c.text));
      var s = el("small", c.hot ? "hot" : ""); s.appendChild(el("i", "", c.kind)); s.appendChild(document.createTextNode(c.sub)); body.appendChild(s);
      li.appendChild(body); li.appendChild(focusBtn({ text: c.text, itemId: c.itemId, link: c.link }));
      sg.appendChild(li);
    });
    var full = today.length >= 3, off = !state.db;
    $("today-in").disabled = full || off; $("today-f").querySelector("button").disabled = full || off;
    $("today-in").placeholder = full ? "Three is the limit. Finish or remove one." : "Type something of your own";
    $("protect-in").disabled = off; $("protect-f").querySelector("button").disabled = off;
  };

  /* ---------- calendar: dated commitments, content and to-do due dates on one month ---------- */
  var cal = { y: new Date().getFullYear(), m: new Date().getMonth(), sel: "", show: (store("desk.cal") || {}).show || { dates: true, content: true, todos: false } };
  var CAL_KINDS = [["dates", "Dates"], ["content", "Content"], ["todos", "To-dos"]];
  function ymd(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function calEntries(show){
    var d = state.desk || {}, out = [];
    if (show.dates) (Array.isArray(d.deadlines) ? d.deadlines : []).forEach(function(x){ if (parseDay(x.date)) out.push({ kind: "dates", date: String(x.date).slice(0, 10), title: x.label || "", sub: x.who || "" }); });
    if (show.content) (Array.isArray(d.calendar) ? d.calendar : []).forEach(function(x){
      if (parseDay(x.date)) out.push({ kind: "content", date: String(x.date).slice(0, 10), title: x.title || "", sub: [x.time, x.owner, x.status].filter(Boolean).join(", "), note: x.note || "", flag: !!x.flag, time: x.time || "" });
    });
    if (show.todos){
      var doc = live.todo || state.todo, mine = doc && Array.isArray(doc.lists) ? doc.lists.filter(function(l){ return l.own; })[0] || doc.lists[0] : null;
      (mine ? mine.tasks || [] : []).forEach(function(t){ if (!t.done && parseDay(t.due)) out.push({ kind: "todos", date: t.due, title: t.title, sub: "To-do", id: t.id }); });
    }
    return out.sort(function(a, b){ return String(a.date + (a.time || "")).localeCompare(String(b.date + (b.time || ""))); });
  }
  function renderCal(){
    if (!$("cal-grid")) return;
    var now = new Date(), todayK = ymd(now); if (!cal.sel) cal.sel = todayK;
    var first = new Date(cal.y, cal.m, 1), start = new Date(cal.y, cal.m, 1 - first.getDay());
    var entries = calEntries(cal.show), by = {};
    entries.forEach(function(e){ (by[e.date] = by[e.date] || []).push(e); });
    $("cal-title").textContent = first.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    var inMonth = entries.filter(function(e){ var d = parseDay(e.date); return d.getMonth() === cal.m && d.getFullYear() === cal.y; }).length;
    $("cal-sub").textContent = inMonth ? inMonth + (inMonth === 1 ? " thing" : " things") + " this month. Click a day to see it." : "Nothing on this month for what is switched on.";
    var fb = $("cal-filt"); clear(fb);
    CAL_KINDS.forEach(function(k){
      var b = el("button", "fchip k-" + k[0]); b.type = "button"; b.setAttribute("aria-pressed", cal.show[k[0]] ? "true" : "false");
      b.appendChild(el("i")); b.appendChild(document.createTextNode(k[1]));
      b.addEventListener("click", function(){ cal.show[k[0]] = !cal.show[k[0]]; store("desk.cal", { show: cal.show }); renderCal(); });
      fb.appendChild(b);
    });
    var dow = $("cal-dow"); clear(dow);
    for (var w = 0; w < 7; w++) dow.appendChild(el("span", "", new Date(2026, 1, 1 + w).toLocaleDateString(undefined, { weekday: "short" })));
    var grid = $("cal-grid"); clear(grid);
    var weeks = Math.ceil((first.getDay() + new Date(cal.y, cal.m + 1, 0).getDate()) / 7);
    for (var i = 0; i < weeks * 7; i++){
      (function(day){
        var k = ymd(day), list = by[k] || [], out = day.getMonth() !== cal.m;
        var c = el("button", "cday" + (out ? " out" : "") + (k === todayK ? " today" : "") + (k === cal.sel ? " sel" : "")); c.type = "button";
        c.setAttribute("aria-label", day.toDateString() + ", " + list.length + (list.length === 1 ? " item" : " items"));
        c.appendChild(el("b", "", day.getDate()));
        list.slice(0, 2).forEach(function(e){ c.appendChild(el("span", "cev k-" + e.kind + (e.flag ? " flag" : ""), e.title)); });
        if (list.length > 2) c.appendChild(el("small", "", "+" + (list.length - 2) + " more"));
        c.addEventListener("click", function(){ cal.sel = k; if (out){ cal.y = day.getFullYear(); cal.m = day.getMonth(); } renderCal(); });
        grid.appendChild(c);
      })(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    }
    var sd = parseDay(cal.sel) || now, diff = daysBetween(now, sd), dl = by[cal.sel] || [];
    $("cal-day").textContent = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : sd.toLocaleDateString(undefined, { weekday: "long" });
    $("cal-day-sub").textContent = sd.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
    var ag = $("cal-agenda"); clear(ag);
    var showList = dl, heading = "";
    if (!dl.length){
      showList = entries.filter(function(e){ return daysBetween(sd, parseDay(e.date)) > 0; }).slice(0, 6);
      heading = showList.length ? "Nothing on this day. Coming up next:" : "Nothing on this day, and nothing after it.";
    }
    if (heading) ag.appendChild(el("li", "ag-none", heading));
    showList.forEach(function(e){
      var li = el("li", "k-" + e.kind), body = el("div");
      body.appendChild(el("b", e.flag ? "flag" : "", e.title));
      var bits = [];
      if (!dl.length) bits.push(shortDay(parseDay(e.date)));
      if (e.sub) bits.push(e.sub); if (e.note) bits.push(e.note);
      body.appendChild(el("small", "", bits.join(". ")));
      li.appendChild(body);
      li.appendChild(focusBtn({ text: e.title, itemId: e.kind === "todos" ? "todo:" + (e.id || e.title) : "cal:" + e.date + ":" + e.title, link: "" }));
      ag.appendChild(li);
    });
  }
  $("cal-prev").appendChild(ico("left")); $("cal-next").appendChild(ico("right"));
  $("cal-prev").addEventListener("click", function(){ cal.m--; if (cal.m < 0){ cal.m = 11; cal.y--; } renderCal(); });
  $("cal-next").addEventListener("click", function(){ cal.m++; if (cal.m > 11){ cal.m = 0; cal.y++; } renderCal(); });
  $("cal-today").addEventListener("click", function(){ var n = new Date(); cal.y = n.getFullYear(); cal.m = n.getMonth(); cal.sel = ymd(n); renderCal(); });

  /* a deeper read of who you write to, once a day, so the To line knows more than this week's mail */
  function bookBackfill(){
    if (!live.mcp || store("desk.bookfill") === dayKey()) return;
    store("desk.bookfill", dayKey());
    var jobs = [];
    [0, 25, 50, 75, 100, 125, 150, 175].forEach(function(off){ jobs.push({ order: "newest", folderName: "Sent Items", limit: 25, offset: off }); });
    [25, 50, 75].forEach(function(off){ jobs.push({ order: "newest", limit: 25, offset: off }); });
    (function next(){
      var j = jobs.shift(); if (!j){ book.dirty = true; book.saved = 0; bookSave(); return; }
      live.mcp.callTool(MS365, "outlook_email_search", j).then(function(r){
        harvest(r && r.payload, isOMsg).forEach(function(m){ bookMsg(m, j.folderName ? 1 : 0); });
      }, function(){}).then(function(){ setTimeout(next, 700); });
    })();
  }

  /* Institute contacts: Gmail's search previews can alter addresses, so the search only finds threads.
     Every address comes from opening the thread itself. A batch a day, remembered, so it deepens over time. */
  function gmailFill(){
    if (!live.mcp || !GADDR || store("desk.gfill") === dayKey()) return;
    store("desk.gfill", dayKey());
    var seen = store("desk.gseen") || [], seenMap = {}, ids = [], idMap = {};
    seen.forEach(function(x){ seenMap[x] = 1; });
    var searches = [{ query: "in:sent", pageSize: 50, view: "THREAD_VIEW_IDS_ONLY" }, { query: "in:inbox -category:promotions -category:social", pageSize: 50, view: "THREAD_VIEW_IDS_ONLY" }];
    function page(q, token, depth){
      var input = { query: q.query, pageSize: q.pageSize, view: q.view }; if (token) input.pageToken = token;
      return live.mcp.callTool(GMAIL, "search_threads", input).then(function(r){
        var next = "";
        harvest(r && r.payload, function(o){ if (typeof o.nextPageToken === "string") next = o.nextPageToken; return typeof o.id === "string" && !o.threadId; })
          .forEach(function(t){ if (!seenMap[t.id] && !idMap[t.id]){ idMap[t.id] = 1; ids.push(t.id); } });
        if (next && depth < 3 && ids.length < 90) return page(q, next, depth + 1);
      }, function(){});
    }
    function isGMsg(o){ return typeof o.sender === "string" && (Array.isArray(o.toRecipients) || Array.isArray(o.labelIds)); }
    function readThread(){
      var id = ids.shift();
      if (!id){ store("desk.gseen", seen.slice(-800)); book.dirty = true; book.saved = 0; bookSave(); return; }
      live.mcp.callTool(GMAIL, "get_thread", { threadId: id, messageFormat: "METADATA_ONLY" }).then(function(r){
        harvest(r && r.payload, isGMsg).forEach(function(m){
          var names = {};
          (Array.isArray(m.addressDisplayNames) ? m.addressDisplayNames : []).forEach(function(n){ if (n && n.emailAddress) names[cleanEmail(n.emailAddress)] = n.displayName || ""; });
          var sent = Array.isArray(m.labelIds) && m.labelIds.indexOf("SENT") > -1;
          bookAdd(names[cleanEmail(m.sender)], m.sender, 0, true);
          [m.toRecipients, m.ccRecipients].forEach(function(list){
            (Array.isArray(list) ? list : []).forEach(function(x){ if (typeof x === "string") bookAdd(names[cleanEmail(x)], x, sent ? 1 : 0, true); });
          });
        });
        seen.push(id);
      }, function(){}).then(function(){ setTimeout(readThread, 450); });
    }
    page(searches[0], "", 0).then(function(){ return page(searches[1], "", 0); }).then(function(){ ids = ids.slice(0, 90); readThread(); });
  }

  /* ---------- EOS: rocks and pebbles through the dashboard connector, and the Interest List ---------- */
  ICON.trash = "<path d=\"M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9L17.5 7\"/>";
  ICON.star = "<path d=\"M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z\"/>";
  var eos = { doc: null, at: 0, err: "", busy: false, writing: 0, q: "", open: store("desk.rockopen") || {}, edit: "", adding: false };
  function isRDoc(o){ return Array.isArray(o.rocks) && typeof o.current === "string"; }
  function isRock(o){ return typeof o.id === "string" && Array.isArray(o.pebbles) && typeof o.quarter === "string"; }
  function qName(q){ var m = /^(\d{4})-(Q[1-4])$/.exec(q || ""); return m ? m[2] + " " + m[1] : q; }
  function rockMine(r){ return TODO_MINE.test(r.owner || ""); }
  function cleanRock(r){
    return { id: r.id, title: String(r.title || "").slice(0, 500), owner: String(r.owner || "").slice(0, 120), quarter: r.quarter,
      status: r.status === "on_track" || r.status === "off_track" ? r.status : "none", complete: r.complete === true,
      progress: Math.max(0, Math.min(100, Number(r.progress) || 0)),
      pebbles: r.pebbles.filter(function(p){ return p && typeof p.id === "string"; }).map(function(p){
        return { id: p.id, title: String(p.title || "").slice(0, 500), done: p.done === true };
      }) };
  }
  function loadRocks(quiet){
    if (!live.mcp || eos.busy) return;
    if (quiet && (eos.writing || eos.edit || eos.adding)) return;
    eos.busy = true; eos.readAt = Date.now();
    todoCall("eos_rocks", {}).then(function(p){
      var got = harvest(p, isRDoc)[0];
      if (!got) throw { code: "no rocks came back" };
      if (quiet && (eos.writing || eos.edit || eos.adding)) return;
      eos.doc = { current: got.current, next: typeof got.next === "string" ? got.next : "", rocks: got.rocks.filter(isRock).map(cleanRock) };
      eos.at = Date.now(); eos.err = "";
      if (!eos.q) eos.q = got.current;
    }).catch(function(e){
      var why = todoWhy(e);
      eos.err = /unknown tool|not.?found|declar|not_allowed|tool_not/i.test(why) ? "The dashboard does not offer rocks to this desk yet" : why;
    }).then(function(){ eos.busy = false; renderEos(); if (typeof renderHealth === "function") renderHealth(); });
  }
  /* every write answers with the whole rock; that answer replaces the rock on screen */
  function rockWrite(tool, input, what){
    eos.writing++;
    return todoCall(tool, input).then(function(p){
      var got = harvest(p, isRock)[0];
      if (!got) throw { code: "no confirmation came back" };
      var r = cleanRock(got), had = false;
      eos.doc.rocks = eos.doc.rocks.map(function(x){ if (x.id === r.id){ had = true; return r; } return x; });
      if (!had) eos.doc.rocks.push(r);
      eos.at = Date.now();
      return r;
    }).catch(function(e){
      showNote("The dashboard did not take that (" + todoWhy(e) + "). " + what + " was not changed.");
      return null;
    }).then(function(r){ eos.writing--; renderEos(); return r; });
  }
  function rockBrief(r){
    var L = [];
    L.push("I'm " + TODO_OWNER + ". The rock below is " + (rockMine(r) ? "my" : r.owner + "'s") + " EOS rock for " + qName(r.quarter) + ". " +
      (rockMine(r) ? "Help me move it forward now: work out the next pebble that is not done and start on it." : "Help me understand where it stands. Do not change it."));
    L.push(""); L.push("THE ROCK"); L.push("Title: " + r.title); L.push("Owner: " + r.owner);
    L.push("Status: " + (r.complete ? "complete" : r.status === "on_track" ? "on track" : r.status === "off_track" ? "off track" : "not marked") + ", " + r.progress + "% of pebbles done");
    L.push("Rock id, for the connector: " + r.id);
    L.push("Pebbles:");
    if (!r.pebbles.length) L.push("  none yet. Propose three to five, and add them only after I agree.");
    r.pebbles.forEach(function(p){ L.push("  [" + (p.done ? "x" : " ") + "] " + p.title + " (id " + p.id + ")"); });
    L.push(""); L.push("WHERE THE CONTEXT IS");
    L.push("1. If this chat is in one of my Claude projects, search its documents and what you already know about my work first.");
    L.push("2. Then look where the work lives: my inboxes, calendar, Google Drive and the Beyond Healing Vault, GoHighLevel, the website, our GitHub repositories, and Microsoft To Do. Rocks and to-dos are both on the connector named " + TODO + " (eos_rocks, todo_lists). Say what you could not reach.");
    L.push(""); L.push("RULES");
    L.push("Mark a pebble done, add a pebble or change this rock only when I say so. Nothing public is posted and no email is sent without my yes. No patient information goes on a rock or a list.");
    return L.join("\n");
  }
  function inlineEdit(value, label, save, cancel){
    var f = el("form", "redit"), i = el("input"); i.type = "text"; i.value = value; i.maxLength = 500; i.setAttribute("aria-label", label);
    var ok = el("button", "btn", "Save"); ok.type = "submit";
    var no = el("button", "btn ghost", "Cancel"); no.type = "button"; no.addEventListener("click", cancel);
    f.appendChild(i); f.appendChild(ok); f.appendChild(no);
    f.addEventListener("submit", function(ev){ ev.preventDefault(); var v = i.value.trim(); if (v) save(v); });
    i.addEventListener("keydown", function(ev){ if (ev.key === "Escape") cancel(); });
    setTimeout(function(){ try { i.focus(); i.select(); } catch (e){} }, 0);
    return f;
  }
  function rockCard(r){
    var mine = rockMine(r), can = !!live.mcp && !eos.err;
    var isOpen = eos.open[r.id] !== undefined ? !!eos.open[r.id] : mine;
    var card = el("article", "rock" + (r.complete ? " complete" : r.status === "off_track" ? " off" : "") + (isOpen ? " open" : ""));
    var head = el("div", "rock-h");
    var tog = el("button", "rock-tog"); tog.type = "button"; tog.appendChild(ico("right")); tog.setAttribute("aria-expanded", isOpen ? "true" : "false");
    tog.setAttribute("aria-label", (isOpen ? "Hide" : "Show") + " pebbles for " + r.title);
    tog.addEventListener("click", function(){ eos.open[r.id] = !isOpen; store("desk.rockopen", eos.open); renderEos(); });
    head.appendChild(tog);
    var main = el("div", "rock-m");
    if (eos.edit === "rock:" + r.id){
      main.appendChild(inlineEdit(r.title, "Rock title", function(v){ eos.edit = ""; rockWrite("eos_rock_edit", { rock_id: r.id, title: v }, "The rock"); }, function(){ eos.edit = ""; renderEos(); }));
    } else {
      main.appendChild(el("h3", "", r.title));
      var meta = el("div", "rock-meta");
      if (!mine) meta.appendChild(el("span", "who", r.owner));
      var doneN = r.pebbles.filter(function(p){ return p.done; }).length;
      meta.appendChild(el("span", "", r.pebbles.length ? doneN + " of " + r.pebbles.length + " pebbles" : "No pebbles yet"));
      if (r.complete) meta.appendChild(el("span", "tag ok", "Complete"));
      else if (r.status === "off_track") meta.appendChild(el("span", "tag bad", "Off track"));
      else if (r.status === "on_track") meta.appendChild(el("span", "tag ok", "On track"));
      main.appendChild(meta);
    }
    var bar = el("div", "pbar"), fillEl = el("i"); if (fillEl.style) fillEl.style.width = r.progress + "%"; bar.appendChild(fillEl);
    bar.setAttribute("role", "progressbar"); bar.setAttribute("aria-valuenow", String(r.progress)); bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", "100");
    main.appendChild(bar);
    head.appendChild(main);
    head.appendChild(el("b", "rock-pct", r.progress + "%"));
    head.appendChild(focusBtn({ text: r.title, itemId: "rock:" + r.id, link: "" }));
    card.appendChild(head);
    if (!isOpen) return card;

    var body = el("div", "rock-b");
    var ul = el("ul", "pebs");
    r.pebbles.forEach(function(p){
      var li = el("li", "peb" + (p.done ? " done" : ""));
      if (eos.edit === "peb:" + p.id){
        li.className += " editing";
        li.appendChild(inlineEdit(p.title, "Pebble", function(v){ eos.edit = ""; rockWrite("eos_pebble_edit", { pebble_id: p.id, title: v }, "The pebble"); }, function(){ eos.edit = ""; renderEos(); }));
        ul.appendChild(li); return;
      }
      var cb = el("input"); cb.type = "checkbox"; cb.checked = p.done; cb.disabled = !can || !mine;
      cb.setAttribute("aria-label", (p.done ? "Reopen: " : "Done: ") + p.title);
      cb.addEventListener("change", function(){
        cb.disabled = true;
        rockWrite("eos_pebble_edit", { pebble_id: p.id, done: cb.checked }, "The pebble").then(function(now){
          if (now && now.progress === 100 && !now.complete && mine) toast({ text: "Every pebble is done. Mark the rock complete?", sticky: true, action: { label: "Mark complete", run: function(){ rockWrite("eos_rock_edit", { rock_id: r.id, complete: true }, "The rock"); } } });
        });
      });
      li.appendChild(cb);
      li.appendChild(el("span", "peb-t", p.title));
      if (!p.done || mine){
        var acts = el("div", "tacts");
        if (!p.done) acts.appendChild(focusBtn({ text: p.title, itemId: "peb:" + p.id, link: "" }));
        if (can && mine){
          acts.appendChild(iconAct("pen", "Rename this pebble", function(){ eos.edit = "peb:" + p.id; renderEos(); }));
          acts.appendChild(iconAct("trash", "Remove this pebble", function(){
            rockWrite("eos_pebble_remove", { pebble_id: p.id }, "The pebble").then(function(now){
              if (now) toast({ text: "Removed: " + p.title, action: { label: "Put it back", run: function(){
                rockWrite("eos_pebble_add", { rock_id: r.id, title: p.title }, "The rock").then(function(back){
                  var again = back && back.pebbles.filter(function(x){ return x.title === p.title && !x.done; }).pop();
                  if (again && p.done) rockWrite("eos_pebble_edit", { pebble_id: again.id, done: true }, "The pebble");
                });
              } } });
            });
          }));
        }
        li.appendChild(acts);
      }
      ul.appendChild(li);
    });
    body.appendChild(ul);
    if (can && mine){
      var f = el("form", "peb-add"), i = el("input"); i.type = "text"; i.maxLength = 500; i.placeholder = r.pebbles.length ? "Add a pebble" : "Add the first pebble: one step toward this rock";
      i.setAttribute("aria-label", "Add a pebble to " + r.title);
      var b = el("button", "btn", "Add"); b.type = "submit";
      f.appendChild(i); f.appendChild(b);
      f.addEventListener("submit", function(ev){
        ev.preventDefault(); var v = i.value.trim(); if (!v) return;
        b.disabled = true; eos.refocus = r.id;
        rockWrite("eos_pebble_add", { rock_id: r.id, title: v }, "The rock");
      });
      body.appendChild(f);
      if (eos.refocus === r.id){ eos.refocus = ""; setTimeout(function(){ try { i.focus(); } catch (e){} }, 0); }
      var row = el("div", "rock-acts");
      var sg = el("div", "seg sm"); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", "Rock status"); sg.appendChild(el("span", "seg-thumb"));
      [["on_track", "On track"], ["off_track", "Off track"]].forEach(function(o){
        sg.appendChild(segBtn(o[1], r.status === o[0], function(){ rockWrite("eos_rock_edit", { rock_id: r.id, status: r.status === o[0] ? "none" : o[0] }, "The rock"); }));
      });
      row.appendChild(sg); setTimeout(function(){ placeThumb(sg); }, 0);
      var done = el("button", "btn" + (r.complete ? " ghost" : ""), r.complete ? "Reopen rock" : "Mark complete"); done.type = "button";
      done.addEventListener("click", function(){ rockWrite("eos_rock_edit", { rock_id: r.id, complete: !r.complete }, "The rock"); });
      row.appendChild(done);
      var sp = el("span", "grow"); row.appendChild(sp);
      row.appendChild(iconAct("pen", "Rename this rock", function(){ eos.edit = "rock:" + r.id; renderEos(); }));
      row.appendChild(iconAct("copy", "Copy for Claude: a brief to paste into a new chat", function(btn){
        clip({ set textContent(v){ if (v === "Copied") toast({ text: "Copied. Paste it into a new Claude chat.", ms: 2600 }); } }, rockBrief(r), body, "Copy for Claude");
      }));
      body.appendChild(row);
    }
    card.appendChild(body);
    return card;
  }
  function iconAct(icon, label, run){
    var b = el("button", "tact"); b.type = "button"; b.appendChild(ico(icon)); b.setAttribute("data-tip", label.split(":")[0]); b.setAttribute("aria-label", label);
    b.addEventListener("click", function(ev){ if (ev && ev.stopPropagation) ev.stopPropagation(); run(b); });
    return b;
  }
  function interestList(){
    var doc = live.todo || state.todo;
    return doc && Array.isArray(doc.lists) ? doc.lists.filter(function(l){ return /interest/i.test(l.id || "") || /interest/i.test(l.name || ""); })[0] : null;
  }
  function renderInterest(){
    var box = $("int-l"); if (!box) return; clear(box);
    var list = interestList(), can = !!live.mcp && live.todoLive && live.todoEdit;
    var items = list ? list.tasks.filter(function(t){ return !t.done; }).slice().sort(function(a, b){ return (b.high ? 1 : 0) - (a.high ? 1 : 0); }) : [];
    $("int-sub").textContent = !list ? (live.todoErr ? "The Interest List could not be read." : "Reading the Interest List") :
      items.length ? items.length + (items.length === 1 ? " topic" : " topics") + " waiting for a meeting. Star what should come up next." : "Nothing on the Interest List.";
    var showAll = eos.intAll || items.length <= 9;
    (showAll ? items : items.slice(0, 8)).forEach(function(t){
      var li = el("li", "int" + (t.high ? " high" : ""));
      var star = el("button", "starb" + (t.high ? " on" : "")); star.type = "button"; star.appendChild(ico("star")); star.disabled = !can || !t.id;
      star.setAttribute("aria-pressed", t.high ? "true" : "false"); star.setAttribute("aria-label", (t.high ? "Remove the star from: " : "Star for the next meeting: ") + t.title);
      star.setAttribute("data-tip", t.high ? "Starred for the next meeting" : "Star for the next meeting");
      star.addEventListener("click", function(){
        star.disabled = true; live.todoWriting = (live.todoWriting || 0) + 1;
        todoCall("todo_edit", { task_id: t.id, important: !t.high }).then(function(p){
          var got = harvest(p, function(o){ return typeof o.id === "string" && typeof o.important === "boolean"; })[0];
          if (!got) throw { code: "no confirmation came back" };
          t.high = got.important; saveTodo();
        }).catch(function(e){ showNote("To Do did not take that change (" + todoWhy(e) + "). Nothing was changed."); })
          .then(function(){ live.todoWriting--; renderInterest(); });
      });
      li.appendChild(star);
      var body = el("div"); body.appendChild(el("b", "", t.title));
      if (t.note) body.appendChild(el("small", "", t.note.split("\n")[0].slice(0, 140)));
      li.appendChild(body);
      li.appendChild(focusBtn({ text: t.title, itemId: "todo:" + (t.id || t.title), link: "" }));
      box.appendChild(li);
    });
    if (!showAll){
      var more = el("button", "tg-more", "Show " + (items.length - 8) + " more"); more.type = "button";
      more.addEventListener("click", function(){ eos.intAll = true; renderInterest(); });
      var mli = el("li", "int-more"); mli.appendChild(more); box.appendChild(mli);
    }
    $("int-f").hidden = !can || !list; 
  }
  $("int-f").addEventListener("submit", function(ev){
    ev.preventDefault();
    var list = interestList(), i = $("int-in"), v = i.value.trim();
    if (!v || !list || !live.mcp) return;
    $("int-add").disabled = true; live.todoWriting = (live.todoWriting || 0) + 1;
    todoCall("todo_add", { list: list.id, title: v }).then(function(p){
      var made = harvest(p, function(o){ return typeof o.id === "string" && typeof o.title === "string" && typeof o.list === "string"; })[0];
      if (!made) throw { code: "no confirmation came back" };
      list.tasks.push({ id: made.id, title: String(made.title).slice(0, 255), due: "", high: false, note: "" });
      i.value = ""; saveTodo(); toast({ text: "Added to the Interest List.", ms: 2600 });
    }).catch(function(e){ showNote("To Do did not take that topic (" + todoWhy(e) + "). Nothing was added."); })
      .then(function(){ live.todoWriting--; $("int-add").disabled = false; renderInterest(); });
  });
  function renderEos(){
    if (!$("eos-mine")) return;
    var doc = eos.doc, mineBox = $("eos-mine"), teamBox = $("eos-team"); clear(mineBox); clear(teamBox);
    var qs = $("eos-q"); clear(qs);
    if (doc){
      qs.appendChild(el("span", "seg-thumb"));
      [doc.current, doc.next].filter(Boolean).forEach(function(q){
        qs.appendChild(segBtn(qName(q), eos.q === q, function(){ eos.q = q; eos.adding = false; renderEos(); }, doc.rocks.filter(function(r){ return r.quarter === q; }).length || ""));
      });
      setTimeout(function(){ placeThumb(qs); }, 0);
    }
    var st = $("eos-state");
    if (!live.mcp && live.started) st.textContent = "Rocks are not available in this view. Open the desk in the Claude app.";
    else if (eos.err) st.textContent = eos.err + ". The desk tries again every minute.";
    else if (!doc) st.textContent = "Reading rocks";
    else st.textContent = "Rocks read " + ago(eos.at) + ". Changes save to the dashboard as you make them.";
    st.className = "sub" + (eos.err ? " bad" : "");
    $("eos-new").hidden = !doc || !!eos.err;
    if (!doc){
      if (!eos.err) ["", "w60"].forEach(function(c){ mineBox.appendChild(el("div", "skel " + c)); });
      $("eos-team-wrap").hidden = true; renderInterest(); return;
    }
    var rocks = doc.rocks.filter(function(r){ return r.quarter === eos.q; });
    var mine = rocks.filter(rockMine), team = rocks.filter(function(r){ return !rockMine(r); });
    $("eos-mine-h").textContent = mine.length === 1 ? "Your rock" : "Your rocks";
    if (!mine.length) mineBox.appendChild(el("div", "empty", "You have no rock for " + qName(eos.q) + " yet. Add one below."));
    mine.forEach(function(r){ mineBox.appendChild(rockCard(r)); });
    $("eos-team-wrap").hidden = !team.length;
    var owners = [];
    team.forEach(function(r){ if (owners.indexOf(r.owner) < 0) owners.push(r.owner); });
    owners.forEach(function(o){
      teamBox.appendChild(el("h4", "rock-owner", o));
      team.filter(function(r){ return r.owner === o; }).forEach(function(r){ teamBox.appendChild(rockCard(r)); });
    });
    /* add a rock */
    var nf = $("eos-new"); clear(nf);
    if (!eos.adding){
      var open = el("button", "btn ghost", "Add a rock for " + qName(eos.q)); open.type = "button";
      open.addEventListener("click", function(){ eos.adding = true; renderEos(); });
      nf.appendChild(open);
    } else {
      var f = el("form", "rock-new"), t = el("input"); t.type = "text"; t.maxLength = 500; t.placeholder = "The rock, as one outcome for the quarter"; t.setAttribute("aria-label", "Rock title");
      var ow = el("select"); ow.setAttribute("aria-label", "Owner");
      var names = [CONFIG.first]; doc.rocks.forEach(function(r){ if (r.owner && names.indexOf(r.owner) < 0) names.push(r.owner); });
      CONFIG.team.forEach(function(n){ if (names.indexOf(n) < 0) names.push(n); });
      names.forEach(function(n){ var op = el("option", "", n); op.value = n; ow.appendChild(op); });
      var ok = el("button", "btn", "Add rock"); ok.type = "submit";
      var no = el("button", "btn ghost", "Cancel"); no.type = "button"; no.addEventListener("click", function(){ eos.adding = false; renderEos(); });
      f.appendChild(t); f.appendChild(ow); f.appendChild(ok); f.appendChild(no);
      f.addEventListener("submit", function(ev){
        ev.preventDefault(); var v = t.value.trim(); if (!v) return;
        ok.disabled = true;
        rockWrite("eos_rock_add", { title: v, owner: ow.value, quarter: eos.q }, "The quarter").then(function(r){ if (r){ eos.adding = false; renderEos(); } });
      });
      nf.appendChild(f);
      setTimeout(function(){ try { t.focus(); } catch (e){} }, 0);
    }
    renderInterest();
  }

  /* ---------- press and hold a tile to rearrange a page ---------- */
  /* Tiles trade places: the slot keeps its size and the contents move. Saved on this device, per page. */
  var arr = { on: false, slots: {}, drag: null, hold: null, saved: store("desk.layout") || {} };
  function tileGroup(t){ return t.classList && t.classList.contains("tile") ? "stat" : "pane"; }
  function tileKey(t){ return t.getAttribute("data-page-of") + "/" + tileGroup(t); }
  function swapNodes(a, b){
    var pa = document.createComment(""), pb = document.createComment("");
    a.parentNode.insertBefore(pa, a); b.parentNode.insertBefore(pb, b);
    pa.parentNode.replaceChild(b, pa); pb.parentNode.replaceChild(a, pb);
  }
  function tilesIn(key){ return Array.prototype.slice.call(document.querySelectorAll("[data-tile]")).filter(function(t){ return tileKey(t) === key; }); }
  function initTiles(){
    Array.prototype.slice.call(document.querySelectorAll(".page")).forEach(function(pg){
      var page = pg.getAttribute("data-page"), n = 0;
      Array.prototype.slice.call(pg.querySelectorAll(".pane, .tile")).forEach(function(t){
        if (t.parentNode && t.parentNode.closest && t.parentNode.closest(".pane")) return;
        t.setAttribute("data-tile", t.id || page + "-" + (n++)); t.setAttribute("data-page-of", page);
      });
    });
    var keys = {};
    Array.prototype.slice.call(document.querySelectorAll("[data-tile]")).forEach(function(t){ keys[tileKey(t)] = 1; });
    Object.keys(keys).forEach(function(k){
      var now = tilesIn(k), ids = now.map(function(t){ return t.getAttribute("data-tile"); });
      arr.slots[k] = ids.slice();
      var want = arr.saved[k];
      /* a tile added by an update joins a saved layout at its usual place instead of resetting it */
      if (Array.isArray(want) && want.length){
        want = want.filter(function(id){ return ids.indexOf(id) > -1; });
        ids.forEach(function(id, i){ if (want.indexOf(id) < 0) want.splice(Math.min(i, want.length), 0, id); });
      }
      if (!Array.isArray(want) || want.length !== ids.length || want.slice().sort().join("|") !== ids.slice().sort().join("|")) return;
      /* put each wanted tile into its slot, one trade at a time */
      for (var i = 0; i < want.length; i++){
        var cur = tilesIn(k);
        if (cur[i].getAttribute("data-tile") === want[i]) continue;
        var other = cur.filter(function(t){ return t.getAttribute("data-tile") === want[i]; })[0];
        if (other) swapNodes(cur[i], other);
      }
    });
  }
  function saveLayout(){
    var out = {};
    Object.keys(arr.slots).forEach(function(k){
      var ids = tilesIn(k).map(function(t){ return t.getAttribute("data-tile"); });
      if (ids.join("|") !== arr.slots[k].join("|")) out[k] = ids;
    });
    arr.saved = out; store("desk.layout", out);
  }
  function resetLayout(){
    Object.keys(arr.slots).forEach(function(k){
      var want = arr.slots[k];
      for (var i = 0; i < want.length; i++){
        var cur = tilesIn(k);
        if (cur[i].getAttribute("data-tile") === want[i]) continue;
        var other = cur.filter(function(t){ return t.getAttribute("data-tile") === want[i]; })[0];
        if (other) swapNodes(cur[i], other);
      }
    });
    arr.saved = {}; store("desk.layout", {});
  }
  function arrangeOn(){
    if (arr.on) return;
    arr.on = true; document.documentElement.classList.add("arranging");
    var bar = el("div", "arr-bar"); bar.id = "arr-bar";
    bar.appendChild(el("span", "", "Drag a tile onto another to trade places."));
    var done = el("button", "btn", "Done"); done.type = "button"; done.addEventListener("click", arrangeOff);
    bar.appendChild(done); document.body.appendChild(bar);
    try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (e){}
  }
  function arrangeOff(){
    if (!arr.on) return;
    arr.on = false; document.documentElement.classList.remove("arranging");
    var bar = $("arr-bar"); if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    dropTile(); saveLayout();
    ["acts", "eos-q", "set-tint"].forEach(function(id){ if ($(id)) placeThumb($(id)); });
  }
  function startDrag(t, x, y){
    arr.drag = { t: t, x: x, y: y, last: null, lastAt: 0 };
    t.classList.add("lifted");
  }
  function moveDrag(x, y){
    var d = arr.drag; if (!d) return;
    d.t.style.transform = "translate(" + (x - d.x) + "px," + (y - d.y) + "px) scale(1.02)";
    var under = document.elementFromPoint(x, y), o = under && under.closest ? under.closest("[data-tile]") : null;
    if (!o || o === d.t || tileKey(o) !== tileKey(d.t)){ if (!o || o === d.t) d.last = null; return; }
    if (d.last === o && Date.now() - d.lastAt < 600) return;
    var a0 = d.t.getBoundingClientRect(), b0 = o.getBoundingClientRect();
    d.t.style.transform = ""; var a00 = d.t.getBoundingClientRect();
    swapNodes(d.t, o);
    var a1 = d.t.getBoundingClientRect(), b1 = o.getBoundingClientRect();
    /* keep the lifted tile under the pointer, and glide the other one into its new slot */
    d.x += a1.left - a00.left; d.y += a1.top - a00.top;
    d.t.style.transform = "translate(" + (x - d.x) + "px," + (y - d.y) + "px) scale(1.02)";
    if (o.animate && prefs.motion !== "reduced") o.animate([{ transform: "translate(" + (b0.left - b1.left) + "px," + (b0.top - b1.top) + "px)" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    d.last = o; d.lastAt = Date.now();
  }
  function dropTile(){
    var d = arr.drag; if (!d) return;
    arr.drag = null;
    var t = d.t, from = t.style.transform;
    t.style.transform = ""; t.classList.remove("lifted");
    if (t.animate && from && prefs.motion !== "reduced") t.animate([{ transform: from }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  function holdable(target){
    if (!target || !target.closest) return null;
    var t = target.closest("[data-tile]"); if (!t) return null;
    if (tileGroup(t) === "stat") return t;
    return target.closest("input,textarea,select,button,a,label,[contenteditable],.cm-people,.trow2,.peb,.card,.cday,.slot,.int") ? null : t;
  }
  document.addEventListener("pointerdown", function(ev){
    if (ev.button) return;
    if (arr.on){
      var t = ev.target && ev.target.closest ? ev.target.closest("[data-tile]") : null;
      if (t){ ev.preventDefault(); startDrag(t, ev.clientX, ev.clientY); }
      else if (!(ev.target.closest && ev.target.closest("#arr-bar"))) arrangeOff();
      return;
    }
    var h = holdable(ev.target); if (!h) return;
    var x = ev.clientX, y = ev.clientY;
    arr.hold = { x: x, y: y, timer: setTimeout(function(){
      arr.hold = null; arrangeOn(); startDrag(h, x, y); arr.eatClick = Date.now();
    }, 480) };
  }, true);
  document.addEventListener("pointermove", function(ev){
    if (arr.hold && (Math.abs(ev.clientX - arr.hold.x) > 8 || Math.abs(ev.clientY - arr.hold.y) > 8)){ clearTimeout(arr.hold.timer); arr.hold = null; }
    if (arr.drag){ ev.preventDefault(); moveDrag(ev.clientX, ev.clientY); }
  }, { capture: true, passive: false });
  ["pointerup", "pointercancel"].forEach(function(n){
    document.addEventListener(n, function(){
      if (arr.hold){ clearTimeout(arr.hold.timer); arr.hold = null; }
      if (arr.drag){ dropTile(); saveLayout(); }
    }, true);
  });
  /* while arranging, and for the release of the hold that started it, a click does nothing */
  document.addEventListener("click", function(ev){
    if (ev.target && ev.target.closest && ev.target.closest("#arr-bar")) return;
    if (arr.on || Date.now() - (arr.eatClick || 0) < 700){ if (arr.on || (ev.target.closest && ev.target.closest("[data-tile]"))){ ev.preventDefault(); ev.stopPropagation(); } }
  }, true);
  document.addEventListener("keydown", function(ev){ if (arr.on && ev.key === "Escape"){ ev.preventDefault(); arrangeOff(); } }, true);
  document.addEventListener("contextmenu", function(ev){ if (arr.on || arr.hold) ev.preventDefault(); }, true);
  initTiles();
  if ($("set-layout")) $("set-layout").addEventListener("click", function(){ resetLayout(); toast({ text: "Every page is back to its original layout.", ms: 2600 }); });

  /* ---------- the day tile on Overview: clock, how much of the workday is left, what got done, focus blocks ---------- */
  var BLOCK_MIN = 50;
  function dayHM(v, dflt){ var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "")); var h = m ? +m[1] : dflt, mm = m ? +m[2] : 0; return h * 60 + mm; }
  function clockLabel(mins){ var h = Math.floor(mins / 60), m = mins % 60; return (h % 12 || 12) + (m ? ":" + pad(m) : "") + (h < 12 ? " AM" : " PM"); }
  function span(mins){ var h = Math.floor(mins / 60), m = mins % 60; return (h ? h + " h" : "") + (h && m ? " " : "") + (m || !h ? m + " min" : ""); }
  function blkState(){ var b = store("desk.block"); return b && typeof b.end === "number" ? b : null; }
  function blocksToday(delta){ var k = "desk.blocks." + dayKey(), n = +(store(k) || 0); if (delta){ n = Math.max(0, n + delta); store(k, n); } return n; }
  /* today's Outlook calendar, kept in memory only and never saved: what is already spoken for */
  var cal2 = { ev: [], at: 0, err: "", busy: false, day: "" };
  function wall(v){ var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String((v && v.dateTime) || "")); return m ? { day: m[1] + "-" + m[2] + "-" + m[3], min: +m[4] * 60 + +m[5] } : null; }
  function isEvt(o){ return typeof o.subject === "string" && o.start && typeof o.start === "object" && o.end && typeof o.end === "object"; }
  var GCAL = "Google Calendar";
  cal2.src = { o: { ev: [], at: 0, err: "" }, g: { ev: [], at: 0, err: "" } };
  function isGEvt(o){ return typeof o.summary === "string" && o.start && typeof o.start === "object" && o.end && typeof o.end === "object" && (o.start.dateTime || o.start.date); }
  /* a Google time carries its own offset, so it is read as a moment and placed on this computer's clock */
  function gWall(v){
    if (!v) return null;
    if (typeof v.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.date)) return { day: v.date, min: 0, allDay: true };
    var d = new Date(String(v.dateTime || "")); if (isNaN(+d)) return null;
    return { day: d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), min: d.getHours() * 60 + d.getMinutes() };
  }
  function placeEvt(out, today, a, b, allDay, title, maybe, link, src){
    if (!a || !b) return;
    if (allDay){ if (a.day <= today && b.day > today) out.push({ allDay: true, title: title, link: link, src: src }); return; }
    if (a.day > today || b.day < today) return;
    var from = a.day < today ? 0 : a.min, to = b.day > today ? 1440 : b.min; if (to <= from) return;
    out.push({ from: from, to: to, title: title, maybe: maybe, link: link, src: src });
  }
  function mergeCal(){
    var all = cal2.src.g.ev.concat(cal2.src.o.ev), seen = {}, out = [];
    all.forEach(function(e){
      /* the same meeting on both calendars is shown once; Google's copy wins */
      var k = (e.allDay ? "all" : e.from + "-" + e.to) + "|" + e.title.toLowerCase().replace(/[^a-z0-9]+/g, "");
      if (seen[k]) return; seen[k] = 1; out.push(e);
    });
    out.sort(function(x, y){ return (x.allDay ? -1 : x.from) - (y.allDay ? -1 : y.from); });
    cal2.ev = out; cal2.at = Math.max(cal2.src.g.at, cal2.src.o.at);
    var bad = []; if (cal2.src.g.err) bad.push("Google"); if (cal2.src.o.err) bad.push("Outlook");
    cal2.err = bad.length === 2 ? "neither calendar could be read (" + cal2.src.g.err + ")" : "";
    cal2.part = bad.length === 1 ? bad[0] : "";
  }
  /* which Google calendars count: yours by default, and whatever you switch on in Settings */
  cal2.gcals = store("desk.gcals") || [];
  function calOn(c){
    var set = (prefs.cals || {})[c.id];
    return set !== undefined ? !!set : (ME.test(c.id) || TODO_MINE.test(c.name || ""));
  }
  function gcalList(){
    if (cal2.gcals.length && cal2.gcalDay === dayKey()) return Promise.resolve();
    return live.mcp.callTool(GCAL, "list_calendars", {}).then(function(r){
      var got = harvest(r && r.payload, function(o){ return typeof o.id === "string" && typeof o.summary === "string" && !o.start; })
        .map(function(c){ return { id: c.id.slice(0, 200), name: String(c.summary).slice(0, 80) }; }).slice(0, 30);
      if (got.length){ cal2.gcals = got; store("desk.gcals", got); }
      cal2.gcalDay = dayKey(); renderCalSet();
    }, function(){ cal2.gcalDay = dayKey(); });
  }
  function renderCalSet(){
    var box = $("set-cals"); if (!box) return; clear(box);
    if (!cal2.gcals.length){ box.appendChild(el("li", "fine", "Your Google calendars are listed here once the desk has read them.")); return; }
    cal2.gcals.forEach(function(c){
      var li = el("li"), on = calOn(c), mine = ME.test(c.id);
      var body = el("div"); body.appendChild(el("b", "", mine ? "My calendar" : c.name));
      if (mine) body.appendChild(el("small", "", c.id)); else if (/simplepractice|client|session/i.test(c.name)) body.appendChild(el("small", "", "Shown as Client session, with no names"));
      var t = el("button", "toggle"); t.type = "button"; t.setAttribute("role", "switch"); t.setAttribute("aria-checked", on ? "true" : "false");
      t.setAttribute("aria-label", "Count " + c.name + " on the clock tile"); t.appendChild(el("i"));
      t.addEventListener("click", function(){ prefs.cals = prefs.cals || {}; prefs.cals[c.id] = !on; savePrefs(); renderCalSet(); cal2.busy = false; loadCal(); });
      li.appendChild(body); li.appendChild(t); box.appendChild(li);
    });
  }
  function loadCal(){
    if (!live.mcp || cal2.busy) return;
    cal2.busy = true; cal2.readAt = Date.now();
    var d = new Date(), today = dayKey(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    var tomorrow = t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate());
    function why(e){ return String((e && (e.code || e.message)) || "error").slice(0, 100); }
    var outlook = live.mcp.callTool(MS365, "outlook_calendar_search", { query: "*", afterDateTime: today + "T00:00:00", beforeDateTime: tomorrow + "T00:00:00", order: "oldest", limit: 25 }).then(function(r){
      var out = [];
      harvest(r && r.payload, isEvt).forEach(function(e){
        if (e.isCancelled === true || e.calendarOwnerResponse === "declined" || e.showAs === "free") return;
        placeEvt(out, today, wall(e.start), wall(e.end), e.isAllDay === true, String(e.subject).slice(0, 140), e.showAs === "tentative", safeUrl(e.webLink), "Outlook");
      });
      cal2.src.o = { ev: out, at: Date.now(), err: "" };
    }, function(e){ cal2.src.o.err = why(e); });
    var google = gcalList().then(function(){
      var on = cal2.gcals.filter(calOn), out = [], errs = [];
      if (!on.length) on = [{ id: "", name: "" }];
      return Promise.all(on.map(function(c){
        var input = { startTime: today + "T00:00:00", endTime: tomorrow + "T00:00:00", orderBy: "startTime", pageSize: 50 };
        if (c.id) input.calendarId = c.id;
        var clinical = /simplepractice|client|session/i.test(c.name || "");
        return live.mcp.callTool(GCAL, "list_events", input).then(function(r){
          harvest(r && r.payload, isGEvt).forEach(function(e){
            if (e.status === "cancelled" || e.transparency === "transparent" || e.availability === "AVAILABILITY_FREE" || e.eventType === "WORKING_LOCATION" || e.eventType === "BIRTHDAY") return;
            var me = (Array.isArray(e.attendees) ? e.attendees : []).filter(function(x){ return x && x.self === true; })[0];
            if (me && me.responseStatus === "declined") return;
            var a = gWall(e.start), b = gWall(e.end);
            /* a practice calendar's titles are never shown: the time is what the desk needs */
            placeEvt(out, today, a, b, !!(a && a.allDay), clinical ? "Client session" : String(e.summary).slice(0, 140),
              !!(me && (me.responseStatus === "tentative" || me.responseStatus === "needsAction")) || e.status === "tentative", clinical ? "" : safeUrl(e.htmlLink), "Google");
          });
        }, function(e){ errs.push(why(e)); });
      })).then(function(){
        if (errs.length === on.length) cal2.src.g.err = errs[0];
        else cal2.src.g = { ev: out, at: Date.now(), err: errs.length ? "one calendar did not answer (" + errs[0] + ")" : "" };
      });
    });
    Promise.all([outlook, google]).then(function(){
      mergeCal(); cal2.day = today; cal2.busy = false; renderDay(); if (typeof renderHealth === "function") renderHealth();
    });
  }
  /* merged busy stretches between two minutes of today */
  function busyBetween(a, b){
    var segs = cal2.ev.filter(function(e){ return !e.allDay && e.to > a && e.from < b; }).map(function(e){ return [Math.max(a, e.from), Math.min(b, e.to)]; })
      .sort(function(x, y){ return x[0] - y[0]; }), out = [];
    segs.forEach(function(s){ var l = out[out.length - 1]; if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]); else out.push([s[0], s[1]]); });
    return out;
  }
  function hideDayTip(){ var t = $("daytip"); if (t) t.hidden = true; }
  function showDayTip(seg, e){
    var tip = $("daytip"), bar = $("daybar"); if (!tip || !bar) return;
    clear(tip);
    tip.appendChild(el("b", "", e.title));
    tip.appendChild(el("span", "", clockLabel(e.from) + " to " + clockLabel(e.to) + ", " + span(e.to - e.from)));
    tip.appendChild(el("small", "", (e.src === "Google" ? "Google Calendar" : "Outlook") + (e.maybe ? ", tentative" : "")));
    tip.hidden = false;
    var sr = seg.getBoundingClientRect(), br = bar.getBoundingClientRect(), w = tip.offsetWidth || 200;
    var x = sr.left + sr.width / 2 - br.left, min = w / 2 - 4, max = br.width - w / 2 + 4;
    tip.style.left = Math.max(min, Math.min(max, x)) + "px";
    tip.style.setProperty("--tip-x", (x - Math.max(min, Math.min(max, x))) + "px");
  }
  function renderDay(){
    if (!$("daytile")) return;
    if (cal2.day && cal2.day !== dayKey()){ cal2.ev = []; cal2.src.o.ev = []; cal2.src.g.ev = []; cal2.day = ""; loadCal(); }
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    var day = prefs.day || {}, a = dayHM(day.start, 8), b = dayHM(day.end, 17); if (b <= a) b = a + 60;
    var left = Math.max(0, Math.min(b, 24 * 60) - Math.max(now, a)), pct = Math.max(0, Math.min(100, (now - a) / (b - a) * 100));
    var from = Math.max(now, a), busy = busyBetween(from, b), busyMin = 0, room = 0, at = from;
    busy.forEach(function(s){ busyMin += s[1] - s[0]; room += Math.floor((s[0] - at) / (BLOCK_MIN + 10)); at = s[1]; });
    if (b > at) room += Math.floor((b - at) / (BLOCK_MIN + 10));
    var open0 = Math.max(0, left - busyMin);
    $("day-left").textContent = now < a ? "Your workday starts at " + clockLabel(a) + "." : now >= b ? "Past the end of your workday." :
      busyMin ? span(open0) + " open, " + span(busyMin) + " already spoken for." : span(left) + " left in your workday" + (cal2.at ? ", nothing on your calendars." : ".");
    var bz = $("daybar-busy"); clear(bz);
    hideDayTip();
    cal2.ev.filter(function(e){ return !e.allDay && e.to > a && e.from < b; }).forEach(function(e){
      var f = Math.max(a, e.from), t = Math.min(b, e.to), i = el("i", e.maybe ? "maybe" : "");
      if (i.style){ i.style.left = (f - a) / (b - a) * 100 + "%"; i.style.width = (t - f) / (b - a) * 100 + "%"; }
      i.tabIndex = 0; i.setAttribute("role", "img");
      i.setAttribute("aria-label", e.title + ", " + clockLabel(e.from) + " to " + clockLabel(e.to));
      function show(){ showDayTip(i, e); }
      i.addEventListener("mouseenter", show); i.addEventListener("focus", show);
      i.addEventListener("mouseleave", hideDayTip); i.addEventListener("blur", hideDayTip);
      bz.appendChild(i);
    });
    var evBox = $("dayev"); clear(evBox);
    var coming = cal2.ev.filter(function(e){ return e.allDay || e.to > now; });
    coming.slice(0, 4).forEach(function(e){
      var li = el("li", (e.maybe ? "maybe" : "") + (!e.allDay && e.from <= now ? " on" : ""));
      var until = e.allDay ? 0 : e.from - now;
      li.appendChild(el("time", "", e.allDay ? "All day" : e.from <= now ? "Now" : clockLabel(e.from)));
      var tt = el("span");
      if (e.link){ var lk = el("a", "", e.title); lk.href = e.link; lk.target = "_blank"; lk.rel = "noopener"; tt.appendChild(lk); } else tt.textContent = e.title;
      li.appendChild(tt);
      li.appendChild(el("small", "", e.allDay ? "" : e.from <= now ? "until " + clockLabel(e.to) : until <= 90 ? "in " + span(until) : span(e.to - e.from) + (e.maybe ? ", tentative" : "")));
      evBox.appendChild(li);
    });
    if (coming.length > 4) evBox.appendChild(el("li", "more", "and " + (coming.length - 4) + " more today"));
    evBox.hidden = !coming.length;
    if ($("daybar-fill").style){ $("daybar-fill").style.width = pct + "%"; $("daybar-now").style.left = pct + "%"; }
    $("daybar").setAttribute("aria-valuenow", String(Math.round(pct)));
    $("day-start").textContent = clockLabel(a); $("day-end").textContent = clockLabel(b);
    var today = todayList(), fDone = today.filter(function(e){ return e.done; }).length, tDone = doneCount();
    $("ds-done").textContent = String(tDone + fDone);
    $("ds-focus").textContent = fDone + "/" + (today.length || 3);
    $("ds-blocks").textContent = String(blocksToday());
    var doc = live.todo || state.todo, mine = doc && Array.isArray(doc.lists) ? doc.lists.filter(function(l){ return l.own; })[0] : null;
    var due = (mine ? mine.tasks || [] : []).filter(function(t){ var x = parseDay(t.due); return !t.done && x && daysBetween(x, d) >= 0; }).length;
    var open = today.length - fDone, bits = [];
    var nextEv = cal2.ev.filter(function(e){ return !e.allDay && e.from > now; })[0], inNow = cal2.ev.filter(function(e){ return !e.allDay && e.from <= now && e.to > now; })[0];
    arr.tight = inNow ? "You are in " + inNow.title + " until " + clockLabel(inNow.to) + "." : nextEv && nextEv.from - now < BLOCK_MIN ? "Only " + span(nextEv.from - now) + " before " + nextEv.title + ", so a full block will not fit." : "";
    if (now < b) bits.push(room ? "Room for about " + room + (room === 1 ? " more focus block." : " more focus blocks.") : "Not enough time left for a full focus block.");
    var load = [];
    if (open) load.push(open + (open === 1 ? " focus pick" : " focus picks") + " open");
    if (due) load.push(due + (due === 1 ? " to-do" : " to-dos") + " due or overdue");
    if (load.length) bits.push(load.join(", ") + (now < b && room && open + due > room ? ". That is more than fits, so choose." : "."));
    else if (state.loaded) bits.push("Nothing chosen or due is still open.");
    $("day-can").textContent = bits.join(" ");
    renderBlock();
  }
  function renderBlock(){
    var box = $("blk"); if (!box) return;
    var st = blkState(), nowMs = Date.now();
    if (st && nowMs >= st.end){
      var was = st.what; store("desk.block", null); blocksToday(1); st = null;
      toast({ text: "Focus block finished" + (was ? ": " + was : "") + ". Take ten minutes.", sticky: true });
      $("ds-blocks").textContent = String(blocksToday());
    }
    var nx = todayList().filter(function(e){ return !e.done; })[0];
    var key = st ? "run" : "idle:" + (nx ? nx.text : "") + "|" + (arr.tight || "");
    if (box.getAttribute("data-k") !== key){
      clear(box); box.setAttribute("data-k", key);
      if (st){
        var info = el("div", "blk-info"); info.appendChild(el("b", "", "")); info.appendChild(el("small", "", st.what ? st.what : "Focus block"));
        var stop = el("button", "btn ghost", "Stop"); stop.type = "button";
        stop.addEventListener("click", function(){ store("desk.block", null); box.setAttribute("data-k", ""); renderBlock(); });
        var bar = el("div", "blk-bar"); bar.appendChild(el("i"));
        box.appendChild(info); box.appendChild(stop); box.appendChild(bar);
      } else {
        var next = todayList().filter(function(e){ return !e.done; })[0];
        var go = el("button", "btn blk-go"); go.type = "button"; go.appendChild(ico("clock")); go.appendChild(document.createTextNode("Start a " + BLOCK_MIN + "-minute focus block"));
        go.addEventListener("click", function(){
          var n = todayList().filter(function(e){ return !e.done; })[0];
          store("desk.block", { start: Date.now(), end: Date.now() + BLOCK_MIN * 60000, what: n ? String(n.text).slice(0, 120) : "" });
          box.setAttribute("data-k", ""); renderBlock();
        });
        box.appendChild(go);
        box.appendChild(el("small", "blk-hint" + (arr.tight ? " warn" : ""), arr.tight || (next ? "On: " + next.text : "Choose something on Focus and the block is timed against it.")));
      }
    }
    if (st){
      var rem = Math.max(0, Math.ceil((st.end - nowMs) / 1000)), b = box.querySelector(".blk-info b"), f = box.querySelector(".blk-bar i");
      if (b) b.textContent = Math.floor(rem / 60) + ":" + pad(rem % 60);
      if (f && f.style) f.style.width = Math.min(100, (nowMs - st.start) / (st.end - st.start) * 100) + "%";
    }
  }
  (function(){
    var hm = $("ck-hm"), sec = $("ck-s"), ap = $("ck-ap"), timer = 0, last = "";
    if (!hm) return;
    function tick(){
      var d = new Date(), h = d.getHours(), t = (h % 12 || 12) + ":" + pad(d.getMinutes());
      if (t !== last){ hm.textContent = t; ap.textContent = h < 12 ? "AM" : "PM"; last = t; renderDay(); }
      sec.textContent = pad(d.getSeconds());
      if (blkState()) renderBlock();
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(tick, 1000 - d.getMilliseconds() + 5);
    }
    document.addEventListener("visibilitychange", tick);
    tick();
  })();
  renderCalSet();
  if ($("set-day-a")){
    var dprefs = prefs.day || {};
    $("set-day-a").value = /^\d{2}:\d{2}$/.test(dprefs.start || "") ? dprefs.start : "08:00";
    $("set-day-b").value = /^\d{2}:\d{2}$/.test(dprefs.end || "") ? dprefs.end : "17:00";
    ["set-day-a", "set-day-b"].forEach(function(id){
      $(id).addEventListener("change", function(){ prefs.day = { start: $("set-day-a").value, end: $("set-day-b").value }; savePrefs(); renderDay(); });
    });
  }

  applyPrefs();
  buildRail();
  cmFill(cm.subject, cm.body);
  showPage(store("desk.page") || "overview");
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", function(){ markRail(); placeThumb($("acts")); placeThumb($("todo-tabs")); placeThumb($("cm-from")); });

