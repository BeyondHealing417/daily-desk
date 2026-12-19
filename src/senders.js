  /* ---------- the sender list: who may be shown, and who Claude may draft for ----------
     One document per sender, senders/{id}, where id is "s-" and the first 32 hex characters of the
     SHA-256 of the lowercase address. Matching is always on the exact address, never a display name.
       approved    shown, and the sweep may draft a reply (when drafting is turned on)
       pending     new: shown only as the desk's privacy setting allows, never drafted, waiting for a decision
       restricted  never shown, never drafted, never asked about again. Its document keeps no address or
                   name, only the fingerprint, so the list can't be read as a list of clients.
     Only the person's own click approves or restricts. The page and the sweep may only add someone as pending. */
  var snd = { loaded: false, failed: false, byId: {}, ids: {}, hashing: {}, queued: {}, open: false, q: "" };
  function sndOn(){ return CONFIG.mail.autoDraft === "approved" || pvMode() === "approved"; }
  function hex(buf){ return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ("0" + b.toString(16)).slice(-2); }).join(""); }
  /* the fingerprint is computed once per address and kept; until it is ready the sender counts as unknown */
  function sndId(addr){
    var a = cleanEmail(addr); if (!a) return "";
    if (snd.ids[a]) return snd.ids[a];
    if (!snd.hashing[a] && window.crypto && crypto.subtle && window.TextEncoder){
      snd.hashing[a] = 1;
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(a)).then(function(b){
        snd.ids[a] = "s-" + hex(b).slice(0, 32);
        clearTimeout(snd.t); snd.t = setTimeout(function(){ if (live.started) queueProcess(); render(); }, 60);
      }, function(){});
    }
    return "";
  }
  /* resolves once these addresses can be judged, or after two seconds, when they still count as unknown */
  function sndReady(list){
    var end = Date.now() + 2000, want = (list || []).map(cleanEmail).filter(Boolean);
    return new Promise(function(done){ (function look(){ if (Date.now() > end || (snd.loaded && want.every(function(a){ return !!sndId(a); }))) done(); else setTimeout(look, 25); })(); });
  }
  /* "approved", "pending", "restricted", "unknown", or "wait" while the fingerprint is being made */
  function sndStatus(addr){
    if (!snd.loaded || !cleanEmail(addr)) return "wait";
    var id = sndId(addr); if (!id) return "wait";
    var d = snd.byId[id];
    return d && (d.status === "approved" || d.status === "pending" || d.status === "restricted") ? d.status : "unknown";
  }
  function sndLoad(docs, failed){
    snd.byId = {}; snd.failed = !!failed; snd.loaded = !failed;
    (docs || []).forEach(function(d){ if (d && /^s-[0-9a-f]{32}$/.test(d.id)) snd.byId[d.id] = d; });
    if (failed) showNote("The desk could not read your sender list, so no one counts as approved. Reopen the desk to try again.");
    if (pv.loaded) setPrivacy(pv.doc); else render();
  }
  function sndList(status){
    return Object.keys(snd.byId).map(function(k){ return snd.byId[k]; }).filter(function(d){ return !status || d.status === status; });
  }
  /* new senders wait for a decision; nothing already in the list is ever changed here */
  function sndQueue(addr, name, link){
    if (!state.db || !snd.loaded || !sndOn()) return;
    var a = cleanEmail(addr); if (!a || isMine(a) || ownDomains().indexOf(mailDomain(a)) > -1) return;
    var id = sndId(a); if (!id || snd.byId[id] || snd.queued[id]) return;
    snd.queued[id] = 1;
    /* with approved senders only, someone new may be a client: keep only the fingerprint and a link, never a name or address */
    var open = pvMode() !== "approved";
    var d = { email: open ? a : "", name: open ? String(name || "").replace(/<[^>]*>/g, "").trim().slice(0, 120) : "", link: open ? "" : safeUrl(link) || "",
              status: "pending", why: "new sender", by: "page", firstSeen: new Date().toISOString(), decidedAt: "" };
    state.db.doc("senders/" + id).set(d).then(function(){ snd.byId[id] = Object.assign({ id: id }, d); render(); }, function(){ delete snd.queued[id]; });
  }
  function sndDecide(addr, status, opts){
    opts = opts || {};
    var a = cleanEmail(addr), id = a ? (snd.ids[a] || "") : (opts.id || "");
    if (status === "approved" && !a && pvMode() === "approved") a = "";   /* approved from the queue: the address is filled in when their mail next arrives */
    if (!state.db || !id){ toast({ text: "That did not save: the desk is still getting ready. Try again in a moment.", tone: "warn" }); return; }
    var before = snd.byId[id] ? JSON.parse(JSON.stringify(snd.byId[id])) : null;
    var d = status === "restricted"
      ? { status: "restricted", by: "owner", why: "restricted by you", decidedAt: new Date().toISOString() }
      : { email: a || (before && before.email) || "", name: (before && before.name) || opts.name || "", link: status === "pending" && before ? before.link || "" : "", status: status, by: "owner",
          why: status === "approved" ? "approved by you" : "back to waiting", firstSeen: (before && before.firstSeen) || new Date().toISOString(), decidedAt: new Date().toISOString() };
    state.db.doc("senders/" + id).set(d).then(function(){
      snd.byId[id] = Object.assign({ id: id }, d); if (pv.loaded) setPrivacy(pv.doc); else render();
      var label = status === "approved" ? "Approved. Their mail shows on your desk" + (CONFIG.mail.autoDraft === "approved" ? " and Claude may draft replies to them." : ".")
                : status === "restricted" ? "Restricted. The desk keeps no name or address for them, only a fingerprint." : "Back to waiting.";
      if (opts.quiet) return;
      toast({ text: label, ms: 6000, action: { label: "Undo", run: function(){
        (before ? state.db.doc("senders/" + id).set(stripId(before)) : state.db.doc("senders/" + id).set({ email: pvMode() === "approved" ? "" : a, name: "", link: "", status: "pending", why: "new sender", by: "page", firstSeen: new Date().toISOString(), decidedAt: "" }))
          .then(function(){ snd.byId[id] = before || { id: id, email: a, status: "pending" }; if (pv.loaded) setPrivacy(pv.doc); else render(); }, function(){ showNote("The undo did not save. Change it in Settings."); });
      } } });
    }, function(){ showNote("That decision did not save. Check your connection and try again."); });
  }
  function stripId(d){ var o = {}; Object.keys(d).forEach(function(k){ if (k !== "id") o[k] = d[k]; }); return o; }
  /* Approve and Restrict, wherever a sender can be decided */
  function sndButtons(addr, acts, name, o){
    var st = sndStatus(addr);
    if (!(st === "pending" || st === "unknown") || !state.db) return;
    var ap = el("button", o && o.main ? "btn main" : "btn", o && o.label || "Approve sender"); ap.type = "button";
    ap.title = "Only for people who are not clients. Their email will show on your desk" + (CONFIG.mail.autoDraft === "approved" ? ", and Claude may draft replies to them." : ".");
    ap.addEventListener("click", function(){ ap.disabled = true; sndDecide(addr, "approved", { name: name }); });
    var rs = el("button", "btn line", "Restrict"); rs.type = "button";
    rs.title = "For clients, and anyone Claude should never draft for. The desk keeps no name or address for them.";
    rs.addEventListener("click", function(){ rs.disabled = true; sndDecide(addr, "restricted"); });
    acts.appendChild(ap); acts.appendChild(rs);
  }
  function sndIdButtons(id, acts){
    var ap = el("button", "btn", "Approve sender"); ap.type = "button"; ap.title = "Only for people who are not clients.";
    ap.addEventListener("click", function(){ ap.disabled = true; sndDecide("", "approved", { id: id }); });
    var rs = el("button", "btn line", "Restrict"); rs.type = "button"; rs.title = "For clients, and anyone Claude should never draft for.";
    rs.addEventListener("click", function(){ rs.disabled = true; sndDecide("", "restricted", { id: id }); });
    acts.appendChild(ap); acts.appendChild(rs);
  }
  /* an approved sender saved by fingerprint alone gets their address once their mail shows up */
  function sndBackfill(addr, name){
    var a = cleanEmail(addr), id = a && snd.ids[a], d = id && snd.byId[id];
    if (!d || d.status !== "approved" || d.email || !state.db) return;
    var n = stripId(d); n.email = a; n.name = n.name || String(name || "").slice(0, 120);
    state.db.doc("senders/" + id).set(n).then(function(){ snd.byId[id] = Object.assign({ id: id }, n); }, function(){});
  }
  /* on a waiting card: why there is no draft */
  function sndCardNote(it){
    if (CONFIG.mail.autoDraft !== "approved" || it.status === "done" || safeUrl(it.draftLink) || !it.from) return "";
    var st = sndStatus(it.from);
    return st === "approved" ? "" : st === "restricted" ? "No draft: this sender is restricted." : st === "wait" ? "" : "No draft: sender not approved yet.";
  }

  /* the queue on the Waiting page: opened on purpose, never shown on its own */
  function renderSnd(){
    var box = $("snd-q"); if (!box) return;
    var pend = sndList("pending").sort(function(a, b){ return String(b.firstSeen).localeCompare(String(a.firstSeen)); });
    box.hidden = !sndOn() || !pend.length; clear(box); if (box.hidden) return;
    var head = el("div", "snd-head");
    head.appendChild(el("div", "", ""));
    head.firstChild.appendChild(el("b", "", pend.length + (pend.length === 1 ? " new sender" : " new senders") + " waiting for a decision"));
    head.firstChild.appendChild(el("small", "", "Approve people who are not clients. Restrict clients and anyone Claude should never draft for."));
    var t = el("button", "btn", snd.open ? "Hide" : "Review"); t.type = "button"; t.setAttribute("aria-expanded", snd.open ? "true" : "false");
    t.addEventListener("click", function(){ snd.open = !snd.open; renderSnd(); });
    head.appendChild(t); box.appendChild(head);
    if (!snd.open) return;
    var ul = el("ul", "snd-list");
    pend.slice(0, 50).forEach(function(d){
      var li = el("li"), w = el("div");
      if (d.email){ w.appendChild(el("b", "", d.name || d.email)); if (d.name) w.appendChild(el("small", "", d.email)); }
      else { w.appendChild(el("b", "", "New sender")); w.appendChild(el("small", "", "First seen " + (parseDay(d.firstSeen) ? shortDay(parseDay(d.firstSeen)) : "recently") + ". Open the email to see who it is.")); }
      li.appendChild(w);
      var acts = el("div", "acts");
      if (safeUrl(d.link)) acts.appendChild(link("Open email", safeUrl(d.link), "btn line"));
      if (d.email) sndButtons(d.email, acts, d.name); else sndIdButtons(d.id, acts);
      li.appendChild(acts);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (pend.length > 50) box.appendChild(el("p", "fine", "Showing the newest 50. The rest are in Settings."));
  }
  /* Settings: the whole list, searchable, any decision can be changed */
  function renderSndSet(){
    var box = $("set-snd"); if (!box) return;
    clear(box);
    var a = $("set-draft"); if (a){
      clear(a);
      [["off", "Off"], ["approved", "Approved senders"]].forEach(function(o){ a.appendChild(segBtn(o[1], (CONFIG.mail.autoDraft === "approved" ? "approved" : "off") === o[0], function(){ saveMailSetting("autoDraft", o[0]); })); });
      placeThumb(a);
    }
    var all = sndList(), res = all.filter(function(d){ return d.status === "restricted"; }).length;
    var q = el("input"); q.type = "search"; q.placeholder = "Search approved and waiting senders"; q.value = snd.q; q.setAttribute("aria-label", "Search senders");
    q.addEventListener("input", function(){ snd.q = q.value; renderSndSet(); var n = $("set-snd").querySelector("input"); if (n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
    box.appendChild(q);
    box.appendChild(el("p", "fine", all.filter(function(d){ return d.status === "approved"; }).length + " approved, " + all.filter(function(d){ return d.status === "pending"; }).length + " waiting, " + res + " restricted. Restricted senders are kept only as fingerprints, so they can't be listed here."));
    var term = snd.q.trim().toLowerCase(), ul = el("ul", "snd-list");
    all.filter(function(d){ return d.status !== "restricted" && d.email && (!term || String(d.email).indexOf(term) > -1 || String(d.name || "").toLowerCase().indexOf(term) > -1); })
      .sort(function(x, y){ return String(x.email).localeCompare(String(y.email)); }).slice(0, 80).forEach(function(d){
        var li = el("li"), w = el("div");
        w.appendChild(el("b", "", d.name || d.email)); w.appendChild(el("small", "", (d.name ? d.email + ". " : "") + (d.status === "approved" ? "Approved" : "Waiting")));
        li.appendChild(w);
        var acts = el("div", "acts");
        if (d.status === "approved"){
          var back = el("button", "btn line", "Remove approval"); back.type = "button";
          back.addEventListener("click", function(){ sndDecide(d.email, "pending"); });
          var rs = el("button", "btn line", "Restrict"); rs.type = "button";
          rs.addEventListener("click", function(){ sndDecide(d.email, "restricted"); });
          acts.appendChild(back); acts.appendChild(rs);
        } else sndButtons(d.email, acts, d.name);
        li.appendChild(acts); ul.appendChild(li);
      });
    box.appendChild(ul);
  }
  function saveMailSetting(key, v){
    if (!state.db) return;
    state.db.doc("desk/config").get().then(function(s){
      var c = s && s.exists ? s.data() : null; if (!c) throw new Error("no settings");
      c = JSON.parse(JSON.stringify(c)); c.mail = c.mail || {}; c.mail[key] = v;
      return state.db.doc("desk/config").set(c);
    }).then(function(){
      CONFIG.mail[key] = v; store("desk.config", CONFIG);
      if (pv.loaded) setPrivacy(pv.doc); renderMailSet(); renderSndSet();
    }).catch(function(){ showNote("That change did not save. Check your connection and try again."); });
  }

