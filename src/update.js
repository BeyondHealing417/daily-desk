  /* ---------- updates: the dashboard says which desk version is current ----------
     The desk never changes its own code. When a newer version exists it offers a request
     to paste into Claude, and Claude installs it from the public repo (UPDATE.md there). */
  var upd = { at: 0, seen: "" };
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
      var b = el("button", "btn main", "Copy update request"); b.type = "button";
      b.addEventListener("click", function(){
        var t = updateRequest(r.version);
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){
          toast({ text: "Copied. Paste it into a new Claude chat. Your Claude also checks once a day if you set that up.", ms: 5000 });
        }, function(){ toast({ text: t, ms: 12000 }); });
      });
      var x = el("button", "upd-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Hide until tomorrow");
      x.addEventListener("click", function(){ box.hidden = true; upd.at = Date.now() + 20 * 3600000; });
      box.appendChild(b); box.appendChild(x);
    }, function(){});
  }
  setInterval(checkUpdate, 600000);
  setTimeout(checkUpdate, 8000);

