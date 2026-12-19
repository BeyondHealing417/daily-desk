  /* ---------- fold cards on Waiting on you ----------
     A caret on each card's top row. Folded, a card shows only that row, with its due date moved up
     beside the wait. The desk remembers each card on this device. "Fold all" sets what new cards do;
     priority 1 and pinned cards always start open, so the urgent ones never hide. */
  var fold = { map: null, all: false };
  function foldLoad(){
    if (fold.map) return;
    var m = store("desk.cardFolds"); fold.map = m && typeof m === "object" && !Array.isArray(m) ? m : {};
    fold.all = store("desk.cardFoldAll") === true;
  }
  function foldSave(){ store("desk.cardFolds", fold.map); store("desk.cardFoldAll", fold.all); }
  function foldStartsOpen(it){ return it.priority === 1 || it.pin === true; }
  function isFolded(it){
    foldLoad();
    if (fold.map[it.id] !== undefined) return fold.map[it.id] === true;
    return fold.all && !foldStartsOpen(it);
  }
  function foldCard(c, it, r1){
    var who = it.masked ? "this email" : (it.who || "this email");
    var b = el("button", "fold-b"); b.type = "button"; b.appendChild(ico("right"));
    function paint(){
      var f = isFolded(it);
      c.classList.toggle("folded", f);
      b.setAttribute("aria-expanded", f ? "false" : "true");
      b.setAttribute("aria-label", (f ? "Show" : "Hide") + " details for " + who);
    }
    b.addEventListener("click", function(){
      fold.map[it.id] = !isFolded(it); foldSave(); paint(); renderChips();
      if (!isFolded(it) && c.__read) c.__read(true);   /* opening a card by hand brings the email with it */
    });
    r1.insertBefore(b, r1.firstChild);
    if (it.pin === true) r1.appendChild(el("span", "tag pin", "Pinned"));
    var due = parseDay(it.due);
    if (due) r1.appendChild(el("span", "due fold-due", "Due " + shortDay(due)));
    paint();
    cardRead(c, it);
  }
  /* read the whole email on the card, without leaving the desk. Private and sensitive mail is never
     fetched here: the reader runs the same privacy check as the rest of the desk and refuses what fails it.
     The text is held only while the desk is open; nothing is saved. */
  var mailUi = { open: {}, text: {}, why: {}, busy: {} };
  function cardRead(c, it){
    if (it.masked || it.sensitive || !live.mcp || typeof cardMail !== "function") return;
    var f = cardMail(it); if (!f) return;
    var box = el("div", "card-mail"), tg = el("button", "mail-tg"), lab = el("span"), body = el("div", "mail-body");
    tg.type = "button"; tg.appendChild(ico("right")); tg.appendChild(lab); box.appendChild(tg); box.appendChild(body);
    function paint(){
      var on = !!mailUi.open[it.id];
      tg.setAttribute("aria-expanded", on ? "true" : "false"); lab.textContent = on ? "Hide the email" : "Read the email here";
      clear(body); body.hidden = !on; if (!on) return;
      if (mailUi.text[it.id] !== undefined){ var p = el("pre", "", mailUi.text[it.id] || "This email has no text."); p.tabIndex = 0; p.setAttribute("aria-label", "The email from " + (it.who || "this sender")); body.appendChild(p); }
      else body.appendChild(el("p", "fine", mailUi.busy[it.id] ? "Reading the email" : mailUi.why[it.id] || ""));
    }
    function load(){
      if (mailUi.text[it.id] !== undefined || mailUi.busy[it.id]) return;
      mailUi.busy[it.id] = 1; delete mailUi.why[it.id]; paint();
      readMail(f).then(function(m){ mailUi.text[it.id] = String(m.text || "").replace(/\n{3,}/g, "\n\n").trim(); }, function(e){
        mailUi.why[it.id] = String((e && e.code) || "") === "private" ? "This one is kept off the desk. Open the email to read it." : "The email could not be read here just now. Open the email to read it.";
      }).then(function(){ delete mailUi.busy[it.id]; paint(); });
    }
    c.__read = function(on){ mailUi.open[it.id] = on; paint(); if (on) load(); };
    tg.addEventListener("click", function(){ c.__read(!mailUi.open[it.id]); });
    var acts = c.querySelector ? c.querySelector(".acts") : null;
    if (acts) c.insertBefore(box, acts); else c.appendChild(box);
    paint(); if (mailUi.open[it.id]) load();
  }
  /* the switch beside the filters: one press folds or opens every card in view */
  function foldSwitch(box, open){
    foldLoad(); if (!box) return; clear(box);
    if (!open.length) return;
    /* cards that start open do not count toward the label, or it would never change to "Open all" */
    var rest = open.filter(function(i){ return !foldStartsOpen(i); });
    var anyOpen = (rest.length ? rest : open).some(function(i){ return !isFolded(i); });
    var b = el("button", "btn line fold-all", anyOpen ? "Fold all" : "Open all"); b.type = "button";
    b.addEventListener("click", function(){
      fold.all = anyOpen; fold.map = {};
      if (anyOpen) open.forEach(function(i){ if (foldStartsOpen(i)) fold.map[i.id] = false; });
      foldSave(); renderChips(); renderList();
    });
    box.appendChild(b);
  }
  /* forget cards that are no longer on the board */
  function foldPrune(){
    foldLoad();
    var live2 = {}, changed = false; state.items.forEach(function(i){ live2[i.id] = 1; });
    Object.keys(fold.map).forEach(function(k){ if (!live2[k]){ delete fold.map[k]; changed = true; } });
    if (changed) foldSave();
  }
  /* pinned cards sit above everything, then priority, then the longest wait */
  function boardOrder(a, b){
    return ((b.pin === true) - (a.pin === true)) || (a.priority || 3) - (b.priority || 3) || String(a.received).localeCompare(String(b.received));
  }
