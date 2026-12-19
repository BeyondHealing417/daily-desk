  /* ---------- updates: the dashboard says which desk version is current ----------
     The desk never changes its own code. When a newer version exists, "Update now" starts the
     person's own updater task (a scheduled task named "Daily Desk updater"), and that Claude
     installs the release from the public repo by UPDATE.md. With no updater task, the desk
     offers a request to paste into Claude instead. */
  var upd = { at: 0, seen: "", task: "", going: 0 };
  function findUpdater(){
    if (!live.mcp) return Promise.resolve("");
    return live.mcp.callTool("Claude Code Remote", "list_triggers", { limit: 100 }).then(function(r){
      var t = harvest(r && r.payload, function(o){ return typeof o.id === "string" && /^trig_/.test(o.id) && typeof o.name === "string"; })
        .filter(function(o){ return o.enabled !== false && /^Daily Desk updater\b/i.test(o.name); })[0];
      upd.task = t ? t.id : ""; return upd.task;
    }, function(){ upd.task = ""; return ""; });
  }
  function vnum(v){ return String(v || "").split(".").map(function(x){ return parseInt(x, 10) || 0; }); }
  function newer(a, b){ var x = vnum(a), y = vnum(b); for (var i = 0; i < 3; i++){ if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
  function updateRequest(v){
    return "Update my Daily Desk to version " + v + ". Follow UPDATE.md in " + DESK_REPO + " exactly. My desk is my Daily Desk artifact, the one whose database has a desk/meta document.";
  }
  /* what the desk knows about versions, shown in Settings and on the notice */
  function updGoing(){ return Date.now() - upd.going < 600000; }
  function startUpdate(v, b){
    function copyReq(){
      var t = updateRequest(v);
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){
        toast({ text: "Copied. Paste it into a new Claude chat.", ms: 5000 });
      }, function(){ toast({ text: t, ms: 12000 }); });
    }
    if (b.__copy){ copyReq(); return; }
    b.disabled = true; b.textContent = "Starting";
    findUpdater().then(function(id){
      if (!id){ b.disabled = false; b.textContent = "Copy update request"; b.__copy = true; copyReq();
        toast({ text: "This desk has no updater yet, so the request was copied instead. Paste it into a Claude chat once, and ask it to set up the updater.", ms: 9000 }); return; }
      return live.mcp.callTool("Claude Code Remote", "fire_trigger", { trigger_id: id, text: "Update my Daily Desk to version " + v + " now." }).then(function(){
        upd.going = Date.now(); store("desk.updGoing", upd.going); paintUpdate();
      }, function(){ b.disabled = false; b.textContent = "Update now"; toast({ text: "The updater could not be started. Try again in a minute.", tone: "warn" }); });
    });
  }
  function updBtn(v){ var b = el("button", "btn main", "Update now"); b.type = "button"; b.addEventListener("click", function(){ startUpdate(v, b); }); return b; }
  function paintUpdate(){
    var box = $("upd"), has = !!upd.latest && newer(upd.latest, DESK_VERSION);
    if (box){
      clear(box); box.hidden = !has || Date.now() < upd.hideUntil;
      if (!box.hidden){
        box.appendChild(el("b", "", "Desk " + upd.latest + " is ready"));
        if (upd.notes) box.appendChild(el("p", "", upd.notes.slice(0, 280)));
        if (updGoing()) box.appendChild(el("p", "", "Updating now. This takes a few minutes, and the desk reloads itself when it is done."));
        else {
          var x = el("button", "upd-x", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Hide until tomorrow");
          x.addEventListener("click", function(){ upd.hideUntil = Date.now() + 20 * 3600000; paintUpdate(); });
          box.appendChild(updBtn(upd.latest)); box.appendChild(x);
        }
      }
    }
    var v = $("set-ver"); if (!v) return;
    clear(v);
    function row(name, small, right){ var r = el("div", "set-row"), d = el("div"); d.appendChild(el("b", "", name)); if (small) d.appendChild(el("small", "", small)); r.appendChild(d); if (right) r.appendChild(right); v.appendChild(r); return r; }
    var m = upd.meta, when = m && m.seenAt ? new Date(m.seenAt) : null;
    row("This desk", m && m.from && when && !isNaN(when) ? "Updated from " + m.from + " on " + shortDay(when) + " at " + clock(when) : when && !isNaN(when) ? "Running since " + shortDay(when) + " at " + clock(when) : "", el("span", "ver-n", DESK_VERSION));
    row("Newest release", upd.busy ? "Checking" : upd.err ? upd.err : upd.checkedAt ? "Checked " + (daysBetween(upd.checkedAt, new Date()) === 0 ? "today" : shortDay(upd.checkedAt)) + " at " + clock(upd.checkedAt) : "Not checked yet", el("span", "ver-n", upd.latest || "?"));
    var say = updGoing() ? "Updating to " + (upd.latest || "the newest version") + " now. This takes a few minutes, and the desk reloads itself when it is done."
      : has ? "Desk " + upd.latest + " is ready to install." : upd.latest ? "This desk is up to date." : "";
    var acts = el("div", "ver-acts");
    if (has && !updGoing()) acts.appendChild(updBtn(upd.latest));
    var c = el("button", "btn line", upd.busy ? "Checking" : "Check for updates"); c.type = "button"; c.id = "set-ver-check"; c.disabled = !!upd.busy || !live.mcp;
    c.addEventListener("click", function(){ checkUpdate(true); }); acts.appendChild(c);
    var sr = row(say || "Updates", has && upd.notes ? "New in " + upd.latest + ": " + upd.notes.slice(0, 400) : "", acts); sr.setAttribute("role", "status");
    var p = el("p", "fine"); p.appendChild(document.createTextNode("Everything that changed in each version is in the "));
    p.appendChild(link("changelog", DESK_REPO + "/blob/main/CHANGELOG.md", "")); p.appendChild(document.createTextNode(". The desk checks by itself when it opens and once an hour."));
    v.appendChild(p);
  }
  function checkUpdate(force){
    if (!live.mcp){ paintUpdate(); return; }
    if (force !== true && Date.now() - upd.at < 3600000) return;
    upd.at = Date.now(); upd.busy = true; upd.err = ""; if (force === true) upd.hideUntil = 0;
    paintUpdate();
    todoCall("desk_release", {}).then(function(p){
      var r = harvest(p, function(o){ return typeof o.version === "string"; })[0];
      if (!r || !/^\d+\.\d+\.\d+$/.test(r.version)) throw 0;
      upd.latest = r.version; upd.notes = typeof r.notes === "string" ? r.notes : ""; upd.checkedAt = new Date();
      if (force === true) toast({ text: newer(r.version, DESK_VERSION) ? "Desk " + r.version + " is ready." : "You are up to date on " + DESK_VERSION + "." });
    }).then(null, function(){ upd.err = "The check did not go through. Try again in a minute."; if (force === true) toast({ text: upd.err, tone: "warn" }); })
      .then(function(){ upd.busy = false; paintUpdate(); });
  }
  upd.going = +store("desk.updGoing") || 0; upd.hideUntil = 0;
  if (state.db) state.db.doc("desk/meta").get().then(function(m){ upd.meta = m && m.exists ? m.data() : null; paintUpdate(); }, function(){});
  setInterval(function(){ checkUpdate(); paintUpdate(); }, 600000);
  setTimeout(checkUpdate, 8000);
  setTimeout(paintUpdate, 1500);
