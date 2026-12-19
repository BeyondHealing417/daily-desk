/* ============ Daily Desk: settings and start ============
   One file serves everyone. Each person's settings live in their own desk's storage
   (desk/config), never in this file. The first time a desk opens with no settings,
   it asks for them; the person's Claude can also write them while setting the desk up. */
var DESK_VERSION = "__VERSION__";
var DESK_REPO = "https://github.com/BeyondHealing417/daily-desk";
var CONFIG_DEFAULTS = {
  ownerName: "", first: "",
  role: "an owner of Beyond Healing (a therapy center and a training institute for therapists)",
  doneBy: "", myAddressMatch: "",
  outlook: { address: "", describe: "my Beyond Healing Center inbox in Outlook", adsFolderId: "" },
  gmail: { address: "", describe: "my Beyond Healing Institute inbox in Gmail", adsLabelId: "" },
  eosSheet: { id: "", rocksRange: "Q4 Rocks!A13:D30", ownerMatch: "" },
  todo: { server: "Connectbeyondhealing MCP", mineMatch: "" },
  mail: { flow: "scan", replyFolder: "Claude - Draft Reply", replyFolderId: "", contextFolder: "Claude - Inform Vault", contextFolderId: "", autoDraft: "off" },
  ghlBcc: "",
  team: ["Bridger", "Jen", "Ryan", "Talita", "Caleb"],
  writingRules: "", voice: ""
};
var CONFIG = null;
/* a plain word, or several joined by |, matched without regard to case */
function cfgRe(word){
  var parts = String(word || "").split("|").map(function(p){ return p.trim(); }).filter(Boolean)
    .map(function(p){ return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
  return parts.length ? new RegExp(parts.join("|"), "i") : /(?!)/;
}
(function(){
  var KEY = "desk.config", started = false;
  function ls(v){
    try {
      if (v === undefined){ var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; }
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e){}
    return null;
  }
  function merge(c){
    var o = JSON.parse(JSON.stringify(CONFIG_DEFAULTS));
    Object.keys(c || {}).forEach(function(k){
      if (!(k in o)) return;
      if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])){
        if (c[k] && typeof c[k] === "object") Object.keys(o[k]).forEach(function(j){ if (typeof c[k][j] === "string") o[k][j] = c[k][j]; });
      } else if (Array.isArray(o[k])){
        if (Array.isArray(c[k])) o[k] = c[k].filter(function(x){ return typeof x === "string"; }).slice(0, 20);
      } else if (typeof c[k] === "string") o[k] = c[k];
    });
    var first = o.first || String(o.ownerName).split(/\s+/)[0] || "";
    o.first = first;
    if (!o.doneBy) o.doneBy = first.toLowerCase();
    if (!o.todo.mineMatch) o.todo.mineMatch = first.toLowerCase();
    if (!o.eosSheet.ownerMatch) o.eosSheet.ownerMatch = first.toLowerCase();
    if (!o.myAddressMatch){
      o.myAddressMatch = [o.outlook.address, o.gmail.address].filter(Boolean)
        .map(function(a){ return a.split("@")[0].toLowerCase() + "@"; }).join("|");
    }
    return o;
  }
  function valid(c){ return !!(c && typeof c.ownerName === "string" && c.ownerName.trim() && c.outlook && c.outlook.address); }
  function fillTeam(){
    var dl = document.getElementById("tr-people"); if (!dl) return;
    CONFIG.team.forEach(function(n){
      if (cfgRe(CONFIG.first).test(n)) return;
      var o = document.createElement("option"); o.value = n; dl.appendChild(o);
    });
  }
  function start(c){
    if (started) return;
    started = true;
    CONFIG = merge(c);
    fillTeam();
    var t = document.querySelector("title"); if (t && CONFIG.first) t.textContent = CONFIG.first + "'s Daily Desk";
    deskMain();
  }

  /* first run: a short form, saved to this desk's own storage */
  function showSetup(db){
    var wrap = document.createElement("div"); wrap.className = "setup";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "setup-h");
    var f = document.createElement("form"); f.className = "setup-card";
    function add(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    f.appendChild(add("h2", "", "Set up your desk")).id = "setup-h";
    f.appendChild(add("p", "fine", "This stays in your desk's own storage. You can change it later in Settings."));
    var fields = [
      ["ownerName", "Your full name", "text", true, ""],
      ["outlook", "Your Outlook (Microsoft 365) address", "email", true, ""],
      ["gmail", "Your Gmail address, if you have a Gmail inbox", "email", false, "Leave empty if you only use Outlook"],
      ["todo", "Your To Do connector's name in Claude", "text", true, CONFIG_DEFAULTS.todo.server]
    ], inputs = {};
    fields.forEach(function(x){
      var l = add("label", "setup-f"); l.appendChild(add("span", "", x[1]));
      var i = document.createElement("input"); i.type = x[2]; i.required = x[3]; i.autocomplete = "off";
      if (x[0] === "todo") i.value = x[4]; else if (x[4]) i.placeholder = x[4];
      l.appendChild(i); f.appendChild(l); inputs[x[0]] = i;
    });
    var err = add("p", "setup-err", ""); f.appendChild(err);
    var b = add("button", "btn main", "Start my desk"); b.type = "submit"; f.appendChild(b);
    f.addEventListener("submit", function(ev){
      ev.preventDefault();
      var c = { ownerName: inputs.ownerName.value.trim(), outlook: { address: inputs.outlook.value.trim() },
                gmail: { address: inputs.gmail.value.trim() }, todo: { server: inputs.todo.value.trim() } };
      if (!valid(c)){ err.textContent = "Your name and Outlook address are needed."; return; }
      b.disabled = true;
      var full = merge(c);
      ls(full);
      (db ? db.doc("desk/config").set(full) : Promise.resolve()).then(function(){
        wrap.remove(); start(full);
      }, function(){ b.disabled = false; err.textContent = "That did not save. Check your connection and try again."; });
    });
    wrap.appendChild(f); document.body.appendChild(wrap);
    setTimeout(function(){ try { inputs.ownerName.focus(); } catch (e){} }, 50);
  }

  /* the desk's own storage decides the settings; the copy on this device is only for when that does not answer */
  var cached = ls();
  var wc = window.claude;
  if (!wc || typeof wc.use !== "function"){ if (!started) start(valid(cached) ? cached : { ownerName: "Preview", outlook: { address: "preview@example.com" } }); return; }
  var timer = setTimeout(function(){ if (!started) start(cached || { ownerName: "Preview", outlook: { address: "preview@example.com" } }); }, valid(cached) ? 4000 : 10000);
  wc.use("db").then(function(db){
    if (!db){ clearTimeout(timer); if (!started){ if (valid(cached)) start(cached); else showSetup(null); } return; }
    db.doc("desk/config").get().then(function(snap){
      clearTimeout(timer);
      var c = snap && snap.exists ? snap.data() : null;
      if (valid(c)){
        var same = JSON.stringify(merge(c)) === JSON.stringify(cached ? merge(cached) : null);
        ls(merge(c));
        if (!started) start(c);
        else if (!same && typeof showNote === "function") showNote("Your desk settings changed. Close and reopen the desk to use them.");
      } else if (valid(cached)){ if (!started) start(cached); db.doc("desk/config").set(merge(cached)).catch(function(){}); }
      else if (!started) showSetup(db);
      /* tell the updater which version this desk runs */
      db.doc("desk/meta").get().then(function(m){
        var d = m && m.exists ? m.data() : {};
        if (!d || d.version !== DESK_VERSION) db.doc("desk/meta").set({ version: DESK_VERSION, seenAt: new Date().toISOString(), from: d && typeof d.version === "string" ? d.version : "" }).catch(function(){});
      }, function(){});
    }, function(){ clearTimeout(timer); if (!started){ if (valid(cached)) start(cached); else showSetup(db); } });
  }, function(){ clearTimeout(timer); if (!started){ if (valid(cached)) start(cached); else showSetup(null); } });
})();
