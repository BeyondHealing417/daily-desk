  /* ---------- to-dos: one list at a time, grouped by when they are due ---------- */
  function dayKey(){ var n = new Date(); return n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate()); }
  function doneCount(delta){
    var k = "desk.done." + dayKey(), n = +(store(k) || 0);
    if (delta){ n = Math.max(0, n + delta); store(k, n); }
    return n;
  }
  function shortList(l){ return l.own ? "Mine" : String(l.name || "").replace(/\s*-?\s*EOS To Do.*$/i, "").replace(/\s*To Dos?$/i, "").replace(/\s*List$/i, "").trim() || l.name; }
  function renderTodo(){
    var doc = live.todo || state.todo, box = $("todo-body"); clear(box);
    if (typeof renderTracker === "function") renderTracker();
    var lists = doc && Array.isArray(doc.lists) ? doc.lists : [];
    var now = new Date();
    var writes = !!(live.todoLive && live.todoEdit && live.mcp);
    if (!lists.some(function(l){ return l.id === live.todoTab; })) live.todoTab = lists[0] ? lists[0].id : "";
    var cur = lists.filter(function(l){ return l.id === live.todoTab; })[0];

    var tabs = $("todo-tabs"); clear(tabs); tabs.hidden = lists.length < 2;
    lists.forEach(function(l){
      var open = (l.tasks || []).filter(function(t){ return !t.done; }).length;
      var b = segBtn(shortList(l), l.id === live.todoTab, function(){ live.todoTab = l.id; live.editing = ""; renderTodo(); }, open || "");
      b.title = l.name + (l.behind ? ". Not refreshed just now, showing the last good copy." : "");
      tabs.appendChild(b);
    });
    placeThumb(tabs);

    var mine = lists.filter(function(l){ return l.own; })[0] || lists[0];
    var mineOpen = mine ? (mine.tasks || []).filter(function(t){ return !t.done; }) : [];
    var lateMine = mineOpen.filter(function(t){ var d = parseDay(t.due); return d && daysBetween(d, now) > 0; }).length;
    var dueNow = mineOpen.filter(function(t){ var d = parseDay(t.due); return d && daysBetween(d, now) >= 0; }).length;
    var doneN = doneCount(0), share = doneN + dueNow ? doneN / (doneN + dueNow) : 0;
    var rv = $("todo-ring").querySelector ? $("todo-ring").querySelector(".ring-v") : null;
    if (rv && rv.style) rv.style.strokeDashoffset = String(94.25 * (1 - share));
    $("todo-ring-n").textContent = doneN ? String(doneN) : "";
    $("todo-ring").title = doneN + " checked off today, " + dueNow + " still due on your list";
    $("todo-sub").textContent = !lists.length ? "" : mineOpen.length + " open on your list" + (lateMine ? ", " + lateMine + " overdue" : "");
    setCount("n-todo", mineOpen.length, lateMine > 0);

    function iconBtn(icon, label, run){
      var b = el("button", "tact"); b.type = "button"; b.appendChild(ico(icon)); b.setAttribute("data-tip", label.split(":")[0]); b.setAttribute("aria-label", label);
      b.addEventListener("click", function(ev){ if (ev && ev.stopPropagation) ev.stopPropagation(); run(b); });
      return b;
    }
    function row(t, list){
      var day = parseDay(t.due), diff = day ? daysBetween(now, day) : null, late = day && diff < 0 && !t.done;
      var can = writes && canWrite(list) && t.id;
      var li = el("li", "trow2" + (can ? "" : " nobox") + (t.done ? " done" : "") + (t.high && !t.done ? " high" : ""));
      if (can){
        var cb = el("input"); cb.type = "checkbox"; cb.checked = !!t.done;
        cb.setAttribute("aria-label", (t.done ? "Reopen: " : "Check off: ") + t.title);
        cb.addEventListener("change", function(){ setTask(list, t, cb.checked, cb); });
        li.appendChild(cb);
      }
      var body = el("div", "tmain");
      if (writes && t.id && !t.done && live.editing === t.id){ li.className += " editing"; body.appendChild(editForm(list, t)); li.appendChild(body); return li; }
      var nk = t.id || t.title, open = !!(live.noteOpen && live.noteOpen[nk]);
      var tbd = /^Owner TBD:/i.test(t.title);
      var tt = el("button", "tt" + (open ? " full" : ""), tbd ? stripOwner(t.title) : t.title);
      if (tbd) tt.insertBefore(el("em", "otbd", "Owner TBD"), tt.firstChild);
      tt.type = "button"; tt.setAttribute("aria-expanded", open ? "true" : "false");
      tt.setAttribute("data-tip-wide", open ? "" : "Click to show the whole to-do" + (t.note ? " and its notes" : ""));
      tt.addEventListener("click", function(){ live.noteOpen = live.noteOpen || {}; live.noteOpen[nk] = !live.noteOpen[nk]; renderTodo(); });
      if (open) li.className += " expanded";
      body.appendChild(tt);
      var meta = el("div", "tmeta");
      if (t.done) meta.appendChild(el("span", "", "Checked off just now"));
      else if (day) meta.appendChild(el("span", "tdue" + (late ? " late" : diff === 0 ? " today" : ""), diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : late ? (-diff) + (diff === -1 ? " day late" : " days late") : shortDay(day)));
      if (t.high && !t.done) meta.appendChild(el("span", "timp", "Important"));
      if (t.note && !open) meta.appendChild(el("span", "", "Notes"));
      if (!t.done && t.tr){
        if (t.tr.steps.length || t.tr.stage !== "not_started") meta.appendChild(miniBar(t));
        if (t.tr.forTask){
          var fl = lists.filter(function(x){ return x.id === t.tr.forTask.list; })[0];
          meta.appendChild(el("span", "wfor", (fl ? shortList(fl) : "Someone") + " is waiting on this"));
        }
        waitsOn(t).slice(0, 1).forEach(function(w){ meta.appendChild(el("span", "wtext", "Waiting on " + w.who)); });
      }
      if (!t.done && (list.own || /unassigned/i.test(list.name || ""))) mlBadges(t).forEach(function(b){ meta.appendChild(b); });
      if (meta.firstChild) body.appendChild(meta);
      if (open && t.note) body.appendChild(noteBox(t.note));
      li.appendChild(body);
      if (!t.done){
        var acts = el("div", "tacts");
        if (list.own && writes && t.id && t.tr && !tr.off){
          var pb = iconBtn("play", "Put in play: work it in the tracker above", function(){ putInPlay(t, true); });
          pb.className += " playb"; acts.appendChild(pb);
        }
        acts.appendChild(focusBtn({ text: t.title, itemId: "todo:" + (t.id || t.title), link: "" }));
        if (writes && t.id) acts.appendChild(iconBtn("pen", "Edit name and due date", function(){ live.editing = t.id; renderTodo(); }));
        acts.appendChild(iconBtn("copy", "Copy for Claude: a brief to paste into a new chat", function(b){
          clip({ set textContent(v){ if (v === "Copied") toast({ text: "Copied. Paste it into a new Claude chat.", ms: 2600 }); } }, taskBrief(list, t), body, "Copy for Claude");
        }));
        li.appendChild(acts);
      }
      return li;
    }
    var folds = store("desk.tg") || {}, CAP = 5, wide = (box.clientWidth || 0) > 700;
    live.tgAll = live.tgAll || {};
    if (!lists.length){
      if (live.todoBusy || !state.loaded){ ["", "w60", "w40"].forEach(function(c){ box.appendChild(el("div", "skel " + c)); }); }
      else box.appendChild(el("div", "empty", "Your lists appear here once the desk can reach the To Do connector."));
    } else if (cur){
      var groups = [["Overdue", [], "late"], ["Today", []], ["This week", []], ["Later", []], ["No date", []], ["Done", []]];
      (cur.tasks || []).filter(function(t){ return !(cur.own && t.tr && t.tr.inPlay && !t.done); }).forEach(function(t){
        var d = parseDay(t.due), diff = d ? daysBetween(now, d) : null;
        var g = t.done ? 5 : diff === null ? 4 : diff < 0 ? 0 : diff === 0 ? 1 : diff <= 7 ? 2 : 3;
        groups[g][1].push(t);
      });
      groups.forEach(function(g){ g[1].sort(function(a, b){ return (waitedOn(b) ? 1 : 0) - (waitedOn(a) ? 1 : 0); }); });
      var any = false, total = (cur.tasks || []).length;
      groups.forEach(function(g, gi){
        if (!g[1].length) return; any = true;
        var key = g[0], isOpen = folds[key] !== undefined ? !!folds[key] : (wide || gi <= 1 || gi === 5 || total <= 8);
        var sec = el("section", "tg " + (g[2] || "") + (isOpen ? " open" : ""));
        var h = el("button", "tg-h"); h.type = "button"; h.setAttribute("aria-expanded", isOpen ? "true" : "false");
        h.appendChild(ico("right")); h.appendChild(el("span", "", g[0])); h.appendChild(el("em", "", g[1].length));
        h.addEventListener("click", function(){ folds[key] = !isOpen; store("desk.tg", folds); renderTodo(); });
        sec.appendChild(h);
        if (isOpen){
          var allKey = cur.id + "|" + key, showAll = !!live.tgAll[allKey] || g[1].length <= CAP + 1;
          var ul = el("ul", "trows"); (showAll ? g[1] : g[1].slice(0, CAP)).forEach(function(t){ ul.appendChild(row(t, cur)); }); sec.appendChild(ul);
          if (!showAll){
            var more = el("button", "tg-more", "Show " + (g[1].length - CAP) + " more"); more.type = "button";
            more.addEventListener("click", function(){ live.tgAll[allKey] = true; renderTodo(); });
            sec.appendChild(more);
          }
        }
        box.appendChild(sec);
      });
      if (!any) box.appendChild(el("div", "empty", "Nothing open on this list."));
    }

    $("todo-f").hidden = !(writes && cur && cur.id);
    if (!$("todo-f").hidden){
      $("todo-in").placeholder = cur.own ? "Add a to-do" : "Suggest a to-do for " + shortList(cur);
      if (!$("todo-due").value) $("todo-due").value = weekOut();
    }
    clear($("todo-h")); $("todo-h").appendChild(document.createTextNode("To-dos"));
    var at = doc && doc.at ? new Date(doc.at) : null, stamp = at && !isNaN(at) ? shortDay(at) + ", " + clock(at) : "";
    var msg = "";
    if (live.todoBusy && !live.todoQuiet) msg = "Reading To Do";
    else if (live.todoLive && writes) msg = cur && cur.behind ? "Microsoft did not answer for this list just now. Showing its last good copy." : "";
    else if (live.todoLive) msg = "Read only right now: the dashboard's Microsoft connection needs reconnecting.";
    else if (lists.length) msg = "Saved copy from " + stamp + ". Changes are off until the desk can reach the To Do connector.";
    if (!live.todoLive && !(live.todoBusy && !live.todoQuiet) && live.started){
      if (!live.mcp) msg += " This view has no connector access.";
      else if (live.todoErr) msg += " The connector answered: " + live.todoErr + ". " + (live.todoDiag || "");
    }
    $("todo-fresh").textContent = msg; $("todo-fresh").hidden = !msg;
    $("todo-eos").hidden = !!((live.todoLive && writes) || (live.todoBusy && !live.todoQuiet) || !live.started);
    if (typeof renderHealth === "function") renderHealth();
  }

