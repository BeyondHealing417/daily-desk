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
  function checkUpdate(){
    if (!live.mcp || Date.now() - upd.at < 3600000) return;
    upd.at = Date.now();
    todoCall("desk_release", {}).then(function(p){
      var r = harvest(p, function(o){ return typeof o.version === "string"; })[0];
      if (!r || !/^\d+\.\d+\.\d+$/.test(r.version) || !newer(r.version, DESK_VERSION)) { $("upd").hidden = true; return; }
      var box = $("upd"); clear(box); box.hidden = false;
      box.appendChild(el("b", "", "Desk " + r.version + " is ready"));
      if (typeof r.notes === "string" && r.notes) box.appendChild(el("p", "", r.notes.slice(0, 280)));
      function copyReq(){
        var t = updateRequest(r.version);
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){
          toast({ text: "Copied. Paste it into a new Claude chat.", ms: 5000 });
        }, function(){ toast({ text: t, ms: 12000 }); });
      }
      if (Date.now() - upd.going < 600000){
        box.appendChild(el("p", "", "Updating now. This takes a few minutes, and the desk reloads itself when it is done."));
        return;
      }
      var b = el("button", "btn main", "Update now"); b.type = "button";
      b.addEventListener("click", function(){
        b.disabled = true; b.textContent = "Starting";
        findUpdater().then(function(id){
          if (!id){ b.disabled = false; b.textContent = "Copy update request"; b.onclick = copyReq; copyReq();
            toast({ text: "This desk has no updater yet, so the request was copied instead. Paste it into a Claude chat once, and ask it to set up the updater.", ms: 9000 }); return; }
          return live.mcp.callTool("Claude Code Remote", "fire_trigger", { trigger_id: id, text: "Update my Daily Desk to version " + r.version + " now." }).then(function(){
            upd.going = Date.now(); upd.at = 0; checkUpdate();
          }, function(){ b.disabled = false; b.textContent = "Update now"; toast({ text: "The updater could not be started. Try again in a minute.", tone: "warn" }); });
        });
      });
      var x = el("button", "upd-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Hide until tomorrow");
      x.addEventListener("click", function(){ box.hidden = true; upd.at = Date.now() + 20 * 3600000; });
      box.appendChild(b); box.appendChild(x);
    }, function(){});
  }
  setInterval(checkUpdate, 600000);
  setTimeout(checkUpdate, 8000);

