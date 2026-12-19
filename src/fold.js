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
    b.addEventListener("click", function(){ fold.map[it.id] = !isFolded(it); foldSave(); paint(); renderChips(); });
    r1.insertBefore(b, r1.firstChild);
    if (it.pin === true) r1.appendChild(el("span", "tag pin", "Pinned"));
    var due = parseDay(it.due);
    if (due) r1.appendChild(el("span", "due fold-due", "Due " + shortDay(due)));
    paint();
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
