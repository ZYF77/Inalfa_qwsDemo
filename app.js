/* QWS quote shell. Editing a cell updates that block only. Profit stays on the version. */
(function () {
  var Q = window.QWS;
  var KEY = "qws-web-session-v3";
  var KIND = { prep: 0, start: 1, s1: 2, pm1: 3, s2: 4, pm2: 5, profit: 6, quote: 7 };
  var S;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function blank(v) { return String(v == null ? "" : v).trim() === ""; }
  function num(v) {
    var n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  }
  function money2(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function money4(n) { return (Math.round(n * 10000) / 10000).toFixed(4); }
  function intStr(n) { return String(Math.round(n)); }
  function yearOr(map, y, fallback) {
    if (map && !blank(map[y])) return map[y];
    return fallback;
  }
  var TODAY = "2026-12-04";
  function dueKind(due) {
    if (!due) return "far";
    if (String(due) < TODAY) return "over";
    var t = Date.parse(TODAY + "T00:00:00Z");
    var d = Date.parse(String(due) + "T00:00:00Z");
    if (isNaN(t) || isNaN(d)) return "far";
    var days = Math.round((d - t) / 86400000);
    return days <= 7 ? "near" : "far";
  }
  function dueBadge(due, withWord) {
    var kind = dueKind(due);
    var word = kind === "over" ? "已超期" : (kind === "near" ? "临近" : "还早");
    return '<span class="due-badge is-' + kind + '"><span class="mono">' + esc(due || "—") + "</span>" + (withWord === false ? "" : " " + word) + "</span>";
  }
  function boardDue(due) {
    if (dueKind(due) === "far") return '<span class="due-plain mono">' + esc(due || "—") + "</span>";
    return dueBadge(due);
  }
  function quotedAmount(p) {
    if (!p || liveStage(p) < 7) return null;
    var ver = latestVer(p);
    if (!ver || !externalOn(p.id, ver.id)) return null;
    if (ver.metrics && ver.metrics.price != null && String(ver.metrics.price) !== "") {
      var n = Number(ver.metrics.price);
      return { label: "净报价", text: isNaN(n) ? String(ver.metrics.price) : n.toFixed(2) };
    }
    var vol = bag(p.id, ver.id);
    var base = vol && vol.volume ? vol.volume.basePrice : "";
    if (blank(base)) return null;
    var b = Number(base);
    return { label: "基价", text: isNaN(b) ? String(base) : b.toFixed(2) };
  }
  // Volume & Price，只算本页输入带得动的行。量纲列沿用种子的千件。
  // internal[y] = round(customer[y] × pct[y] / 100)，空年比例用默认。
  // maxCap 千件 = round(周产能件 × 工作周 / 1000)，空年用默认。
  // 累计内部 = 内部量纲从头加到本年。
  // 年降后基价：第一年 = 起点基价；其后 = 上年基价 × (1 − LTA % on Base Price / 100)。
  // 净报价 = 年降后基价 × (1 − LTA % on Quoted Sales Price / 100)。
  // 收入千元 = round(净报价 × 内部量纲千件)。
  function volumeCalc(v) {
    v = v || {};
    var years = v.years || [];
    var internal = {};
    var cumulative = {};
    var maxCap = {};
    var baseAfter = {};
    var ltaBaseAmt = {};
    var net = {};
    var ltaNetAmt = {};
    var revenue = {};
    var run = 0;
    var custSum = 0;
    var intSum = 0;
    var maxSum = 0;
    var prev = num(v.basePrice);
    years.forEach(function (y, i) {
      var cust = num(v.customer && v.customer[y]);
      var pct = num(yearOr(v.internalPct, y, v.internalPctDefault));
      var inn = Math.round(cust * pct / 100);
      var cap = num(yearOr(v.capWeek, y, v.capWeekDefault));
      var wk = num(yearOr(v.weeks, y, v.weeksDefault));
      var mx = Math.round(cap * wk / 1000);
      internal[y] = intStr(inn);
      maxCap[y] = intStr(mx);
      run += inn;
      cumulative[y] = intStr(run);
      custSum += cust;
      intSum += inn;
      maxSum += mx;
      var rateB = num(v.ltaBase && v.ltaBase[y]) / 100;
      var base = i === 0 ? prev : prev * (1 - rateB);
      var cutB = i === 0 ? 0 : prev * rateB;
      baseAfter[y] = money2(base);
      ltaBaseAmt[y] = money2(cutB);
      prev = base;
      var rateN = num(v.ltaNet && v.ltaNet[y]) / 100;
      net[y] = money2(base * (1 - rateN));
      ltaNetAmt[y] = money2(base * rateN);
      revenue[y] = intStr(Math.round(base * (1 - rateN) * inn));
    });
    return {
      customerTotal: intStr(custSum),
      internalTotal: intStr(intSum),
      maxTotal: intStr(maxSum),
      internal: internal,
      cumulative: cumulative,
      maxCap: maxCap,
      baseAfter: baseAfter,
      ltaBaseAmt: ltaBaseAmt,
      net: net,
      ltaNetAmt: ltaNetAmt,
      revenue: revenue
    };
  }
  // 单件材料 = Bom Quantity × Final Quoted Price；摊销类型含「件价」时再加 Tooling Amortization Amount。
  // 本页没有分年采购单价，各年采购成本等于这一单件合计。
  function materialUnit(r) {
    if (!r || (blank(r.qty) && blank(r.quote))) return null;
    var amort = String(r.toolType || "").indexOf("件价") >= 0 ? num(r.toolAmt) : 0;
    return num(r.qty) * num(r.quote) + amort;
  }
  // 单件分钟 = Operators × Cycle Time in seconds / 60。
  function laborMinutes(o) {
    if (!o || (blank(o.operators) && blank(o.seconds))) return null;
    return num(o.operators) * num(o.seconds) / 60;
  }
  // 现场服务单件 = Factor × Annual Cost/FTE / (内部量纲千件 × 1000)。
  function onsiteFor(f, y, vol) {
    var hasF = f.factor && !blank(f.factor[y]);
    var hasC = f.fte && !blank(f.fte[y]);
    var inn = num(vol.internal && vol.internal[y]);
    if ((!hasF && !hasC) || !inn) return "";
    return money2(num(hasF ? f.factor[y] : 0) * num(hasC ? f.fte[y] : 0) / (inn * 1000));
  }
  function project(id) { return Q.projects.filter(function (p) { return p.id === id; })[0]; }
  function versionsOf(p) {
    if (!p) return [];
    if (S && S.verMeta && S.verMeta[p.id] && S.verMeta[p.id].length) return S.verMeta[p.id];
    return p.versions || [];
  }
  function bag(pid, verId) {
    var id = verId;
    if (!id) {
      var p = project(pid);
      var ver = p && versionOf(p);
      id = ver && ver.id;
    }
    if (S && S.verForms && S.verForms[pid] && id && S.verForms[pid][id]) return S.verForms[pid][id];
    return S.forms[pid];
  }
  function personName(id) {
    var hit = Q.people.filter(function (p) { return p.id === id; })[0];
    return hit ? hit.name : "";
  }
  function roleName(id) {
    var hit = Q.roles.filter(function (r) { return r.id === id; })[0];
    return hit ? hit.name : id;
  }
  function latestVer(p) {
    return versionsOf(p).filter(function (v) { return v.latest; })[0] || versionsOf(p)[0];
  }
  function versionOf(p) {
    if (!p) return null;
    var id = S && S.ver ? S.ver[p.id] : "";
    var vs = versionsOf(p);
    return vs.filter(function (v) { return v.id === id; })[0] || latestVer(p);
  }
  function clampStage(n) {
    if (n > 7) return 7;
    if (n < 0 || isNaN(n)) return 0;
    return n;
  }
  function stageFor(p, ver) {
    if (!p) return 0;
    ver = ver || versionOf(p);
    var id = ver && ver.id;
    if (id && S.verStage && S.verStage[p.id] && typeof S.verStage[p.id][id] === "number") {
      return clampStage(S.verStage[p.id][id]);
    }
    var n = p.currentStage;
    var extra = S.reached && S.reached[p.id];
    if (typeof extra === "number" && extra > n) n = extra;
    return clampStage(n);
  }
  function stageOf(p) { return stageFor(p, p && versionOf(p)); }
  function liveStage(p) { return stageFor(p, latestVer(p)); }
  function stageLabel(s) {
    if (!s) return "";
    if (s.id === "approve") return "推进与报价";
    return s.name;
  }
  function pad2(i) {
    var n = i + 1;
    return (n < 10 ? "0" : "") + n;
  }
  function externalOf(p) {
    if (!p) return false;
    var ver = versionOf(p);
    if (ver && S.verExternal && S.verExternal[p.id] && Object.prototype.hasOwnProperty.call(S.verExternal[p.id], ver.id)) {
      return !!S.verExternal[p.id][ver.id];
    }
    return !!S.external[p.id];
  }
  function externalOn(pid, verId) {
    if (verId && S.verExternal && S.verExternal[pid] && Object.prototype.hasOwnProperty.call(S.verExternal[pid], verId)) {
      return !!S.verExternal[pid][verId];
    }
    var p = project(pid);
    if (!verId && p) return externalOf(p);
    return !!(S.external && S.external[pid]);
  }
  function profitOf(p) {
    var v = versionOf(p);
    if (!v || !v.profit) return null;
    if (v.hasProfit) return v.profit;
    if (S.verProfit && S.verProfit[p.id] && S.verProfit[p.id][v.id]) return v.profit;
    if (S.verMeta && S.verMeta[p.id] && S.verMeta[p.id].length) return null;
    if (S.profitOn && S.profitOn[p.id]) return v.profit;
    return null;
  }
  function sideReady(side) {
    if (!side || !side.v || !side.p || !side.v.metrics) return false;
    if (side.v.hasProfit) return true;
    if (S.verProfit && S.verProfit[side.p.id] && S.verProfit[side.p.id][side.v.id]) return !!side.v.profit;
    if (S.verMeta && S.verMeta[side.p.id] && S.verMeta[side.p.id].length) return false;
    return !!(S.profitOn && S.profitOn[side.p.id] && side.v.profit);
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function verControl(p, opts) {
    opts = opts || {};
    var ver = opts.ver || versionOf(p);
    if (!p || !ver) return "";
    var key = opts.which ? "c:" + opts.which : "p:" + p.id;
    var open = S.verOpen === key;
    var which = opts.which ? ' data-which="' + esc(opts.which) + '"' : "";
    var change = opts.change || "ver";
    var options = versionsOf(p).map(function (v) {
      var mark = v.latest ? '<span class="latest-mark">最新</span>' : "";
      return '<button type="button" class="ver-opt' + (v.id === ver.id ? " is-on" : "") + '" role="option" data-act="ver-pick" data-change="' + change + '" data-pid="' + esc(p.id) + '"' + which + ' data-ver="' + esc(v.id) + '" aria-selected="' + (v.id === ver.id ? "true" : "false") + '">' + esc(v.label) + mark + "</button>";
    }).join("");
    var badge = ver.latest ? '<span class="latest-mark">最新</span>' : "";
    return '<div class="ver-menu' + (open ? " is-open" : "") + '"><button type="button" class="ver-btn" aria-haspopup="listbox" aria-expanded="' + (open ? "true" : "false") + '" aria-label="版本" data-act="ver-toggle" data-key="' + esc(key) + '"><span class="mist">版本</span><b>' + esc(ver.label) + "</b>" + badge + '</button>' + (open ? '<div class="ver-pop" role="listbox">' + options + "</div>" : "") + "</div>";
  }
  function cornerFill(hash, label) {
    return '<button type="button" class="btn btn-sm corner" data-act="go" data-hash="' + hash + '">' + esc(label || "填写") + "</button>";
  }
  function confirmBar(p, stage) {
    if (!p || stage !== stageOf(p)) return "";
    if ((stage === 0 || stage === 1) && stageGapCount(p.id, stage) === 0) {
      return '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="confirm-stage" data-next="' + (stage + 1) + '">确认本阶段</button></div>';
    }
    if (stage === 4) {
      return '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="enter-pm2">进入 PM 确认 2</button></div>';
    }
    return "";
  }
  function drawer(open, anim, html) {
    var cls = "drawer" + (open && !anim ? " is-open" : "") + (anim ? " will-open" : "");
    return '<div class="' + cls + '"><div class="drawer-inner">' + html + "</div></div>";
  }
  function slideTo(pid, next, title, text, opts) {
    var p = project(pid);
    if (!p || S._sliding) return;
    var cur = stageOf(p);
    opts = opts || {};
    if (next <= cur || next > 7 || cur >= 7) return;
    function commit() {
      S._sliding = false;
      if (!S.verStage) S.verStage = {};
      if (!S.verStage[pid]) S.verStage[pid] = {};
      var live = versionOf(p);
      if (live) S.verStage[pid][live.id] = next;
      if (!S.reached) S.reached = {};
      S.reached[pid] = next;
      if (opts.profit) {
        if (S.verMeta && S.verMeta[pid] && S.verMeta[pid].length && live) {
          if (!S.verProfit) S.verProfit = {};
          if (!S.verProfit[pid]) S.verProfit[pid] = {};
          S.verProfit[pid][live.id] = true;
          var meta = S.verMeta[pid].filter(function (v) { return v.id === live.id; })[0];
          if (meta) {
            meta.hasProfit = true;
            if (!meta.profit) {
              var prior = S.verMeta[pid].filter(function (v) { return v.profit && v.id !== live.id; })[0];
              var seed = (p.versions || []).filter(function (v) { return v.profit; })[0];
              meta.profit = clone((prior && prior.profit) || (seed && seed.profit) || null);
              if (!meta.metrics && seed && seed.metrics) meta.metrics = clone(seed.metrics);
              if (!meta.modules && seed && seed.modules) meta.modules = clone(seed.modules);
            }
          }
        } else {
          if (!S.profitOn) S.profitOn = {};
          S.profitOn[pid] = true;
        }
      }
      if (!S.freshMark) S.freshMark = {};
      S.freshMark[pid] = true;
      S.seen[pid] = false;
      S._bandFrom = cur;
      S._bandTo = next;
      S._reveal = "rise";
      pushEvent(pid, title, text);
      S.look = next;
      save();
      go("#/p/" + pid + "/s/" + next);
    }
    if (opts.collapse && !reducedMotion()) {
      var main = document.querySelector(".main");
      if (main) {
        S._sliding = true;
        main.style.overflow = "hidden";
        main.style.maxHeight = main.scrollHeight + "px";
        main.style.transition = "max-height 320ms ease, opacity 320ms ease";
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            main.style.maxHeight = "0px";
            main.style.opacity = "0";
          });
        });
        setTimeout(commit, 340);
        return;
      }
    }
    S._sliding = true;
    commit();
  }
  function dig(root, path, create) {
    var bits = String(path || "").split(".");
    var cur = root;
    var i;
    for (i = 0; i < bits.length - 1; i++) {
      var k = bits[i];
      if (cur[k] == null) {
        if (!create) return null;
        cur[k] = /^\d+$/.test(bits[i + 1]) ? [] : {};
      }
      cur = cur[k];
    }
    return { parent: cur, key: bits[bits.length - 1] };
  }
  function setPath(root, path, value) {
    var hit = dig(root, path, true);
    if (hit) hit.parent[hit.key] = value;
  }
  function delPath(root, path) {
    var hit = dig(root, path, false);
    if (!hit || hit.parent == null) return;
    if (Array.isArray(hit.parent)) hit.parent.splice(Number(hit.key), 1);
    else delete hit.parent[hit.key];
  }

  function fresh() {
    var state = {
      v: 3, role: "pm",
      seen: { faw: true, bhmc: true, bmw: true, fot: true, bb: false, gwm: false, caf: true, chery: true, byd: false, nio: true, honda: false, geely: true, saic: true },
      verOpen: "",
      ver: {}, forms: {}, external: {}, events: {}, ui: {}, picking: "",
      compare: { left: "faw@v2", right: "faw@v1", open: "" },
      reached: {}, profitOn: {}, freshMark: {}, picker: "",
      verMeta: {}, verForms: {}, verStage: {}, verExternal: {}, verProfit: {},
      look: 0, view: "todo", projectId: "", inputKind: "", inputMod: "", lastProject: "", focus: ""
    };
    Q.projects.forEach(function (p) {
      var vs = p.versions || [];
      var latest = vs.filter(function (v) { return v.latest; })[0] || vs[0];
      state.ver[p.id] = latest ? latest.id : "v1";
      state.forms[p.id] = clone(p.forms);
      state.external[p.id] = p.id === "bhmc";
      state.events[p.id] = [];
    });
    return state;
  }
  function load() {
    var base = fresh();
    try {
      var raw = sessionStorage.getItem(KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (!saved || saved.v !== 3 || !saved.forms) return base;
      Q.projects.forEach(function (p) {
        if (!saved.forms[p.id]) saved.forms[p.id] = base.forms[p.id];
        if (!saved.events[p.id]) saved.events[p.id] = [];
        if (saved.external[p.id] == null) saved.external[p.id] = false;
        if (!saved.ver[p.id]) saved.ver[p.id] = base.ver[p.id];
        if (!saved.seen) saved.seen = {};
        if (saved.seen[p.id] == null) saved.seen[p.id] = base.seen[p.id];
      });
      saved.focus = "";
      saved.verOpen = "";
      saved.ui = {};
      if (!saved.compare) saved.compare = base.compare;
      if (!saved.ui) saved.ui = {};
      if (!saved.role) saved.role = "pm";
      if (!saved.reached) saved.reached = {};
      if (!saved.profitOn) saved.profitOn = {};
      if (!saved.freshMark) saved.freshMark = {};
      if (!saved.verMeta) saved.verMeta = {};
      if (!saved.verForms) saved.verForms = {};
      if (!saved.verStage) saved.verStage = {};
      if (!saved.verExternal) saved.verExternal = {};
      if (!saved.verProfit) saved.verProfit = {};
      saved.picker = "";
      return saved;
    } catch (e) {
      return base;
    }
  }
  function save() {
    var data = {};
    Object.keys(S).forEach(function (k) {
      if (k === "focus" || k === "picker" || k === "verOpen" || k === "ui" || k.charAt(0) === "_") return;
      data[k] = S[k];
    });
    sessionStorage.setItem(KEY, JSON.stringify(data));
  }

  function devFilled(f) {
    var any = false;
    (f.direct || []).forEach(function (row) {
      Object.keys(row.year || {}).forEach(function (y) { if (!blank(row.year[y])) any = true; });
    });
    (f.locations || []).forEach(function (loc) {
      Object.keys(loc.hours || {}).forEach(function (role) {
        Object.keys(loc.hours[role] || {}).forEach(function (y) {
          if (!blank(loc.hours[role][y])) any = true;
        });
      });
    });
    return any;
  }
  function capexRows(f) {
    var rows = [];
    Q.capexGroups.forEach(function (g) { rows = rows.concat((f.groups && f.groups[g.id]) || []); });
    return rows;
  }
  function moduleGaps(meta, f) {
    if (!f) return ["还没有这块"];
    if (meta.id === "material") {
      if (!f.rows.length) return ["还没有零件行"];
      var gaps = [];
      if (f.rows.some(function (r) { return blank(r.pn); })) gaps.push("Part Number");
      if (f.rows.some(function (r) { return blank(r.qty); })) gaps.push("Bom Quantity");
      if (f.rows.some(function (r) { return blank(r.pack); })) gaps.push("Type of packaging");
      if (f.rows.some(function (r) { return blank(r.toolCash); })) gaps.push("Tooling cash investment amount");
      return gaps;
    }
    if (meta.id === "labor") {
      var lg = [];
      if (!f.ops.length || f.ops.some(function (o) { return blank(o.name) || blank(o.operators) || blank(o.seconds); })) lg.push("Labor Operation");
      if (blank(f.oee)) lg.push("OEE %");
      return lg;
    }
    if (meta.id === "capex") {
      var cg = [];
      if (blank(f.strategy)) cg.push("Manufacturing Strategy description");
      var ok = capexRows(f).some(function (r) { return !blank(r.desc) && !blank(r.qty); });
      if (!ok) cg.push("还没有设备行");
      return cg;
    }
    if (meta.id === "dev") return devFilled(f) ? [] : ["Hours per Location"];
    if (meta.id === "reimb") {
      var rg = [];
      if (!f.cats.length || f.cats.some(function (c) { return blank(c.type); })) rg.push("Type of Reimbursement");
      if (!f.cats.length || f.cats.some(function (c) { return blank(c.pieces); })) rg.push("Reimbursed Pieces");
      if (blank(f.q1)) rg.push("Will Inalfa provide quick savings");
      return rg;
    }
    if (meta.id === "pre") {
      var pg = [];
      if (blank(f.launchClass)) pg.push("Launch classification");
      if (blank(f.serviceEng)) pg.push("Service engineer");
      if (blank(f.rework)) pg.push("Rework at Customer");
      if (blank(f.extTrain)) pg.push("External training");
      if (blank(f.travel)) pg.push("Inalfa travel cost to line supplier");
      return pg;
    }
    if (meta.id === "cons") {
      if (!f.rows.length) return ["还没有辅料行"];
      var ug = [];
      if (f.rows.some(function (r) { return blank(r.name); })) ug.push("Item Name");
      if (f.rows.some(function (r) { return blank(r.qty); })) ug.push("Quantity");
      return ug;
    }
    if (meta.id === "ship") {
      var sg = [];
      (f.lines || []).forEach(function (l) { if (blank(l.value)) sg.push(l.name); });
      if (!(f.lines || []).length) sg.push("还没有物流样例");
      return sg;
    }
    return [];
  }
  function moduleStarted(meta, f) {
    if (!f) return false;
    if (meta.id === "material") return f.rows.length > 0;
    if (meta.id === "labor") return f.ops.length > 0 || !blank(f.oee);
    if (meta.id === "capex") return !blank(f.strategy) || capexRows(f).length > 0;
    if (meta.id === "dev") return devFilled(f);
    if (meta.id === "reimb") return f.cats.some(function (c) { return !blank(c.type) || !blank(c.pieces); }) || !blank(f.q1);
    if (meta.id === "pre") return !blank(f.launchClass) || !blank(f.trainMonths) || !blank(f.serviceEng);
    if (meta.id === "cons") return f.rows.length > 0;
    if (meta.id === "ship") return (f.lines || []).some(function (l) { return !blank(l.value); });
    return false;
  }
  function block(id, role, name, href, gaps, started) {
    return { id: id, role: role, name: name, href: href, gaps: gaps, started: !!started || gaps.length === 0 };
  }
  function blocksFor(pid, stage, verId) {
    var b = bag(pid, verId);
    var p = project(pid);
    if (!b || !p) return [];
    if (stage === 0) {
      return [
        ["general", "sales", "一般信息", "一般信息"],
        ["dates", "pm", "关键日期", "关键日期"],
        ["product", "rd", "产品开发", "产品开发"],
        ["finance", "pm", "财务", "财务"],
        ["supply", "buy", "供应链", "供应链"]
      ].map(function (g) {
        var gaps = [];
        Q.prepSchema.forEach(function (f) {
          if (f.group !== g[3] || !f.req || f.kind !== "in") return;
          if (blank(b.prep[f.key])) gaps.push(f.en);
        });
        var started = Q.prepSchema.some(function (f) {
          return f.group === g[3] && f.kind === "in" && !blank(b.prep[f.key]);
        });
        return block(g[0], g[1], g[2], "#/p/" + pid + "/in/prep", gaps, started);
      });
    }
    if (stage === 1) {
      var gaps = [];
      Q.roles.forEach(function (r) { if (blank(b.assign[r.id])) gaps.push(r.name); });
      var started = Q.roles.some(function (r) { return !blank(b.assign[r.id]); });
      return [block("assign", "pm", "角色指派", "#/p/" + pid + "/in/start", gaps, started)];
    }
    if (stage === 2) {
      var v = b.volume;
      var vg = [];
      (v.years || []).forEach(function (y) { if (blank(v.customer[y])) vg.push("Customer Planning Volume " + y); });
      if (blank(v.internalPctDefault)) vg.push("Internal Planning Volume %");
      if (blank(v.capWeekDefault)) vg.push("Max Unit Capacity per week");
      if (blank(v.weeksDefault)) vg.push("Work Weeks per year");
      if (blank(v.basePrice)) vg.push("Base Price (including LTA)");
      var vs = (v.years || []).some(function (y) { return !blank(v.customer[y]); }) || !blank(v.basePrice);
      return [block("vp", "sales", "Volume & Price", "#/p/" + pid + "/in/s1", vg, vs)];
    }
    if (stage === 3 || stage === 5) {
      var which = stage === 3 ? "pm1" : "pm2";
      var items = which === "pm1" ? Q.pm1Items : Q.costModules;
      var g2 = [];
      items.forEach(function (it) { if (!b[which][it.id]) g2.push(it.name); });
      var st = items.some(function (it) { return !!b[which][it.id]; });
      return [block(which, "pm", which === "pm1" ? "PM 确认 1" : "PM 确认 2", "#/p/" + pid + "/in/" + which, g2, st)];
    }
    if (stage === 4) {
      return Q.costModules.map(function (meta) {
        var gaps = moduleGaps(meta, b[meta.id]);
        return block(meta.id, meta.role, meta.name, "#/p/" + pid + "/in/s2/" + meta.id, gaps, moduleStarted(meta, b[meta.id]));
      });
    }
    if (stage === 7) {
      var qg = externalOn(pid, verId) ? [] : ["尚未确认对外报价"];
      return [block("quote", "sales", "确认对外报价", "#/p/" + pid + "/in/quote", qg, true)];
    }
    return [];
  }
  function stageGapCount(pid, stage, verId) {
    return blocksFor(pid, stage, verId).reduce(function (n, b) { return n + b.gaps.length; }, 0);
  }
  function moduleStats(meta, f) {
    if (!f) return { filled: 0, total: 1 };
    if (meta.id === "material") {
      if (!f.rows.length) return { filled: 0, total: 1 };
      var filled = 0;
      f.rows.forEach(function (r) {
        if (!blank(r.pn)) filled++;
        if (!blank(r.qty)) filled++;
        if (!blank(r.pack)) filled++;
        if (!blank(r.toolCash)) filled++;
      });
      return { filled: filled, total: f.rows.length * 4 };
    }
    if (meta.id === "labor") {
      var ops = f.ops || [];
      var lf = 0;
      var lt = Math.max(ops.length, 1) * 3 + 1;
      if (!ops.length) lf = 0;
      else ops.forEach(function (o) {
        if (!blank(o.name)) lf++;
        if (!blank(o.operators)) lf++;
        if (!blank(o.seconds)) lf++;
      });
      if (!blank(f.oee)) lf++;
      return { filled: lf, total: lt };
    }
    if (meta.id === "capex") {
      var cf = 0;
      if (!blank(f.strategy)) cf++;
      if (capexRows(f).some(function (r) { return !blank(r.desc) && !blank(r.qty); })) cf++;
      return { filled: cf, total: 2 };
    }
    if (meta.id === "dev") return { filled: devFilled(f) ? 1 : 0, total: 1 };
    if (meta.id === "reimb") {
      var rf = 0;
      if (f.cats.length && f.cats.every(function (c) { return !blank(c.type); })) rf++;
      if (f.cats.length && f.cats.every(function (c) { return !blank(c.pieces); })) rf++;
      if (!blank(f.q1)) rf++;
      return { filled: rf, total: 3 };
    }
    if (meta.id === "pre") {
      var keys = ["launchClass", "serviceEng", "rework", "extTrain", "travel"];
      var pf = keys.filter(function (k) { return !blank(f[k]); }).length;
      return { filled: pf, total: keys.length };
    }
    if (meta.id === "cons") {
      if (!f.rows.length) return { filled: 0, total: 1 };
      var uf = 0;
      f.rows.forEach(function (r) {
        if (!blank(r.name)) uf++;
        if (!blank(r.qty)) uf++;
      });
      return { filled: uf, total: f.rows.length * 2 };
    }
    if (meta.id === "ship") {
      var lines = f.lines || [];
      if (!lines.length) return { filled: 0, total: 1 };
      return { filled: lines.filter(function (l) { return !blank(l.value); }).length, total: lines.length };
    }
    return { filled: 0, total: 1 };
  }
  function stageStats(pid, stage, verId) {
    var b = bag(pid, verId);
    if (!b) return { filled: 0, total: 1 };
    if (stage === 0) {
      var total = 0;
      var filled = 0;
      Q.prepSchema.forEach(function (f) {
        if (!f.req || f.kind !== "in") return;
        total++;
        if (!blank(b.prep[f.key])) filled++;
      });
      return { filled: filled, total: total || 1 };
    }
    if (stage === 1) {
      return {
        filled: Q.roles.filter(function (r) { return !blank(b.assign[r.id]); }).length,
        total: Q.roles.length
      };
    }
    if (stage === 2) {
      var v = b.volume || {};
      var years = v.years || [];
      var sf = 0;
      years.forEach(function (y) { if (!blank(v.customer[y])) sf++; });
      if (!blank(v.internalPctDefault)) sf++;
      if (!blank(v.capWeekDefault)) sf++;
      if (!blank(v.weeksDefault)) sf++;
      if (!blank(v.basePrice)) sf++;
      return { filled: sf, total: years.length + 4 };
    }
    if (stage === 3 || stage === 5) {
      var which = stage === 3 ? "pm1" : "pm2";
      var items = which === "pm1" ? Q.pm1Items : Q.costModules;
      return {
        filled: items.filter(function (it) { return b[which][it.id]; }).length,
        total: items.length
      };
    }
    if (stage === 4) {
      var mf = 0;
      var mt = 0;
      Q.costModules.forEach(function (m) {
        var st = moduleStats(m, b[m.id]);
        mf += st.filled;
        mt += st.total;
      });
      return { filled: mf, total: mt || 1 };
    }
    if (stage === 6) {
      var p6 = project(pid);
      var ver = verId ? versionsOf(p6).filter(function (item) { return item.id === verId; })[0] : versionOf(p6);
      var show = false;
      if (ver && ver.hasProfit && ver.profit) show = true;
      else if (ver && S.verProfit && S.verProfit[pid] && S.verProfit[pid][ver.id] && ver.profit) show = true;
      else if (!verId && profitOf(p6)) show = true;
      return show ? { filled: 1, total: 1 } : { filled: 0, total: 1 };
    }
    return externalOn(pid, verId) ? { filled: 1, total: 1 } : { filled: 0, total: 1 };
  }
  function stagePct(pid, stage, verId) {
    var st = stageStats(pid, stage, verId);
    if (!st.total) return 0;
    return Math.round(100 * st.filled / st.total);
  }
  function stageState(pid, stage) {
    var blocks = blocksFor(pid, stage);
    var n = blocks.reduce(function (sum, b) { return sum + b.gaps.length; }, 0);
    if (!blocks.length) {
      var p = project(pid);
      if (stage === 6 && p && !profitOf(p)) return "尚未出结果";
      return "已齐";
    }
    if (!n) return "已齐";
    if (blocks.some(function (b) { return b.started; })) return "进行中 · 缺 " + n + " 项";
    return "缺 " + n + " 项";
  }
  function gapPhrase(gaps) {
    if (gaps.length === 1) return gaps[0];
    return "还有 " + gaps.length + " 项";
  }

  function hashParts() {
    var raw = location.hash || "#/todo";
    try { raw = decodeURIComponent(raw); } catch (e) { /* keep */ }
    return raw.replace(/^#\/?/, "").split("/").filter(Boolean);
  }
  function sideExists(key) {
    var bits = String(key || "").split("@");
    var p = project(bits[0]);
    return !!(p && versionsOf(p).some(function (v) { return v.id === bits[1]; }));
  }
  function readHash() {
    var prev = S.view;
    S.picker = "";
    S._overlay = "";
    var parts = hashParts();
    var head = parts[0] || "todo";
    if (head === "todo" || head === "board" || head === "flow") {
      S.view = head === "flow" ? "board" : head;
      if (head === "flow") S._overlay = "flow";
    } else if (head === "compare") {
      S.view = "compare";
      if (parts[1]) S.compare.left = parts[1];
      if (parts[2]) S.compare.right = parts[2];
      S.compare.open = parts[3] || "";
      if (!sideExists(S.compare.left)) S.compare.left = "faw@v2";
      if (!sideExists(S.compare.right)) S.compare.right = "faw@v1";
    } else if (head === "p" && project(parts[1])) {
      var fromOutside = prev !== "project" && prev !== "input";
      S.projectId = parts[1];
      if (fromOutside) {
        S.seen[parts[1]] = true;
        if (S.freshMark) S.freshMark[parts[1]] = false;
      }
      S.lastProject = parts[1];
      var p = project(parts[1]);
      if (parts[2] === "in") {
        S.view = "input";
        S.inputKind = parts[3] || "prep";
        S.inputMod = parts[4] || "";
        S.look = KIND[S.inputKind];
        if (S.look == null) S.look = stageOf(p);
      } else {
        S.view = "project";
        var look = parts[2] === "s" ? Number(parts[3]) : stageOf(p);
        if (isNaN(look) || look < 0 || look > 7 || look > stageOf(p)) look = stageOf(p);
        S.look = look;
      }
    } else S.view = "todo";
    if (S.view !== "input" || S.inputKind !== "start") S.picking = "";
  }
  function go(hash) {
    var cur = location.hash || "";
    try { cur = decodeURIComponent(cur); } catch (e) { /* keep */ }
    if (cur !== hash) location.hash = hash;
    else render();
  }
  function onHash() { readHash(); save(); render(); }

  function shell(inner) {
    function nav(label, hash, view) {
      var on = S.view === view ? ' aria-current="page"' : "";
      return '<button type="button" class="btn btn-sm"' + on + ' data-act="go" data-hash="' + hash + '">' + label + "</button>";
    }
    var compareHash = "#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : "");
    var roles = Q.roles.map(function (r) {
      var on = S.role === r.id ? ' aria-current="true"' : "";
      return '<button type="button" class="btn btn-sm"' + on + ' data-act="role" data-role="' + r.id + '">' + esc(r.name) + "</button>";
    }).join("");
    return ''
      + '<header class="topbar"><button type="button" class="brand" data-act="go" data-hash="#/todo"><span class="brand-code">QWS</span><span class="brand-name">报价</span></button>'
      + '<nav class="nav">' + nav("待办", "#/todo", "todo") + nav("工作台", "#/board", "board") + nav("对比", compareHash, "compare") + "</nav>"
      + '<div class="whoami" role="group" aria-label="当前身份"><span class="mist">当前身份</span>' + roles + "</div>"
      + '<button type="button" class="btn btn-sm" data-act="reset">重置本次浏览</button></header>'
      + '<main class="page">' + inner + "</main>" + overlays();
  }

  function viewTodo() {
    var items = [];
    Q.projects.forEach(function (p) {
      var ver = latestVer(p);
      var stage = liveStage(p);
      blocksFor(p.id, stage, ver && ver.id).forEach(function (b) {
        if (b.role !== S.role || !b.gaps.length) return;
        items.push({ p: p, ver: ver, b: b, stage: stage });
      });
    });
    var list = items.map(function (it) {
      var person = personName(bag(it.p.id).assign[it.b.role]) || roleName(it.b.role);
      return '<button type="button" class="todo" data-act="go" data-latest="1" data-hash="' + it.b.href + '"><b>' + esc(it.p.short) + "</b><span class=\"code\">" + esc(it.p.code) + "</span><span>" + esc(it.ver.label) + " · " + esc(it.b.name) + " · " + esc(gapPhrase(it.b.gaps)) + "</span>" + whoChips([person]) + '<span class="todo-meta">' + dueBadge(it.p.due) + '<span class="stage-badge">' + esc(stageLabel(Q.stages[it.stage])) + "</span></span></button>";
    }).join("");
    return '<header class="page-head"><div><h1>待办</h1><p class="lede">只列出当前身份在各项目最新版本、当前这一步里还没做完的块。</p></div><button type="button" class="btn btn-sm" data-act="overlay" data-overlay="flow">流程说明</button></header>'
      + '<div class="todo-list">' + (list || '<p class="empty">这一身份此刻没有待办。</p>') + "</div>";
  }

  function ringSvg(pct, opts) {
    opts = opts || {};
    var size = opts.size || 36;
    var stroke = opts.stroke || 3;
    var r = (size - stroke) / 2;
    var mid = size / 2;
    var c = 2 * Math.PI * r;
    var pcent = Math.max(0, Math.min(100, Number(pct) || 0));
    var offset = c * (1 - pcent / 100);
    var center = opts.center != null && opts.center !== "" ? '<text x="' + mid + '" y="' + mid + '" text-anchor="middle" dominant-baseline="central">' + esc(opts.center) + "</text>" : "";
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true">'
      + '<circle class="ring-track" cx="' + mid + '" cy="' + mid + '" r="' + r.toFixed(2) + '" />'
      + '<circle class="ring-val" cx="' + mid + '" cy="' + mid + '" r="' + r.toFixed(2) + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 ' + mid + " " + mid + ')" />'
      + center + "</svg>";
  }
  function checkSvg() {
    return '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6l4.2 4.2L19 7.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function ownerNames(p, stage) {
    var seen = {};
    var names = [];
    blocksFor(p.id, stage).forEach(function (b) {
      if (seen[b.role]) return;
      seen[b.role] = true;
      names.push(personName(bag(p.id).assign[b.role]) || roleName(b.role));
    });
    if (!names.length) {
      if (stage === 6) names.push(personName(bag(p.id).assign.pm) || "PM");
      else if (stage === 7) names.push(personName(bag(p.id).assign.sales) || "销售");
    }
    return names;
  }
  function stageOwners(p, stage) {
    var names = ownerNames(p, stage);
    return names.length ? names.join("、") : "未指派";
  }
  function whoChips(names) {
    names = (names || []).filter(function (n) { return n; });
    function chip(full, text) {
      return '<span class="who" title="' + esc(full) + '">' + esc(text) + "</span>";
    }
    if (!names.length) return '<span class="who-row">' + chip("未指派", "未指派") + "</span>";
    var html = names.slice(0, 3).map(function (n) {
      return chip(n, n.length > 2 ? n.slice(0, 2) : n);
    }).join("");
    if (names.length > 3) html += chip(names.slice(3).join("、"), "+" + (names.length - 3));
    return '<span class="who-row">' + html + "</span>";
  }
  function flowCopy() {
    return [
      ["报价准备", "左右两列写下项目和参数。汇率矩阵只读，放在两列下面。"],
      ["报价启动", "六个角色用芯片定人。定下来的名字留在芯片上。"],
      ["一阶段输入", "Volume & Price。上面是总览，下面是年份。定价和年降只在这一步改。"],
      ["PM 确认 1", "放行检查。勾选立刻写入推进记录，不拦别的页面。"],
      ["二阶段成本", "材料、人工、CAPEX、研发、补偿、投产前、辅料，加上沿用的物流样例卡。"],
      ["PM 确认 2", "再做一次放行检查，仍写进同一条推进记录。"],
      ["盈利分析", "看合计、从哪一年开始盈利、瀑布和年份表。样例数不随填写变化。"],
      ["推进与报价", "确认是否对外报价。确认之后，动作旁边盖一枚黑印。这一步是推进，不是审批流。"]
    ];
  }
  function viewBoard() {
    var pcts = [];
    var quotedN = 0;
    var approvalN = 0;
    var archivedN = 0;
    Q.projects.forEach(function (p) {
      var ver = latestVer(p);
      var stage = liveStage(p);
      var ext = !!(ver && externalOn(p.id, ver.id));
      pcts.push(stagePct(p.id, stage, ver && ver.id));
      if (quotedAmount(p)) quotedN += 1;
      if (ext) archivedN += 1;
      else if (stage >= 5) approvalN += 1;
    });
    var avg = pcts.length ? Math.round(pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length) : 0;
    function kpi(label, num, zh) {
      return '<article class="kpi"><div class="mist">' + label + '</div><div class="mono">' + num + '</div><div class="zh">' + zh + "</div></article>";
    }
    var kpis = '<div class="kpi-row board-kpis">'
      + kpi("在走项目", Q.projects.length, "每个项目只占当前这一栏")
      + kpi("平均填写进度", avg + "%", "按各项目当前阶段")
      + kpi("已对外报价", quotedN, "已确认且能看到价格")
      + kpi("进入审批", approvalN, "PM 确认 2 之后，还没对外")
      + kpi("已归档", archivedN, "已确认对外，这一轮走完")
      + "</div>";
    var lanes = Q.stages.map(function (s, i) {
      var here = Q.projects.filter(function (p) { return liveStage(p) === i; });
      var cards = here.map(function (p) {
        var ver = latestVer(p);
        var pct = stagePct(p.id, i, ver && ver.id);
        var price = quotedAmount(p);
        var fresh = (!S.seen[p.id] || (S.freshMark && S.freshMark[p.id])) ? '<span class="fresh">未点开</span>' : "";
        var priceHtml = price ? '<span class="lane-price"><span class="mist">' + esc(price.label) + '</span> <b class="mono">' + esc(price.text) + "</b></span>" : "";
        return '<button type="button" class="lane-card" data-act="go" data-latest="1" data-hash="#/p/' + p.id + '">'
          + '<span class="lane-top"><b>' + esc(p.short) + "</b>" + ringSvg(pct, { size: 28, stroke: 3, center: String(pct) }) + "</span>"
          + '<span class="code">' + esc(p.code) + "</span>"
          + '<span class="lane-ver">' + esc(ver ? ver.label : "") + (ver && ver.latest ? ' <span class="latest-mark">最新</span>' : "") + "</span>"
          + whoChips(ownerNames(p, i))
          + boardDue(p.due)
          + priceHtml
          + fresh
          + "</button>";
      }).join("");
      return '<section class="lane"><header class="lane-head"><b>' + esc(s.short) + '</b><span class="lane-count">' + here.length + "</span></header>"
        + (cards || '<p class="lane-empty">这一栏没有项目</p>') + "</section>";
    }).join("");
    return '<header class="page-head"><div><h1>工作台</h1><p class="lede">按最新版本的当前阶段分栏。每个项目只出现一次。点卡片进入这一步。</p></div><button type="button" class="btn btn-sm" data-act="overlay" data-overlay="flow">流程说明</button></header>'
      + kpis + '<div class="lane-wrap"><div class="lanes">' + lanes + "</div></div>";
  }
  function stepper(p) {
    var cur = stageOf(p);
    var look = S.view === "project" ? S.look : -1;
    var steps = Q.stages.map(function (s, i) {
      var walked = i < cur;
      var now = i === cur;
      var pct = stagePct(p.id, i);
      var sub = "未开始";
      var nodeInner = "<span class=\"node-num\">" + pad2(i) + "</span>";
      var cls = "step is-future";
      if (s.state === "reject") cls += " is-reject";
      if (s.state === "hold") cls += " is-hold";
      if (walked) {
        cls = "step is-done";
        sub = "已完成";
        nodeInner = checkSvg();
      } else if (now) {
        cls = "step is-now";
        sub = "进行中 " + pct + "%";
        nodeInner = ringSvg(pct, { size: 36, stroke: 3, center: pad2(i) });
      }
      if (look === i && i < cur) {
        cls += " is-looking";
        sub = "回看";
      }
      var label = stageLabel(s);
      var tip = "负责人：" + stageOwners(p, i) + "。开始时间未记录。完成时间未记录。";
      var conn = i < Q.stages.length - 1 ? '<i class="conn' + (i < cur ? " is-walked" : "") + '"></i>' : "";
      var node = i > cur
        ? '<div class="node" aria-disabled="true" title="' + esc(tip) + '">' + nodeInner + "</div>"
        : '<button type="button" class="node" data-act="look" data-i="' + i + '" title="' + esc(tip) + '" aria-label="' + esc(label + "，" + sub) + '">' + nodeInner + "</button>";
      return '<li class="' + cls + '"><div class="step-node-row"><div class="step-col">' + node + '<span class="step-name">' + esc(label) + '</span><span class="step-sub">' + esc(sub) + "</span></div>" + conn + "</div></li>";
    }).join("");
    return '<div class="rail-bar"><ol class="stepper">' + steps + '</ol><div class="rail-tools">'
      + '<button type="button" class="btn btn-sm" data-act="overlay" data-overlay="flow">流程说明</button>'
      + '<button type="button" class="btn btn-sm" data-act="overlay" data-overlay="log">推进记录</button>'
      + "</div></div>";
  }
  function prepBits(p) {
    var f = bag(p.id).prep;
    return [f.customerName || "客户未填", f.plant || "工厂未填", "SOP " + (f.sop || "未填") + " / EOP " + (f.eop || "未填"), f.currency || "币种未填"];
  }
  function summaryShort(p, stage) {
    if (stage === 0) return prepBits(p).join(" · ");
    if (stage === 1) {
      var n = Q.roles.filter(function (r) { return bag(p.id).assign[r.id]; }).length;
      return "已指派 " + n + "/6";
    }
    if (stage === 2) return "基价 " + (bag(p.id).volume.basePrice || "未填") + " · 客户量纲 " + volumeCalc(bag(p.id).volume).customerTotal;
    if (stage === 3 || stage === 5) {
      var which = stage === 3 ? "pm1" : "pm2";
      var items = which === "pm1" ? Q.pm1Items : Q.costModules;
      var done = items.filter(function (it) { return bag(p.id)[which][it.id]; }).length;
      return done + "/" + items.length + " 已勾";
    }
    if (stage === 4) return "各模块样例合计不随填写变化";
    if (stage === 6) {
      var pr = profitOf(p);
      return pr ? "样例 EBIT " + pr.ebit + "%，从 " + pr.profitFrom + " 年开始盈利" : "尚未出结果";
    }
    return externalOf(p) ? "已对外" : "还没确认对外报价";
  }
  function whoLine(p) {
    var seen = {};
    var names = [];
    blocksFor(p.id, stageOf(p)).forEach(function (b) {
      if (!b.gaps.length || seen[b.role]) return;
      seen[b.role] = true;
      names.push(personName(bag(p.id).assign[b.role]) || roleName(b.role));
    });
    return names.length ? names.join("、") + "在做。" : "";
  }
  function logList(p) {
    var curStage = stageOf(p);
    var items = [];
    var i;
    for (i = 0; i < curStage; i++) {
      var n = stageGapCount(p.id, i);
      items.push("<li><strong>" + esc(stageLabel(Q.stages[i])) + "</strong>" + (n ? "还有 " + n + " 项空着。" : "已做完。") + '<span class="mist">' + esc(summaryShort(p, i)) + "</span></li>");
    }
    var cur = stageGapCount(p.id, curStage);
    var extra = cur ? whoLine(p) : summaryShort(p, curStage);
    items.push("<li><strong>" + esc(stageLabel(Q.stages[curStage])) + "</strong>" + (cur ? "进行中，缺 " + cur + " 项。" : "进行中，这一步已齐。") + '<span class="mist">' + esc(extra) + "</span></li>");
    (S.events[p.id] || []).forEach(function (ev) {
      items.push("<li><strong>" + esc(ev.title) + "</strong>" + esc(ev.text) + "</li>");
    });
    return "<ol>" + items.join("") + "</ol>";
  }
  function flowOverlay() {
    var cards = flowCopy().map(function (c) {
      return '<article class="flow-card"><h3>' + esc(c[0]) + "</h3><p>" + esc(c[1]) + "</p></article>";
    }).join("");
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card" role="dialog" aria-modal="true" aria-label="流程说明"><h2>流程说明</h2><p class="hint">这八步不绑在某一个项目上。点外面或按 Esc 关闭。</p><div class="flow-grid">' + cards + "</div></div></div>";
  }
  function logOverlay() {
    var p = project(S.projectId) || (S.lastProject && project(S.lastProject));
    if (!p) return "";
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card log-pop" role="dialog" aria-modal="true" aria-label="推进记录"><h2>推进记录</h2>' + logList(p) + "</div></div>";
  }
  function overlays() {
    var html = "";
    if (S._overlay === "flow") html += flowOverlay();
    if (S._overlay === "log") html += logOverlay();
    if (S.view === "compare") html += comparePop();
    return html;
  }
  function statusSentence(p) {
    var cur = stageOf(p);
    var name = stageLabel(Q.stages[cur]);
    var n = stageGapCount(p.id, cur);
    var ver = versionOf(p);
    var head = "正在看 " + ver.label + "。";
    if (cur === 7 && externalOf(p)) return head + " 停在「推进与报价」。已确认对外报价。";
    if (!n) return head + " 停在「" + name + "」。这一步已齐。";
    return head + " 停在「" + name + "」。缺 " + n + " 项。";
  }
  function projHead(p) {
    var cur = stageOf(p);
    var back = "";
    if (S.view === "input") back = '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/s/" + cur + '">返回当前阶段</button>';
    else if (S.look !== cur) back = '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/s/" + cur + '">回到当前步</button>';
    var rollback = cur > 0 ? '<button type="button" class="btn btn-sm" data-act="rollback">回退到上一阶段</button>' : "";
    return '<header class="proj-head"><div class="id-line"><p class="code">' + esc(p.code) + "</p><h1>" + esc(p.name) + "</h1>" + verControl(p) + '<p class="now-step">当前阶段 ' + esc(stageLabel(Q.stages[cur])) + '</p><p class="due-line">报价提交截止 ' + dueBadge(p.due, false) + "</p></div><div class=\"actions\">" + '<button type="button" class="btn btn-sm" data-act="new-round">按最新版开新一轮</button>' + rollback + back + "</div></header>";
  }
  function isPastView(p) {
    if (!p || (S.view !== "project" && S.view !== "input")) return false;
    var stage = S.view === "input" ? KIND[S.inputKind] : S.look;
    if (stage == null || isNaN(stage)) return false;
    return stage < stageOf(p);
  }
  function frame(p, inner) {
    var reveal = S._reveal === "rise" && !reducedMotion() ? " is-revealing" : "";
    S._reveal = "";
    var pinVol = S.view === "input" && S.inputKind === "s2";
    var ro = isPastView(p) ? " is-readonly" : "";
    return '<div class="sticky-stack">' + projHead(p) + stepper(p) + (pinVol ? volSummaryHtml(p) : "") + '</div><div class="work"><div class="main' + reveal + ro + '">' + inner + "</div></div>";
  }
  function fillBtn(pid, hash, label) {
    return '<p><button type="button" class="btn btn-sm" data-act="go" data-hash="' + hash + '">' + label + "</button></p>";
  }
  function gapList(blocks) {
    var items = [];
    blocks.forEach(function (b) {
      b.gaps.forEach(function (g) {
        items.push('<li><i class="mark" title="缺输入"></i> ' + esc(b.name) + " · " + esc(g) + "</li>");
      });
    });
    if (!items.length) return "<p>这一步已齐。</p>";
    return '<ul class="gaps">' + items.join("") + "</ul>";
  }

  function fieldHtml(f, value) {
    var mark = f.req && f.kind === "in" && blank(value) ? ' <i class="mark" title="缺输入"></i>' : "";
    var star = f.req ? " *" : "";
    var label = '<span class="en">' + esc(f.en) + star + mark + '</span><span class="zh">' + esc(f.zh) + "</span>";
    if (f.kind === "ro") return '<div class="field">' + label + '<p class="ro">' + esc(value || f.sample || "—") + "</p></div>";
    if (f.kind === "over") {
      return '<div class="field">' + label + '<p class="ro">默认 ' + esc(f.sample || "—") + '</p><input data-bind="prep.' + f.key + '" data-focus="prep.' + f.key + '" value="' + esc(value || "") + '" aria-label="' + esc(f.en) + ' 覆盖" /></div>';
    }
    return '<label class="field">' + label + '<input data-bind="prep.' + f.key + '" data-focus="prep.' + f.key + '" value="' + esc(value || "") + '" aria-label="' + esc(f.en) + '" /></label>';
  }
  function prepForm(p) {
    var values = bag(p.id).prep;
    function col(side, title) {
      var html = "<h2>" + title + "</h2>";
      var group = "";
      var buf = [];
      function flush() {
        if (!group) return;
        html += '<section class="group"><h3>' + esc(group) + "</h3>" + buf.join("") + "</section>";
        buf = [];
      }
      Q.prepSchema.forEach(function (f) {
        if (f.side !== side) return;
        if (f.group !== group) { flush(); group = f.group; }
        buf.push(fieldHtml(f, values[f.key]));
      });
      flush();
      return html;
    }
    return '<div class="split-2"><div>' + col("left", "项目") + '</div><div>' + col("right", "参数") + '</div></div>'
      + '<p class="hint">(*) Mandatory。 (1) Only Program Controlling can modify this value with RMT approval。 (2) Only choose if Intra/inter。</p>'
      + fxTable();
  }
  function fxTable() {
    var head = "<tr><th class=\"sticky\">Ex-rates</th>" + Q.fx.cols.map(function (c) { return '<th class="num">' + esc(c) + "</th>"; }).join("") + "</tr>";
    var body = Q.fx.rows.map(function (row) {
      return '<tr><th class="sticky">' + esc(row[0]) + "</th>" + row[1].map(function (n) { return '<td class="num ro">' + esc(n) + "</td>"; }).join("") + "</tr>";
    }).join("");
    return '<section class="fx-wrap"><h2>Ex-rates</h2><p class="hint">' + esc(Q.fx.caption) + '</p><div class="year-scroll"><table class="fx-table">' + head + body + "</table></div></section>";
  }
  function startForm(p) {
    var a = bag(p.id).assign;
    var cards = Q.roles.map(function (r) {
      var name = personName(a[r.id]);
      var open = S.picking === r.id;
      var cls = "role-card" + (open ? " is-editing" : "") + (name ? " is-set" : "");
      var pool = "";
      if (open) {
        pool = '<div class="chips">' + Q.people.filter(function (per) { return per.dept === r.dept; }).map(function (per) {
          return '<button type="button" class="chip" data-act="assign" data-role="' + r.id + '" data-person="' + per.id + '">' + esc(per.name) + "</button>";
        }).join("") + '<button type="button" class="chip" data-act="assign" data-role="' + r.id + '" data-person="">空出</button></div>';
      }
      return '<div class="' + cls + '"><button type="button" data-act="pick" data-role="' + r.id + '"><span class="zh">' + esc(r.name) + '</span><b>' + esc(name || "未指定") + "</b></button>" + pool + "</div>";
    }).join("");
    return '<p class="lede">点开一枚芯片，再点一个人名。正在改的那一枚用蓝标，定下来之后只留字重。</p><div class="role-grid">' + cards + "</div>";
  }

  function yCells(years, map, path, ro, label) {
    return years.map(function (y) {
      var v = map && map[y] != null ? map[y] : "";
      if (ro) return '<td class="num ro" data-y="' + y + '">' + esc(v || "—") + "</td>";
      return '<td><input class="num" data-bind="' + path + "." + y + '" data-focus="' + path + "." + y + '" value="' + esc(v) + '" aria-label="' + esc(label + " " + y) + '" /></td>';
    }).join("");
  }
  function sticky(en, zh, missing) {
    return '<th class="sticky"><span class="en">' + esc(en) + (missing ? ' <i class="mark" title="缺输入"></i>' : "") + '</span><span class="zh">' + esc(zh) + "</span></th>";
  }
  function stickyCalc(en, zh) {
    return '<th class="sticky"><span class="en">' + esc(en) + ' <span class="calc-tag">计算</span></span><span class="zh">' + esc(zh) + "</span></th>";
  }
  function volumeForm(p) {
    var v = bag(p.id).volume;
    var years = v.years || [];
    var sample = v.sample || {};
    var c = volumeCalc(v);
    function hand(en, zh, map, path, leadPath, leadVal, missing) {
      var lead = leadPath ? '<td><input class="num" data-bind="' + leadPath + '" data-focus="' + leadPath + '" value="' + esc(leadVal || "") + '" aria-label="' + esc(en) + ' 默认" /></td>' : "<td class=\"ro\">—</td>";
      return "<tr>" + sticky(en, zh, missing) + lead + yCells(years, map, path, false, en) + "</tr>";
    }
    function cellsOf(map) {
      return years.map(function (y) {
        var val = map && map[y] != null && String(map[y]) !== "" ? map[y] : "—";
        return '<td class="num ro" data-y="' + y + '">' + esc(val) + "</td>";
      }).join("");
    }
    function sumOf(map, asInt) {
      var s = 0;
      var n = 0;
      years.forEach(function (y) {
        if (!map || blank(map[y])) return;
        s += num(map[y]);
        n += 1;
      });
      if (!n) return "—";
      return asInt ? intStr(s) : money2(s);
    }
    function calcRow(en, zh, map, total, key) {
      return '<tr class="is-calc" data-calc="' + key + '">' + stickyCalc(en, zh) + cellsOf(map) + '<td class="num ro">' + esc(total) + "</td></tr>";
    }
    var headIn = "<tr><th class=\"sticky\">行</th><th>默认</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var headRo = "<tr><th class=\"sticky\">行</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "<th>合计</th></tr>";
    var missBase = blank(v.basePrice);
    return '<p class="lede">定价和年降只在这一页改。上面手填，下面是算出来的，改一格下面跟着变。</p>'
      + '<div class="kpi-row"><article class="kpi"><div class="mist">Customer Planning Volume</div><div class="mono" data-calc="customer-total">' + esc(c.customerTotal) + '</div><div class="zh">合计</div></article>'
      + '<article class="kpi"><div class="mist">Internal Planning Volume</div><div class="mono" data-calc="internal-total">' + esc(c.internalTotal) + '</div><div class="zh">合计</div></article>'
      + '<article class="kpi"><div class="mist">Max Capacity Planning Volume</div><div class="mono" data-calc="max-total">' + esc(c.maxTotal) + '</div><div class="zh">合计，千件</div></article>'
      + '<article class="kpi"><div class="mist">EBIT / ROCE</div><div class="mono">' + esc(sample.ebit || "—") + " / " + esc(sample.roce || "—") + '</div><div class="zh">从盈利页引用，只读</div></article></div>'
      + '<label class="field"><span class="en">Base Price (including LTA) *' + (missBase ? ' <i class="mark" title="缺输入"></i>' : "") + '</span><span class="zh">含年降的基价，只填起点</span><input class="num" data-bind="volume.basePrice" data-focus="volume.basePrice" value="' + esc(v.basePrice || "") + '" aria-label="Base Price (including LTA)" /></label>'
      + '<section class="zone"><h3>手填</h3><div class="year-scroll"><table class="sheet-table">' + headIn
      + hand("Customer Planning Volume *", "客户计划量纲", v.customer, "volume.customer", "", "", (v.years || []).some(function (y) { return blank(v.customer[y]); }))
      + hand("Internal Planning Volume % *", "内部量纲比例。空年沿用默认", v.internalPct, "volume.internalPct", "volume.internalPctDefault", v.internalPctDefault, blank(v.internalPctDefault))
      + hand("Max Unit Capacity per week *", "每周最大单件产能", v.capWeek, "volume.capWeek", "volume.capWeekDefault", v.capWeekDefault, blank(v.capWeekDefault))
      + hand("Work Weeks per year *", "每年工作周数", v.weeks, "volume.weeks", "volume.weeksDefault", v.weeksDefault, blank(v.weeksDefault))
      + hand("LTA % on Base Price", "相对基价的年降比例", v.ltaBase, "volume.ltaBase", "", "", false)
      + hand("LTA % on Quoted Sales Price", "相对净报价的年降比例", v.ltaNet, "volume.ltaNet", "", "", false)
      + "</table></div></section>"
      + '<section class="zone zone-calc"><h3>计算</h3><p class="hint">内部量纲 = 客户量纲 × 比例（空年用默认）。最大产能按千件 = 周产能 × 工作周 / 1000。各年基价从起点按 LTA % on Base Price 下降。净报价 = 年降后基价 × (1 − LTA % on Quoted)。收入 = 净报价 × 内部量纲。</p><div class="year-scroll"><table class="sheet-table">' + headRo
      + calcRow("Internal Planning Volume", "内部计划量纲", c.internal, c.internalTotal, "internal")
      + calcRow("Cumulative Internal Planning Volume", "累计内部计划量纲", c.cumulative, c.internalTotal, "cumulative")
      + calcRow("Max Capacity Planning Volume", "按最大产能算出的量纲", c.maxCap, c.maxTotal, "max")
      + calcRow("Base Price (including LTA)", "各年年降后基价", c.baseAfter, "—", "base-after")
      + calcRow("LTA on base price", "基价上的年降金额", c.ltaBaseAmt, sumOf(c.ltaBaseAmt), "lta-base")
      + calcRow("Net Quoted Sales Price", "净报价", c.net, "—", "net")
      + calcRow("LTA on Quoted Sales Price", "净报价上的年降金额", c.ltaNetAmt, sumOf(c.ltaNetAmt), "lta-net")
      + calcRow("Total Revenue", "收入合计，千元", c.revenue, sumOf(c.revenue, true), "revenue")
      + "</table></div></section>";
  }

  function pmEditor(p, which) {
    var items = which === "pm1" ? Q.pm1Items : Q.costModules;
    var flags = bag(p.id)[which];
    var n = items.filter(function (it) { return flags[it.id]; }).length;
    var pct = items.length ? Math.round(100 * n / items.length) : 0;
    var checks = items.map(function (it) {
      var on = !!flags[it.id];
      return '<label class="pm-item"><input type="checkbox" data-gate="' + which + '" data-item="' + it.id + '"' + (on ? " checked" : "") + " /><span class=\"mini-node" + (on ? " is-on" : "") + "\">" + (on ? checkSvg() : "") + "</span><span>" + esc(it.name) + (on ? "" : ' <i class="mark" title="缺输入"></i>') + "</span></label>";
    }).join("");
    var confirm = "";
    if (which === "pm1" && stageOf(p) === 3 && n === items.length) {
      confirm = '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="confirm-pm1">确认并进入二阶段</button></div>';
    }
    var title = which === "pm1" ? "PM 确认 1" : "PM 确认 2";
    return '<article class="pm-card"><header class="pm-head"><h2>' + title + "</h2>" + ringSvg(pct, { size: 44, stroke: 4 }) + '</header><p class="hint">' + n + " / " + items.length + " 已勾选。勾上或取消，清单和推进记录一起变。这一步不拦别的页面。</p><div class=\"pm-list\">" + checks + "</div>" + confirm + "</article>";
  }

  function foldOpen(key) { return !S.ui || S.ui[key] !== false; }
  function foldHead(key, inner) {
    var open = foldOpen(key);
    return '<button type="button" class="fold-head' + (open ? " is-open" : "") + '" data-act="toggle" data-key="' + key + '"><i class="caret" aria-hidden="true"></i><span class="fold-title">' + inner + "</span></button>";
  }
  function volSummaryHtml(p) {
    var v = bag(p.id).volume || {};
    var c = volumeCalc(v);
    function cell(en, val) {
      return '<div class="vol-cell"><span class="mist">' + esc(en) + '</span><b class="mono">' + esc(val || "—") + "</b></div>";
    }
    var open = foldOpen("volyears:" + p.id);
    return '<div class="vol-pin"><div class="vol-grid">'
      + cell("Customer Planning Volume", c.customerTotal)
      + cell("Internal Planning Volume", c.internalTotal)
      + cell("Max Capacity Planning Volume", c.maxTotal)
      + cell("Base Price (including LTA)", v.basePrice)
      + "</div>" + foldHead("volyears:" + p.id, open ? "年份明细" : "年份明细") + "</div>";
  }
  function volYearsHtml(p) {
    if (S.ui["volyears:" + p.id] === false) return "";
    var v = bag(p.id).volume || {};
    var c = volumeCalc(v);
    var years = v.years || [];
    function roRow(en, map, calc) {
      return "<tr" + (calc ? ' class="is-calc"' : "") + "><th class=\"sticky\">" + esc(en) + (calc ? ' <span class="calc-tag">计算</span>' : "") + "</th>" + years.map(function (y) {
        var val = map && map[y] != null && String(map[y]) !== "" ? map[y] : "—";
        return '<td class="num ro">' + esc(val) + "</td>";
      }).join("") + "</tr>";
    }
    var head = '<tr><th class="sticky">行</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    return '<div class="year-scroll vol-years"><table class="sheet-table">' + head
      + roRow("Customer Planning Volume", v.customer, false)
      + roRow("Internal Planning Volume", c.internal, true)
      + roRow("Max Capacity Planning Volume", c.maxCap, true)
      + "</table></div>";
  }
  function volStrip() { return ""; }
  function priceCard(p) {
    var v = bag(p.id).volume;
    return '<article class="mod-card"><h3>定价与年降</h3><p class="en">Base Price (including LTA)</p><p class="mono">' + esc(v.basePrice || "—") + '</p><p class="hint">只读。要改价格，回到 Volume & Price。</p><button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + '/in/s1">回到一阶段</button></article>';
  }
  function modCard(p, meta) {
    var f = bag(p.id)[meta.id] || {};
    var st = moduleStats(meta, bag(p.id)[meta.id]);
    var pct = st.total ? Math.round(100 * st.filled / st.total) : 0;
    var status = pct >= 100 ? "已齐" : ((st.filled ? "进行中 " : "未开始 ") + pct + "%");
    var who = personName(bag(p.id).assign[meta.role]) || "未指定";
    var goFill = stageOf(p) === 4 ? '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/in/s2/" + meta.id + '">去填写</button>' : "";
    return '<article class="mod-card"><div class="mod-top">' + ringSvg(pct, { size: 36, stroke: 3 }) + '<div><h3>' + esc(meta.name) + (pct < 100 ? ' <i class="mark" title="缺输入"></i>' : "") + '</h3><p class="en">' + esc(meta.en) + '</p></div></div><p class="mono">样例合计 ' + esc(f.sampleTotal || "—") + '</p><p>' + esc(status) + '</p><p class="hint">' + esc(meta.dept) + " · " + esc(who) + "</p>" + goFill + "</article>";
  }
  function moduleBoard(p) {
    return volStrip(p) + '<div class="mod-grid">' + Q.costModules.map(function (m) { return modCard(p, m); }).join("") + priceCard(p) + "</div>";
  }

  function banner() { return '<p class="banner">样例数，不随填写变化</p>'; }
  function addBtn(kind, group) {
    var g = group ? ' data-group="' + group + '"' : "";
    return '<button type="button" class="btn btn-sm" data-act="add" data-add="' + kind + '"' + g + ">添加行</button>";
  }
  function delBtn(path) {
    return '<button type="button" class="btn btn-sm" data-act="del" data-path="' + path + '">删除</button>';
  }
  function inCell(path, value, label) {
    return '<td><input class="num" data-bind="' + path + '" data-focus="' + path + '" value="' + esc(value || "") + '" aria-label="' + esc(label) + '" /></td>';
  }

  function materialForm(p) {
    var f = bag(p.id).material;
    var years = bag(p.id).volume.years || [];
    var total = 0;
    var any = false;
    f.rows.forEach(function (r) {
      var u = materialUnit(r);
      if (u == null) return;
      total += u;
      any = true;
    });
    var rows = f.rows.map(function (r, i) {
      var open = foldOpen("mat:" + p.id + ":" + i);
      var base = "material.rows." + i;
      var unit = materialUnit(r);
      var unitText = unit == null ? "—" : money2(unit);
      var yearHead = years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("");
      var yearCells = years.map(function (y) { return '<td class="num ro is-calc" data-y="' + y + '">' + esc(unitText) + "</td>"; }).join("");
      var detail = open ? '<div class="mat-open"><div>'
        + textField(base + ".pn", r.pn, "Part Number", "零件号")
        + textField(base + ".desc", r.desc, "Description", "描述")
        + textField(base + ".qty", r.qty, "Bom Quantity", "BOM 数量")
        + textField(base + ".weight", r.weight, "Weight part", "零件重量")
        + textField(base + ".supplier", r.supplier, "Supplier Name", "供应商名称")
        + textField(base + ".currency", r.currency, "Currency of Purchase", "采购币种")
        + textField(base + ".quote", r.quote, "Final Quoted Price", "最终报价")
        + textField(base + ".pack", r.pack, "Type of packaging", "包装类型")
        + textField(base + ".toolCash", r.toolCash, "Tooling cash investment amount", "工装现金投入")
        + textField(base + ".toolType", r.toolType, "Amortization type", "摊销类型")
        + textField(base + ".toolAmt", r.toolAmt, "Tooling Amortization Amount", "工装摊销金额")
        + delBtn(base) + '</div><div><p class="en">Total Purchase Cost (including supplier giveback) <span class="calc-tag">计算</span></p><p class="hint">单件 = 数量 × 报价；摊销类型含「件价」时再加工装摊销。本页没有分年单价，各年都等于这一单件。</p><p class="mono" data-calc="mat-line">' + esc(unitText) + '</p><div class="year-scroll"><table class="sheet-table"><tr>' + yearHead + '</tr><tr class="is-calc" data-calc="mat-year">' + yearCells + "</tr></table></div></div></div>" : "";
      return '<article class="sheet fold' + (open ? "" : " is-shut") + '">' + foldHead("mat:" + p.id + ":" + i, esc(r.pn || "新零件") + " · " + esc(r.desc || "未命名") + " · " + esc(unitText)) + detail + "</article>";
    }).join("");
    return volStrip(p) + '<p class="mono">单件合计 <span data-calc="mat-total">' + esc(any ? money2(total) : "—") + '</span> / 件</p><p class="hint">数量、报价、件价摊销一改，单件合计和各年采购成本跟着变。</p>' + rows + addBtn("material");
  }
  function textField(path, value, en, zh) {
    var miss = blank(value) && (en === "Part Number" || en === "Bom Quantity" || en === "Type of packaging" || en === "Tooling cash investment amount" || en === "Item Name" || en === "Quantity");
    return '<label class="field"><span class="en">' + esc(en) + (miss ? ' <i class="mark" title="缺输入"></i>' : "") + '</span><span class="zh">' + esc(zh) + '</span><input data-bind="' + path + '" data-focus="' + path + '" value="' + esc(value || "") + '" aria-label="' + esc(en) + '" /></label>';
  }
  function laborForm(p) {
    var f = bag(p.id).labor;
    var years = bag(p.id).volume.years || [];
    var vol = volumeCalc(bag(p.id).volume || {});
    var head = '<tr><th class="sticky">Labor Operation</th><th>Operators</th><th>Cycle Time in seconds</th><th>Minutes per piece</th><th></th></tr>';
    var bol = 0;
    var bolAny = false;
    var body = f.ops.map(function (o, i) {
      var base = "labor.ops." + i;
      var mins = laborMinutes(o);
      if (mins != null) { bol += mins; bolAny = true; }
      var minText = mins == null ? "—" : money2(mins);
      return "<tr>" + inCell(base + ".name", o.name, "Labor Operation") + inCell(base + ".operators", o.operators, "Operators") + inCell(base + ".seconds", o.seconds, "Cycle Time") + '<td class="num ro is-calc" data-calc="minutes">' + esc(minText) + "</td><td>" + delBtn(base) + "</td></tr>";
    }).join("");
    var onsite = {};
    years.forEach(function (y) { onsite[y] = onsiteFor(f, y, vol); });
    var oeeMiss = blank(f.oee) ? ' <i class="mark" title="缺输入"></i>' : "";
    return volStrip(p) + '<p class="mono">BOL minutes <span data-calc="bol">' + esc(bolAny ? money2(bol) : "—") + '</span></p><p class="hint">单件分钟 = 人数 × 秒 / 60。现场服务单件 = Factor × Annual Cost/FTE / 内部量纲件数。工序按年的金额依赖表外费率，本页不编费率。</p>'
      + '<div class="year-scroll"><table class="sheet-table">' + head + body + "</table></div>" + addBtn("labor")
      + '<section class="zone"><h3>手填 · 按年与参数</h3><label class="field"><span class="en">OEE % *' + oeeMiss + '</span><span class="zh">设备综合效率。OEE evaluate case by case</span><input class="num" data-bind="labor.oee" data-focus="labor.oee" value="' + esc(f.oee || "") + '" aria-label="OEE %" /></label>'
      + '<div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">行</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>"
      + "<tr>" + sticky("Efficiency impact", "效率影响", false) + yCells(years, f.eff, "labor.eff", false, "Efficiency") + "</tr>"
      + "<tr>" + sticky("Outsourced assembly cost per piece", "外协装配单件成本", false) + yCells(years, f.outsource, "labor.outsource", false, "Outsourced") + "</tr>"
      + "<tr>" + sticky("Factor", "现场服务系数", false) + yCells(years, f.factor, "labor.factor", false, "Factor") + "</tr>"
      + "<tr>" + sticky("Annual Cost/FTE", "每全职人员年成本", false) + yCells(years, f.fte, "labor.fte", false, "FTE") + "</tr>"
      + '<tr class="is-calc" data-calc="onsite">' + stickyCalc("On-site Service at Customer per unit", "客户现场服务单件成本") + yCells(years, onsite, "", true, "On-site") + "</tr></table></div>"
      + textField("labor.which", f.which, "1) which assembly company?", "哪家装配公司")
      + textField("labor.where", f.where, "2) where is the assembly location?", "装配地点在哪")
      + '<label class="field"><span class="en">Regional VP of operations comments</span><span class="zh">运营区域副总裁评语</span><textarea data-bind="labor.comment" data-focus="labor.comment" aria-label="Regional VP of operations comments">' + esc(f.comment || "") + "</textarea></label></section>";
  }
  function capexForm(p) {
    var f = bag(p.id).capex;
    var years = (bag(p.id).volume.years || []).slice(0, 8);
    var groups = Q.capexGroups.map(function (g) {
      var rows = (f.groups && f.groups[g.id]) || [];
      var open = foldOpen("cap:" + p.id + ":" + g.id);
      var table = "";
      if (open) {
        var head = "<tr><th>Process flow</th><th>Assets category</th><th>Description</th><th>Quantity</th><th>Piece Cost</th><th>Total Capital Equipment Costs</th><th>Re-use investment</th><th>Saving from re-use</th><th>Correction of saving</th><th>Brand</th><th>Type</th><th>potential supplier</th><th>Lead time</th><th>Remark</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "<th>Check New investment</th><th></th></tr>";
        var body = rows.map(function (r, i) {
          var base = "capex.groups." + g.id + "." + i;
          var ys = years.map(function (y) { return inCell(base + ".years." + y, (r.years && r.years[y]) || "", "Breakdown " + y); }).join("");
          return "<tr>" + inCell(base + ".flow", r.flow, "Process flow") + inCell(base + ".category", r.category, "Assets category") + inCell(base + ".desc", r.desc, "Description") + inCell(base + ".qty", r.qty, "Quantity") + inCell(base + ".piece", r.piece, "Piece Cost") + '<td class="num ro">' + esc(r.totalRo || "—") + "</td>" + inCell(base + ".reuse", r.reuse, "Re-use") + inCell(base + ".saving", r.saving, "Saving") + inCell(base + ".correction", r.correction, "Correction") + inCell(base + ".brand", r.brand, "Brand") + inCell(base + ".type", r.type, "Type") + inCell(base + ".supplier", r.supplier, "supplier") + inCell(base + ".lead", r.lead, "Lead time") + inCell(base + ".remark", r.remark, "Remark") + ys + '<td class="num ro">' + esc(r.checkRo || "—") + "</td><td>" + delBtn(base) + "</td></tr>";
        }).join("");
        table = '<div class="year-scroll"><table class="sheet-table">' + head + body + "</table></div>" + addBtn("capex", g.id);
      }
      return '<section class="zone fold' + (open ? "" : " is-shut") + '">' + foldHead("cap:" + p.id + ":" + g.id, esc(g.name) + " · " + rows.length + " 行") + table + "</section>";
    }).join("");
    return volStrip(p) + banner() + '<p class="mono">样例合计 ' + esc(f.sampleTotal) + '</p>'
      + textField("capex.strategy", f.strategy, "Manufacturing Strategy description", "制造策略说明")
      + '<div class="split-2"><div>' + textField("capex.existingCap", f.existingCap, "Existing equipment capacity", "现有设备产能") + textField("capex.floor", f.floor, "Facility floor space available", "可用厂房面积") + '</div><div>' + textField("capex.newCap", f.newCap, "New capacity / New equipment", "新产能 / 新设备") + textField("capex.expand", f.expand, "Facility expansion required", "是否需要扩厂房") + "</div></div>"
      + '<div class="kpi-row"><article class="kpi"><div class="mist">Total Capital Equipment/investment</div><div class="mono">' + esc(f.totals.total) + '</div></article><article class="kpi"><div class="mist">New Investment</div><div class="mono">' + esc(f.totals.fresh) + '</div></article><article class="kpi"><div class="mist">Re-use (no cash)</div><div class="mono">' + esc(f.totals.reuse) + '</div></article><article class="kpi"><div class="mist">Specific Equipment/investment</div><div class="mono">' + esc(f.totals.specific) + "</div></article></div>"
      + '<p class="hint">四个分组共用一套设备行。合计是样例，不跟设备行重算。NIF 对照 &lt; 3%，Saving from re-use 对照 &gt;= 10%。</p>' + groups;
  }
  function devForm(p) {
    var f = bag(p.id).dev;
    var years = (bag(p.id).volume.years || []).slice(0, 8);
    var head = '<tr><th class="sticky">行</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var roleHours = f.roles.map(function () { return { n: 0, hit: false }; });
    (f.locations || []).forEach(function (loc) {
      f.roles.forEach(function (role, ri) {
        var map = (loc.hours && loc.hours[ri]) || {};
        Object.keys(map).forEach(function (y) {
          if (blank(map[y])) return;
          roleHours[ri].n += num(map[y]);
          roleHours[ri].hit = true;
        });
      });
    });
    var summary = f.roles.map(function (r, i) {
      var hours = roleHours[i].hit ? money2(roleHours[i].n) : "—";
      return "<tr class=\"is-calc\"><th class=\"sticky\"><span class=\"en\">" + esc(r.name) + ' <span class="calc-tag">计算</span></span><span class="zh">' + esc(r.code) + '</span></th><td class="num ro" data-calc="dev-hours">' + esc(hours) + '</td><td class="num ro">—</td></tr>';
    }).join("");
    var directTotal = {};
    years.forEach(function (y) {
      var s = 0;
      var hit = false;
      f.direct.forEach(function (row) {
        if (row.year && !blank(row.year[y])) { s += num(row.year[y]); hit = true; }
      });
      directTotal[y] = hit ? money2(s) : "";
    });
    var direct = f.direct.map(function (row, i) {
      return "<tr>" + sticky(row.name, "直接费用，按年手填", false) + yCells(years, row.year, "dev.direct." + i + ".year", false, row.name) + "</tr>";
    }).join("");
    direct += '<tr class="is-calc" data-calc="dev-total">' + stickyCalc("Total Development", "直接费用按年相加") + yCells(years, directTotal, "", true, "Total Development") + "</tr>";
    var locs = f.locations.map(function (loc, i) {
      var open = foldOpen("dev:" + p.id + ":" + i);
      var table = "";
      if (open) {
        table = '<div class="year-scroll"><table class="sheet-table">' + head + f.roles.map(function (role, ri) {
          var map = (loc.hours && loc.hours[ri]) || {};
          return "<tr>" + sticky(role.name, "小时", false) + yCells(years, map, "dev.locations." + i + ".hours." + ri, false, role.name) + "</tr>";
        }).join("") + "</table></div>";
      }
      return '<section class="zone fold' + (open ? "" : " is-shut") + '">' + foldHead("dev:" + p.id + ":" + i, esc(loc.name)) + table + "</section>";
    }).join("");
    var machines = '<div class="year-scroll"><table class="sheet-table">' + head + f.machines.map(function (m, i) {
      return "<tr>" + sticky(m.name, "设备小时", false) + yCells(years, m.year, "dev.machines." + i + ".year", false, m.name) + "</tr>";
    }).join("") + "</table></div>";
    return volStrip(p) + '<p class="hint">角色工时 = 各地点该角色小时相加。本页没有角色小时费率，成本列留空。Total Development = 直接费用各年相加。</p><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">工程角色</th><th>TOTAL Hours</th><th>TOTAL Cost</th></tr>' + summary + "</table></div>"
      + '<section class="zone"><h3>直接费用</h3><div class="year-scroll"><table class="sheet-table">' + head + direct + "</table></div></section>" + locs
      + '<section class="zone"><h3>试验设备小时</h3><p class="hint">EU only / CN only 留在英文名里。</p>' + machines + "</section>";
  }
  function reimbForm(p) {
    var f = bag(p.id).reimb;
    var years = bag(p.id).volume.years || [];
    var vol = volumeCalc(bag(p.id).volume || {});
    var lifePieces = Math.round(num(vol.internalTotal) * 1000);
    var life = f.cats.map(function (c, i) {
      var base = "reimb.cats." + i;
      var cashMap = f.cash[i] || {};
      var cashSum = 0;
      var cashAny = false;
      years.forEach(function (y) {
        if (!blank(cashMap[y])) { cashSum += num(cashMap[y]); cashAny = true; }
      });
      var pieces = num(c.pieces);
      var piece = 0;
      var pieceText = "—";
      if (!blank(c.type) && c.type !== "件价") pieceText = money4(0);
      if (c.type === "件价" && pieces) {
        piece = (num(c.totalCost) - cashSum) / pieces;
        pieceText = money4(piece);
      }
      var notText = blank(c.pieces) ? "—" : intStr(lifePieces - pieces);
      var reimbText = (cashAny || (c.type === "件价" && pieces)) ? money2(cashSum + piece * pieces) : "—";
      var cashText = cashAny ? money2(cashSum) : "—";
      return "<tr><th class=\"sticky\">" + esc(c.name) + '</th><td class="num ro">' + esc(c.totalCost) + "</td>" + inCell(base + ".type", c.type, "Type of Reimbursement") + '<td class="num ro is-calc">' + esc(cashText) + '</td><td class="num ro is-calc" data-calc="piece">' + esc(pieceText) + "</td>" + inCell(base + ".pieces", c.pieces, "Reimbursed Pieces") + '<td class="num ro is-calc">' + esc(notText) + '</td><td class="num ro is-calc">' + esc(reimbText) + "</td></tr>";
    }).join("");
    var cashHead = '<tr><th class="sticky">Cash Reimbursement</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var cash = f.cats.map(function (c, i) {
      return "<tr>" + sticky(c.name, "必须为正", false) + yCells(years, f.cash[i], "reimb.cash." + i, false, c.name) + "</tr>";
    }).join("");
    cash += "<tr>" + sticky("Customer Quick Saving (value must be negative)", "客户 Quick Saving", false) + yCells(years, f.qsCust, "reimb.qsCust", false, "Customer Quick Saving") + "</tr>";
    cash += "<tr>" + sticky("Supplier Quick Saving (value must be positive)", "供应商 Quick Saving", false) + yCells(years, f.qsSup, "reimb.qsSup", false, "Supplier Quick Saving") + "</tr>";
    cash += "<tr>" + sticky("Target for VaVe Net Saving per Unit", "单件 VaVe 净节约目标", false) + yCells(years, f.vave, "reimb.vave", false, "VaVe") + "</tr>";
    var vaveYear = {};
    years.forEach(function (y) {
      if (blank(f.vave && f.vave[y])) return;
      vaveYear[y] = money2(num(f.vave[y]) / 100 * num(vol.net && vol.net[y]) * num(vol.internal && vol.internal[y]));
    });
    cash += '<tr class="is-calc" data-calc="vave-year">' + stickyCalc("VaVe Net Saving Target (Yearly)", "目标% × 净报价 × 内部量纲") + yCells(years, vaveYear, "", true, "VaVe yearly") + "</tr>";
    return volStrip(p) + '<p class="hint">终身现金 = 各年现金相加。件价摊进件价 = (Total Cost − 终身现金) / Reimbursed Pieces。未补偿件数 = 内部量纲合计 × 1000 − 补偿件数。VaVe 年目标 = 目标% × 净报价 × 内部量纲。</p>'
      + '<section class="zone"><h3>终身</h3><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">Cost Category</th><th>Total Cost</th><th>Type of Reimbursement</th><th>Cash Reimbursement</th><th>Piece Price amortization</th><th>Reimbursed Pieces</th><th>Not reimbursed pieces</th><th>Total Reimbursement</th></tr>' + life + "</table></div></section>"
      + '<section class="zone"><h3>按年</h3><p class="hint">同一批类别。现金补偿必须为正。</p><div class="year-scroll"><table class="sheet-table">' + cashHead + cash + "</table></div></section>"
      + yesNo("reimb.q1", f.q1, "Will Inalfa provide quick savings on current programs to win the quoted program?", "为拿下本报价，是否对在产项目提供 quick saving")
      + yesNo("reimb.q2", f.q2, "If yes, are the quick savings budgeted?", "如果是，这些 quick saving 是否已进预算");
  }
  function yesNo(path, value, en, zh) {
    function opt(v) { return '<option value="' + v + '"' + (value === v ? " selected" : "") + ">" + (v || "—") + "</option>"; }
    return '<label class="field"><span class="en">' + esc(en) + (blank(value) && path === "reimb.q1" ? ' <i class="mark" title="缺输入"></i>' : "") + '</span><span class="zh">' + esc(zh) + '</span><select data-bind="' + path + '" data-focus="' + path + '" aria-label="' + esc(en) + '">' + opt("") + opt("Yes") + opt("No") + "</select></label>";
  }
  function preForm(p) {
    var f = bag(p.id).pre;
    var refs = bag(p.id).prep;
    var left = f.accounts.map(function (a) {
      return "<tr><th class=\"sticky\">" + esc(a.name) + '</th><td class="num ro">' + esc(a.lump) + '</td><td class="num ro">' + esc(a.capex) + '</td><td class="num ro">' + esc(a.pnl) + "</td></tr>";
    }).join("");
    var right = textField("pre.launchClass", f.launchClass, "Launch classification *", "投产分类")
      + textField("pre.revDate", f.revDate, "Revision date", "修订日期")
      + textField("pre.trainMonths", f.trainMonths, "Training months direct operators", "直接操作工培训月数")
      + textField("pre.prePpap", f.prePpap, "Pre-PPAP Samples", "Pre-PPAP 样件数")
      + textField("pre.ppapBom", f.ppapBom, "PPAP BOM", "PPAP 的 BOM")
      + textField("pre.ppap", f.ppap, "PPAP Samples", "PPAP 样件数")
      + textField("pre.freightPct", f.freightPct, "Freight estimation in %", "运费估计比例")
      + textField("pre.serviceEng", f.serviceEng, "Service engineer *", "服务工程师")
      + textField("pre.rework", f.rework, "Rework at Customer *", "客户处返工")
      + textField("pre.extTrain", f.extTrain, "External training *", "外部培训")
      + textField("pre.travel", f.travel, "Inalfa travel cost to line supplier *", "到产线供应商的差旅");
    return volStrip(p) + '<div class="pre-split"><section><h3>科目结果</h3>' + banner() + '<p class="hint">金额是样例。改右边的参数，左边的数不变。</p><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">科目</th><th>Lump Sum</th><th>CAPEX</th><th>Plant P&amp;L</th></tr>' + left + "</table></div><p class=\"hint\">" + esc(f.sentences[0]) + "<br>" + esc(f.sentences[1]) + '</p></section><section><h3>参数</h3><p class="hint">引用：' + esc(refs.customerName || "—") + " · " + esc(refs.irs || "—") + " · SOP " + esc(refs.sop || "—") + " · " + esc(refs.plant || "—") + "</p>" + right + "</section></div>";
  }
  function consForm(p) {
    var f = bag(p.id).cons;
    var head = "<tr><th>Nr.</th><th>Item Code</th><th>Item Name</th><th>Local Name</th><th>Quantity</th><th>Unit of Measure</th><th>Product Description</th><th>Unit Price</th><th>Supplier Name</th><th>Supplier Code</th><th>Total Cost</th><th></th></tr>";
    var total = 0;
    var any = false;
    var body = f.rows.map(function (r, i) {
      var base = "cons.rows." + i;
      var line = "—";
      if (!(blank(r.qty) && blank(r.price))) {
        var n = num(r.qty) * num(r.price);
        line = money2(n);
        total += n;
        any = true;
      }
      return "<tr><td class=\"num\">" + (i + 1) + "</td>" + inCell(base + ".code", r.code, "Item Code") + inCell(base + ".name", r.name, "Item Name") + inCell(base + ".local", r.local, "Local Name") + inCell(base + ".qty", r.qty, "Quantity") + inCell(base + ".uom", r.uom, "Unit") + inCell(base + ".desc", r.desc, "Description") + inCell(base + ".price", r.price, "Unit Price") + inCell(base + ".supplier", r.supplier, "Supplier Name") + inCell(base + ".supplierCode", r.supplierCode, "Supplier Code") + '<td class="num ro is-calc" data-calc="cons-line">' + esc(line) + "</td><td>" + delBtn(base) + "</td></tr>";
    }).join("");
    return volStrip(p) + '<h3>1 片天窗的辅料</h3><p class="mono">Manufacturing consumables Total <span data-calc="cons-total">' + esc(any ? money2(total) : "—") + '</span></p><p class="hint">不分年。Item Code 到 Product Description 由工厂 ME 填，Unit Price 到 Supplier Code 由 MRO 填。行成本 = Quantity × Unit Price，合计是各行之和。</p><div class="year-scroll"><table class="sheet-table">' + head + body + "</table></div>" + addBtn("cons");
  }
  function shipForm(p) {
    var f = bag(p.id).ship;
    var rows = (f.lines || []).map(function (l, i) {
      var base = "ship.lines." + i;
      return '<div class="line"><p class="en">' + esc(l.name) + (blank(l.value) ? ' <i class="mark" title="缺输入"></i>' : "") + '</p>' + '<input data-bind="' + base + '.value" data-focus="' + base + '.value" value="' + esc(l.value || "") + '" aria-label="' + esc(l.name) + '" /> <input data-bind="' + base + '.note" data-focus="' + base + '.note" value="' + esc(l.note || "") + '" aria-label="' + esc(l.name) + ' 说明" /></div>';
    }).join("");
    return volStrip(p) + '<h3>物流与包装</h3><p class="hint">沿用现有样例卡，不按 SCM 重做字段。</p>' + banner() + '<p class="mono">样例合计 ' + esc(f.sampleTotal) + " / 件</p>" + rows;
  }
  function moduleForm(p, id) {
    if (id === "material") return materialForm(p);
    if (id === "labor") return laborForm(p);
    if (id === "capex") return capexForm(p);
    if (id === "dev") return devForm(p);
    if (id === "reimb") return reimbForm(p);
    if (id === "pre") return preForm(p);
    if (id === "cons") return consForm(p);
    if (id === "ship") return shipForm(p);
    return moduleBoard(p);
  }

  function profitView(p) {
    var profit = profitOf(p);
    if (!profit) return '<p class="empty">尚未出结果</p>';
    var ebitCls = profit.ebitWarn ? "num-risk" : "num-profit";
    var kpis = '<div class="kpi-row"><article class="kpi"><div class="mist">边际贡献 CM%</div><div class="mono">' + esc(profit.cm) + '</div></article>'
      + '<article class="kpi"><div class="mist">EBIT 利润率</div><div class="mono ' + ebitCls + '">' + esc(profit.ebit) + '%</div><div class="zh">底线 ' + profit.floor + '%</div></article>'
      + '<article class="kpi"><div class="mist">NPV</div><div class="mono">' + esc(profit.npv) + ' k¥</div></article>'
      + '<article class="kpi"><div class="mist">从哪一年开始盈利</div><div class="mono">' + esc(profit.profitFrom) + '</div></article></div>';
    var years = profit.years;
    var head = "<tr><th class=\"sticky\">指标</th>" + years.map(function (y) { return '<th class="num">' + y.y + "</th>"; }).join("") + "</tr>";
    function row(label, key, hot) {
      var cells = years.map(function (y) {
        var v = y[key];
        var cls = "num" + (hot && Number(v) < 0 ? " num-risk" : "");
        return '<td class="' + cls + '">' + esc(v) + "</td>";
      }).join("");
      return "<tr><th class=\"sticky\">" + esc(label) + "</th>" + cells + "</tr>";
    }
    var table = '<div class="year-scroll"><table class="sheet-table">' + head
      + row("客户年销量 k件", "vol") + row("净报价", "price") + row("标准成本", "std") + row("材料", "mat")
      + row("直接人工", "labor") + row("变动制造费", "vari") + row("CM%", "cmPct")
      + row("EBIT 元/件", "ebit", true) + row("EBIT%", "ebitPct", true) + row("年度利润 k¥", "profitK", true)
      + "</table></div>";
    return banner() + "<p>合计看下面四格。瀑布在年份表前面。这些数是写死的样例。</p>" + kpis + '<h3>从净报价走到 EBIT</h3>' + waterfall(profit.waterfall) + "<h3>年份</h3>" + table;
  }
  function waterfall(steps) {
    var base = Math.abs(steps[0].v) || 1;
    var cursor = 0;
    var cols = steps.map(function (s) {
      var bottom;
      var height;
      var cls;
      if (s.kind === "drop") {
        var next = cursor + s.v;
        bottom = (next / base) * 100;
        height = (Math.abs(s.v) / base) * 100;
        cursor = next;
        cls = "drop";
      } else {
        bottom = 0;
        height = (Math.abs(s.v) / base) * 100;
        cursor = s.v;
        cls = s.kind === "up" ? "up" : s.kind;
      }
      return { name: s.name, v: s.v, bottom: bottom, height: Math.max(height, 2), cls: cls };
    });
    return '<div class="wf">' + cols.map(function (c) {
      var numCls = c.cls === "ebit" ? (Number(c.v) < 0 ? "num-risk" : "num-profit") : "";
      return '<div class="wf-col"><span class="wf-num mono ' + numCls + '">' + esc(c.v) + '</span><div class="wf-track"><i class="wf-bar ' + c.cls + '" style="bottom:' + Math.max(c.bottom, 0).toFixed(1) + "%;height:" + c.height.toFixed(1) + '%"></i></div><span class="wf-lab">' + esc(c.name) + "</span></div>";
    }).join("") + "</div>";
  }
  function quoteView(p) {
    if (stageOf(p) < 7) return '<p class="empty">还没到这一步。</p>';
    var profit = profitOf(p);
    if (!profit) return '<p class="empty">尚未出结果</p>';
    var prices = profit.years.map(function (y) {
      return '<article class="kpi"><div class="mist">' + y.y + '</div><div class="mono">' + esc(y.price) + '</div><div class="zh">净价</div></article>';
    }).join("");
    var on = !!externalOf(p);
    var stamp = on ? '<span class="stamp">已对外报价</span>' : "";
    var btn = '<button type="button" class="btn btn-primary" data-act="external"' + (on ? " disabled" : "") + ">确认是否对外报价</button>";
    return banner() + '<div class="kpi-row"><article class="kpi"><div class="mist">EBIT%</div><div class="mono">' + esc(profit.ebit) + '</div></article><article class="kpi"><div class="mist">NPV</div><div class="mono">' + esc(profit.npv) + ' k¥</div></article><article class="kpi"><div class="mist">净报价</div><div class="mono">' + esc(versionOf(p).metrics.price) + '</div></article><article class="kpi"><div class="mist">从哪一年开始盈利</div><div class="mono">' + esc(profit.profitFrom) + "</div></article></div>"
      + "<h3>分年净价</h3><div class=\"kpi-row\">" + prices + '</div><div class="confirm-row">' + btn + stamp + "</div>";
  }

  function prepLook(p) {
    var values = bag(p.id).prep;
    function col(side, title) {
      var html = "<h3>" + title + "</h3>";
      var group = "";
      var buf = [];
      function flush() {
        if (!group) return;
        html += '<section class="group"><h3>' + esc(group) + "</h3>" + buf.join("") + "</section>";
        buf = [];
      }
      Q.prepSchema.forEach(function (f) {
        if (f.side !== side) return;
        if (f.group !== group) { flush(); group = f.group; }
        var v = values[f.key];
        if (blank(v) && f.kind === "ro") v = f.sample;
        buf.push('<div class="field"><span class="en">' + esc(f.en) + '</span><span class="zh">' + esc(f.zh) + '</span><p class="ro-val">' + esc(v || "—") + "</p></div>");
      });
      flush();
      return html;
    }
    return '<article class="sheet look-card"><div class="card-top"><h2>报价准备</h2>' + cornerFill("#/p/" + p.id + "/in/prep", "填写") + '</div><div class="split-2"><div>' + col("left", "项目") + '</div><div>' + col("right", "参数") + "</div></div>" + fxTable() + "</article>";
  }
  function startLook(p) {
    var a = bag(p.id).assign;
    var cards = Q.roles.map(function (r) {
      var name = personName(a[r.id]);
      return '<div class="role-card' + (name ? " is-set" : "") + '"><span class="zh">' + esc(r.name) + "</span><b>" + esc(name || "未指定") + "</b></div>";
    }).join("");
    return '<article class="sheet look-card"><div class="card-top"><h2>报价启动</h2>' + cornerFill("#/p/" + p.id + "/in/start", "填写") + '</div><div class="role-grid">' + cards + "</div></article>";
  }
  function volumeLook(p) {
    var v = bag(p.id).volume;
    var sample = v.sample || {};
    var years = v.years || [];
    var key = "years:" + p.id;
    var open = foldOpen(key);
    var anim = open && S._animDrawer === key;
    var brief = years.map(function (y) { return y + " " + ((v.customer && v.customer[y]) || "—"); }).join(" · ");
    function roRow(en, zh, map) {
      return '<tr><th class="sticky"><span class="en">' + esc(en) + '</span><span class="zh">' + esc(zh) + "</span></th>" + years.map(function (y) {
        var val = map && map[y] != null && String(map[y]) !== "" ? map[y] : "—";
        return '<td class="num ro">' + esc(val) + "</td>";
      }).join("") + "</tr>";
    }
    var head = '<tr><th class="sticky">行</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var table = '<div class="year-scroll"><table class="sheet-table">' + head
      + roRow("Customer Planning Volume", "客户计划量纲", v.customer)
      + roRow("Internal Planning Volume", "内部计划量纲", sample.internal)
      + roRow("Net Quoted Sales Price", "净报价", sample.net)
      + roRow("Total Revenue", "收入合计", sample.revenue)
      + "</table></div>";
    return '<article class="sheet look-card"><div class="card-top"><h2>一阶段输入</h2>' + cornerFill("#/p/" + p.id + "/in/s1", "填写") + "</div>"
      + '<div class="kpi-row"><article class="kpi"><div class="mist">客户量纲</div><div class="mono">' + esc(sample.customerTotal) + '</div></article>'
      + '<article class="kpi"><div class="mist">内部量纲</div><div class="mono">' + esc(sample.internalTotal) + '</div></article>'
      + '<article class="kpi"><div class="mist">基价</div><div class="mono">' + esc(v.basePrice || "—") + '</div><div class="zh">Base Price (including LTA)</div></article></div>'
      + '<p class="hint">年份摘要 · ' + esc(brief || "还没有年份") + "</p>"
      + foldHead(key, "年份")
      + drawer(open, anim, table) + "</article>";
  }
  function moduleDetail(p, meta) {
    var f = bag(p.id)[meta.id];
    if (!f) return "<p>还没有这块。</p>";
    function rows(pairs) {
      return '<div class="mini-list">' + pairs.map(function (pair) {
        return '<div class="mini"><span>' + esc(pair[0]) + "</span><b>" + esc(pair[1] || "—") + "</b></div>";
      }).join("") + "</div>";
    }
    if (meta.id === "material") {
      if (!f.rows.length) return "<p>还没有零件行。</p>";
      return rows(f.rows.map(function (r) { return [r.pn || "新零件", (r.desc || "未命名") + " · 数量 " + (r.qty || "—") + " · 报价 " + (r.quote || "—")]; }));
    }
    if (meta.id === "labor") {
      var ops = (f.ops || []).map(function (o) { return [o.name || "未命名工序", "人数 " + (o.operators || "—") + " · 节拍 " + (o.seconds || "—") + " 秒"]; });
      ops.push(["OEE %", f.oee || "—"]);
      return rows(ops);
    }
    if (meta.id === "capex") {
      var bits = [["Manufacturing Strategy description", f.strategy || "—"]];
      Q.capexGroups.forEach(function (g) {
        var list = (f.groups && f.groups[g.id]) || [];
        bits.push([g.name, list.length ? list.map(function (r) { return r.desc || "未命名"; }).join("、") : "无设备行"]);
      });
      return rows(bits);
    }
    if (meta.id === "dev") {
      var shown = (f.roles || []).filter(function (r) { return r.hours && r.hours !== "—"; });
      if (!shown.length) shown = (f.roles || []).slice(0, 4);
      return rows(shown.map(function (r) { return [r.name, "小时 " + (r.hours || "—") + " · 成本 " + (r.cost || "—")]; }));
    }
    if (meta.id === "reimb") {
      return rows((f.cats || []).map(function (c) { return [c.name, (c.type || "未填类型") + " · 件数 " + (c.pieces || "—")]; }));
    }
    if (meta.id === "pre") {
      var pre = [["Launch classification", f.launchClass || "—"]];
      (f.accounts || []).forEach(function (a) { pre.push([a.name, a.lump || "—"]); });
      return rows(pre);
    }
    if (meta.id === "cons") {
      if (!f.rows.length) return "<p>还没有辅料行。</p>";
      return rows(f.rows.map(function (r) { return [r.name || "未命名", "数量 " + (r.qty || "—") + " · 单价 " + (r.price || "—")]; }));
    }
    if (meta.id === "ship") return rows((f.lines || []).map(function (l) { return [l.name, l.value || "—"]; }));
    return "<p>样例合计 " + esc(f.sampleTotal || "—") + "</p>";
  }
  function costLook(p) {
    var cards = Q.costModules.map(function (meta) {
      var f = bag(p.id)[meta.id] || {};
      var gaps = moduleGaps(meta, bag(p.id)[meta.id]);
      var status = !gaps.length ? "已齐" : (moduleStarted(meta, bag(p.id)[meta.id]) ? "进行中" : "未开始");
      var who = personName(bag(p.id).assign[meta.role]) || "未指定";
      var key = "lookmod:" + p.id + ":" + meta.id;
      var open = foldOpen(key);
      var anim = open && S._animDrawer === key;
      return '<article class="mod-card fold' + (open ? "" : " is-shut") + '"><div class="card-top"><h3>' + esc(meta.name) + "</h3>" + cornerFill("#/p/" + p.id + "/in/s2/" + meta.id, "填写") + "</div>" + foldHead(key, "明细") + (open ? '<p class="en">' + esc(meta.en) + '</p><p class="hint">' + esc(meta.dept) + " · " + esc(who) + "</p><p>" + esc(status) + '</p><p class="mono">样例合计 ' + esc(f.sampleTotal || "—") + "</p>" + drawer(open, anim, moduleDetail(p, meta)) : "") + "</article>";
    }).join("");
    return '<div class="card-top"><h2>二阶段成本</h2>' + cornerFill("#/p/" + p.id + "/in/s2", "填写") + "</div>" + volStrip(p) + '<div class="mod-grid">' + cards + "</div>";
  }
  function panel(p, stage) {
    var cur = stageOf(p);
    if (stage > cur) return '<p class="empty">还没到这一步。</p>';
    if (stage === 0) return confirmBar(p, 0) + prepForm(p);
    if (stage === 1) return confirmBar(p, 1) + startForm(p);
    if (stage === 2) return volumeForm(p);
    if (stage === 3) return pmEditor(p, "pm1");
    if (stage === 4) return confirmBar(p, 4) + volSummaryHtml(p) + volYearsHtml(p) + moduleBoard(p);
    if (stage === 5) return pmEditor(p, "pm2");
    if (stage === 6) return "<h2>盈利分析</h2>" + profitView(p);
    return "<h2>" + esc(stageLabel(Q.stages[7])) + "</h2>" + quoteView(p);
  }
  function inputBody(p) {
    var kind = S.inputKind;
    if (kind === "prep") return confirmBar(p, 0) + prepForm(p);
    if (kind === "start") return confirmBar(p, 1) + startForm(p);
    if (kind === "s1") return volumeForm(p);
    if (kind === "pm1") return pmEditor(p, "pm1");
    if (kind === "pm2") return pmEditor(p, "pm2");
    if (kind === "s2") return confirmBar(p, 4) + volYearsHtml(p) + (S.inputMod ? moduleForm(p, S.inputMod) : moduleBoard(p));
    if (kind === "profit") return profitView(p);
    if (kind === "quote") return quoteView(p);
    return "<p>没有这一页。</p>";
  }
  function viewProject() {
    var p = project(S.projectId);
    if (!p) return viewTodo();
    return frame(p, panel(p, S.look));
  }
  function viewInput() {
    var p = project(S.projectId);
    if (!p) return viewTodo();
    return frame(p, inputBody(p));
  }

  function takeSide(key) {
    var bits = String(key || "").split("@");
    var p = project(bits[0]);
    var v = p && versionsOf(p).filter(function (item) { return item.id === bits[1]; })[0];
    return { key: key, p: p, v: v };
  }
  function sideLabel(side) {
    if (!side.p || !side.v) return "未选";
    return side.p.short + " " + side.v.label;
  }
  function tone(a, b, isLeft) {
    if (a == null || b == null || isNaN(Number(a)) || isNaN(Number(b)) || Number(a) === Number(b)) return "";
    var leftHi = Number(a) > Number(b);
    return (isLeft ? leftHi : !leftHi) ? "num-hi" : "num-lo";
  }
  function sideCard(which, title) {
    var side = takeSide(S.compare[which]);
    if (!side.p) return '<div class="cmp-pick"><span class="mist">' + title + "</span><span>未选</span></div>";
    return '<div class="cmp-pick"><span class="mist">' + title + '</span><button type="button" class="cmp-proj" data-act="open-picker" data-which="' + which + '"><b>' + esc(side.p.short) + '</b><span class="code">' + esc(side.p.code) + "</span></button>" + verControl(side.p, { ver: side.v, change: "side-ver", which: which }) + "</div>";
  }
  function pickerOverlay() {
    if (S.view !== "compare" || !S.picker) return "";
    var which = S.picker;
    var items = Q.projects.map(function (p) {
      return '<button type="button" class="proj-pick" data-act="pick-project" data-which="' + which + '" data-pid="' + p.id + '"><b>' + esc(p.name) + '</b><span class="code">' + esc(p.code) + '</span><span class="stage-badge">' + esc(stageLabel(Q.stages[liveStage(p)])) + "</span></button>";
    }).join("");
    return '<div class="overlay" data-act="close-picker"><div class="overlay-card pick-pop" role="dialog" aria-modal="true" aria-label="选择项目"><h2>选择项目</h2><div class="pick-list">' + items + "</div></div></div>";
  }
  function moneyDiff(a, b) {
    var na = parseFloat(a);
    var nb = parseFloat(b);
    if (isNaN(na) || isNaN(nb)) return "—";
    var d = Math.round((na - nb) * 100) / 100;
    return (d > 0 ? "+" : "") + d.toFixed(2);
  }
  function alignedTable(a, b, leftOk, rightOk) {
    if (!leftOk && !rightOk) return "<p>尚未出结果</p>";
    var names = [];
    function absorb(block, ok) {
      if (!ok || !block || !block.lines) return;
      block.lines.forEach(function (l) { if (names.indexOf(l.name) < 0) names.push(l.name); });
    }
    absorb(a, leftOk);
    absorb(b, rightOk);
    function val(block, ok, name) {
      if (!ok || !block || !block.lines) return null;
      var hit = block.lines.filter(function (l) { return l.name === name; })[0];
      return hit ? hit.value : null;
    }
    var body = names.map(function (name) {
      var lv = val(a, leftOk, name);
      var rv = val(b, rightOk, name);
      var lhtml = !leftOk ? "—" : '<span class="mono">' + esc(lv == null ? "—" : lv) + "</span>";
      var rhtml = !rightOk ? "—" : '<span class="mono">' + esc(rv == null ? "—" : rv) + "</span>";
      return '<tr><th class="sticky">' + esc(name) + "</th><td>" + lhtml + "</td><td>" + rhtml + '</td><td class="mono">' + esc(moneyDiff(lv, rv)) + "</td></tr>";
    }).join("");
    return '<div class="year-scroll"><table class="sheet-table align-table"><tr><th class="sticky">行名</th><th>左侧</th><th>右侧</th><th>差额</th></tr>' + body + "</table></div>";
  }
  function comparePop() {
    if (S.view !== "compare" || !S.compare.open) return "";
    var id = S.compare.open;
    var left = takeSide(S.compare.left);
    var right = takeSide(S.compare.right);
    var meta = Q.costModules.filter(function (m) { return m.id === id; })[0] || { name: "定价与年降" };
    var a = sideReady(left) && left.v.modules ? left.v.modules[id] : null;
    var b = sideReady(right) && right.v.modules ? right.v.modules[id] : null;
    return '<div class="overlay" data-act="close-compare"><div class="overlay-card pop-detail" role="dialog" aria-modal="true" aria-label="' + esc(meta.name) + ' 明细"><h2>' + esc(meta.name) + '</h2><p class="hint">行名、左值、右值、差额。点外面或按 Esc 关闭。</p>' + alignedTable(a, b, sideReady(left), sideReady(right)) + "</div></div>";
  }
  function viewCompare() {
    var left = takeSide(S.compare.left);
    var right = takeSide(S.compare.right);
    var leftOk = sideReady(left);
    var rightOk = sideReady(right);
    function vsPair(leftText, rightText, av, bv) {
      var comparable = !isNaN(av) && !isNaN(bv);
      var card = "";
      var leftCls = "";
      var rightCls = "";
      if (comparable && av !== bv) {
        if (av < bv) {
          card = " is-behind";
          leftCls = " is-smaller";
        } else {
          rightCls = " is-smaller";
        }
      }
      return {
        card: card,
        html: '<p class="vs-line"><span class="vs-num mono' + leftCls + '">' + esc(leftText) + '</span><span class="vs-word">vs</span><span class="vs-num mono' + rightCls + '">' + esc(rightText) + "</span></p>"
      };
    }
    var defs = [["vol", "销量", "k件"], ["price", "净报价", "元/件"], ["cm", "CM%", "%"], ["ebit", "EBIT%", "%"], ["npv", "NPV", "k¥"], ["pb", "回收期", "年"], ["bep", "盈亏平衡", "%"], ["irr", "IRR", "%"]];
    var metrics = defs.map(function (d) {
      var a = leftOk ? left.v.metrics[d[0]] : null;
      var b = rightOk ? right.v.metrics[d[0]] : null;
      var av = a == null || a === "" ? NaN : Number(a);
      var bv = b == null || b === "" ? NaN : Number(b);
      var pair = vsPair(leftOk ? a : "尚未出结果", rightOk ? b : "尚未出结果", av, bv);
      return '<article class="metric-card' + pair.card + '"><h3>' + esc(d[1]) + '</h3><p class="zh">' + esc(d[2]) + "</p>" + pair.html + "</article>";
    }).join("");
    var mods = ["material", "labor", "ship", "capex", "dev", "reimb", "pre", "cons", "price"].map(function (id) {
      var meta = Q.costModules.filter(function (m) { return m.id === id; })[0] || { name: "定价与年降", en: "Volume & Price" };
      var a = leftOk && left.v.modules ? left.v.modules[id] : null;
      var b = rightOk && right.v.modules ? right.v.modules[id] : null;
      var av = a && a.total != null && a.total !== "" ? parseFloat(a.total) : NaN;
      var bv = b && b.total != null && b.total !== "" ? parseFloat(b.total) : NaN;
      var leftText = leftOk ? (a && a.total != null && a.total !== "" ? a.total : "—") : "尚未出结果";
      var rightText = rightOk ? (b && b.total != null && b.total !== "" ? b.total : "—") : "尚未出结果";
      var pair = vsPair(leftText, rightText, av, bv);
      return '<button type="button" class="metric-card bar-card' + pair.card + '" data-act="compare-open" data-mod="' + id + '"><h3>' + esc(meta.name) + '</h3><p class="en">' + esc(meta.en) + "</p>" + pair.html + "</button>";
    }).join("");
    return '<header class="page-head"><div><h1>对比</h1><p class="lede">每张卡是左值 vs 右值。数值更小的一侧是绿字。左侧比右侧少时，整张卡是淡红底。点成本卡打开明细。</p></div></header>'
      + '<div class="cmp-picks">' + sideCard("left", "左侧") + '<button type="button" class="btn btn-sm cmp-swap" data-act="swap">左右对调</button>' + sideCard("right", "右侧") + "</div>"
      + '<h2>项目层</h2><div class="metric-grid">' + metrics + '</div><h2>成本</h2><div class="metric-grid">' + mods + "</div>" + pickerOverlay();
  }

  function itemName(gate, id) {
    var items = gate === "pm1" ? Q.pm1Items : Q.costModules;
    var hit = items.filter(function (it) { return it.id === id; })[0];
    return hit ? hit.name : id;
  }
  function pushEvent(pid, title, text) {
    if (!S.events[pid]) S.events[pid] = [];
    S.events[pid].push({ title: title, text: text });
  }
  function applyBind(el) {
    var pid = S.projectId;
    if (!pid || !bag(pid) || isPastView(project(pid))) return;
    setPath(bag(pid), el.dataset.bind, el.value);
    S.focus = el.dataset.bind;
    S._scroll = document.scrollingElement ? document.scrollingElement.scrollTop : 0;
    save();
    render();
  }
  function onInput(e) {
    var el = e.target;
    if (!el.dataset || !el.dataset.bind || el.tagName === "SELECT") return;
    applyBind(el);
  }
  function onChange(e) {
    var el = e.target;
    if (!el.dataset) return;
    if (el.dataset.change === "ver") {
      var id = el.dataset.pid || S.projectId;
      if (id) S.ver[id] = el.value;
      var pv = project(id);
      if (pv && S.look > stageOf(pv)) S.look = stageOf(pv);
      save();
      if (S.view === "project" && id) go("#/p/" + id + "/s/" + stageOf(pv));
      else render();
      return;
    }
    if (el.dataset.change === "side-ver") {
      var which = el.dataset.which;
      var side = takeSide(S.compare[which]);
      if (!side.p) return;
      S.compare[which] = side.p.id + "@" + el.value;
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
      return;
    }
    if (el.dataset.gate) {
      var pid = S.projectId;
      if (isPastView(project(pid))) return;
      var on = !!el.checked;
      bag(pid)[el.dataset.gate][el.dataset.item] = on;
      var who = personName(bag(pid).assign.pm) || "PM";
      pushEvent(pid, el.dataset.gate === "pm1" ? "PM 确认 1" : "PM 确认 2", who + (on ? " 勾上「" : " 取消「") + itemName(el.dataset.gate, el.dataset.item) + "」");
      var p = project(pid);
      if (el.dataset.gate === "pm2" && on && p && stageOf(p) === 5 && stageGapCount(pid, 5) === 0) {
        save();
        slideTo(pid, 6, "盈利分析", who + " 勾齐 PM 确认 2，生成盈利分析。样例数，不随填写变化。", { profit: true, collapse: true });
        return;
      }
      save();
      render();
      return;
    }
    if (el.dataset.bind) applyBind(el);
  }
  function openNewRound(pid) {
    var p = project(pid);
    if (!p) return;
    var prev = latestVer(p);
    if (!prev) return;
    var oldVersions = versionsOf(p);
    var stageSnap = {};
    var extSnap = {};
    var formSnap = {};
    oldVersions.forEach(function (v) {
      stageSnap[v.id] = stageFor(p, v);
      if (S.verExternal && S.verExternal[pid] && Object.prototype.hasOwnProperty.call(S.verExternal[pid], v.id)) extSnap[v.id] = !!S.verExternal[pid][v.id];
      else extSnap[v.id] = !!S.external[pid];
      formSnap[v.id] = clone(bag(pid, v.id));
    });
    var maxN = 0;
    oldVersions.forEach(function (v) {
      var m = /V(\d+)/i.exec(v.label || "");
      if (m) maxN = Math.max(maxN, Number(m[1]));
    });
    var num = maxN + 1;
    var newId = "v" + num;
    var vs = oldVersions.map(function (v) {
      var copy = clone(v);
      copy.latest = false;
      return copy;
    });
    while (vs.some(function (v) { return v.id === newId; })) {
      num += 1;
      newId = "v" + num;
    }
    vs.push({
      id: newId,
      label: "V" + num,
      latest: true,
      hasProfit: false,
      metrics: prev.metrics ? clone(prev.metrics) : null,
      modules: prev.modules ? clone(prev.modules) : null,
      profit: null
    });
    if (!S.verMeta) S.verMeta = {};
    S.verMeta[pid] = vs;
    formSnap[newId] = clone(bag(pid, prev.id));
    if (!S.verForms) S.verForms = {};
    S.verForms[pid] = formSnap;
    stageSnap[newId] = 0;
    if (!S.verStage) S.verStage = {};
    S.verStage[pid] = stageSnap;
    extSnap[newId] = false;
    if (!S.verExternal) S.verExternal = {};
    S.verExternal[pid] = extSnap;
    S.ver[pid] = newId;
    S.look = 0;
    pushEvent(pid, "新一轮", "按 " + prev.label + " 复制填报，开 V" + num + "。回到报价准备。对外报价已清，盈利尚未出结果。");
    save();
    go("#/p/" + pid + "/s/0");
  }
  function onClick(e) {
    var t = e.target.closest("[data-act]");
    if (!t) {
      if (S.verOpen && !e.target.closest(".ver-menu")) { S.verOpen = ""; render(); }
      return;
    }
    var act = t.dataset.act;
    if (act !== "ver-toggle" && act !== "ver-pick" && S.verOpen) S.verOpen = "";
    var pid = S.projectId;
    S.focus = "";
    var lockEdit = { add: 1, del: 1, assign: 1, pick: 1, "confirm-stage": 1, "confirm-pm1": 1, "enter-pm2": 1, external: 1 };
    if (lockEdit[act] && isPastView(project(pid))) return;
    if (act === "ver-toggle") {
      S.verOpen = S.verOpen === t.dataset.key ? "" : t.dataset.key;
      render();
      return;
    }
    if (act === "ver-pick") {
      S.verOpen = "";
      if (t.dataset.change === "side-ver") {
        var whichPick = t.dataset.which;
        var sidePick = takeSide(S.compare[whichPick]);
        if (!sidePick.p) return;
        S.compare[whichPick] = sidePick.p.id + "@" + t.dataset.ver;
        go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
        return;
      }
      var vid = t.dataset.pid || S.projectId;
      if (vid) S.ver[vid] = t.dataset.ver;
      var pvPick = project(vid);
      if (pvPick && S.look > stageOf(pvPick)) S.look = stageOf(pvPick);
      save();
      if (S.view === "project" && vid) go("#/p/" + vid + "/s/" + stageOf(pvPick));
      else render();
      return;
    }
    if (act === "go") {
      var hash = t.dataset.hash || "";
      if (t.dataset.latest) {
        var hm = hash.match(/^#\/p\/([^/]+)/);
        if (hm) {
          var bp = project(hm[1]);
          var lv = bp && latestVer(bp);
          if (lv) S.ver[bp.id] = lv.id;
        }
      }
      go(hash);
      return;
    }
    if (act === "reset") {
      sessionStorage.removeItem(KEY);
      S = fresh();
      if ((location.hash || "") !== "#/todo") location.hash = "#/todo";
      else render();
      return;
    }
    if (act === "role") { S.role = t.dataset.role; save(); render(); return; }
    if (act === "look") {
      var i = Number(t.dataset.i);
      var p = project(pid);
      if (!p || i > stageOf(p) || i < 0) return;
      if (i === stageOf(p)) {
        var kind = ["prep", "start", "s1", "pm1", "s2", "pm2", "profit", "quote"][i];
        go("#/p/" + pid + "/in/" + kind);
        return;
      }
      go("#/p/" + pid + "/s/" + i);
      return;
    }
    if (act === "rollback") {
      var rp = project(pid);
      if (!rp) return;
      var curStage = stageOf(rp);
      if (curStage <= 0) return;
      var rver = versionOf(rp);
      if (!S.verStage) S.verStage = {};
      if (!S.verStage[pid]) S.verStage[pid] = {};
      if (rver) S.verStage[pid][rver.id] = curStage - 1;
      pushEvent(pid, "回退", "从「" + stageLabel(Q.stages[curStage]) + "」回退到「" + stageLabel(Q.stages[curStage - 1]) + "」。已填内容保留，这一阶段重新可改。");
      S.look = curStage - 1;
      save();
      go("#/p/" + pid + "/s/" + (curStage - 1));
      return;
    }
    if (act === "new-round") { openNewRound(pid); return; }
    if (act === "overlay") { S._overlay = t.dataset.overlay || ""; render(); return; }
    if (act === "close-overlay") {
      if (e.target.closest(".overlay-card")) return;
      S._overlay = "";
      render();
      return;
    }
    if (act === "close-compare") {
      if (e.target.closest(".overlay-card")) return;
      S.compare.open = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right);
      return;
    }
    if (act === "confirm-stage") {
      var next = Number(t.dataset.next);
      var stage = next - 1;
      if (stageGapCount(pid, stage) !== 0) return;
      slideTo(pid, next, stageLabel(Q.stages[stage]), "确认本阶段，进入「" + stageLabel(Q.stages[next]) + "」。");
      return;
    }
    if (act === "confirm-pm1") {
      if (stageGapCount(pid, 3) !== 0) return;
      slideTo(pid, 4, "PM 确认 1", "确认并进入二阶段。");
      return;
    }
    if (act === "enter-pm2") {
      if (!project(pid) || stageOf(project(pid)) !== 4) return;
      slideTo(pid, 5, "二阶段成本", "进入 PM 确认 2。");
      return;
    }
    if (act === "open-picker") { S.picker = t.dataset.which; render(); return; }
    if (act === "close-picker") {
      if (e.target.closest(".overlay-card")) return;
      S.picker = "";
      render();
      return;
    }
    if (act === "pick-project") {
      var chosen = project(t.dataset.pid);
      if (!chosen) return;
      var latest = latestVer(chosen);
      S.compare[t.dataset.which] = chosen.id + "@" + (latest ? latest.id : "v1");
      S.picker = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
      return;
    }
    if (act === "pick") { S.picking = S.picking === t.dataset.role ? "" : t.dataset.role; save(); render(); return; }
    if (act === "assign") {
      bag(pid).assign[t.dataset.role] = t.dataset.person || "";
      S.picking = "";
      save();
      render();
      return;
    }
    if (act === "toggle") {
      var key = t.dataset.key;
      var wasOpen = S.ui[key] !== false;
      S.ui[key] = !wasOpen;
      if (!wasOpen) S._animDrawer = key;
      render();
      return;
    }
    if (act === "add") {
      var kind = t.dataset.add;
      var f = bag(pid);
      if (kind === "material") f.material.rows.push(Q.blanks.part());
      else if (kind === "labor") f.labor.ops.push(Q.blanks.op());
      else if (kind === "cons") f.cons.rows.push(Q.blanks.cons());
      else if (kind === "capex") f.capex.groups[t.dataset.group].push(Q.blanks.equip());
      save();
      render();
      return;
    }
    if (act === "del") { delPath(bag(pid), t.dataset.path); save(); render(); return; }
    if (act === "external") {
      var qp = project(pid);
      if (!qp || externalOf(qp)) return;
      var qv = versionOf(qp);
      if (S.verExternal && S.verExternal[pid] && qv && Object.prototype.hasOwnProperty.call(S.verExternal[pid], qv.id)) S.verExternal[pid][qv.id] = true;
      else S.external[pid] = true;
      var who = personName(bag(pid).assign.sales) || "销售";
      pushEvent(pid, "已对外", who + " 确认对外报价。");
      save();
      render();
      return;
    }
    if (act === "side") {
      S.compare[t.dataset.which] = t.dataset.key;
      var open = S.compare.open ? "/" + S.compare.open : "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right + open);
      return;
    }
    if (act === "swap") {
      var tmp = S.compare.left;
      S.compare.left = S.compare.right;
      S.compare.right = tmp;
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
      return;
    }
    if (act === "compare-open") {
      var mod = t.dataset.mod;
      var nextOpen = S.compare.open === mod ? "" : mod;
      S.compare.open = nextOpen;
      if (nextOpen) S._animDrawer = "cmp:" + nextOpen;
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (nextOpen ? "/" + nextOpen : ""));
    }
  }

  function render() {
    var y = S._scroll || 0;
    var focus = S.focus;
    var inner = S.view === "board" ? viewBoard()
      : S.view === "compare" ? viewCompare()
        : S.view === "input" ? viewInput()
          : S.view === "project" ? viewProject()
            : viewTodo();
    document.getElementById("app").innerHTML = shell(inner);
    if (y && document.scrollingElement) document.scrollingElement.scrollTop = y;
    if (focus) {
      var el = document.querySelector('[data-focus="' + String(focus).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]');
      if (el && el.focus) {
        el.focus();
        if (el.setSelectionRange && typeof el.value === "string") {
          var n = el.value.length;
          try { el.setSelectionRange(n, n); } catch (err) { /* number inputs */ }
        }
      }
    }
    document.querySelectorAll(".main.is-readonly input, .main.is-readonly select, .main.is-readonly textarea").forEach(function (node) {
      node.disabled = true;
    });
    if (S.verOpen && !focus) {
      var opt = document.querySelector(".ver-opt.is-on") || document.querySelector(".ver-opt");
      if (opt) opt.focus();
    }
    paintMotion();
  }
  function paintMotion() {
    var bar = document.querySelector(".topbar");
    if (bar) document.documentElement.style.setProperty("--topbar-h", bar.offsetHeight + "px");
    var band = document.querySelector(".rail-blue");
    if (band && S._bandFrom != null && S._bandTo != null && S._bandFrom !== S._bandTo && !reducedMotion()) {
      var from = S._bandFrom;
      var to = S._bandTo;
      band.style.transition = "none";
      band.style.transform = "translateX(calc(" + from + " * (100% + var(--gap))))";
      band.getBoundingClientRect();
      band.style.transition = "transform 320ms ease";
      band.style.transform = "translateX(calc(" + to + " * (100% + var(--gap))))";
    }
    S._bandFrom = null;
    S._bandTo = null;
    document.querySelectorAll(".drawer.will-open").forEach(function (el) {
      el.getBoundingClientRect();
      el.classList.add("is-open");
    });
    S._animDrawer = "";
  }

  S = load();
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  document.addEventListener("keydown", function (e) {
    if (S.verOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      var opts = Array.prototype.slice.call(document.querySelectorAll(".ver-pop .ver-opt"));
      if (!opts.length) return;
      e.preventDefault();
      var idx = opts.indexOf(document.activeElement);
      var next = e.key === "ArrowDown" ? (idx < 0 ? 0 : Math.min(opts.length - 1, idx + 1)) : (idx < 0 ? opts.length - 1 : Math.max(0, idx - 1));
      opts[next].focus();
      return;
    }
    if (e.key !== "Escape") return;
    if (S.verOpen) { S.verOpen = ""; render(); return; }
    if (S._overlay) { S._overlay = ""; render(); return; }
    if (S.picker) { S.picker = ""; render(); return; }
    if (S.view === "compare" && S.compare.open) {
      S.compare.open = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right);
    }
  });
  window.addEventListener("hashchange", onHash);
  if (!location.hash) location.hash = "#/todo";
  else onHash();
})();
