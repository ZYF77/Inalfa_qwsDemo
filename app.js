/* QWS quote shell. Editing a cell updates that block only. Profit stays on the version. */
(function () {
  var Q = window.QWS;
  var KEY = "qws-web-session-v5";
  var SEED_PROJECT_IDS = {};
  Q.projects.forEach(function (p) { SEED_PROJECT_IDS[p.id] = true; });
  var KIND = { prep: 0, start: 1, s1: 2, pm1: 3, s2: 4, pm2: 5, profit: 6, quote: 7 };
  var STAGE_EN = {
    prep: ["Preparation", "Preparation"],
    start: ["Kick-off", "Kick-off"],
    s1: ["Phase 1 input", "Phase 1 input"],
    pm1: ["PM confirm ①", "PM confirm ①"],
    s2: ["Phase 2 input", "Phase 2 input"],
    pm2: ["PM confirm ②", "PM confirm ②"],
    profit: ["Margin Analysis", "Margin Analysis"],
    approve: ["Approval & quoting", "Approval & quoting"]
  };
  var ROLE_EN = {
    pm: "PM",
    bd: "BD",
    finance: "Finance",
    quality: "Quality",
    sdt: "SDT",
    purchase: "Purchase",
    scm: "SCM",
    tooling: "Tooling",
    engineering: "Engineering",
    operations: "Operations",
    ame: "AME",
    ce: "Cost Engineering",
    sales: "BD",
    buy: "Purchase",
    rd: "Engineering",
    ops: "Operations"
  };
  function canonRole(id) {
    var alias = (Q.roleAlias) || { sales: "bd", buy: "purchase", rd: "engineering", ops: "operations" };
    return alias[id] || id;
  }
  var PM1_EN = { info: "Project info", volc: "Customer volume", voli: "Internal volume", price: "Price & LTA", draw: "Drawings" };
  var GAP_EN = {
    "还没有这块": "Nothing here yet",
    "还没有零件行": "No part rows yet",
    "还没有设备行": "No equipment rows yet",
    "还没有辅料行": "No consumable rows yet",
    "还没有物流样例": "No logistics sample yet",
    "尚未确认对外报价": "External quote not confirmed yet"
  };
  var KINDS = ["prep", "start", "s1", "pm1", "s2", "pm2", "profit", "quote"];
  var THEME_KEY = "qws-web-theme";
  var THEME_DEF = "hrdash";
  var THEME_SWITCH = false;
  function isThemeName(name) {
    return name === "paper" || name === "cobalt" || name === "hrdash";
  }
  function themeColor(name, fallback) {
    var v = "";
    try { v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { /* ignore */ }
    return v || fallback || "";
  }
  function stageColor(i) {
    return themeColor("--stage-" + i, themeColor("--stage-0", "#5C6B66"));
  }
  function currentTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    return isThemeName(t) ? t : THEME_DEF;
  }
  function loadTheme() {
    if (!THEME_SWITCH) return THEME_DEF;
    try {
      var s = localStorage.getItem(THEME_KEY);
      if (isThemeName(s)) return s;
    } catch (e) { /* ignore */ }
    return THEME_DEF;
  }
  function applyTheme(name) {
    var t = THEME_SWITCH && isThemeName(name) ? name : THEME_DEF;
    document.documentElement.setAttribute("data-theme", t);
    return t;
  }
  function setTheme(name) {
    var t = applyTheme(name);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
    return t;
  }
  function chartBrand() { return themeColor("--primary", "#C45C26"); }
  function chartGreen() { return themeColor("--lower", "#2F7A55"); }
  function chartMute() { return themeColor("--chart-mute", "#5F6963"); }
  function chartInk() { return themeColor("--ink", "#1C2421"); }
  function chartMist() { return themeColor("--mist", "#6B746E"); }
  function chartBg() { return themeColor("--paper", "#F7F8F6"); }
  function chartLine() { return themeColor("--line", "rgba(28,36,33,0.12)"); }
  function chartRisk() { return themeColor("--higher", "#C2473A"); }
  function chartWarn() { return themeColor("--warning", "#C4A035"); }
  function chartWarnInk() { return themeColor("--pending-ink", "#8A6A12"); }
  var SIDE_KEY = "qws-web-side-v1";
  var SIDE_MIN = 200;
  var SIDE_MAX = 360;
  var SIDE_DEF = 248;
  var SIDE_RAIL = 64;
  var S;
  var SIDE = { w: SIDE_DEF, c: null, fill: null, proj: "" };
  var indReady = false;
  var curSideKey = "";
  var flyTimer = 0;
  var flyKey = "";
  var flyAnchor = null;
  var sideDragging = false;
  var saveTimer = 0;
  var calcTimer = 0;

  function isEn() { return !!(S && S.lang === "en"); }
  function t(zh, en) { return isEn() ? (en || zh) : zh; }
  function modName(meta) {
    if (!meta) return "";
    return isEn() ? (meta.en || meta.name) : meta.name;
  }
  /* Access Standard Guideline → Demo 角色；页签/待办按此过滤 */
  function moduleRoles(meta) {
    if (!meta) return [];
    if (meta.roles && meta.roles.length) return meta.roles;
    return meta.role ? [meta.role] : [];
  }
  function canCreateQuote() {
    return canonRole(S.role) === "pm";
  }
  function canAccessModule(meta, roleId) {
    var role = canonRole(roleId || S.role);
    return moduleRoles(meta).indexOf(role) >= 0;
  }
  function modulesForRole(roleId) {
    return Q.costModules.filter(function (m) { return canAccessModule(m, roleId); });
  }
  function clampCostTab() {
    if (S.look !== 4 && !(S.view === "input" && S.inputKind === "s2")) return false;
    var tab = S.tab || "";
    if (!tab || tab === "overview") return false;
    var meta = Q.costModules.filter(function (m) { return m.id === tab; })[0];
    if (meta && canAccessModule(meta)) return false;
    S.tab = "overview";
    if (S.view === "input") S.inputMod = "";
    return true;
  }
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
  function thou(n) {
    var x = Number(n);
    if (n == null || n === "" || n === "—" || isNaN(x)) return "—";
    var neg = x < 0;
    var abs = Math.abs(x);
    var str = (Math.abs(abs - Math.round(abs)) < 1e-6) ? String(Math.round(abs)) : (Math.round(abs * 100) / 100).toFixed(2);
    if (str.slice(-3) === ".00") str = str.slice(0, -3);
    var bits = str.split(".");
    var s = bits[0];
    var out = "";
    while (s.length > 3) {
      out = "," + s.slice(-3) + out;
      s = s.slice(0, -3);
    }
    return (neg ? "-" : "") + s + out + (bits[1] ? "." + bits[1] : "");
  }
  function kYuan(n) {
    var text = thou(n);
    if (text === "—") return "—";
    return text + " " + t("千元", "k CNY");
  }
  function yuanAmt(n) {
    var text = thou(n);
    if (text === "—") return "—";
    return text + " " + t("元", "CNY");
  }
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
  function dueBadge(due, withWord, settled) {
    var kind = settled ? "far" : dueKind(due);
    var word = kind === "over" ? t("已超期", "Overdue") : (kind === "near" ? t("临近", "Due Soon") : t("还早", "On Track"));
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
      return { label: t("净报价", "Net Price"), text: isNaN(n) ? String(ver.metrics.price) : n.toFixed(2) };
    }
    var vol = bag(p.id, ver.id);
    var base = vol && vol.volume ? vol.volume.basePrice : "";
    if (blank(base)) return null;
    var b = Number(base);
    return { label: t("基价", "Base Price"), text: isNaN(b) ? String(base) : b.toFixed(2) };
  }
  // Volume & Price 按 Excel 公式：净报价 = 基价 + 件价摊销 + 累计年降影响。量纲为千件，收入为千元。
  function fmtMap(map, fmt) {
    var o = {};
    Object.keys(map || {}).forEach(function (k) { o[k] = (fmt || money2)(map[k]); });
    return o;
  }
  function modelOf(p, verId) {
    return Q.calcModel(bag(p.id, verId) || {});
  }
  function volumeCalc(v, b) {
    v = v || {};
    var years = v.years || [];
    var vol = Q.calcVolume(v, years);
    var pr = b ? Q.calcModel(b).price : Q.calcPrice(v, years, vol, null);
    return {
      customerTotal: intStr(vol.customerTotal),
      internalTotal: intStr(vol.internalTotal),
      maxTotal: intStr(vol.maxTotal),
      internal: fmtMap(vol.internal, intStr),
      cumulative: fmtMap(vol.cumulative, intStr),
      maxCap: fmtMap(vol.maxCap, intStr),
      baseAfter: fmtMap(pr.base),
      ltaBaseAmt: fmtMap(pr.ltaBase),
      net: fmtMap(pr.net),
      ltaNetAmt: fmtMap(pr.ltaNet),
      revenue: fmtMap(pr.revenue, intStr)
    };
  }
  // 单件材料 = Bom Quantity × Final Quoted Price（Extended Material Cost）。
  function materialUnit(r) {
    if (!r || (blank(r.qty) && blank(r.quote))) return null;
    return Q.partCost(r).ext;
  }
  // 单件分钟 = Operators × Cycle Time in seconds / 60。
  function laborMinutes(o) {
    if (!o || (blank(o.operators) && blank(o.seconds))) return null;
    return num(o.operators) * num(o.seconds) / 60;
  }
  function project(id) { return Q.projects.filter(function (p) { return p.id === id; })[0]; }
  function versionsOf(p) {
    if (!p) return [];
    if (S && S.verMeta && S.verMeta[p.id] && S.verMeta[p.id].length) return S.verMeta[p.id];
    return p.versions || [];
  }
  function hasQuotes(p) {
    return !!(p && versionsOf(p).length);
  }
  function bag(pid, verId) {
    var id = verId;
    if (!id) {
      var p = project(pid);
      var ver = p && versionOf(p);
      id = ver && ver.id;
    }
    if (S && S.verForms && S.verForms[pid] && id && S.verForms[pid][id]) return S.verForms[pid][id];
    var seed = project(pid);
    if (seed && seed.verForms && id && seed.verForms[id]) return seed.verForms[id];
    return S.forms[pid];
  }
  function personName(id) {
    var hit = Q.people.filter(function (p) { return p.id === id; })[0];
    return hit ? hit.name : "";
  }
  function assignIds(val) {
    if (Array.isArray(val)) return val.filter(function (id) { return !blank(id); });
    if (blank(val)) return [];
    return [String(val)];
  }
  function assignEmpty(val) { return !assignIds(val).length; }
  function assignNames(val) {
    return assignIds(val).map(personName).filter(Boolean);
  }
  function assignLabel(val, fallback) {
    var names = assignNames(val);
    if (!names.length) return fallback || "";
    return names.join("、");
  }
  function normalizeAssign(assign) {
    assign = assign || {};
    var alias = (Q.roleAlias) || {};
    Object.keys(alias).forEach(function (old) {
      var neu = alias[old];
      if ((!assign[neu] || !assignIds(assign[neu]).length) && assign[old] != null) {
        assign[neu] = assign[old];
      }
      delete assign[old];
    });
    Q.roles.forEach(function (r) {
      assign[r.id] = assignIds(assign[r.id]);
    });
    return assign;
  }
  function customerOf(p) {
    var b = bag(p.id);
    var name = b && b.prep && b.prep.customerName;
    return name || p.short || p.name || p.id;
  }
  function chevronStrip(opts) {
    opts = opts || {};
    var cur = opts.cur;
    var look = opts.look;
    var selected = opts.selected;
    var counts = opts.counts || {};
    var act = opts.act || "look";
    return '<ol class="chevron-strip" aria-label="' + esc(t("阶段", "Stages")) + '">' + Q.stages.map(function (s, i) {
      var cls = "chev";
      if (typeof selected === "number" && selected === i) cls += " is-on";
      if (typeof cur === "number") {
        if (i < cur) cls += " is-done";
        else if (i === cur) cls += " is-now";
      }
      if (typeof look === "number" && look === i && look !== cur) cls += " is-looking";
      var n = counts[i] != null ? counts[i] : "";
      var tip = stageLabel(s);
      if (n !== "" && opts.countWord) tip += " · " + n + opts.countWord;
      return '<li><button type="button" class="' + cls + '" style="--stage:' + stageColor(i) + '" data-act="' + act + '" data-i="' + i + '" title="' + esc(tip) + '" aria-pressed="' + (cls.indexOf("is-on") >= 0 ? "true" : "false") + '"><span class="chev-lab">' + esc(stageShort(s)) + '</span>' + (n === "" ? "" : '<span class="chev-n">' + n + "</span>") + "</button></li>";
    }).join("") + "</ol>";
  }
  function roleName(id) {
    id = canonRole(id);
    if (isEn() && ROLE_EN[id]) return ROLE_EN[id];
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
    if (isEn() && STAGE_EN[s.id]) return STAGE_EN[s.id][0];
    return s.name;
  }
  function stageShort(s) {
    if (!s) return "";
    if (isEn() && STAGE_EN[s.id]) return STAGE_EN[s.id][1];
    return s.short;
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
  function quoteSettled(p) {
    if (!p) return false;
    if (liveStage(p) >= 7) return true;
    var ver = latestVer(p);
    return !!(ver && externalOn(p.id, ver.id));
  }
  function parseYear(s) {
    var m = String(s || "").match(/(\d{4})\s*$/);
    return m ? Number(m[1]) : 0;
  }
  function yearsFromBag(b) {
    var prep = (b && b.prep) || {};
    var a = parseYear(prep.sop);
    var bY = parseYear(prep.eop);
    if (a && bY && bY >= a && bY - a <= 40) {
      var out = [];
      var y;
      for (y = a; y <= bY; y++) out.push(y);
      return out;
    }
    return ((b && b.volume && b.volume.years) || []).slice();
  }
  function yearsOf(p, verId) { return yearsFromBag(bag(p.id, verId)); }
  function profitUnlocked(p, ver) {
    ver = ver || versionOf(p);
    if (!p || !ver) return false;
    if (ver.hasProfit) return true;
    if (S.verProfit && S.verProfit[p.id] && S.verProfit[p.id][ver.id]) return true;
    if (stageFor(p, ver) >= 6) return true;
    if (S.profitOn && S.profitOn[p.id]) {
      if (!S.verMeta || !S.verMeta[p.id] || !S.verMeta[p.id].length) return true;
      var latest = latestVer(p);
      if (latest && ver.id === latest.id) return true;
    }
    return false;
  }
  function moduleMoney(p, meta, verId) {
    var m = modelOf(p, verId)[meta.id];
    return m && m.card != null ? m.card : null;
  }
  function illustrateProfit(p, verId) {
    var b = bag(p.id, verId) || {};
    var years = yearsFromBag(b);
    var vol = volumeCalc(Object.assign({}, b.volume || {}, { years: years }), b);
    var unit = 0;
    var mat = moduleMoney(p, { id: "material" }, verId);
    var labor = moduleMoney(p, { id: "labor" }, verId);
    var ship = moduleMoney(p, { id: "ship" }, verId);
    Q.costModules.forEach(function (m) {
      var n = moduleMoney(p, m, verId);
      if (n != null) unit += n;
    });
    var matV = mat != null ? mat : unit * 0.56;
    var laborV = labor != null ? labor : unit * 0.18;
    var shipV = ship != null ? ship : unit * 0.06;
    var variV = Math.max(0, unit - matV - laborV - shipV);
    var floor = 11;
    var yearRows = years.map(function (y) {
      var price = num(vol.net && vol.net[y]);
      var inn = num(vol.internal && vol.internal[y]);
      var std = matV + laborV + variV;
      var cm = price - std - shipV;
      var cmPct = price ? cm / price * 100 : 0;
      var da = price * 0.045;
      var oh = price * 0.055;
      var warr = price * 0.02;
      var ebit = cm - da - oh - warr;
      var ebitPct = price ? ebit / price * 100 : 0;
      return {
        y: y,
        vol: intStr(inn),
        price: money2(price),
        std: money2(std),
        mat: money2(matV),
        labor: money2(laborV),
        vari: money2(variV),
        ship: money2(shipV),
        cm: money2(cm),
        cmPct: money2(cmPct),
        da: money2(da),
        oh: money2(oh),
        warr: money2(warr),
        ebit: money2(ebit),
        ebitPct: money2(ebitPct),
        profitK: intStr(ebit * inn)
      };
    });
    var profitFrom = "—";
    var totalProfit = 0;
    var totalRev = 0;
    var totalCm = 0;
    var totalEbit = 0;
    yearRows.forEach(function (r) {
      var pk = num(r.profitK);
      var v = num(r.vol);
      if (profitFrom === "—" && pk > 0) profitFrom = String(r.y);
      totalProfit += pk;
      totalRev += num(r.price) * v;
      totalCm += num(r.cm) * v;
      totalEbit += num(r.ebit) * v;
    });
    var avgCmPct = totalRev ? (totalCm / totalRev * 100) : (yearRows.length ? num(yearRows[0].cmPct) : 0);
    var avgEbitPct = totalRev ? (totalEbit / totalRev * 100) : (yearRows.length ? num(yearRows[0].ebitPct) : 0);
    var npvNum = Math.round(totalProfit * 0.78);
    var irrNum = Math.max(4, Math.min(45, 11 + avgEbitPct * 1.15));
    var pbNum = Math.max(1.2, Math.min(6.5, 4.8 - avgEbitPct * 0.18));
    var bepNum = avgCmPct > 0 ? Math.max(25, Math.min(98, Math.round((1 - avgEbitPct / avgCmPct) * 100))) : 72;
    return {
      illustrative: true,
      floor: floor,
      profitFrom: profitFrom,
      cm: money2(avgCmPct),
      ebit: money2(avgEbitPct),
      npv: intStr(npvNum),
      irr: money2(irrNum),
      pb: (Math.round(pbNum * 10) / 10).toFixed(1),
      bep: String(bepNum),
      ebitWarn: avgEbitPct < floor,
      years: yearRows,
      waterfall: []
    };
  }
  function profitOf(p) {
    var ver = versionOf(p);
    if (!ver || !profitUnlocked(p, ver)) return null;
    if (ver.profit && ver.profit.years && ver.profit.years.length) return ver.profit;
    var seed = (p.versions || []).filter(function (v) { return v.id === ver.id && v.profit && v.profit.years && v.profit.years.length; })[0];
    if (seed) return seed.profit;
    return illustrateProfit(p, ver.id);
  }
  function curveOf(side) {
    if (!side || !side.p || !side.v || !profitUnlocked(side.p, side.v)) return null;
    if (side.v.profit && side.v.profit.years && side.v.profit.years.length) return side.v.profit;
    var seed = (side.p.versions || []).filter(function (v) { return v.id === side.v.id && v.profit && v.profit.years && v.profit.years.length; })[0];
    if (seed) return seed.profit;
    return illustrateProfit(side.p, side.v.id);
  }
  function profitForVer(p, ver) {
    if (!p || !ver) return null;
    return curveOf({ p: p, v: ver });
  }
  function verHasProfitCurve(p, ver) {
    var pr = profitForVer(p, ver);
    return !!(pr && pr.years && pr.years.length);
  }
  function profitReadyVers(p) {
    return versionsOf(p).filter(function (v) { return verHasProfitCurve(p, v); });
  }
  function firstProfitProject() {
    var hit = Q.projects.filter(function (p) { return profitReadyVers(p).length; })[0];
    return hit || Q.projects[0] || null;
  }
  function resetProfitCmp(pid) {
    if (!S.profitCmp) S.profitCmp = { pid: "", focus: "", on: [] };
    var p = project(pid) || firstProfitProject();
    if (!p) {
      S.profitCmp.pid = "";
      S.profitCmp.focus = "";
      S.profitCmp.on = [];
      return;
    }
    var ready = profitReadyVers(p);
    var latest = latestVer(p);
    var focus = ready.filter(function (v) { return latest && v.id === latest.id; })[0] || ready[0] || latest;
    S.profitCmp.pid = p.id;
    S.profitCmp.focus = focus ? focus.id : "";
    S.profitCmp.on = ready.map(function (v) { return v.id; });
    if (focus && S.profitCmp.on.indexOf(focus.id) < 0) S.profitCmp.on.push(focus.id);
  }
  function ensureProfitCmp(pidPrefer) {
    if (!S.profitCmp) S.profitCmp = { pid: "", focus: "", on: [] };
    var p = project(pidPrefer || S.profitCmp.pid) || firstProfitProject();
    if (!p) {
      S.profitCmp.pid = "";
      S.profitCmp.focus = "";
      S.profitCmp.on = [];
      return null;
    }
    if (S.profitCmp.pid !== p.id) {
      resetProfitCmp(p.id);
      S.projectId = p.id;
      return p;
    }
    var ready = profitReadyVers(p);
    var readyIds = ready.map(function (v) { return v.id; });
    if (!S.profitCmp.focus || readyIds.indexOf(S.profitCmp.focus) < 0) {
      var latest = latestVer(p);
      S.profitCmp.focus = (ready.filter(function (v) { return latest && v.id === latest.id; })[0] || ready[0] || latest || {}).id || "";
    }
    if (!Array.isArray(S.profitCmp.on)) S.profitCmp.on = [];
    S.profitCmp.on = S.profitCmp.on.filter(function (id) { return readyIds.indexOf(id) >= 0; });
    if (S.profitCmp.focus && S.profitCmp.on.indexOf(S.profitCmp.focus) < 0) S.profitCmp.on.push(S.profitCmp.focus);
    if (!S.profitCmp.on.length && readyIds.length) S.profitCmp.on = readyIds.slice();
    S.projectId = p.id;
    return p;
  }
  function profitVerColor(verId, focusId, idx) {
    if (verId === focusId) return chartBrand();
    return idx % 2 === 0 ? chartGreen() : chartMute();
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
  var chartInst = [];
  var chartOpts = {};
  var boardPreviews = {};
  var overlayReturn = null;
  var drawerWasOpen = false;
  var cascadeToken = 0;
  var popHideTimer = 0;
  function chartFont() { return themeColor("--font") || "IBM Plex Sans, IBM Plex Sans SC, PingFang SC, Noto Sans SC, sans-serif"; }
  function monoFont() { return themeColor("--mono") || "JetBrains Mono, ui-monospace, monospace"; }
  function chartTip() {
    return {
      backgroundColor: chartBg(),
      borderColor: chartLine(),
      borderWidth: 1,
      textStyle: { color: chartInk(), fontFamily: chartFont(), fontSize: 13 },
      extraCssText: "box-shadow:var(--shadow-lift);border-radius:10px;"
    };
  }
  function valueAxis(name) {
    var ax = {
      type: "value",
      axisLabel: { color: chartMist(), fontFamily: monoFont(), fontSize: 11, formatter: function (v) { return thou(v); } },
      axisLine: { show: true, lineStyle: { color: chartLine() } },
      splitLine: { lineStyle: { color: chartLine() } }
    };
    if (name) ax.name = name;
    if (name) ax.nameTextStyle = { color: chartMist(), fontFamily: chartFont(), fontSize: 12 };
    return ax;
  }
  function catAxis(data, extra) {
    var ax = {
      type: "category",
      data: data,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: chartLine() } },
      axisLabel: { color: chartInk(), fontFamily: chartFont(), fontSize: 12, interval: 0 }
    };
    extra = extra || {};
    Object.keys(extra).forEach(function (k) {
      if (k === "axisLabel") ax.axisLabel = Object.assign({}, ax.axisLabel, extra.axisLabel);
      else ax[k] = extra[k];
    });
    return ax;
  }
  function chartLegend(names) {
    return {
      data: names,
      bottom: 0,
      icon: "roundRect",
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: chartInk(), fontFamily: chartFont(), fontSize: 12 }
    };
  }
  function tipFmt(params) {
    var list = Array.isArray(params) ? params : [params];
    var title = list[0] ? (list[0].axisValueLabel || list[0].name || "") : "";
    var lines = list.filter(function (p) {
      if (!p.seriesName || p.seriesName === "__pad") return false;
      if (p.componentType && p.componentType !== "series") return false;
      if (p.seriesType === "custom" || p.seriesType === "scatter") return false;
      return true;
    }).map(function (p) {
      var text = "—";
      if (p.data && p.data.tip != null) text = p.data.tip;
      else if (p.value != null && p.value !== "-") text = thou(p.value);
      return '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:20px;margin:3px 0;min-width:168px">'
        + "<span>" + (p.marker || "") + esc(p.seriesName) + "</span>"
        + '<span style="font-family:' + monoFont() + ';font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap">' + esc(text) + "</span></div>";
    });
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(title) + "</div>" + lines.join("");
  }
  function pt(value, tip, extra) {
    var o = { value: value, tip: tip };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function deltaUp() { return chartGreen(); }
  function deltaDn() { return chartRisk(); }
  /** 右侧相对左侧的百分比差；默认按「越高越好」着色（盈利类指标）。持平或不可算返回 null。 */
  function cmpSideDelta(av, bv) {
    if (av == null || bv == null || isNaN(av) || isNaN(bv) || av === 0) return null;
    var pct = (bv - av) / Math.abs(av) * 100;
    if (!isFinite(pct) || Math.abs(pct) < 0.05) return null;
    var higher = pct > 0;
    var rounded = Math.round(pct * 10) / 10;
    var sign = rounded > 0 ? "+" : "";
    return {
      higher: higher,
      good: higher,
      pct: rounded,
      color: higher ? deltaUp() : deltaDn(),
      text: sign + rounded.toFixed(1) + "%",
      bg: higher ? "rgba(47,122,85,0.14)" : "rgba(194,71,58,0.14)"
    };
  }
  /** 成本对比：越低越好。右侧更低=正面绿，右侧更高=警示红。 */
  function cmpCostDelta(av, bv) {
    if (av == null || bv == null || isNaN(av) || isNaN(bv) || av === 0) return null;
    var pct = (bv - av) / Math.abs(av) * 100;
    if (!isFinite(pct) || Math.abs(pct) < 0.05) return null;
    var higher = pct > 0;
    var rounded = Math.round(pct * 10) / 10;
    var good = !higher;
    var sign = rounded > 0 ? "+" : "";
    var abs = Math.round((bv - av) * 100) / 100;
    var absSign = abs > 0 ? "+" : "";
    return {
      higher: higher,
      good: good,
      pct: rounded,
      diff: abs,
      color: good ? deltaUp() : deltaDn(),
      text: sign + rounded.toFixed(1) + "%",
      diffText: absSign + money2(abs) + " " + t("元", "CNY"),
      bg: good ? "rgba(47,122,85,0.14)" : "rgba(194,71,58,0.14)"
    };
  }
  function cmpCostDeltaTipHtml(d) {
    if (!d) return "";
    return "<div style=\"margin-top:8px;padding-top:6px;border-top:1px solid " + chartLine() + ";color:" + d.color + ";font-family:" + monoFont() + ";font-weight:600\">"
      + '<div style="display:flex;justify-content:space-between;gap:16px;margin:2px 0"><span>' + esc(t("差值", "Diff")) + "</span><span>" + esc(d.diffText) + "</span></div>"
      + '<div style="display:flex;justify-content:space-between;gap:16px;margin:2px 0"><span>' + esc(t("相对左侧", "vs left")) + "</span><span>" + esc(d.text) + "</span></div></div>";
  }
  /** 横向成本条：条端外侧标差值徽章（越低越好），虚线连左右端值。
   *  opts.distance：徽章相对更长条右端的像素偏移（默认 72；弹层更窄时可加大）。 */
  function horizCmpDeltaExtras(cats, leftVals, rightVals, opts) {
    opts = opts || {};
    var badgeDist = opts.distance != null ? opts.distance : 72;
    var markData = [];
    var lineData = [];
    var i;
    for (i = 0; i < cats.length; i++) {
      var av = leftVals[i];
      var bv = rightVals[i];
      var d = cmpCostDelta(av, bv);
      if (!d) continue;
      var cat = cats[i];
      markData.push({
        name: d.text,
        // 锚在更长条右端；徽章用像素 distance 推到「xx.xx 元」外侧
        coord: [Math.max(av, bv), cat],
        symbol: "circle",
        symbolSize: 1,
        itemStyle: { color: "transparent", borderWidth: 0 },
        label: {
          show: true,
          position: "right",
          distance: badgeDist,
          formatter: d.text,
          color: d.color,
          backgroundColor: d.bg,
          padding: [3, 7],
          borderRadius: 4,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: monoFont()
        }
      });
      lineData.push([
        { coord: [av, cat], symbol: "none" },
        {
          coord: [bv, cat],
          symbol: "none",
          lineStyle: { type: "dashed", color: d.color, width: 1.2, opacity: 0.85 }
        }
      ]);
    }
    var hiName = t("更高", "Higher");
    var loName = t("更低", "Lower");
    return {
      legendNames: [loName, hiName],
      series: [
        {
          name: loName,
          type: "scatter",
          data: [],
          symbol: "roundRect",
          symbolSize: [10, 6],
          itemStyle: { color: deltaUp() },
          tooltip: { show: false },
          silent: true,
          legendHoverLink: false
        },
        {
          name: hiName,
          type: "scatter",
          data: [],
          symbol: "roundRect",
          symbolSize: [10, 6],
          itemStyle: { color: deltaDn() },
          tooltip: { show: false },
          silent: true,
          legendHoverLink: false
        },
        {
          name: "__delta",
          type: "scatter",
          data: [],
          tooltip: { show: false },
          silent: true,
          legendHoverLink: false,
          markPoint: markData.length ? { symbol: "circle", symbolSize: 1, data: markData, silent: true } : undefined,
          markLine: lineData.length ? {
            symbol: "none",
            silent: true,
            animation: false,
            label: { show: false },
            lineStyle: { type: "dashed", width: 1.2 },
            data: lineData
          } : undefined
        }
      ]
    };
  }
  function chartLegendWithDelta(names, deltaNames) {
    var data = (names || []).concat(deltaNames || []);
    return Object.assign(chartLegend(data), { selectedMode: false });
  }
  function putChart(key, opt, h) {
    chartOpts[key] = opt;
    return '<div class="chart-host" data-chart-key="' + esc(key) + '" style="height:' + (h || 300) + 'px"></div>';
  }
  function chartPaper(title, key, opt, h, note) {
    return '<section class="chart-paper">' + (title ? "<h3>" + title + "</h3>" : "")
      + (note ? '<p class="chart-note">' + note + "</p>" : "")
      + putChart(key, opt, h) + "</section>";
  }
  function lineOpt(series, yName, meanY) {
    var years = [];
    series.forEach(function (s) {
      (s.points || []).forEach(function (p) { if (years.indexOf(p.y) < 0) years.push(p.y); });
    });
    years.sort(function (a, b) { return a - b; });
    var named = series.map(function (s) { return s.label; });
    return {
      color: series.map(function (s) { return s.color || chartBrand(); }),
      tooltip: Object.assign({ trigger: "axis", formatter: tipFmt }, chartTip()),
      legend: chartLegend(named),
      grid: { left: 16, right: 24, top: 28, bottom: 46, containLabel: true },
      xAxis: catAxis(years.map(String), { name: t("年份", "Year"), nameLocation: "middle", nameGap: 28, nameTextStyle: { color: chartMist(), fontFamily: chartFont(), fontSize: 12 } }),
      yAxis: valueAxis(yName || t("千元", "k CNY")),
      series: series.map(function (s, si) {
        var map = {};
        (s.points || []).forEach(function (p) { map[p.y] = p.v; });
        var mark = [];
        if (si === 0) mark.push({ yAxis: 0, label: { show: false }, lineStyle: { color: chartInk(), type: "solid", width: 1, opacity: 0.45 } });
        if (s.focus && meanY != null && !isNaN(meanY)) {
          mark.push({
            yAxis: meanY,
            label: { show: true, formatter: t("当前版均值", "Focus avg"), color: chartMist(), fontSize: 11, fontFamily: chartFont() },
            lineStyle: { color: chartMute(), type: "dashed", width: 1.4 }
          });
        }
        var item = {
          name: s.label,
          type: "line",
          showSymbol: true,
          symbolSize: s.focus ? 8 : 6,
          lineStyle: { width: s.focus ? 2.6 : 2 },
          data: years.map(function (y) {
            if (map[y] == null || map[y] === "") return null;
            return pt(map[y], kYuan(map[y]));
          })
        };
        if (mark.length) item.markLine = { symbol: "none", data: mark, silent: true };
        return item;
      })
    };
  }
  function disposeCharts() {
    chartInst.forEach(function (c) { try { c.dispose(); } catch (err) { /* gone */ } });
    chartInst = [];
  }
  function mountChartHost(el) {
    if (!window.echarts || !el) return;
    var reduce = reducedMotion();
    var key = el.getAttribute("data-chart-key");
    var opt = chartOpts[key];
    if (!opt) return;
    var inst = window.echarts.init(el, null, { renderer: "canvas" });
    opt.animation = !reduce;
    opt.animationDuration = reduce ? 0 : 480;
    opt.animationDurationUpdate = reduce ? 0 : 200;
    opt.textStyle = { fontFamily: chartFont() };
    if (!opt.color) opt.color = [chartBrand(), chartGreen(), chartMute()];
    inst.setOption(opt, true);
    if (key === "cmp-cost") {
      inst.on("click", function (params) {
        var mod = params.data && params.data.mod;
        if (!mod) return;
        S.compare.open = mod;
        go("#/compare/" + S.compare.left + "/" + S.compare.right + "/" + mod);
      });
    }
    if (key === "home-stage") {
      inst.on("click", function (params) {
        var i = params && params.data && typeof params.data.stage === "number" ? params.data.stage : NaN;
        if (isNaN(i) || i < 0 || i > 7) return;
        S._boardJump = i;
        go("#/board");
      });
    }
    if (key === "dash-cust") {
      inst.on("click", function (params) {
        var ck = params && params.data && params.data.custKey;
        if (!ck) return;
        if (!S.ui) S.ui = {};
        S.ui.dashCust = S.ui.dashCust === ck ? "" : ck;
        refreshDashCard("cust");
      });
    }
    if (key === "dash-pos") {
      inst.on("click", function (params) {
        var idx = params && params.dataIndex;
        if (typeof idx !== "number" || idx < 0 || idx > 6) return;
        if (!S.ui) S.ui = {};
        S.ui.dashStage = S.ui.dashStage === idx ? null : idx;
        refreshDashCard("pos");
      });
    }
    chartInst.push(inst);
  }
  function mountCharts() {
    if (!window.echarts) return;
    document.querySelectorAll(".chart-host").forEach(mountChartHost);
  }
  /* Update one Summary card in place so the other bar chart keeps its instance. */
  function refreshDashCard(kind) {
    if (S.view !== "dash") {
      render();
      return;
    }
    var sel = ".dash-" + kind + "-shell";
    var current = document.querySelector(sel);
    if (!current) {
      render();
      return;
    }
    var tmp = document.createElement("div");
    tmp.innerHTML = viewDash();
    var next = tmp.querySelector(sel);
    if (!next) {
      render();
      return;
    }
    var oldHost = current.querySelector(".chart-host");
    if (oldHost && window.echarts) {
      var oldInst = window.echarts.getInstanceByDom(oldHost);
      if (oldInst) {
        try { oldInst.dispose(); } catch (err) { /* gone */ }
        chartInst = chartInst.filter(function (c) { return c !== oldInst; });
      }
    }
    current.replaceWith(next);
    mountChartHost(next.querySelector(".chart-host"));
  }
  function hideCascadePop() {
    var pop = document.querySelector(".cascade-pop");
    if (pop) {
      pop.classList.remove("is-open");
      pop.setAttribute("aria-hidden", "true");
      pop.innerHTML = "";
      pop.removeAttribute("data-pid");
    }
    document.querySelectorAll(".cascade-card.is-hot").forEach(function (el) { el.classList.remove("is-hot"); });
    document.querySelectorAll(".board-lane.is-hot").forEach(function (el) { el.classList.remove("is-hot"); });
  }
  function placeCascadePop(card) {
    var pop = document.querySelector(".cascade-pop");
    if (!pop || !card) return;
    var r = card.getBoundingClientRect();
    var gap = 8;
    var w = 280;
    var spaceRight = window.innerWidth - r.right - gap;
    var spaceLeft = r.left - gap;
    var left = (spaceRight >= w || spaceRight >= spaceLeft) ? r.right + gap : r.left - gap - w;
    if (left < r.right && left + w > r.left) {
      left = spaceRight >= spaceLeft ? r.right + gap : r.left - gap - w;
    }
    pop.style.left = left + "px";
    var top = r.top;
    pop.style.top = top + "px";
    var h = pop.offsetHeight;
    if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - 8 - h);
    pop.style.top = top + "px";
  }
  function openCascade(card) {
    if (!card) return;
    clearTimeout(popHideTimer);
    var pid = card.getAttribute("data-pid");
    if (!pid || !boardPreviews[pid]) return;
    document.querySelectorAll(".cascade-card.is-hot").forEach(function (el) {
      if (el !== card) el.classList.remove("is-hot");
    });
    document.querySelectorAll(".board-lane.is-hot").forEach(function (el) { el.classList.remove("is-hot"); });
    card.classList.add("is-hot");
    var hotLane = card.closest(".board-lane");
    if (hotLane) hotLane.classList.add("is-hot");
    var pop = document.querySelector(".cascade-pop");
    if (!pop) return;
    if (pop.getAttribute("data-pid") !== pid) {
      pop.setAttribute("data-pid", pid);
      pop.innerHTML = boardPreviews[pid];
    }
    pop.classList.add("is-open");
    pop.setAttribute("aria-hidden", "false");
    placeCascadePop(card);
  }
  function scheduleHideCascade() {
    clearTimeout(popHideTimer);
    popHideTimer = setTimeout(function () {
      var pop = document.querySelector(".cascade-pop");
      var hot = document.querySelector(".cascade-card.is-hot");
      var active = document.activeElement;
      var focusCard = active && active.closest && active.closest(".cascade-card");
      var focusPop = pop && active && pop.contains(active);
      if ((hot && hot.matches(":hover")) || (pop && pop.matches(":hover")) || focusCard || focusPop) return;
      hideCascadePop();
    }, 80);
  }
  function repositionCascade() {
    var pop = document.querySelector(".cascade-pop");
    var card = document.querySelector(".cascade-card.is-hot");
    if (!pop || !pop.classList.contains("is-open")) return;
    if (!card || !card.offsetParent) { hideCascadePop(); return; }
    placeCascadePop(card);
  }
  function flashBoardLane(i) {
    var lane = document.querySelector('.board-lane[data-stage="' + i + '"]');
    if (!lane) return;
    document.querySelectorAll(".board-lane.is-flash").forEach(function (el) { el.classList.remove("is-flash"); });
    lane.classList.add("is-flash");
    try {
      lane.scrollIntoView({ inline: "nearest", block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
    } catch (err) { lane.scrollIntoView(); }
    clearTimeout(lane._flashTimer);
    lane._flashTimer = setTimeout(function () { lane.classList.remove("is-flash"); }, 1000);
  }
  function bindCascade() {
    clearTimeout(popHideTimer);
    var lanes = document.querySelector(".board-lanes");
    var pop = document.querySelector(".cascade-pop");
    if (!lanes || !pop) return;
    function wheelDir(col, e) {
      var dy = e.deltaY;
      if (!dy) return 0;
      if (e.deltaMode === 1 || e.deltaMode === 2 || Math.abs(dy) >= 40) {
        col._wheelAcc = 0;
        return dy > 0 ? 1 : -1;
      }
      col._wheelAcc = (col._wheelAcc || 0) + dy;
      if (Math.abs(col._wheelAcc) < 40) return 0;
      var dir = col._wheelAcc > 0 ? 1 : -1;
      col._wheelAcc = 0;
      return dir;
    }
    lanes.addEventListener("mouseover", function (e) {
      var card = e.target.closest && e.target.closest(".cascade-card");
      if (!card || !lanes.contains(card)) return;
      openCascade(card);
    });
    lanes.addEventListener("focusin", function (e) {
      var card = e.target.closest && e.target.closest(".cascade-card");
      if (card) openCascade(card);
    });
    lanes.addEventListener("mouseout", function (e) {
      var card = e.target.closest && e.target.closest(".cascade-card");
      if (!card || !lanes.contains(card)) return;
      var to = e.relatedTarget;
      if (to && card.contains(to)) return;
      scheduleHideCascade();
    });
    lanes.addEventListener("focusout", function () { scheduleHideCascade(); });
    pop.addEventListener("mouseenter", function () { clearTimeout(popHideTimer); });
    pop.addEventListener("mouseleave", function () { scheduleHideCascade(); });
    pop.addEventListener("focusin", function () { clearTimeout(popHideTimer); });
    pop.addEventListener("focusout", function () { scheduleHideCascade(); });
    lanes.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey) return;
      var lane = e.target.closest && e.target.closest(".board-lane");
      if (!lane || !lanes.contains(lane)) return;
      var col = lane.querySelector(".cascade-col");
      if (!col) return;
      if (!e.deltaY) return;
      e.preventDefault();
      var dir = wheelDir(col, e);
      if (!dir) return;
      var maxShift = col.querySelectorAll(".cascade-card").length - 1;
      if (maxShift < 0) return;
      var shift = parseInt(col.style.getPropertyValue("--shift"), 10);
      if (isNaN(shift)) shift = 0;
      var next = shift + dir;
      if (next < 0) next = 0;
      if (next > maxShift) next = maxShift;
      if (next !== shift) col.style.setProperty("--shift", String(next));
    }, { passive: false });
    var pageEl = document.querySelector(".page");
    if (pageEl) pageEl.addEventListener("scroll", repositionCascade, { passive: true });
  }
  function syncRoleMenu() {
    var ctl = document.querySelector(".role-ctl");
    if (!ctl || !S._roleOpen) return;
    var btn = ctl.querySelector(".role-btn");
    function open() {
      ctl.classList.add("is-open");
      if (btn) btn.setAttribute("aria-expanded", "true");
    }
    if (reducedMotion()) open();
    else requestAnimationFrame(open);
  }
  function closeRoleMenu(andFocus) {
    S._roleOpen = false;
    var ctl = document.querySelector(".role-ctl");
    var btn = ctl && ctl.querySelector(".role-btn");
    if (ctl) ctl.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (andFocus && btn) {
      try { btn.focus({ preventScroll: true }); } catch (err) { btn.focus(); }
    }
  }
  function closeListSearch(andFocus) {
    if (!S.ui) S.ui = {};
    S.ui.listSearchOpen = false;
    var ctl = document.querySelector(".search-ctl");
    var btn = ctl && ctl.querySelector("[data-act='list-search']");
    if (ctl) ctl.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (andFocus && btn) {
      try { btn.focus({ preventScroll: true }); } catch (err) { btn.focus(); }
    }
  }
  function focusOverlay() {
    var drawer = document.querySelector(".overlay.is-drawer");
    if (drawer) {
      if (!drawerWasOpen) {
        drawerWasOpen = true;
        var btn = drawer.querySelector(".drawer-head .btn");
        if (btn) { try { btn.focus({ preventScroll: true }); } catch (err) { btn.focus(); } }
      }
      return;
    }
    if (drawerWasOpen || overlayReturn) {
      drawerWasOpen = false;
      var back = overlayReturn;
      overlayReturn = null;
      if (!back) return;
      var sel = "";
      if (back.act === "rail" && back.i != null) sel = '[data-act="rail"][data-i="' + back.i + '"]';
      else if (back.overlay) sel = '[data-act="overlay"][data-overlay="' + back.overlay + '"]';
      var el = sel && document.querySelector(sel);
      if (el) { try { el.focus({ preventScroll: true }); } catch (err2) { el.focus(); } }
    }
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
      var mark = v.latest ? '<span class="latest-mark">' + t("最新", "Latest") + "</span>" : "";
      return '<button type="button" class="ver-opt' + (v.id === ver.id ? " is-on" : "") + '" role="option" data-act="ver-pick" data-change="' + change + '" data-pid="' + esc(p.id) + '"' + which + ' data-ver="' + esc(v.id) + '" aria-selected="' + (v.id === ver.id ? "true" : "false") + '">' + esc(v.label) + mark + "</button>";
    }).join("");
    var badge = ver.latest ? '<span class="latest-mark">' + t("最新", "Latest") + "</span>" : "";
    var fromMark = ver.from ? '<span class="ver-from">' + t("承自 " + ver.from, "From " + ver.from) + "</span>" : "";
    return '<div class="ver-menu' + (open ? " is-open" : "") + '"><button type="button" class="ver-btn" aria-haspopup="listbox" aria-expanded="' + (open ? "true" : "false") + '" aria-label="' + t("版本", "Version") + '" data-act="ver-toggle" data-key="' + esc(key) + '"><span class="mist">' + t("版本", "Ver") + "</span><b>" + esc(ver.label) + "</b>" + badge + fromMark + '</button>' + (open ? '<div class="ver-pop" role="listbox">' + options + "</div>" : "") + "</div>";
  }
  function cornerFill(hash, label) {
    return '<button type="button" class="btn btn-sm corner" data-act="go" data-hash="' + hash + '">' + esc(label || t("填写", "Edit")) + "</button>";
  }
  function confirmBar(p, stage) {
    if (!p || stage !== stageOf(p)) return "";
    if ((stage === 0 || stage === 1) && stageGapCount(p.id, stage) === 0) {
      return '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="confirm-stage" data-next="' + (stage + 1) + '">' + t("确认本阶段", "Confirm Stage") + "</button></div>";
    }
    if (stage === 4) {
      return '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="enter-pm2">' + t("进入 PM 确认 2", "Enter PM Gate 2") + "</button></div>";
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

  function ensureForms(forms) {
    if (!forms) return;
    if (!forms.assign) forms.assign = {};
    normalizeAssign(forms.assign);
    var dev = forms.dev;
    if (dev && Q.devDirect && Q.devMachines) {
      var byName = {};
      (dev.direct || []).forEach(function (row) { if (row && row.name) byName[row.name] = row; });
      dev.direct = Q.devDirect.map(function (spec) {
        var name = spec[0];
        var row = byName[name] || { name: name, year: {} };
        row.name = name;
        row.calc = !!spec[1];
        if (!row.year) row.year = {};
        return row;
      });
      var mBy = {};
      (dev.machines || []).forEach(function (m) { if (m && m.name) mBy[m.name] = m; });
      dev.machines = Q.devMachines.map(function (name) {
        var row = mBy[name] || { name: name, year: {} };
        row.name = name;
        if (!row.year) row.year = {};
        return row;
      });
      if (!dev.matInv) dev.matInv = {};
      if (!dev.extTest) dev.extTest = {};
    }
    if (forms.ship) {
      if (!forms.ship.scm) forms.ship.scm = { outbound: {}, repack: {}, warehouse: {}, markup: "0", capex: {} };
      if (!forms.ship.scm.capex) forms.ship.scm.capex = {};
    }
    if (forms.labor) {
      if (forms.labor.shifts == null) forms.labor.shifts = "";
      if (forms.labor.prodLine == null) forms.labor.prodLine = "";
    }
    if (forms.capex) {
      if (forms.capex.floorTotal == null) forms.capex.floorTotal = "";
      if (forms.capex.utilPct == null) forms.capex.utilPct = "";
      if (forms.capex.bondLine == null) forms.capex.bondLine = "";
      if (forms.capex.selectLine == null) forms.capex.selectLine = "";
    }
    if (forms.pre) {
      if (forms.pre.typeClass == null) forms.pre.typeClass = "";
      if (forms.pre.operators == null) forms.pre.operators = "";
    }
    (forms.material && forms.material.rows || []).forEach(function (r) {
      if (!r.yearCash) r.yearCash = {};
      if (!r.yearAmort) r.yearAmort = {};
      if (!r.yearFreight) r.yearFreight = {};
    });
    (forms.capex && forms.capex.groups ? capexRows(forms.capex) : []).forEach(function (r) {
      if (r.lifetime == null) r.lifetime = "";
    });
  }
  function pruneExtraProjects() {
    for (var i = Q.projects.length - 1; i >= 0; i--) {
      if (!SEED_PROJECT_IDS[Q.projects[i].id]) Q.projects.splice(i, 1);
    }
  }
  // 近 30 日每天的填写次数（从旧到今）。末 7 天单独也有起伏，曲线按归桶算，不在绘制时抖动。
  var FILL_WAVE = [2, 4, 1, 5, 3, 0, 6, 2, 4, 7, 3, 1, 5, 8, 2, 0, 4, 6, 1, 3, 7, 2, 5, 1, 4, 0, 6, 3, 2, 5];
  function eventsInTrend(list) {
    var start = isoShift(TODAY, -29);
    var i;
    for (i = 0; i < (list || []).length; i++) {
      var day = eventDay(list[i]);
      if (day && day >= start && day <= TODAY) return true;
    }
    return false;
  }
  function seedBoardEvents() {
    var slots = [];
    var i;
    var k;
    for (i = 0; i < FILL_WAVE.length; i++) {
      var day = isoShift(TODAY, i - (FILL_WAVE.length - 1));
      for (k = 0; k < FILL_WAVE[i]; k++) slots.push(day);
    }
    var rows = [];
    Q.projects.forEach(function (p) {
      if (!p || !p.id) return;
      var stage = clampStage(typeof p.currentStage === "number" ? p.currentStage : 0);
      rows.push({ id: p.id, short: p.short || p.name || p.id, next: 0, max: stage + 1 });
    });
    var byId = {};
    var cursor = 0;
    slots.forEach(function (day) {
      var guard = 0;
      while (rows.length && guard < rows.length) {
        var row = rows[cursor % rows.length];
        cursor += 1;
        guard += 1;
        if (row.next >= row.max) continue;
        var stage = row.next;
        var meta = Q.stages[stage] || {};
        var name = meta.name || ("阶段 " + stage);
        if (!byId[row.id]) byId[row.id] = [];
        byId[row.id].push({
          title: name,
          text: row.short + " 写入「" + name + "」。",
          at: day,
          stage: stage
        });
        row.next += 1;
        break;
      }
    });
    return byId;
  }
  function mergeExtraProjects(list) {
    (list || []).forEach(function (p) {
      if (!p || !p.id || project(p.id)) return;
      Q.projects.push(p);
    });
  }
  function fresh() {
    var seededEvents = seedBoardEvents();
    var state = {
      v: 7, role: "pm", lang: "en", boardStage: null, todoTab: "open",
      seen: { faw: true, bhmc: true, bmw: true, fot: true, bb: false, gwm: false, caf: true, chery: true, byd: false, nio: true, honda: false, geely: true, saic: true },
      verOpen: "",
      ver: {}, forms: {}, external: {}, approve: {}, events: {}, ui: {}, picking: "",
      compare: { left: "faw@v2", right: "faw@v1", open: "" },
      profitCmp: { pid: "", focus: "", on: [] },
      reached: {}, profitOn: {}, freshMark: {}, picker: "",
      verMeta: {}, verForms: {}, verStage: {}, verExternal: {}, verProfit: {}, verApprove: {},
      extraProjects: [],
      look: 0, view: "todo", projectId: "", inputKind: "", inputMod: "", lastProject: "", focus: ""
    };
    Q.projects.forEach(function (p) {
      var vs = p.versions || [];
      var latest = vs.filter(function (v) { return v.latest; })[0] || vs[0];
      state.ver[p.id] = latest ? latest.id : "v1";
      state.forms[p.id] = clone(p.forms);
      if (p.verForms && Object.keys(p.verForms).length) state.verForms[p.id] = clone(p.verForms);
      state.external[p.id] = p.id === "bhmc";
      state.approve[p.id] = p.id === "bhmc" ? [1, 1, 1, 1] : [0, 0, 0, 0];
      state.events[p.id] = seededEvents[p.id] ? clone(seededEvents[p.id]) : [];
    });
    return state;
  }
  function load() {
    var base = fresh();
    try {
      var raw = sessionStorage.getItem(KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (!saved || (saved.v !== 7 && saved.v !== 6 && saved.v !== 5 && saved.v !== 4 && saved.v !== 3) || !saved.forms) return base;
      if (!saved.extraProjects) saved.extraProjects = [];
      mergeExtraProjects(saved.extraProjects);
      Q.projects.forEach(function (p) {
        if (!saved.forms[p.id]) saved.forms[p.id] = base.forms[p.id] || (p.forms ? clone(p.forms) : null);
        if (saved.forms[p.id]) ensureForms(saved.forms[p.id]);
        if (!saved.events[p.id] || !saved.events[p.id].length) {
          saved.events[p.id] = clone(base.events[p.id] || []);
        } else if (!eventsInTrend(saved.events[p.id])) {
          saved.events[p.id] = saved.events[p.id].concat(clone(base.events[p.id] || []));
        }
        if (saved.external[p.id] == null) saved.external[p.id] = false;
        if (!saved.approve) saved.approve = {};
        if (!Array.isArray(saved.approve[p.id]) || saved.approve[p.id].length !== 4) {
          saved.approve[p.id] = saved.external[p.id] ? [1, 1, 1, 1] : [0, 0, 0, 0];
        }
        if (!saved.ver[p.id]) saved.ver[p.id] = base.ver[p.id] || ((p.versions && p.versions[0] && p.versions[0].id) || "v1");
        if (!saved.seen) saved.seen = {};
        if (saved.seen[p.id] == null) saved.seen[p.id] = base.seen[p.id] != null ? base.seen[p.id] : false;
      });
      saved.focus = "";
      saved.verOpen = "";
      saved.ui = {};
      if (!saved.compare) saved.compare = base.compare;
      if (!saved.profitCmp || typeof saved.profitCmp !== "object") saved.profitCmp = base.profitCmp;
      if (!saved.ui) saved.ui = {};
      if (!saved.approve) saved.approve = {};
      if (!saved.role) saved.role = "pm";
      saved.role = canonRole(saved.role);
      if (saved.lang !== "en" && saved.lang !== "zh") saved.lang = "en";
      if (saved.defaultsEnCobalt !== 1) {
        saved.lang = "en";
        saved.defaultsEnCobalt = 1;
      }
      if (saved.defaultsHrDash !== 1) {
        saved.defaultsHrDash = 1;
        try { setTheme("hrdash"); } catch (eTheme) { /* ignore */ }
      }
      if (typeof saved.boardStage !== "number") saved.boardStage = null;
      if (!saved.todoTab) saved.todoTab = "open";
      saved.v = 7;
      Q.projects.forEach(function (pp) {
        if (saved.forms[pp.id]) normalizeAssign(saved.forms[pp.id].assign);
        if (saved.verForms && saved.verForms[pp.id]) {
          Object.keys(saved.verForms[pp.id]).forEach(function (vid) {
            if (saved.verForms[pp.id][vid]) {
              ensureForms(saved.verForms[pp.id][vid]);
              normalizeAssign(saved.verForms[pp.id][vid].assign);
            }
          });
        }
      });
      if (!saved.reached) saved.reached = {};
      if (!saved.profitOn) saved.profitOn = {};
      if (!saved.freshMark) saved.freshMark = {};
      if (!saved.verMeta) saved.verMeta = {};
      if (!saved.verForms) saved.verForms = {};
      if (!saved.verStage) saved.verStage = {};
      if (!saved.verExternal) saved.verExternal = {};
      if (!saved.verProfit) saved.verProfit = {};
      if (!saved.verApprove) saved.verApprove = {};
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
  function gapHit(gaps, names) {
    if (!gaps || !gaps.length || !names || !names.length) return false;
    var i;
    for (i = 0; i < gaps.length; i++) {
      var text = typeof gaps[i] === "string" ? gaps[i] : ((gaps[i] && gaps[i].label) || "");
      if (!text) continue;
      if (names.indexOf(text) >= 0) return true;
    }
    return false;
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
      return SHIP_INPUTS.filter(function (x) { return !mapFilled(f.scm && f.scm[x[0]]); }).map(function (x) { return x[1]; });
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
    if (meta.id === "ship") return SHIP_INPUTS.some(function (x) { return mapFilled(f.scm && f.scm[x[0]]); });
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
        ["general", "bd", "一般信息", "一般信息"],
        ["dates", "pm", "关键日期", "关键日期"],
        ["product", "engineering", "产品开发", "产品开发"],
        ["finance", "finance", "财务", "财务"],
        ["supply", "purchase", "供应链", "供应链"]
      ].map(function (g) {
        var gaps = [];
        Q.prepSchema.forEach(function (f) {
          if (f.group !== g[3] || !f.req || f.kind !== "in") return;
          if (blank(b.prep[f.key])) gaps.push(f.en);
        });
        var started = Q.prepSchema.some(function (f) {
          return f.group === g[3] && f.kind === "in" && !blank(b.prep[f.key]);
        });
        var gSide = Q.prepSchema.filter(function (f) { return f.group === g[3]; })[0];
        return block(g[0], g[1], g[2], "#/p/" + pid + "/in/prep/" + (gSide && gSide.side === "right" ? "param" : "project"), gaps, started);
      });
    }
    if (stage === 1) {
      var gaps = [];
      Q.roles.forEach(function (r) { if (assignEmpty(b.assign[r.id])) gaps.push(r.name); });
      var started = Q.roles.some(function (r) { return !assignEmpty(b.assign[r.id]); });
      return [block("assign", "pm", "角色指派", "#/p/" + pid + "/in/start", gaps, started)];
    }
    if (stage === 2) {
      var v = b.volume;
      var vg = [];
      yearsFromBag(b).forEach(function (y) { if (blank(v.customer[y])) vg.push("Customer Planning Volume " + y); });
      if (blank(v.internalPctDefault)) vg.push("Internal Planning Volume %");
      if (blank(v.capWeekDefault)) vg.push("Max Unit Capacity per week");
      if (blank(v.weeksDefault)) vg.push("Work Weeks per year");
      if (blank(v.basePrice)) vg.push("Base Price (including LTA)");
      var vs = yearsFromBag(b).some(function (y) { return !blank(v.customer[y]); }) || !blank(v.basePrice);
      var onlyPrice = vg.length === 1 && vg[0].indexOf("Base Price") === 0;
      return [block("vp", "bd", "Volume & Price", "#/p/" + pid + "/in/s1/" + (onlyPrice ? "price" : "vol"), vg, vs)];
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
      return [block("quote", "bd", "确认对外报价", "#/p/" + pid + "/in/quote", qg, true)];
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
      return { filled: SHIP_INPUTS.filter(function (x) { return mapFilled(f.scm && f.scm[x[0]]); }).length, total: SHIP_INPUTS.length };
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
        filled: Q.roles.filter(function (r) { return !assignEmpty(b.assign[r.id]); }).length,
        total: Q.roles.length
      };
    }
    if (stage === 2) {
      var v = b.volume || {};
      var years = yearsFromBag(b);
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
    if (gaps.length === 1) return gapText(gaps[0]);
    return t("还有 " + gaps.length + " 项", gaps.length + " more items");
  }

  function hashParts() {
    var raw = location.hash || "#/home";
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
    S._quickQuote = null;
    S._inEmpty = false;
    var parts = hashParts();
    var head = parts[0] || "home";
    if (head === "home") {
      S.view = "home";
    } else if (head === "dash") {
      S.view = "dash";
    } else if (head === "todo" || head === "board" || head === "flow" || head === "archive") {
      S.view = head === "flow" ? "board" : head;
      if (head === "flow") S._overlay = "flow";
    } else if (head === "input") {
      var landItem = todoItems()[0];
      if (landItem && landItem.b && landItem.b.href) {
        var hrefBits = landItem.b.href.replace(/^#\/?/, "").split("/");
        S.view = "input";
        S.projectId = landItem.p.id;
        S.lastProject = landItem.p.id;
        S.inputKind = hrefBits[3] || "prep";
        S.inputMod = hrefBits[4] || "";
        S.tab = hrefBits[4] || "";
        S.look = KIND[S.inputKind];
        if (S.look == null) S.look = stageOf(landItem.p);
        S._inEmpty = false;
        try { history.replaceState(null, "", landItem.b.href); } catch (err) { /* keep #/input */ }
      } else {
        S.view = "todo";
        S._inEmpty = false;
        try { history.replaceState(null, "", "#/todo"); } catch (err) { /* keep #/input */ }
      }
    } else if (head === "compare") {
      S.view = "compare";
      if (parts[1]) S.compare.left = parts[1];
      if (parts[2]) S.compare.right = parts[2];
      S.compare.open = parts[3] || "";
      if (!sideExists(S.compare.left)) S.compare.left = "faw@v2";
      if (!sideExists(S.compare.right)) S.compare.right = "faw@v1";
    } else if (head === "profit") {
      S.view = "profit";
      var wantPid = parts[1] || (S.profitCmp && S.profitCmp.pid) || "";
      var prevPid = S.profitCmp && S.profitCmp.pid;
      if (wantPid && project(wantPid)) {
        if (wantPid !== prevPid) resetProfitCmp(wantPid);
        else ensureProfitCmp(wantPid);
      } else {
        ensureProfitCmp();
      }
      if (S.profitCmp && S.profitCmp.pid && parts[1] !== S.profitCmp.pid) {
        try { history.replaceState(null, "", "#/profit/" + S.profitCmp.pid); } catch (err) { /* keep */ }
      }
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
        S.tab = parts[4] || "";
        if (S.inputKind === "s2" && S.tab === "overview") S.tab = "";
      } else {
        S.view = "project";
        var look = parts[2] === "s" ? Number(parts[3]) : stageOf(p);
        if (isNaN(look) || look < 0 || look > 7) look = stageOf(p);
        S.look = look;
        S.tab = parts[4] || "";
      }
    } else S.view = "missing";
    if (S.view !== "input" || S.inputKind !== "start") S.picking = "";
  }
  function go(hash) {
    var cur = location.hash || "";
    try { cur = decodeURIComponent(cur); } catch (e) { /* keep */ }
    if (cur !== hash) location.hash = hash;
    else render();
  }
  function onHash() { readHash(); clampCostTab(); rememberTask(); save(); render(); }
  function rememberTask() {
    if (S.view !== "input" || S._inEmpty) return;
    var p = project(S.projectId);
    var stage = KIND[S.inputKind];
    if (!p || stage == null || !hasQuotes(p)) return;
    var ver = versionOf(p);
    if (!ver || stage !== stageFor(p, ver) || externalOn(p.id, ver.id)) return;
    var role = canonRole(S.role);
    if (!S.recentTasks || typeof S.recentTasks !== "object") S.recentTasks = {};
    var tab = activeTab(stage);
    var list = (S.recentTasks[role] || []).filter(function (it) {
      return !(it.pid === p.id && it.ver === ver.id && it.stage === stage && it.tab === tab);
    });
    list.unshift({ pid: p.id, ver: ver.id, stage: stage, tab: tab });
    S.recentTasks[role] = list.slice(0, 8);
  }
  function recentTask() {
    var list = (S.recentTasks && S.recentTasks[canonRole(S.role)]) || [];
    var i;
    for (i = 0; i < list.length; i++) {
      var it = list[i];
      var p = it && project(it.pid);
      if (!p) continue;
      var ver = versionsOf(p).filter(function (v) { return v.id === it.ver; })[0];
      if (!ver || stageFor(p, ver) !== it.stage || externalOn(p.id, ver.id)) continue;
      var tabs = stageTabs(it.stage);
      var tab = tabs.filter(function (x) { return x.id === it.tab; })[0];
      if (!tab) continue;
      var hash = tabHash(p.id, it.stage, it.tab, true);
      var blocks = blocksFor(p.id, it.stage, ver.id);
      var own = blocks.filter(function (b) { return b.href === hash; });
      var scope = own.length ? own : blocks;
      var gaps = scope.reduce(function (n, b) { return n + b.gaps.length; }, 0);
      return {
        p: p, ver: ver, stage: it.stage, hash: hash, gaps: gaps,
        name: tabs.length > 1 || !blocks.length ? tab.label : taskName({ stage: it.stage, b: blocks[0] })
      };
    }
    return null;
  }

  function crumbs() {
    var parts = [];
    var p = S.projectId ? project(S.projectId) : null;
    if (S.view === "home") parts = [t("工作台", "Workbench")];
    else if (S.view === "dash") parts = [t("汇总看板", "Summary")];
    else if (S.view === "todo") parts = [t("我的任务", "My tasks")];
    else if (S.view === "board") parts = [t("总览", "Overview")];
    else if (S.view === "archive") parts = [t("项目档案", "Project Archive")];
    else if (S.view === "compare") parts = [t("报价对比", "Quote Comparison")];
    else if (S.view === "profit") parts = [t("项目表现", "Program Performance")];
    else if (S.view === "missing") parts = [t("未找到", "Not Found")];
    else if (S.view === "project" && p) parts = [t("总览", "Overview"), p.short, stageLabel(Q.stages[S.look])];
    else if (S.view === "input") {
      parts = [t("我的任务", "My tasks")];
      if (!S._inEmpty && p) {
        parts.push(p.short);
        var lf = curLeaf(p);
        parts.push(lf ? lf.name : stageLabel(Q.stages[KIND[S.inputKind]]));
      }
    }
    return '<nav class="crumbs" aria-label="' + t("当前位置", "Location") + '"><ol>' + parts.map(function (x, i) {
      return "<li" + (i === parts.length - 1 ? ' aria-current="page"' : "") + ">" + esc(x) + "</li>";
    }).join("") + "</ol></nav>";
  }
  function shell(inner) {
    var roleItems = Q.roles.map(function (r) {
      var on = S.role === r.id;
      return '<button type="button" class="role-opt' + (on ? " is-on" : "") + '" role="menuitem" data-act="role" data-role="' + esc(r.id) + '"' + (on ? ' aria-current="true"' : "") + ">" + esc(roleName(r.id)) + "</button>";
    }).join("");
    var roleUi = '<div class="role-pick"><span class="role-lab mist">' + t("当前身份", "Role") + '</span><div class="role-ctl">'
      + '<button type="button" class="role-btn" data-act="role-toggle" aria-haspopup="menu" aria-expanded="false"><span class="role-btn-name">' + esc(roleName(S.role)) + '</span><svg class="role-caret" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M1.2 2.6L4 5.4 6.8 2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<div class="role-pop" role="menu">' + roleItems + "</div></div></div>";
    var langBtn = '<button type="button" class="btn btn-sm lang-toggle" data-act="lang" aria-label="' + t("切换语言", "Switch Language") + '">' + (isEn() ? "<b>EN</b> / 中" : "<b>中</b> / EN") + "</button>";
    var theme = currentTheme();
    var themeUi = !THEME_SWITCH ? "" : '<div class="theme-toggle" role="group" aria-label="' + t("主题", "Theme") + '">'
      + '<button type="button" class="theme-opt' + (theme === "hrdash" ? " is-on" : "") + '" data-act="theme" data-theme="hrdash" aria-pressed="' + (theme === "hrdash" ? "true" : "false") + '">' + t("浅色", "Light") + "</button>"
      + '<button type="button" class="theme-opt' + (theme === "paper" ? " is-on" : "") + '" data-act="theme" data-theme="paper" aria-pressed="' + (theme === "paper" ? "true" : "false") + '">' + t("简约", "Paper") + "</button>"
      + '<button type="button" class="theme-opt' + (theme === "cobalt" ? " is-on" : "") + '" data-act="theme" data-theme="cobalt" aria-pressed="' + (theme === "cobalt" ? "true" : "false") + '">' + t("科技蓝", "Cobalt") + "</button>"
      + "</div>";
    var pageCls = "page" + (S.view === "input" ? " page-input" : "") + (S.view === "board" ? " page-board" : "") + (S.view === "home" ? " page-home" : "") + (S.view === "dash" ? " page-dash" : "") + (S.view === "archive" ? " page-arch" : "");
    return ''
      + '<header class="topbar">'
      + crumbs()
      + '<div class="top-tools">' + roleUi
      + '<div class="top-switch">' + themeUi + langBtn + "</div>"
      + '<button type="button" class="btn btn-sm" data-act="reset">' + t("重置本次浏览", "Reset") + "</button></div></header>"
      + '<main class="' + pageCls + '">' + inner + "</main>" + overlays();
  }

  /* ---------- sidebar ---------- */
  function ico(name) {
    var d = {
      home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5.2v-6.2H10.2V21H5a1 1 0 01-1-1v-9.5z"/>',
      todo: '<path d="M4 6.5l1.8 1.8L9 5M4 12.5l1.8 1.8L9 11M4 18.5l1.8 1.8L9 17M12.5 7h7.5M12.5 13h7.5M12.5 19h7.5"/>',
      board: '<rect x="3.5" y="4.5" width="5" height="15" rx="1.4"/><rect x="10.5" y="4.5" width="5" height="9" rx="1.4"/><rect x="17.5" y="4.5" width="3" height="12" rx="1.2"/>',
      archive: '<path d="M4 7.5h16v11.5a2 2 0 01-2 2H6a2 2 0 01-2-2V7.5z"/><path d="M3.5 4.5h17v3H3.5z"/><path d="M10 12h4"/>',
      fill: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M13.5 8l3 3"/>',
      compare: '<path d="M7 5v14M17 5v14"/><path d="M3.5 9L7 5.5 10.5 9M13.5 15l3.5 3.5 3.5-3.5"/>',
      profit: '<path d="M4 17.5l4.2-4.2 3.2 3.2L20 7"/><path d="M15 7h5v5"/>',
      panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>',
      chev: '<path d="M9 6l6 6-6 6"/>',
      up: '<path d="M12 19V6"/><path d="M6.5 11.5L12 6l5.5 5.5"/>',
      down: '<path d="M12 5v13"/><path d="M6.5 12.5L12 18l5.5-5.5"/>',
      check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
      undo: '<path d="M7 8H4V5"/><path d="M4.6 8.2A8 8 0 1112 20"/>',
      clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
      cal: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>',
      month: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h3M13 14h3"/>',
      "m-vol": '<rect x="4" y="13" width="4.5" height="7" rx="1"/><rect x="9.75" y="9" width="4.5" height="11" rx="1"/><rect x="15.5" y="5" width="4.5" height="15" rx="1"/>',
      "m-price": '<path d="M12.5 4.5l7 7-7.8 7.8a2 2 0 01-2.8 0L4.2 14.6a2 2 0 010-2.8L12.5 4.5z"/><circle cx="15.2" cy="8.8" r="1.2"/>',
      "m-cm": '<path d="M12 4a8 8 0 110 16 8 8 0 010-16z"/><path d="M12 4v8l6.5 3.8"/>',
      "m-ebit": '<path d="M4 16.5l4.5-4.5 3 3L20 7"/><path d="M15.5 7H20v4.5"/>',
      "m-npv": '<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><path d="M3.5 10.5h17"/><path d="M7.5 14h3.2M14.5 14h2"/>',
      "m-pb": '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
      "m-bep": '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2"/>',
      "m-irr": '<path d="M9 7.5h3.2a2.6 2.6 0 010 5.2H9V17"/><path d="M15.5 7l3 3-3 3"/><path d="M18.5 10H13"/>',
      "m-material": '<path d="M4 8.2L12 4l8 4.2v7.6L12 20l-8-4.2V8.2z"/><path d="M12 12v8M4 8.2l8 3.8 8-3.8"/>',
      "m-labor": '<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c1.2-3.2 3.5-4.8 6.5-4.8s5.3 1.6 6.5 4.8"/>',
      "m-ship": '<path d="M3.5 15.5L12 19l8.5-3.5"/><path d="M3.5 12L12 15.5 20.5 12"/><path d="M12 5v10.5M8 7.5h8"/>',
      "m-capex": '<rect x="4" y="10" width="16" height="9.5" rx="1.5"/><path d="M7.5 10V7.5a4.5 4.5 0 019 0V10M9.5 14.5h5"/>',
      "m-dev": '<circle cx="12" cy="12" r="3"/><path d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2M7.1 7.1l1.6 1.6M15.3 15.3l1.6 1.6M7.1 16.9l1.6-1.6M15.3 8.7l1.6-1.6"/>',
      "m-reimb": '<path d="M7 8.5h10.5a2.5 2.5 0 010 5H9.5"/><path d="M9.5 13.5H7a2.5 2.5 0 010-5h1"/><path d="M14.5 6.5v11"/>',
      "m-pre": '<path d="M5 19V8.5L12 4l7 4.5V19"/><path d="M9.5 19v-5.5h5V19"/>',
      "m-cons": '<path d="M8 5.5h8l1.5 3.5H6.5L8 5.5z"/><path d="M6.5 9h11v9.5a2 2 0 01-2 2h-7a2 2 0 01-2-2V9z"/><path d="M10 13h4"/>',
      "m-price": '<path d="M12.5 4.5l7 7-7.8 7.8a2 2 0 01-2.8 0L4.2 14.6a2 2 0 010-2.8L12.5 4.5z"/><circle cx="15.2" cy="8.8" r="1.2"/>',
      "r-pm": '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3.5h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
      "r-bd": '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5a1 1 0 011-1h4a1 1 0 011 1v2M3.5 12.5h17M11 12.5v2h2v-2"/>',
      "r-finance": '<path d="M4 9.5L12 4.5l8 5H4z"/><path d="M6.5 9.5v7M10 9.5v7M14 9.5v7M17.5 9.5v7M4 19.5h16"/>',
      "r-quality": '<path d="M12 3.5l7 2.8v5.2c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6.3l7-2.8z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
      "r-sdt": '<path d="M4 20L20 4v16H4z"/><path d="M12.5 16.5H16.5v-4z"/>',
      "r-purchase": '<path d="M3.5 4.5h2.2l2.2 10.5h10l2-7.5H6.4"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>',
      "r-scm": '<rect x="3" y="6.5" width="11" height="10" rx="1.2"/><path d="M14 10h3.5l3 3.5v3H14"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
      "r-tooling": '<path d="M14.5 6.5a4 4 0 015-2l-2.6 2.6.4 2.1 2.1.4L22 7a4 4 0 01-5.6 4.6L8.2 19.8a2 2 0 01-2.8-2.8l8.2-8.2a4 4 0 01.9-2.3z"/>',
      "r-engineering": '<path d="M9.5 18h5M10.5 21h3"/><path d="M9 15a6 6 0 116 0c-.6.5-1 1.2-1 2v1h-4v-1c0-.8-.4-1.5-1-2z"/>',
      "r-operations": '<path d="M3.5 20V10.5l5 3v-3l5 3V5h5l2 15h-17z"/><path d="M7 17h2M12 17h2"/>',
      "r-ame": '<circle cx="12" cy="12" r="3"/><path d="M12 3.5l1.6 2.3 2.7-.8.4 2.8 2.8.4-.8 2.7 2.3 1.6-2.3 1.6.8 2.7-2.8.4-.4 2.8-2.7-.8L12 21.5l-1.6-2.3-2.7.8-.4-2.8-2.8-.4.8-2.7L3 12.5l2.3-1.6-.8-2.7 2.8-.4.4-2.8 2.7.8L12 3.5z"/>',
      "r-ce": '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      flat: '<path d="M6 12h12"/>',
      "chev-up": '<path d="M6 15l6-6 6 6"/>'
    }[name] || "";
    return '<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  }
  function clampW(n) {
    n = Math.round(Number(n));
    if (isNaN(n)) return SIDE_DEF;
    return Math.max(SIDE_MIN, Math.min(SIDE_MAX, n));
  }
  function loadSide() {
    var d = { w: SIDE_DEF, c: null, fill: null, proj: "" };
    try {
      var raw = sessionStorage.getItem(SIDE_KEY);
      var s = raw ? JSON.parse(raw) : null;
      if (s && typeof s === "object") {
        if (typeof s.w === "number") d.w = clampW(s.w);
        if (typeof s.c === "boolean") d.c = s.c;
        if (typeof s.fill === "boolean") d.fill = s.fill;
        if (typeof s.proj === "string") d.proj = s.proj;
      }
    } catch (e) { /* defaults */ }
    return d;
  }
  function saveSide() {
    try { sessionStorage.setItem(SIDE_KEY, JSON.stringify(SIDE)); } catch (e) { /* ignore */ }
  }
  function sideCollapsed() {
    if (typeof SIDE.c === "boolean") return SIDE.c;
    return window.innerWidth < 900;
  }
  function fillOpen() {
    if (typeof SIDE.fill === "boolean") return SIDE.fill;
    return S.view === "input";
  }
  function sideEl() { return document.getElementById("side"); }
  function applySide() {
    var el = sideEl();
    if (!el) return;
    var c = sideCollapsed();
    document.documentElement.style.setProperty("--side-w", (c ? SIDE_RAIL : clampW(SIDE.w)) + "px");
    el.classList.toggle("is-collapsed", c);
    var narrow = window.innerWidth < 900;
    document.body.classList.toggle("is-side-open", !!(narrow && !c));
    var scrim = document.querySelector(".side-scrim");
    if (scrim) scrim.setAttribute("aria-label", t("关闭侧栏", "Close sidebar"));
    var grip = el.querySelector(".side-grip");
    if (grip) grip.setAttribute("aria-valuenow", String(clampW(SIDE.w)));
    var tg = el.querySelector(".side-toggle");
    if (tg) {
      var label = c ? t("展开侧栏", "Expand sidebar") : t("收起侧栏", "Collapse sidebar");
      tg.setAttribute("aria-label", label);
      tg.setAttribute("title", label);
      tg.setAttribute("aria-expanded", c ? "false" : "true");
    }
    var brand = el.querySelector(".side-brand .brand-name");
    if (brand) brand.textContent = t("报价", "Quotation");
    var brandBtn = el.querySelector(".side-brand");
    if (brandBtn) brandBtn.setAttribute("aria-label", "QWS " + t("报价", "Quotation"));
    var nav = el.querySelector(".side-nav");
    if (nav) nav.setAttribute("aria-label", t("主导航", "Main navigation"));
    if (grip) grip.setAttribute("aria-label", t("拖动调整侧栏宽度", "Drag to resize sidebar"));
    syncStickyOffset();
  }
  function syncStickyOffset() {
    /* Stage bar, project title, and input headers scroll with the page.
       Year-column freeze stays on the table itself. */
    document.documentElement.style.setProperty("--quote-head-h", "0px");
    document.documentElement.style.setProperty("--inws-sticky-h", "0px");
    document.documentElement.style.setProperty("--head-h", "0px");
  }
  function sideProjects() {
    return Q.projects.filter(function (p) {
      if (S.view === "input" && !S._inEmpty && p.id === S.projectId) return true;
      if (!hasQuotes(p)) return false;
      return !(stageOf(p) === 7 && externalOf(p));
    });
  }
  function leafHash(pid, kind, tab) { return "#/p/" + pid + "/in/" + kind + (tab ? "/" + tab : ""); }
  function defaultTab(kind) {
    if (kind === "prep") return "project";
    if (kind === "s1") return "vol";
    if (kind === "s2") return "";
    return "";
  }
  function gapText(g) {
    if (!isEn()) return g;
    if (GAP_EN[g]) return GAP_EN[g];
    var byName = function (x) { return x.name === g; };
    var role = Q.roles.filter(byName)[0];
    if (role) return roleName(role.id);
    var item = Q.pm1Items.filter(byName)[0] || Q.costModules.filter(byName)[0];
    return item ? itemLabel(item) : g;
  }
  var GROUP_EN = { "一般信息": "General information", "关键日期": "Key dates", "产品开发": "Product development", "供应链": "Supply chain", "材料前提": "Material assumptions", "财务": "Financial" };
  function groupName(g) { return isEn() && GROUP_EN[g] ? GROUP_EN[g] : g; }
  var SHIP_INPUTS = [
    ["outbound", "Outbound logistics cost per unit", "出项物流单件成本"],
    ["repack", "Repackaging cost per unit", "翻包单件成本"],
    ["warehouse", "Other outbound Warehouse related Services per unit", "其他出项仓储服务单件成本"]
  ];
  function mapFilled(map) {
    return !!map && Object.keys(map).some(function (k) { return !blank(map[k]) && !isNaN(parseFloat(map[k])); });
  }
  function itemLabel(it) { return isEn() ? (it.en || PM1_EN[it.id] || it.name) : it.name; }
  function prepGaps(b, groups) {
    var out = [];
    Q.prepSchema.forEach(function (f) {
      if (groups.indexOf(f.group) < 0 || !f.req || f.kind !== "in") return;
      if (blank(b.prep[f.key])) out.push({ label: f.en, sel: '[data-focus="prep.' + f.key + '"]' });
    });
    return out;
  }
  function volGaps(b, price) {
    var v = b.volume;
    var out = [];
    if (price) {
      if (blank(v.basePrice)) out.push({ label: "Base Price (including LTA)", sel: '[data-focus="volume.basePrice"]' });
      return out;
    }
    yearsFromBag(b).forEach(function (y) {
      if (blank(v.customer[y])) out.push({ label: "Customer Planning Volume " + y, sel: '[data-focus="volume.customer.' + y + '"]' });
    });
    if (blank(v.internalPctDefault)) out.push({ label: "Internal Planning Volume %", sel: '[data-focus="volume.internalPctDefault"]' });
    if (blank(v.capWeekDefault)) out.push({ label: "Max Unit Capacity per week", sel: '[data-focus="volume.capWeekDefault"]' });
    if (blank(v.weeksDefault)) out.push({ label: "Work Weeks per year", sel: '[data-focus="volume.weeksDefault"]' });
    return out;
  }
  function gateGaps(b, which) {
    var items = which === "pm1" ? Q.pm1Items : Q.costModules;
    return items.filter(function (it) { return !b[which][it.id]; }).map(function (it) {
      return { label: itemLabel(it), sel: 'input[data-gate="' + which + '"][data-item="' + it.id + '"]' };
    });
  }
  function leafList(p, upTo) {
    var cur = stageOf(p);
    var top = Math.max(cur, typeof upTo === "number" && !isNaN(upTo) ? upTo : 0);
    var b = bag(p.id);
    var out = [];
    function push(stage, kind, tab, name, gaps) {
      if (stage > top || !b) return;
      out.push({ pid: p.id, stage: stage, kind: kind, tab: tab, name: name, hash: leafHash(p.id, kind, tab), gaps: gaps });
    }
    push(0, "prep", "project", t("准备 · 项目", "Prep · Project"), prepGaps(b, ["一般信息", "关键日期", "产品开发"]));
    push(0, "prep", "param", t("准备 · 参数", "Prep · Parameters"), prepGaps(b, ["财务", "供应链"]));
    push(1, "start", "", t("启动 · 角色", "Kick-off · Roles"), Q.roles.filter(function (r) { return assignEmpty(b.assign[r.id]); }).map(function (r) {
      return { label: roleName(r.id), sel: '[data-act="pick"][data-role="' + r.id + '"]' };
    }));
    push(2, "s1", "vol", t("一阶段 · 量纲", "Stage 1 · Volume"), volGaps(b, false));
    push(2, "s1", "price", t("一阶段 · 单价", "Stage 1 · Price"), volGaps(b, true));
    push(3, "pm1", "", t("PM 确认 1", "PM Gate 1"), gateGaps(b, "pm1"));
    modulesForRole().forEach(function (m) {
      push(4, "s2", m.id, modName(m), moduleGaps(m, b[m.id]).map(function (g) { return { label: g, sel: "" }; }));
    });
    push(5, "pm2", "", t("PM 确认 2", "PM Gate 2"), gateGaps(b, "pm2"));
    push(7, "quote", "", t("对外报价", "Quotation"), externalOn(p.id) ? [] : [{ label: "尚未确认对外报价", sel: '[data-act="external"]' }]);
    return out;
  }
  function leafIndex(list, kind, tab) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].kind === kind && list[i].tab === tab) return i;
    for (i = 0; i < list.length; i++) if (list[i].kind === kind) return i;
    return -1;
  }
  function curLeaf(p) {
    if (!p || S.view !== "input") return null;
    var list = leafList(p, KIND[S.inputKind]);
    var tab = S.tab || defaultTab(S.inputKind);
    var hit = list.filter(function (lf) { return lf.kind === S.inputKind && lf.tab === tab; })[0];
    return hit || null;
  }
  function firstGapLeaf() {
    var plist = sideProjects();
    var i;
    for (i = 0; i < plist.length; i++) {
      var cur = stageOf(plist[i]);
      var hit = leafList(plist[i]).filter(function (lf) { return lf.stage === cur && lf.gaps.length; })[0];
      if (hit) return hit;
    }
    return null;
  }
  function topSpec(key) {
    if (key === "home") return { label: t("工作台", "Workbench"), hash: "#/home" };
    if (key === "dash") return { label: t("汇总看板", "Summary"), hash: "#/dash" };
    if (key === "todo") return { label: t("我的任务", "My tasks"), hash: "#/todo" };
    if (key === "board") return { label: t("总览", "Overview"), hash: "#/board" };
    if (key === "archive") return { label: t("项目档案", "Project Archive"), hash: "#/archive" };
    if (key === "profit") {
      var pp = (S.profitCmp && S.profitCmp.pid) || (firstProfitProject() && firstProfitProject().id) || "";
      return { label: t("项目表现", "Program Performance"), hash: pp ? "#/profit/" + pp : "#/profit" };
    }
    return { label: t("报价对比", "Quote Comparison"), hash: "#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : "") };
  }
  function todoItems() {
    var items = [];
    Q.projects.forEach(function (p) {
      if (!hasQuotes(p)) return;
      var ver = latestVer(p);
      var stage = liveStage(p);
      blocksFor(p.id, stage, ver && ver.id).forEach(function (b) {
        if (!b.gaps.length) return;
        if (stage === 4) {
          var meta = Q.costModules.filter(function (m) { return m.id === b.id; })[0];
          if (!meta || !canAccessModule(meta)) return;
        } else if (canonRole(b.role) !== canonRole(S.role)) return;
        items.push({ p: p, ver: ver, b: b, stage: stage });
      });
    });
    var rank = { over: 0, near: 1, far: 2 };
    items.sort(function (a, b) {
      var ka = rank[dueKind(a.p.due)];
      var kb = rank[dueKind(b.p.due)];
      if (ka == null) ka = 2;
      if (kb == null) kb = 2;
      if (ka !== kb) return ka - kb;
      var da = a.p.due || "9999-99-99";
      var db = b.p.due || "9999-99-99";
      if (da < db) return -1;
      if (da > db) return 1;
      return 0;
    });
    return items;
  }
  function leafBtn(lf, cls, current) {
    var past = lf.stage < stageOf(project(lf.pid));
    var dot = !past && lf.gaps.length ? '<i class="side-dot" title="' + esc(t("缺 " + lf.gaps.length + " 项", lf.gaps.length + " missing")) + '"></i>' : "";
    return '<button type="button" class="' + cls + (past ? " is-past" : "") + '" data-act="go" data-hash="' + lf.hash + '"' + (current ? ' data-cur="1" aria-current="page"' : "") + (past ? ' title="' + esc(t("已过阶段，只读", "Past stage, read only")) + '"' : "") + '><span class="side-txt">' + esc(lf.name) + "</span>" + dot + "</button>";
  }
  function sideQuoteHtml() {
    if (S.view !== "project" && !(S.view === "input" && !S._inEmpty)) return "";
    var p = project(S.projectId);
    if (!p) return "";
    var ver = versionOf(p);
    var stage = stageOf(p);
    var n = stage + 1;
    var pct = Math.round(n / 8 * 100);
    var vtxt = "";
    if (ver && ver.label) {
      var mark = /V\d+/i.exec(ver.label);
      vtxt = mark ? mark[0].toUpperCase() : ver.label;
    }
    return '<div class="side-quote-top"><p class="side-quote-k">' + esc(t("当前报价", "Current Quote")) + "</p>"
      + (vtxt ? '<span class="side-quote-ver">' + esc(vtxt) + "</span>" : "")
      + '</div><p class="side-quote-name">' + esc(p.short) + "</p>"
      + '<p class="side-quote-stage">' + esc(t("阶段 ", "Stage ")) + '<span class="mono">' + pad2(stage) + " / 08</span></p>"
      + '<div class="side-quote-prog"><span class="side-quote-track" role="progressbar" aria-valuemin="1" aria-valuemax="8" aria-valuenow="' + n + '" aria-valuetext="' + pct + '%"><i style="width:' + (n / 8 * 100) + '%"></i></span>'
      + '<span class="side-quote-pct mono">' + pct + "%</span></div>";
  }
  function sideHtml() {
    var view = S.view;
    var trail = view === "home" ? "home"
      : view === "dash" ? "dash"
        : (view === "input" || view === "todo") ? "todo"
          : (view === "project" ? "board" : view);
    function top(key, ico_, extra) {
      var spec = topSpec(key);
      var on = trail === key;
      return '<button type="button" class="side-link" data-top="' + key + '" data-act="go" data-hash="' + spec.hash + '"' + (on ? ' data-trail="1" aria-current="page"' : "") + ">" + ico(ico_) + '<span class="side-txt">' + esc(spec.label) + "</span>" + (extra || "") + "</button>";
    }
    var nTodo = todoItems().length;
    var todoBadge = nTodo ? '<span class="side-badge mono">' + nTodo + "</span>" : "";
    var qqLabel = t("新建报价", "New Quote");
    var cta = canCreateQuote()
      ? '<div class="side-cta"><button type="button" class="btn btn-primary side-quick-quote" data-act="quick-quote" aria-haspopup="dialog" title="' + esc(qqLabel) + '" aria-label="' + esc(qqLabel) + '">'
        + ico("plus") + '<span class="side-txt">' + esc(qqLabel) + "</span></button></div>"
      : "";
    return cta + '<ul class="side-list">'
      + "<li>" + top("home", "home") + "</li>"
      + "<li>" + top("dash", "profit") + "</li>"
      + "<li>" + top("todo", "todo", todoBadge) + "</li>"
      + "<li>" + top("board", "board") + "</li>"
      + "<li>" + top("archive", "archive") + "</li>"
      + "<li>" + top("compare", "compare") + "</li>"
      + "<li>" + top("profit", "profit") + "</li>"
      + "</ul>";
  }
  function inOpenSub(el) {
    var sub = el.closest(".side-sub");
    while (sub) {
      if (!sub.classList.contains("is-open")) return false;
      sub = sub.parentElement ? sub.parentElement.closest(".side-sub") : null;
    }
    return true;
  }
  function indTarget(nav) {
    var topT = nav.querySelector(".side-link[data-top][data-trail]");
    if (sideCollapsed()) return topT;
    var leaf = nav.querySelector(".side-leaf[data-cur]");
    if (leaf && inOpenSub(leaf)) return leaf;
    var proj = nav.querySelector(".side-proj[data-trail]");
    if (proj && inOpenSub(proj)) return proj;
    return topT;
  }
  function placeInd(instant) {
    var el = sideEl();
    if (!el) return;
    var nav = el.querySelector(".side-nav");
    var ind = el.querySelector(".side-ind");
    if (!nav || !ind) return;
    var tgt = indTarget(nav);
    if (!tgt) { ind.style.opacity = "0"; return; }
    var nr = nav.getBoundingClientRect();
    var r = tgt.getBoundingClientRect();
    if (!r.height) return;
    if (instant) ind.style.transition = "none";
    ind.style.opacity = "1";
    ind.style.height = r.height + "px";
    ind.style.transform = "translateY(" + Math.round((r.top - nr.top + nav.scrollTop) * 100) / 100 + "px)";
    if (instant) {
      ind.getBoundingClientRect();
      ind.style.transition = "";
    }
  }
  function trackInd(ms) {
    var el = sideEl();
    if (!el) return;
    var nav = el.querySelector(".side-nav");
    nav.classList.add("is-tracking");
    var start = performance.now();
    (function tick() {
      placeInd(false);
      if (performance.now() - start < ms) requestAnimationFrame(tick);
      else {
        nav.classList.remove("is-tracking");
        placeInd(false);
      }
    })();
  }
  function renderSide() {
    var el = sideEl();
    if (!el) return;
    applySide();
    var nav = el.querySelector(".side-nav");
    el.querySelector(".side-body").innerHTML = sideHtml();
    var quote = el.querySelector(".side-quote");
    if (quote) {
      var qh = sideQuoteHtml();
      quote.innerHTML = qh;
      if (qh) quote.removeAttribute("hidden");
      else quote.setAttribute("hidden", "");
    }
    placeInd(!indReady);
    indReady = true;
    var key = S.view + ":" + S.projectId + ":" + S.inputKind + ":" + S.tab;
    if (key !== curSideKey) {
      curSideKey = key;
      var tgt = indTarget(nav);
      if (tgt) {
        var nr = nav.getBoundingClientRect();
        var r = tgt.getBoundingClientRect();
        if (r.bottom > nr.bottom - 8) nav.scrollTop += r.bottom - nr.bottom + 12;
        else if (r.top < nr.top + 8) nav.scrollTop -= nr.top - r.top + 12;
        placeInd(false);
      }
    }
  }
  function flyHtml(key) {
    var spec = topSpec(key);
    return '<button type="button" class="fly-link fly-solo" data-act="go" data-hash="' + spec.hash + '">' + esc(spec.label) + "</button>";
  }
  function openFly(key, anchor) {
    var fly = document.getElementById("side-fly");
    var el = sideEl();
    if (!fly || !el || !sideCollapsed()) return;
    clearTimeout(flyTimer);
    flyKey = key;
    flyAnchor = anchor || flyAnchor;
    fly.innerHTML = flyHtml(key);
    var r = flyAnchor ? flyAnchor.getBoundingClientRect() : { top: 80 };
    var sr = el.getBoundingClientRect();
    fly.style.left = Math.round(sr.right + 6) + "px";
    fly.classList.add("is-open");
    var h = fly.offsetHeight;
    var topPx = Math.max(8, Math.min(r.top, window.innerHeight - h - 8));
    fly.style.top = Math.round(topPx) + "px";
  }
  function closeFly() {
    clearTimeout(flyTimer);
    flyKey = "";
    var fly = document.getElementById("side-fly");
    if (fly) fly.classList.remove("is-open");
  }
  function closeFlyLater() {
    clearTimeout(flyTimer);
    flyTimer = setTimeout(function () {
      var fly = document.getElementById("side-fly");
      if (fly && fly.matches(":hover")) return;
      if (flyAnchor && flyAnchor.isConnected && flyAnchor.matches(":hover")) return;
      closeFly();
    }, 150);
  }
  function setSideWidth(w, persist) {
    SIDE.w = clampW(w);
    applySide();
    if (persist) saveSide();
  }
  function toggleSub(btn) {
    var sub = btn.nextElementSibling;
    if (!sub || !sub.classList.contains("side-sub")) return false;
    var open = !sub.classList.contains("is-open");
    sub.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (btn.classList.contains("side-proj")) btn.classList.toggle("is-open", open);
    trackInd(320);
    return open;
  }
  function focusGap(g) {
    var scope = document.querySelector(".inws-main");
    if (!scope) return;
    var el = null;
    if (g.sel) el = scope.querySelector(g.sel);
    var empties = Array.prototype.slice.call(scope.querySelectorAll("input[data-bind]:not(:disabled), select[data-bind]:not(:disabled)")).filter(function (n) { return blank(n.value); });
    function norm(s) { return String(s || "").toLowerCase().replace(/[\s*()]+/g, ""); }
    if (!el && g.label) {
      var want = norm(g.label);
      el = empties.filter(function (n) {
        var l = norm(n.getAttribute("aria-label"));
        return l && (l.indexOf(want) === 0 || want.indexOf(l) === 0);
      })[0];
    }
    if (!el) el = empties[0];
    if (!el) el = scope.querySelector('[data-act="add"]');
    if (!el) el = scope.querySelector("input:not(:disabled), select:not(:disabled), button");
    if (!el) return;
    var box = el.closest(".pm-item, .field, tr, .role-card, .line") || el;
    box.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
    try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    box.classList.remove("gap-hit");
    void box.offsetWidth;
    box.classList.add("gap-hit");
    setTimeout(function () { box.classList.remove("gap-hit"); }, 1600);
  }
  function initSide() {
    var app = document.getElementById("app");
    var el = document.createElement("aside");
    el.id = "side";
    el.className = "side";
    el.innerHTML = '<div class="side-head">'
      + '<button type="button" class="side-brand" data-act="go" data-hash="#/home" aria-label="QWS">'
      + '<span class="brand-code">QWS</span><span class="brand-name">' + t("报价", "Quotation") + "</span></button>"
      + '<button type="button" class="side-toggle" data-act="side-collapse">' + ico("panel") + "</button></div>"
      + '<nav class="side-nav"><i class="side-ind" aria-hidden="true"></i><div class="side-body"></div></nav>'
      + '<div class="side-quote" hidden></div>'
      + '<div class="side-grip" role="separator" aria-orientation="vertical" aria-valuemin="' + SIDE_MIN + '" aria-valuemax="' + SIDE_MAX + '" tabindex="0"></div>';
    document.body.insertBefore(el, app);
    var scrim = document.createElement("button");
    scrim.type = "button";
    scrim.className = "side-scrim";
    scrim.dataset.act = "side-collapse";
    scrim.setAttribute("aria-label", "关闭侧栏");
    document.body.insertBefore(scrim, el);
    var fly = document.createElement("div");
    fly.id = "side-fly";
    fly.className = "side-fly";
    document.body.appendChild(fly);
    var grip = el.querySelector(".side-grip");
    function onMove(e) {
      if (!sideDragging) return;
      setSideWidth(e.clientX, false);
      placeInd(true);
    }
    function onUp() {
      if (!sideDragging) return;
      sideDragging = false;
      document.documentElement.classList.remove("side-dragging");
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      saveSide();
    }
    grip.addEventListener("pointerdown", function (e) {
      if (sideCollapsed()) return;
      e.preventDefault();
      sideDragging = true;
      closeFly();
      document.documentElement.classList.add("side-dragging");
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* no capture */ }
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    });
    grip.addEventListener("dblclick", function () { setSideWidth(SIDE_DEF, true); trackInd(260); });
    grip.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home") return;
      e.preventDefault();
      setSideWidth(e.key === "Home" ? SIDE_DEF : clampW(SIDE.w) + (e.key === "ArrowRight" ? 16 : -16), true);
    });
    document.addEventListener("mouseover", function (e) {
      if (!sideCollapsed() || sideDragging || !e.target.closest) return;
      if (e.target.closest("#side-fly")) { clearTimeout(flyTimer); return; }
      var a = e.target.closest(".side-link[data-top]");
      if (a) {
        if (flyKey !== a.dataset.top || flyAnchor !== a) openFly(a.dataset.top, a);
        else clearTimeout(flyTimer);
      }
    });
    document.addEventListener("mouseout", function (e) {
      if (!flyKey) return;
      var to = e.relatedTarget;
      if (to && to.closest && (to.closest("#side-fly") || to.closest(".side-link[data-top]"))) return;
      closeFlyLater();
    });
    document.addEventListener("focusin", function (e) {
      if (!sideCollapsed() || !e.target.closest) return;
      var a = e.target.closest(".side-link[data-top]");
      if (a) openFly(a.dataset.top, a);
      else if (flyKey && !e.target.closest("#side-fly")) closeFly();
    });
    window.addEventListener("resize", function () {
      var was = el.classList.contains("is-collapsed");
      applySide();
      if (was !== sideCollapsed()) { closeFly(); trackInd(300); }
    });
  }

  function seedTodoBuckets() {
    function pack(pid, stage, role, name, href, note) {
      var p = project(pid);
      if (!p) return null;
      return { p: p, ver: latestVer(p), stage: stage, role: role, name: name, href: href, note: note || "" };
    }
    return {
      returned: [
        pack("gwm", 3, "pm", t("PM 确认 1 · 被退回", "PM Gate 1 · Returned"), "#/p/gwm/in/pm1", t("缺图纸确认，已退回补件", "Drawings missing — returned")),
        pack("nio", 2, "bd", t("一阶段 · 被退回", "Stage 1 · Returned"), "#/p/nio/in/s1/vol", t("客户量纲需复核", "Customer volume needs review"))
      ].filter(Boolean),
      downstream: [
        pack("honda", 4, "purchase", t("材料已交下游", "Material handed downstream"), "#/p/honda/in/s2/material", t("已交 PM 确认 2", "Sent to PM Gate 2")),
        pack("bb", 4, "operations", t("人工已交下游", "Labor handed downstream"), "#/p/bb/in/s2/labor", t("等待二阶段汇总", "Awaiting Stage 2 roll-up")),
        pack("lixiang", 2, "bd", t("量纲已交下游", "Volume handed downstream"), "#/p/lixiang/in/s1/vol", t("已交 PM 确认 1", "Sent to PM Gate 1"))
      ].filter(Boolean),
      done: [
        pack("faw", 6, "pm", t("盈利分析已处理", "Profitability handled"), "#/p/faw/s/6", t("结果已出，待审批", "Result ready for approval")),
        pack("bhmc", 7, "bd", t("对外报价已处理", "External quote handled"), "#/p/bhmc/s/7", t("已确认对外", "External quote confirmed")),
        pack("hongqi", 5, "pm", t("PM 确认 2 已处理", "PM Gate 2 handled"), "#/p/hongqi/in/pm2", t("勾选完成", "Checklist complete"))
      ].filter(Boolean)
    };
  }
  var TODO_COL_KEYS = ["task", "code", "stage", "owner", "due", "status"];
  function todoStatusMeta(bucket) {
    var id = bucket === "returned" || bucket === "downstream" || bucket === "done" ? bucket : "open";
    if (id === "returned") return { id: id, label: t("被退回", "Returned"), cls: "is-back" };
    if (id === "downstream") return { id: id, label: t("已交下游", "Handed Downstream"), cls: "is-down" };
    if (id === "done") return { id: id, label: t("已处理", "Handled"), cls: "is-done" };
    return { id: "open", label: t("未做", "Open"), cls: "is-open" };
  }
  function todoRowFields(it, bucket) {
    var person = assignLabel(bag(it.p.id).assign[it.b ? it.b.role : it.role], roleName(it.b ? it.b.role : it.role));
    var title = it.b ? taskName(it) : it.name;
    var href = it.b ? it.b.href : it.href;
    var detail = it.b
      ? (String(it.ver.label || "") + " · " + String(title || "") + " · " + gapPhrase(it.b.gaps))
      : (String(it.ver.label || "") + " · " + String(title || "") + (it.note ? " · " + it.note : ""));
    var st = todoStatusMeta(bucket);
    return {
      task: String(it.p.short || ""),
      code: String(it.p.code || ""),
      stage: String(stageShort(Q.stages[it.stage]) || ""),
      owner: String(person || ""),
      due: String(it.p.due || "—"),
      status: st.label,
      statusId: st.id,
      statusCls: st.cls,
      detail: detail,
      href: href,
      done: bucket === "done" || bucket === "downstream",
      settled: quoteSettled(it.p)
    };
  }
  function todoColFilters() {
    if (!S.ui) S.ui = {};
    if (!S.ui.todoColFilters) S.ui.todoColFilters = {};
    return S.ui.todoColFilters;
  }
  function todoColActive(col) {
    return Array.isArray(todoColFilters()[col]);
  }
  function todoColPass(fields) {
    var filters = todoColFilters();
    return TODO_COL_KEYS.every(function (col) {
      var sel = filters[col];
      if (!Array.isArray(sel)) return true;
      return sel.indexOf(fields[col]) >= 0;
    });
  }
  function todoUniqueValues(rows, col) {
    var seen = {};
    var out = [];
    rows.forEach(function (row) {
      var v = row.fields[col];
      if (v == null || seen[v]) return;
      seen[v] = true;
      out.push(v);
    });
    out.sort(function (a, b) {
      return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
    });
    return out;
  }
  function todoApplySort(rows) {
    var sort = S.ui && S.ui.todoColSort;
    if (!sort || !sort.col) return rows;
    var col = sort.col;
    var dir = sort.dir === "desc" ? -1 : 1;
    return rows.slice().sort(function (a, b) {
      var av = String(a.fields[col] || "");
      var bv = String(b.fields[col] || "");
      var cmp = av.localeCompare(bv, undefined, { numeric: true, sensitivity: "base" });
      return cmp * dir;
    });
  }
  function todoFilterIcon() {
    return '<svg class="todo-filter-ico" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M2.2 2.5h11.6c.4 0 .6.5.3.8L9.5 8.3v4.4c0 .2-.1.4-.3.5l-2.2 1.1c-.3.2-.7-.1-.7-.5V8.3L1.9 3.3c-.3-.3-.1-.8.3-.8z"/></svg>';
  }
  function todoColHead(col, label, allRows) {
    if (!S.ui) S.ui = {};
    var pop = S.ui.todoColPop;
    var open = !!(pop && pop.col === col);
    var active = todoColActive(col) || !!(S.ui.todoColSort && S.ui.todoColSort.col === col);
    var values = todoUniqueValues(allRows, col);
    if (open && pop.universe == null) pop.universe = values.slice();
    if (open && pop.draft == null) pop.draft = values.slice();
    var draft = open ? (pop.draft || []) : [];
    var q = open ? String(pop.query || "").trim().toLowerCase() : "";
    var visible = values.filter(function (v) {
      return !q || String(v).toLowerCase().indexOf(q) >= 0;
    });
    var allOn = visible.length > 0 && visible.every(function (v) { return draft.indexOf(v) >= 0; });
    var opts = visible.map(function (v) {
      var on = draft.indexOf(v) >= 0;
      return '<div class="todo-col-opt">'
        + '<label><input type="checkbox" data-todo-col-toggle="1" data-col="' + esc(col) + '" data-val="' + esc(v) + '"' + (on ? " checked" : "") + " /><span>" + esc(v) + "</span></label>"
        + '<button type="button" class="todo-col-only" data-act="todo-col-only" data-col="' + esc(col) + '" data-val="' + esc(v) + '">' + t("仅此项", "Only this") + "</button>"
        + "</div>";
    }).join("");
    var panel = open
      ? '<div class="todo-col-pop" role="dialog" aria-label="' + esc(t("筛选", "Filter") + " · " + label) + '" data-stop="1">'
        + '<div class="todo-col-sorts">'
        + '<button type="button" class="todo-col-sort' + (S.ui.todoColSort && S.ui.todoColSort.col === col && S.ui.todoColSort.dir === "asc" ? " is-on" : "") + '" data-act="todo-col-sort" data-col="' + esc(col) + '" data-dir="asc">' + t("升序", "Ascending") + "</button>"
        + '<button type="button" class="todo-col-sort' + (S.ui.todoColSort && S.ui.todoColSort.col === col && S.ui.todoColSort.dir === "desc" ? " is-on" : "") + '" data-act="todo-col-sort" data-col="' + esc(col) + '" data-dir="desc">' + t("降序", "Descending") + "</button>"
        + "</div>"
        + '<input type="search" class="todo-col-q" data-todo-col-q="1" data-col="' + esc(col) + '" data-focus="todo-col-q" value="' + esc(pop.query || "") + '" placeholder="' + esc(t("搜索本列", "Search column")) + '" autocomplete="off" />'
        + '<label class="todo-col-opt is-all"><input type="checkbox" data-todo-col-all="1" data-col="' + esc(col) + '"' + (allOn ? " checked" : "") + " /><span>" + t("全选", "Select all") + "</span></label>"
        + '<div class="todo-col-opts">' + (opts || '<p class="todo-col-empty">' + esc(t("无匹配项", "No matches")) + "</p>") + "</div>"
        + '<div class="todo-col-acts">'
        + '<button type="button" class="btn btn-sm" data-act="todo-col-reset" data-col="' + esc(col) + '">' + t("重置", "Reset") + "</button>"
        + '<button type="button" class="btn btn-sm btn-primary" data-act="todo-col-ok" data-col="' + esc(col) + '">' + t("确定", "OK") + "</button>"
        + "</div></div>"
      : "";
    return '<span class="todo-col-h">'
      + '<span class="todo-col-label">' + esc(label) + "</span>"
      + '<button type="button" class="todo-col-btn' + (active ? " is-on" : "") + (open ? " is-open" : "") + '" data-act="todo-col-open" data-col="' + esc(col) + '" aria-haspopup="dialog" aria-expanded="' + (open ? "true" : "false") + '" title="' + esc(t("筛选", "Filter")) + '">'
      + todoFilterIcon() + "</button>"
      + panel
      + "</span>";
  }
  function todoPageSize() {
    var n = parseInt(S.ui && S.ui.todoPageSize, 10);
    if (n !== 10 && n !== 20 && n !== 50) return 10;
    return n;
  }
  function todoPager(total, page, pages, pageSize) {
    var sizes = [10, 20, 50].map(function (n) {
      return '<option value="' + n + '"' + (n === pageSize ? " selected" : "") + ">" + n + "</option>";
    }).join("");
    var start = Math.max(1, page - 2);
    var end = Math.min(pages, start + 4);
    start = Math.max(1, end - 4);
    var nums = "";
    for (var i = start; i <= end; i++) {
      nums += '<button type="button" class="todo-page' + (i === page ? " is-on" : "") + '" data-act="todo-page" data-page="' + i + '"' + (i === page ? ' aria-current="page"' : "") + ">" + i + "</button>";
    }
    return '<nav class="todo-pager" aria-label="' + esc(t("分页", "Pagination")) + '">'
      + '<span class="todo-pager-sum">' + esc(t("共 " + total + " 条", total + " items")) + "</span>"
      + '<label class="todo-pager-size">' + t("单页行数", "Rows") + ' <select data-todo-page-size="1" aria-label="' + esc(t("单页行数", "Rows per page")) + '">' + sizes + "</select></label>"
      + '<div class="todo-pager-nav">'
      + '<button type="button" class="todo-page" data-act="todo-page" data-page="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">" + t("上一页", "Prev") + "</button>"
      + nums
      + '<button type="button" class="todo-page" data-act="todo-page" data-page="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + ">" + t("下一页", "Next") + "</button>"
      + "</div></nav>";
  }
  function todoCard(fields) {
    return '<button type="button" class="todo-row' + (fields.done ? " is-done" : "") + (fields.statusId === "returned" ? " is-back" : "") + '" data-act="go" data-latest="1" data-hash="' + fields.href + '">'
      + '<span class="todo-main"><span class="todo-name">' + esc(fields.task) + '</span><span class="todo-desc mist">' + esc(fields.detail) + "</span></span>"
      + '<span class="todo-code mono mist">' + esc(fields.code) + "</span>"
      + '<span class="todo-stage">' + esc(fields.stage) + "</span>"
      + '<span class="todo-who">' + esc(fields.owner) + "</span>"
      + '<span class="todo-due">' + dueBadge(fields.due === "—" ? "" : fields.due, false, fields.settled) + "</span>"
      + '<span class="todo-status"><span class="bucket-tag ' + fields.statusCls + '">' + esc(fields.status) + "</span></span>"
      + "</button>";
  }
  function listQueryRaw() {
    return String((S.ui && S.ui.listQuery) || "");
  }
  function projectMatchesQuery(p) {
    var q = listQueryRaw().trim().toLowerCase();
    if (!q) return true;
    if (!p) return false;
    return String(p.short || "").toLowerCase().indexOf(q) >= 0 || String(p.name || "").toLowerCase().indexOf(q) >= 0;
  }
  function listSearchCtl() {
    if (!S.ui) S.ui = {};
    var q = listQueryRaw();
    var open = !!S.ui.listSearchOpen;
    var on = q.trim() !== "";
    return '<div class="search-ctl' + (open ? " is-open" : "") + '">'
      + '<button type="button" class="btn btn-sm search-btn' + (on ? " is-on" : "") + '" data-act="list-search" aria-haspopup="dialog" aria-expanded="' + (open ? "true" : "false") + '">' + t("搜索", "Search") + "</button>"
      + '<div class="search-pop" role="dialog" aria-label="' + esc(t("搜索项目名", "Search project name")) + '">'
      + '<input type="text" data-list-query="1" data-focus="list-query" value="' + esc(q) + '" placeholder="' + esc(t("搜索项目名", "Search project name")) + '" autocomplete="off" />'
      + '<button type="button" class="btn btn-sm" data-act="list-search-clear">' + t("清空", "Clear") + "</button>"
      + "</div></div>";
  }
  var WB_SCOPES = { todo: ["open", "closed", "returned", "due"], archive: ["month", "year"], board: ["mine"] };
  function wbScope(view) {
    var parts = hashParts();
    var id = parts[0] === view ? parts[1] : "";
    return WB_SCOPES[view].indexOf(id) >= 0 ? id : "";
  }
  function wbScopeLabel(id) {
    return {
      open: t("待办", "To do"),
      closed: t("已办", "Done"),
      returned: t("未办", "Returned"),
      due: t("即将到期", "Due soon"),
      month: t("本月我的项目", "My projects this month"),
      year: t("本年我的项目", "My projects this year"),
      mine: t("当前未完项目", "My open projects")
    }[id];
  }
  function wbScopeNote(id) {
    var role = roleName(S.role);
    var month = String(TODAY).slice(0, 7);
    var year = String(TODAY).slice(0, 4);
    return {
      open: t(role + " 的未做任务", "Open tasks for " + role),
      closed: t(role + " 已处理或已交下游的任务", "Handled or handed-downstream tasks for " + role),
      returned: t(role + " 被退回的任务", "Returned tasks for " + role),
      due: t(role + " 临近或已超期的未做任务", "Open tasks for " + role + " that are due soon or overdue"),
      month: t(role + " 已指派、" + month + " 启动的项目", "Projects assigned to " + role + " and started in " + month),
      year: t(role + " 已指派、" + year + " 年启动的项目", "Projects assigned to " + role + " and started in " + year),
      mine: t(role + " 已指派、尚未完成的项目", "Unfinished projects assigned to " + role)
    }[id];
  }
  function wbScopeBar(view, id, n) {
    return '<div class="wb-scope" role="status"><span class="wb-scope-ico">' + todoFilterIcon() + "</span>"
      + '<span class="wb-scope-copy"><b>' + esc(wbScopeLabel(id)) + '</b><span class="mono">' + n + "</span>"
      + '<span class="mist">' + esc(wbScopeNote(id)) + "</span></span>"
      + '<button type="button" class="btn btn-sm" data-act="wb-scope-clear" data-view="' + view + '">' + t("清除条件", "Clear filter") + "</button></div>";
  }
  function wbProjects(id) {
    var len = id === "month" ? 7 : 4;
    return Q.projects.filter(function (p) {
      if (!hasQuotes(p) || !myAssigned(p)) return false;
      if (id === "mine") return !quoteSettled(p) && !isArchivedProject(p);
      return taskStart(p).slice(0, len) === String(TODAY).slice(0, len);
    });
  }
  function boardProjects() {
    return wbScope("board") ? wbProjects("mine") : Q.projects;
  }
  function viewTodo() {
    var scope = wbScope("todo");
    var open = todoItems();
    var seeds = seedTodoBuckets();
    if (scope) {
      seeds = { returned: seedForRole(seeds.returned), downstream: seedForRole(seeds.downstream), done: seedForRole(seeds.done) };
    }
    var buckets = [
      { id: "open", title: t("未做", "Open"), items: open },
      { id: "returned", title: t("被退回", "Returned"), items: seeds.returned },
      { id: "downstream", title: t("已交下游", "Handed Downstream"), items: seeds.downstream },
      { id: "done", title: t("已处理", "Handled"), items: seeds.done }
    ];
    if (!S.ui) S.ui = {};
    var filter = scope || S.ui.todoFilter || "";
    if (!scope && (filter === "due" || filter === "closed")) filter = S.ui.todoFilter = "";
    function inFilter(bucket, it) {
      if (filter === "due") {
        if (bucket !== "open") return false;
        var dk = dueKind(it.p.due);
        return dk === "near" || dk === "over";
      }
      if (filter === "closed") return bucket === "done" || bucket === "downstream";
      return !filter || bucket === filter;
    }
    var scopeN = 0;
    if (scope) buckets.forEach(function (bk) { bk.items.forEach(function (it) { if (inFilter(bk.id, it)) scopeN += 1; }); });
    var allRows = [];
    buckets.forEach(function (bk) {
      bk.items.forEach(function (it) {
        if (scope && !inFilter(bk.id, it)) return;
        if (!projectMatchesQuery(it.p)) return;
        allRows.push({ bucket: bk.id, it: it, fields: todoRowFields(it, bk.id) });
      });
    });
    var chips = '<div class="todo-filters" role="tablist" aria-label="' + esc(t("任务筛选", "Task filter")) + '">'
      + '<button type="button" class="todo-chip' + (!filter ? " is-on" : "") + '" data-act="todo-filter" data-bucket="">' + t("全部", "All")
      + ' <span class="mono">' + buckets.reduce(function (n, b) { return n + b.items.length; }, 0) + "</span></button>"
      + buckets.map(function (bk) {
        return '<button type="button" class="todo-chip' + (filter === bk.id ? " is-on" : "") + '" data-act="todo-filter" data-bucket="' + bk.id + '">'
          + esc(bk.title) + ' <span class="mono">' + bk.items.length + "</span></button>";
      }).join("") + "</div>";
    var qOn = listQueryRaw().trim() !== "";
    var colOn = TODO_COL_KEYS.some(function (col) { return todoColActive(col); });
    var head = '<div class="todo-head">'
      + '<span class="todo-main">' + todoColHead("task", t("任务", "Task"), allRows) + "</span>"
      + '<span class="todo-code">' + todoColHead("code", t("编号", "Code"), allRows) + "</span>"
      + '<span class="todo-stage">' + todoColHead("stage", t("阶段", "Stage"), allRows) + "</span>"
      + '<span class="todo-who">' + todoColHead("owner", t("负责人", "Owner"), allRows) + "</span>"
      + '<span class="todo-due">' + todoColHead("due", t("交期", "Due"), allRows) + "</span>"
      + '<span class="todo-status">' + todoColHead("status", t("状态", "Status"), allRows) + "</span>"
      + "</div>";
    var matched = allRows.filter(function (row) {
      return inFilter(row.bucket, row.it) && todoColPass(row.fields);
    });
    matched = todoApplySort(matched);
    var pageSize = todoPageSize();
    var pages = Math.max(1, Math.ceil(matched.length / pageSize) || 1);
    var page = parseInt(S.ui.todoPage, 10) || 1;
    if (page < 1) page = 1;
    if (page > pages) page = pages;
    S.ui.todoPage = page;
    var slice = matched.slice((page - 1) * pageSize, page * pageSize);
    var list = slice.map(function (row) { return todoCard(row.fields); }).join("");
    var emptyText = (qOn || colOn) ? t("没有匹配的任务", "No matching tasks") : t("暂无", "None");
    var body = '<div class="todo-list">' + (list || '<p class="empty">' + emptyText + "</p>") + "</div>";
    return '<div class="list-shell">' + (scope ? wbScopeBar("todo", scope, scopeN) : chips)
      + '<div class="todo-sheet">' + head + body + todoPager(matched.length, page, pages, pageSize) + "</div></div>";
  }
  function boardStats() {
    var quotedN = 0;
    var approvalN = 0;
    var stageCounts = {};
    var activeN = 0;
    var openN = 0;
    var archivedN = 0;
    var list = boardProjects();
    var totalN = list.length;
    Q.stages.forEach(function (_s, i) { stageCounts[i] = 0; });
    list.forEach(function (p) {
      if (isArchivedProject(p)) {
        archivedN += 1;
        return;
      }
      if (!hasQuotes(p)) return;
      activeN += 1;
      openN += 1;
      var stage = liveStage(p);
      stageCounts[stage] = (stageCounts[stage] || 0) + 1;
      if (quotedAmount(p)) quotedN += 1;
      else if (stage >= 5) approvalN += 1;
    });
    return {
      quotedN: quotedN,
      approvalN: approvalN,
      stageCounts: stageCounts,
      activeN: activeN,
      openN: openN,
      archivedN: archivedN,
      totalN: totalN
    };
  }
  // 工作台同一批在办报价。人数是这些项目 assign 里已点名的人，同一个人只计一次。
  function stagePeopleCounts() {
    var counts = {};
    Q.stages.forEach(function (_s, i) {
      var seen = {};
      Q.projects.forEach(function (p) {
        if (!hasQuotes(p) || liveStage(p) !== i) return;
        var ver = latestVer(p);
        var b = bag(p.id, ver && ver.id) || {};
        var assign = b.assign || {};
        Q.roles.forEach(function (r) {
          assignIds(assign[r.id]).forEach(function (id) {
            if (personName(id)) seen[id] = true;
          });
        });
      });
      counts[i] = Object.keys(seen).length;
    });
    return counts;
  }
  function unreadProjects() {
    return Q.projects.filter(function (p) {
      if (!hasQuotes(p)) return false;
      return !S.seen[p.id] || (S.freshMark && S.freshMark[p.id]);
    });
  }
  function isArchivedProject(p) {
    if (!p) return false;
    var ver = latestVer(p);
    return !!(ver && externalOn(p.id, ver.id));
  }
  function statKpi(label, value, tone, hash, numCls, note) {
    var inner = '<div class="mist">' + esc(label) + '</div><div class="mono' + (numCls ? " " + numCls : "") + '">' + esc(String(value)) + "</div>";
    if (note) inner += '<div class="zh">' + esc(note) + "</div>";
    var cls = "kpi kpi-" + tone;
    if (!hash) return '<article class="' + cls + '">' + inner + "</article>";
    return '<button type="button" class="' + cls + '" data-act="go" data-hash="' + hash + '">' + inner + "</button>";
  }
  function homeBlank(title, note) {
    return '<section class="chart-paper is-empty"><h3>' + esc(title) + "</h3>"
      + (note ? '<p class="chart-note">' + note + "</p>" : "")
      + '<p class="empty">' + esc(t("暂无数据", "No data")) + "</p></section>";
  }
  function countTip(params) {
    var p = Array.isArray(params) ? params[0] : params;
    if (!p) return "";
    var n = p.data && p.data.value != null ? p.data.value : p.value;
    var name = p.axisValueLabel || p.name || "";
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(name) + "</div>" + esc(thou(n) + t(" 个项目", " projects"));
  }
  function moneyTip(params) {
    var p = Array.isArray(params) ? params[0] : params;
    if (!p) return "";
    var text = p.data && p.data.tip != null ? p.data.tip : "—";
    var name = p.axisValueLabel || p.name || "";
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(name) + "</div>" + esc(text);
  }
  function custTip(params) {
    var p = Array.isArray(params) ? params[0] : params;
    if (!p) return "";
    var d = p.data || {};
    var name = p.axisValueLabel || p.name || d.name || "";
    var projects = d.projects != null ? thou(d.projects) : "—";
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(name) + "</div>"
      + esc(d.tip || "—") + "<br/>"
      + esc(projects + t(" 个项目", " projects")) + "<br/>"
      + esc(t("内部量纲 ", "Internal volume ") + (d.internalText || "—")) + "<br/>"
      + esc("DSO " + (d.dsoText || "—"));
  }
  function loadTip(params) {
    var list = Array.isArray(params) ? params : [params];
    var p = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].data && list[i].data.n != null) { p = list[i]; break; }
    }
    if (!p) p = list[0];
    if (!p) return "";
    var d = p.data || {};
    var name = p.axisValueLabel || p.name || d.name || "";
    var total = d.total != null ? d.total : 0;
    var done = d.done != null ? d.done : 0;
    var incomplete = d.incomplete != null ? d.incomplete : 0;
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(name) + "</div>"
      + esc(t("共 " + thou(total) + " 项 · 已完成 " + thou(done) + " · 未完成 " + thou(incomplete), thou(total) + " total · " + thou(done) + " done · " + thou(incomplete) + " incomplete"));
  }
  // 表单里有客户量纲和基价时，按年给出 volumeCalc。没有量价返回 null，不当成 0。
  function homeVolume(p) {
    var ver = latestVer(p);
    var vid = ver && ver.id;
    var b = bag(p.id, vid) || {};
    var v = b.volume || {};
    var years = yearsOf(p, vid);
    var hasVol = years.some(function (y) { return num(v.customer && v.customer[y]) > 0; });
    var hasPrice = num(v.basePrice) > 0;
    if (!hasVol || !hasPrice) return null;
    return {
      years: years,
      prep: b.prep || {},
      c: volumeCalc(Object.assign({}, v, { years: years }), b)
    };
  }
  // 有量价：各年收入千元相加（净报价 × 内部量纲）。表单没有量价时才用版本 metrics 的量 × 净报价。
  function homePipe(p) {
    var vol = homeVolume(p);
    if (vol) {
      var sum = 0;
      vol.years.forEach(function (y) { sum += num(vol.c.revenue && vol.c.revenue[y]); });
      return sum;
    }
    var ver = latestVer(p);
    var m = ver && ver.metrics;
    if (m && m.vol != null && String(m.vol) !== "" && m.price != null && String(m.price) !== "") {
      var volN = Number(m.vol);
      var priceN = Number(m.price);
      if (!isNaN(volN) && !isNaN(priceN) && volN > 0 && priceN > 0) return volN * priceN;
    }
    return null;
  }
  function homeDsoText(list) {
    var bits = [];
    var seen = {};
    (list || []).forEach(function (v) {
      var bit = blank(v) ? "—" : String(v).trim();
      if (!bit) bit = "—";
      if (seen[bit]) return;
      seen[bit] = true;
      bits.push(bit);
    });
    return bits.length ? bits.join("、") : "—";
  }
  function homePrepDso(p, vol) {
    if (vol) return vol.prep ? vol.prep.dso : "";
    var ver = latestVer(p);
    var b = bag(p.id, ver && ver.id) || {};
    return b.prep ? b.prep.dso : "";
  }
  function homeProfit(p) {
    var ver = latestVer(p);
    var pr = ver ? profitForVer(p, ver) : profitOf(p);
    if (!pr || pr.ebit == null || pr.ebit === "" || pr.ebit === "—") return null;
    return pr;
  }
  // 在办项目上的指派。条长是项目数。填写块计 total、已完成（无缺项）、未完成。
  function homeLoadRows() {
    var map = {};
    Q.people.forEach(function (person) {
      map[person.id] = { id: person.id, name: person.name, n: 0, gaps: 0, total: 0, done: 0, incomplete: 0, pid: "" };
    });
    Q.projects.forEach(function (p) {
      if (isArchivedProject(p)) return;
      var ver = latestVer(p);
      var b = bag(p.id, ver && ver.id);
      if (!b || !b.assign) return;
      var on = {};
      Q.roles.forEach(function (r) {
        assignIds(b.assign[r.id]).forEach(function (id) { on[id] = true; });
      });
      var blocks = blocksFor(p.id, liveStage(p), ver && ver.id);
      Object.keys(on).forEach(function (id) {
        if (!map[id]) {
          var nm = personName(id);
          if (!nm) return;
          map[id] = { id: id, name: nm, n: 0, gaps: 0, total: 0, done: 0, incomplete: 0, pid: "" };
        }
        map[id].n += 1;
        if (!map[id].pid) map[id].pid = p.id;
        blocks.forEach(function (block) {
          if (assignIds(b.assign[block.role]).indexOf(id) < 0) return;
          map[id].gaps += block.gaps.length;
          map[id].total += 1;
          if (block.gaps.length) map[id].incomplete += 1;
          else map[id].done += 1;
        });
      });
    });
    return Object.keys(map).map(function (id) { return map[id]; }).filter(function (r) { return r.n > 0; }).sort(function (a, b) {
      if (b.n !== a.n) return b.n - a.n;
      if (b.gaps !== a.gaps) return b.gaps - a.gaps;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
  }
  function parseDay(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return "";
    /* Prep dates are dd/mm/yyyy. */
    var d = Number(m[1]);
    var mo = Number(m[2]);
    var y = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return "";
    return dt.toISOString().slice(0, 10);
  }
  function myAssigned(p) {
    var b = bag(p.id);
    if (!b || !b.assign) return false;
    return assignIds(b.assign[canonRole(S.role)]).length > 0;
  }
  function seedForRole(list) {
    var role = canonRole(S.role);
    return (list || []).filter(function (it) { return it && canonRole(it.role) === role; });
  }
  function workbenchBuckets() {
    var open = todoItems();
    var seeds = seedTodoBuckets();
    var done = seedForRole(seeds.done).concat(seedForRole(seeds.downstream));
    var returned = seedForRole(seeds.returned);
    var due = open.filter(function (it) {
      var k = dueKind(it.p.due);
      return k === "near" || k === "over";
    });
    return { open: open, done: done, returned: returned, due: due };
  }
  function taskStart(p) {
    var b = bag(p.id) || {};
    return parseDay(b.prep && b.prep.kickoff) || TODAY;
  }
  function dayMs(day) { return Date.parse(day + "T00:00:00Z"); }
  function addDays(day, n) { return new Date(dayMs(day) + n * 86400000).toISOString().slice(0, 10); }
  function weekStart(day) { return addDays(day, -((new Date(dayMs(day)).getUTCDay() + 6) % 7)); }
  function monthCells(ym) {
    var first = ym + "-01";
    var y = parseInt(ym.slice(0, 4), 10);
    var m = parseInt(ym.slice(5, 7), 10);
    var last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    var cells = [];
    var d = weekStart(first);
    var end = addDays(weekStart(last), 6);
    while (d <= end) { cells.push(d); d = addDays(d, 1); }
    return cells;
  }
  function schedAnchor() {
    var a = S.ui && S.ui.schedAnchor;
    return /^\d{4}-\d{2}-\d{2}$/.test(a || "") ? a : TODAY;
  }
  function schedView() { return S.ui && S.ui.schedView === "week" ? "week" : "month"; }
  function schedKey(it) { return it.p.id + ":" + it.b.id; }
  function taskName(it) {
    var meta = it.stage === 4 ? Q.costModules.filter(function (m) { return m.id === it.b.id; })[0] : null;
    if (meta) return modName(meta);
    if (!isEn()) return it.b.name;
    var en = { assign: "Roles", pm1: "PM Gate 1", pm2: "PM Gate 2", quote: "Confirm quotation" };
    return en[it.b.id] || groupName(it.b.name);
  }
  function schedTone(due) { return "is-" + dueKind(due); }
  function schedShort(day) { return Number(day.slice(5, 7)) + "/" + Number(day.slice(8, 10)); }
  function schedChip(it) {
    var label = it.p.short + " · " + taskName(it);
    return '<button type="button" class="wb-chip ' + schedTone(it.p.due) + '" data-act="sched-task" data-task="' + esc(schedKey(it)) + '"><span>' + esc(label) + "</span></button>";
  }
  function schedMonthGrid(open, anchor) {
    var ym = anchor.slice(0, 7);
    var byDay = {};
    open.forEach(function (it) {
      var d = it.p.due || "";
      if (!d) return;
      (byDay[d] = byDay[d] || []).push(it);
    });
    var week = isEn() ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    return '<div class="wb-cal-head">' + week.map(function (w) { return "<span>" + w + "</span>"; }).join("") + "</div>"
      + '<div class="wb-month-grid">' + monthCells(ym).map(function (day) {
        var list = byDay[day] || [];
        var cls = "wb-day" + (day === TODAY ? " is-today" : "") + (day.slice(0, 7) !== ym ? " is-out" : "");
        var more = list.length - 2;
        return '<div class="' + cls + '" data-day="' + day + '">'
          + '<span class="wb-day-num">' + Number(day.slice(8, 10)) + "</span>"
          + (list.length ? '<div class="wb-day-list">' + list.slice(0, 2).map(schedChip).join("")
            + (more > 0 ? '<button type="button" class="wb-more" data-act="sched-list" data-day="' + day + '">+' + more + "</button>" : "") + "</div>"
            + '<button type="button" class="wb-day-count ' + schedTone(day) + '" data-act="sched-list" data-day="' + day + '" aria-label="' + esc(day + " · " + list.length) + '">' + list.length + "</button>" : "")
          + "</div>";
      }).join("") + "</div>";
  }
  function schedWeekGrid(open, anchor) {
    var from = weekStart(anchor);
    var days = [];
    var i;
    for (i = 0; i < 7; i++) days.push(addDays(from, i));
    var to = days[6];
    var week = isEn() ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    var groups = {};
    var rows = [];
    open.forEach(function (it) {
      var due = it.p.due || "";
      if (!due) return;
      var g = groups[it.p.id];
      if (!g) {
        var start = taskStart(it.p);
        if (start > due) start = due;
        g = groups[it.p.id] = { p: it.p, start: start, due: due, items: [] };
        rows.push(g);
      }
      g.items.push(it);
    });
    rows = rows.filter(function (g) { return g.start <= to && g.due >= from; });
    rows.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    var head = '<div class="wb-cal-head wb-week-head">' + days.map(function (d, k) {
      return '<span class="' + (d === TODAY ? "is-today" : "") + '"><small>' + week[k] + '</small><b class="wb-day-num">' + Number(d.slice(8, 10)) + "</b></span>";
    }).join("") + "</div>";
    var cols = '<div class="wb-week-cols" aria-hidden="true">' + days.map(function (d) { return '<i class="' + (d === TODAY ? "is-today" : "") + '"></i>'; }).join("") + "</div>";
    var bars = rows.map(function (g) {
      var a = g.start < from ? 0 : Math.round((dayMs(g.start) - dayMs(from)) / 86400000);
      var b = g.due > to ? 6 : Math.round((dayMs(g.due) - dayMs(from)) / 86400000);
      var n = g.items.length;
      var label = g.p.short + " · " + (n > 1 ? t(n + " 项任务", n + " tasks") : taskName(g.items[0]));
      var act = n > 1 ? 'data-act="sched-list" data-pid="' + esc(g.p.id) + '"' : 'data-act="sched-task" data-task="' + esc(schedKey(g.items[0])) + '"';
      var cls = "wb-chip wb-week-bar " + schedTone(g.due) + (g.start < from ? " cut-l" : "") + (g.due > to ? " cut-r" : "") + (b - a < 2 ? " is-short" : "");
      return '<div class="wb-week-row"><button type="button" class="' + cls + '" ' + act + ' style="grid-column:' + (a + 1) + " / " + (b + 2) + '">'
        + "<span>" + esc(label) + '</span><em class="mono">' + schedShort(g.start) + " – " + schedShort(g.due) + "</em></button></div>";
    }).join("");
    return head + '<div class="wb-week-body">' + cols
      + (bars || '<p class="empty wb-week-empty">' + t("这一周没有进行中的任务。", "No tasks in progress this week.") + "</p>") + "</div>";
  }
  function schedCalendar(open) {
    var anchor = schedAnchor();
    var view = schedView();
    var isWeek = view === "week";
    var shown = isWeek ? addDays(weekStart(anchor), 3) : anchor;
    var y = shown.slice(0, 4);
    var m = Number(shown.slice(5, 7));
    var monthEn = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1];
    var title = (isEn() ? monthEn : m + " 月") + ' <small>' + y + "</small>";
    var range = isWeek ? '<span class="wb-cal-range mono">' + schedShort(weekStart(anchor)) + " – " + schedShort(addDays(weekStart(anchor), 6)) + "</span>" : "";
    var prevL = isWeek ? t("上一周", "Previous week") : t("上个月", "Previous month");
    var nextL = isWeek ? t("下一周", "Next week") : t("下个月", "Next month");
    function legend(tone, label) { return '<span class="wb-legend-item ' + tone + '"><i></i>' + label + "</span>"; }
    function seg(id, label) {
      var on = view === id;
      return '<button type="button" class="seg-btn' + (on ? " is-on" : "") + '" data-act="sched-view" data-view="' + id + '" aria-pressed="' + on + '">' + label + "</button>";
    }
    return '<div class="wb-cal-bar">'
      + '<div class="wb-cal-nav"><span class="wb-cal-step">'
      + '<button type="button" class="is-prev" data-act="sched-step" data-dir="-1" aria-label="' + esc(prevL) + '">' + ico("chev") + "</button>"
      + '<button type="button" data-act="sched-step" data-dir="1" aria-label="' + esc(nextL) + '">' + ico("chev") + "</button></span>"
      + '<button type="button" class="wb-cal-today" data-act="sched-today">' + t("今天", "Today") + "</button></div>"
      + '<h3 class="wb-cal-title">' + title + range + "</h3>"
      + '<div class="wb-cal-tools"><span class="wb-legend">'
      + legend("is-over", t("已超期", "Overdue")) + legend("is-near", t("临近", "Due soon")) + legend("is-far", t("还早", "On track"))
      + '</span><span class="seg-toggle wb-cal-seg" role="group" aria-label="' + esc(t("日程视图", "Schedule view")) + '">'
      + seg("month", t("月", "Month")) + seg("week", t("周", "Week")) + "</span></div></div>"
      + (isWeek ? schedWeekGrid(open, anchor) : schedMonthGrid(open, anchor))
      + '<div class="wb-day-pop" role="dialog" hidden></div>';
  }
  function wbKpiBtn(opts) {
    var attrs = ' data-act="wb-scope" data-hash="' + opts.hash + "/" + opts.scope + '"';
    return '<button type="button" class="kpi kpi-' + opts.tone + '"' + attrs + ">"
      + '<span class="kpi-ico">' + ico(opts.ico) + "</span>"
      + '<span class="kpi-copy"><span class="mist">' + esc(opts.label) + '</span><span class="mono">' + esc(String(opts.n)) + "</span></span></button>";
  }
  function viewHome() {
    if (!S.ui) S.ui = {};
    var tab = S.ui.homeTab === "schedule" ? "schedule" : "overview";
    var bk = workbenchBuckets();
    function card(scope, hash, n, tone, icon) {
      return wbKpiBtn({ label: wbScopeLabel(scope), n: n, tone: tone, ico: icon, hash: hash, scope: scope });
    }
    var cards = card("open", "#/todo", bk.open.length, "amber", "todo")
      + card("closed", "#/todo", bk.done.length, "green", "check")
      + card("returned", "#/todo", bk.returned.length, "risk", "undo")
      + card("due", "#/todo", bk.due.length, "amber", "clock");
    var rt = recentTask();
    var recentLabel = t("最近任务", "Recent task");
    var recentIcon = '<span class="kpi-ico">' + ico("fill") + "</span>";
    var recent;
    if (rt) {
      var rtName = rt.p.short + " · " + rt.name;
      var rtState = rt.gaps ? t("还缺 " + rt.gaps + " 项", rt.gaps + " missing") : t("待推进", "Ready");
      var rtTip = t("继续处理：", "Continue: ") + rtName + " · " + stageLabel(Q.stages[rt.stage]) + " · " + rtState + (rt.p.due ? " · " + rt.p.due : "");
      recent = '<button type="button" class="kpi kpi-green wb-recent" data-act="resume-task" data-hash="' + esc(rt.hash) + '" data-ver="' + esc(rt.ver.id) + '" title="' + esc(rtTip) + '" aria-label="' + esc(rtTip) + '">'
        + recentIcon + '<span class="kpi-copy"><span class="mist">' + esc(recentLabel + " · " + rtState) + '</span><span class="wb-recent-name">' + esc(rtName) + "</span></span></button>";
    } else {
      recent = '<div class="kpi kpi-stone wb-recent is-empty" title="' + esc(t("打开一项任务后，可以在这里接着处理。", "Open a task and you can pick it up again here.")) + '">'
        + recentIcon + '<span class="kpi-copy"><span class="mist">' + esc(recentLabel) + '</span><span class="wb-recent-name">' + t("暂无", "None yet") + "</span></span></div>";
    }
    var proj = card("month", "#/archive", wbProjects("month").length, "stone", "month")
      + card("year", "#/archive", wbProjects("year").length, "stone", "cal")
      + card("mine", "#/board", wbProjects("mine").length, "green", "board")
      + recent;
    var kpiShell = '<section class="list-shell wb-kpi-shell"><div class="kpi-row home-kpis wb-kpis" role="group" aria-label="' + esc(t("我的任务与项目", "My tasks and projects")) + '">' + cards + proj + "</div></section>";
    var tabs = '<div class="stage-tabs" role="tablist" aria-label="' + esc(t("工作台页签", "Workbench tabs")) + '">'
      + '<button type="button" class="stage-tab' + (tab === "overview" ? " is-on" : "") + '" data-act="home-tab" data-tab="overview" role="tab">' + t("概览", "Overview") + "</button>"
      + '<button type="button" class="stage-tab' + (tab === "schedule" ? " is-on" : "") + '" data-act="home-tab" data-tab="schedule" role="tab">Schedule</button>'
      + "</div>";
    var body = "";
    if (tab === "schedule") {
      body = bk.open.length
        ? '<section class="list-shell wb-schedule" aria-label="' + esc(t("未完成任务日程", "Open task schedule")) + '">' + schedCalendar(bk.open) + "</section>"
        : '<section class="list-shell"><h3>' + t("未完成任务日程", "Open task schedule") + '</h3><p class="empty">' + t("当前没有未完成任务。", "No open tasks.") + "</p></section>";
    } else {
      var preview = bk.open.slice(0, 6);
      body = '<section class="list-shell"><h3>' + t("我的待办", "My open tasks") + "</h3>"
        + (preview.length ? '<ul class="wb-todo">' + preview.map(function (it) {
          return '<li><button type="button" class="wb-todo-row" data-act="go" data-hash="' + esc(it.b.href) + '">'
            + "<span><b>" + esc(it.p.short) + "</b> · " + esc(taskName(it))
            + '<span class="mist"> · ' + esc(stageShort(Q.stages[it.stage])) + "</span></span>"
            + dueBadge(it.p.due, true, false) + "</button></li>";
        }).join("") + "</ul>" : '<p class="empty">' + t("当前没有待办。", "Nothing waiting.") + "</p>")
        + '<p><button type="button" class="btn btn-sm" data-act="wb-scope" data-hash="#/todo/open">' + t("打开我的任务总表", "Open my task list") + "</button></p></section>";
    }
    return '<div class="home-root wb-root">' + kpiShell + tabs + body + "</div>";
  }
  function viewDash() {
    var open = Q.projects.filter(function (p) { return hasQuotes(p) && !quoteSettled(p) && !isArchivedProject(p); });
    var dueRisk = 0;
    var delayN = 0;
    var belowN = 0;
    var aboveN = 0;
    var yearN = 0;
    var yearNow = String(TODAY).slice(0, 4);
    Q.projects.forEach(function (p) {
      var start = taskStart(p);
      if ((p.due && String(p.due).slice(0, 4) === yearNow) || start.slice(0, 4) === yearNow) yearN += 1;
    });
    open.forEach(function (p) {
      var k = dueKind(p.due);
      if (k === "near" || k === "over") dueRisk += 1;
      if (k === "over") delayN += 1;
    });
    Q.projects.forEach(function (p) {
      var pr = homeProfit(p);
      if (!pr) return;
      var fl = Number(pr.floor) || 11;
      var ebit = num(pr.ebit);
      if (ebit < fl) belowN += 1;
      else aboveN += 1;
    });
    var doneN = Q.projects.filter(function (p) { return quoteSettled(p) || isArchivedProject(p); }).length;
    function kpi(label, n, tone) {
      return '<article class="kpi kpi-' + tone + '"><div class="mist">' + esc(label) + '</div><div class="mono">' + esc(String(n)) + "</div></article>";
    }
    var cards = '<div class="kpi-row dash-kpis" role="group" aria-label="' + esc(t("汇总数量", "Summary counts")) + '">'
      + kpi(t("交期风险", "Due risk"), dueRisk, "amber")
      + kpi(t("低于利润底线", "Below floor"), belowN, "risk")
      + kpi(t("高于利润底线", "Above floor"), aboveN, "green")
      + kpi(t("当年全部项目", "Projects this year"), yearN, "stone")
      + kpi(t("当前在途", "In progress"), open.length, "green")
      + kpi(t("已办完", "Completed"), doneN, "stone")
      + kpi(t("项目延期", "Delayed"), delayN, "risk")
      + "</div>";
    if (!S.ui) S.ui = {};
    var totalProj = Q.projects.length || 1;
    var byCust = {};
    Q.projects.forEach(function (p) {
      var name = customerOf(p);
      if (!byCust[name]) byCust[name] = 0;
      byCust[name] += 1;
    });
    var custSortedDesc = Object.keys(byCust).sort(function (a, b) {
      if (byCust[a] !== byCust[b]) return byCust[b] - byCust[a];
      return a < b ? -1 : (a > b ? 1 : 0);
    });
    var CUST_TOP_N = 10;
    var topCustNames = custSortedDesc.slice(0, CUST_TOP_N);
    var otherCustNames = custSortedDesc.slice(CUST_TOP_N);
    var otherCustSet = {};
    var otherProjCount = 0;
    otherCustNames.forEach(function (n) {
      otherCustSet[n] = true;
      otherProjCount += byCust[n];
    });
    var custAsc = !!S.ui.dashCustAsc;
    var orderedTopCusts = topCustNames.slice().sort(function (a, b) {
      if (byCust[a] !== byCust[b]) return custAsc ? byCust[a] - byCust[b] : byCust[b] - byCust[a];
      if (a === b) return 0;
      return custAsc ? (a > b ? -1 : 1) : (a < b ? -1 : 1);
    });
    var OTHER_KEY = "__other__";
    var OTHER_LABEL = t("其他 (" + otherCustNames.length + ")", "Other (" + otherCustNames.length + ")");
    var custChartEntries = orderedTopCusts.map(function (name) {
      return { key: name, label: name, count: byCust[name], custCount: 1 };
    });
    if (otherCustNames.length) {
      custChartEntries.push({ key: OTHER_KEY, label: OTHER_LABEL, count: otherProjCount, custCount: otherCustNames.length });
    }
    var custPick = S.ui.dashCust || "";
    if (custPick && custPick !== OTHER_KEY && !byCust[custPick]) custPick = "";
    if (custPick === OTHER_KEY && !otherCustNames.length) custPick = "";
    var sortLabel = custAsc ? t("少到多", "Low to high") : t("多到少", "High to low");
    var custOpt = {
      tooltip: Object.assign({
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: function (params) {
          var item = Array.isArray(params) ? params[0] : params;
          var d = item && item.data;
          if (!d) return "";
          var share = (d.value / totalProj * 100).toFixed(1) + "%";
          var title = d.custKey === OTHER_KEY
            ? t("其他（" + d.custCount + " 个客户）", "Other (" + d.custCount + " customers)")
            : d.custLabel;
          return '<div style="font-weight:600;margin-bottom:4px">' + esc(title) + "</div>"
            + '<div style="display:flex;justify-content:space-between;gap:20px;margin:2px 0"><span>' + esc(t("项目数", "Projects")) + '</span><span style="font-family:' + monoFont() + ';font-weight:600">' + d.value + "</span></div>"
            + '<div style="display:flex;justify-content:space-between;gap:20px;margin:2px 0"><span>' + esc(t("占比", "Share")) + '</span><span style="font-family:' + monoFont() + ';font-weight:600">' + share + "</span></div>";
        }
      }, chartTip()),
      grid: { left: 10, right: 34, top: 8, bottom: 10, containLabel: true },
      xAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: chartLine(), type: "dashed" } }
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: custChartEntries.map(function (e) { return e.label; }),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: chartInk(),
          fontFamily: chartFont(),
          fontSize: 12,
          width: 128,
          overflow: "truncate"
        }
      },
      series: [{
        name: t("项目数", "Projects"),
        type: "bar",
        barMaxWidth: 16,
        cursor: "pointer",
        label: {
          show: true,
          position: "right",
          color: chartInk(),
          fontFamily: monoFont(),
          fontSize: 11,
          fontWeight: 600
        },
        data: custChartEntries.map(function (e) {
          var active = !custPick || custPick === e.key;
          var isOther = e.key === OTHER_KEY;
          return {
            value: e.count,
            custKey: e.key,
            custLabel: e.label,
            custCount: e.custCount,
            itemStyle: {
              color: isOther ? chartMute() : chartBrand(),
              opacity: active ? 1 : 0.3,
              borderRadius: [0, 4, 4, 0]
            },
            label: { opacity: active ? 1 : 0.45 }
          };
        })
      }]
    };
    var custFiltered = Q.projects.filter(function (p) {
      if (!custPick) return true;
      var cname = customerOf(p);
      if (custPick === OTHER_KEY) return !!otherCustSet[cname];
      return cname === custPick;
    }).sort(function (a, b) {
      var ca = customerOf(a);
      var cb = customerOf(b);
      if (ca !== cb) return ca < cb ? -1 : 1;
      return liveStage(b) - liveStage(a);
    });
    function dashCustProjLine(p) {
      var ver = latestVer(p);
      var cname = customerOf(p);
      var stage = hasQuotes(p) ? stageShort(Q.stages[liveStage(p)]) : t("未建报价", "No quote");
      var meta = (!custPick || custPick === OTHER_KEY ? cname + " · " : "") + ((ver && ver.label) || "—") + " · " + stage;
      return '<li><button type="button" data-act="go" data-latest="1" data-hash="#/p/' + esc(p.id) + '"><b>' + esc(p.short) + "</b>"
        + '<span class="mist">' + esc(meta) + "</span></button></li>";
    }
    var custFilterText = !custPick
      ? t("全部客户 · " + custFiltered.length + " 项", "All customers · " + custFiltered.length)
      : (custPick === OTHER_KEY
        ? t("其他 (" + otherCustNames.length + " 个客户) · " + custFiltered.length + " 项", "Other (" + otherCustNames.length + " customers) · " + custFiltered.length)
        : t(custPick + " · " + custFiltered.length + " 项", custPick + " · " + custFiltered.length));
    var custHtml = '<section class="list-shell dash-cust-shell"><div class="dash-cust-head"><h3>' + t("各客户项目数", "Projects by customer") + "</h3>"
      + '<div class="dash-card-head-acts">'
      + (custPick ? '<button type="button" class="btn btn-sm" data-act="dash-cust" data-cust="">' + t("全部", "All") + "</button>" : "")
      + '<button type="button" class="dash-sort" data-act="dash-cust-sort" aria-pressed="' + (custAsc ? "true" : "false") + '" title="' + esc(sortLabel) + '">'
      + ico(custAsc ? "up" : "down") + "<span>" + esc(sortLabel) + "</span></button></div></div>"
      + '<div class="dash-chart-wrap">' + putChart("dash-cust", custOpt, 276) + "</div>"
      + '<div class="dash-card-filter"><span>' + esc(custFilterText) + '</span><span class="mist">' + t("点击柱条筛选", "Click a bar to filter") + "</span></div>"
      + '<ul class="dash-drill dash-card-list">' + (custFiltered.length ? custFiltered.map(dashCustProjLine).join("") : '<li class="empty">' + t("没有对应项目。", "No matching projects.") + "</li>") + "</ul></section>";

    var openStages = Q.stages.slice(0, 7);
    var posFar = [0, 0, 0, 0, 0, 0, 0];
    var posNear = [0, 0, 0, 0, 0, 0, 0];
    var posOver = [0, 0, 0, 0, 0, 0, 0];
    var posTotals = [0, 0, 0, 0, 0, 0, 0];
    open.forEach(function (p) {
      var st = liveStage(p);
      if (st < 0 || st > 6) return;
      var k = dueKind(p.due);
      if (k === "over") posOver[st] += 1;
      else if (k === "near") posNear[st] += 1;
      else posFar[st] += 1;
      posTotals[st] += 1;
    });
    var stagePick = (typeof S.ui.dashStage === "number" && S.ui.dashStage >= 0 && S.ui.dashStage <= 6) ? S.ui.dashStage : null;
    var farName = t("还早", "On Track");
    var nearName = t("临近", "Due Soon");
    var overName = t("已超期", "Overdue");
    var maxPos = posTotals.reduce(function (m, n) { return Math.max(m, n); }, 1);
    function posBarData(arr, color, isTop) {
      return arr.map(function (v, idx) {
        var active = stagePick === null || stagePick === idx;
        return {
          value: v,
          stageIdx: idx,
          itemStyle: {
            color: color,
            opacity: active ? 1 : 0.28,
            borderRadius: isTop ? [3, 3, 0, 0] : [0, 0, 0, 0]
          }
        };
      });
    }
    var posOpt = {
      color: [chartGreen(), chartWarn(), chartRisk()],
      tooltip: Object.assign({
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: function (params) {
          var list = (Array.isArray(params) ? params : [params]).filter(function (p) {
            return p.seriesName && p.seriesName !== "__total";
          });
          if (!list.length) return "";
          var idx = list[0].dataIndex;
          var title = openStages[idx] ? stageLabel(openStages[idx]) : "";
          var rows = list.map(function (p) {
            var val = p.data && typeof p.data.value === "number" ? p.data.value : (Number(p.value) || 0);
            return '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:20px;margin:2px 0;min-width:140px">'
              + "<span>" + (p.marker || "") + esc(p.seriesName) + "</span>"
              + '<span style="font-family:' + monoFont() + ';font-weight:600">' + val + "</span></div>";
          }).join("");
          return '<div style="display:flex;justify-content:space-between;gap:16px;font-weight:600;margin-bottom:5px;padding-bottom:4px;border-bottom:1px solid ' + chartLine() + '"><span>' + esc(title) + '</span><span style="font-family:' + monoFont() + '">' + posTotals[idx] + "</span></div>" + rows;
        }
      }, chartTip()),
      legend: Object.assign(chartLegend([farName, nearName, overName]), { selectedMode: false }),
      grid: { left: 10, right: 14, top: 24, bottom: 32, containLabel: true },
      xAxis: catAxis(openStages.map(function (s) {
        var shortMap = isEn()
          ? { prep: "Prep", start: "Kick-off", s1: "Phase 1", pm1: "PM ①", s2: "Phase 2", pm2: "PM ②", profit: "Margin" }
          : { prep: "准备", start: "启动", s1: "一阶段", pm1: "PM ①", s2: "二阶段", pm2: "PM ②", profit: "盈利分析" };
        return shortMap[s.id] || stageShort(s);
      }), {
        axisLabel: {
          color: chartInk(),
          fontFamily: chartFont(),
          fontSize: 11.5,
          interval: 0
        }
      }),
      yAxis: {
        type: "value",
        minInterval: 1,
        max: Math.max(maxPos + 1, 2),
        axisLabel: { color: chartMist(), fontFamily: monoFont(), fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: chartLine(), type: "dashed" } }
      },
      series: [
        { name: farName, type: "bar", stack: "pos", barMaxWidth: 32, cursor: "pointer", data: posBarData(posFar, chartGreen(), false) },
        { name: nearName, type: "bar", stack: "pos", barMaxWidth: 32, cursor: "pointer", data: posBarData(posNear, chartWarn(), false) },
        { name: overName, type: "bar", stack: "pos", barMaxWidth: 32, cursor: "pointer", data: posBarData(posOver, chartRisk(), true) },
        {
          name: "__total",
          type: "bar",
          stack: "pos",
          barMaxWidth: 32,
          silent: true,
          tooltip: { show: false },
          itemStyle: { color: "transparent" },
          label: {
            show: true,
            position: "top",
            distance: 4,
            color: chartInk(),
            fontFamily: monoFont(),
            fontSize: 11,
            fontWeight: 600,
            formatter: function (p) {
              var tot = p && p.data ? p.data.total : 0;
              return tot ? String(tot) : "";
            }
          },
          data: posTotals.map(function (n, idx) {
            return { value: 0, total: n, label: { opacity: (stagePick === null || stagePick === idx) ? 1 : 0.45 } };
          })
        }
      ]
    };
    var posFiltered = open.filter(function (p) {
      return stagePick === null || liveStage(p) === stagePick;
    }).sort(function (a, b) {
      var rank = { over: 0, near: 1, far: 2 };
      var da = rank[dueKind(a.due)];
      var db = rank[dueKind(b.due)];
      if (da !== db) return da - db;
      return String(a.due || "9999-99-99").localeCompare(String(b.due || "9999-99-99"));
    });
    function dashPosProjLine(p) {
      return '<li><button type="button" class="dash-pos-row" data-act="go" data-latest="1" data-hash="#/p/' + esc(p.id) + '">'
        + '<span class="dash-pos-copy"><b>' + esc(p.short) + '</b><span class="mist">' + esc(stageShort(Q.stages[liveStage(p)])) + "</span></span>"
        + dueBadge(p.due, true, false) + "</button></li>";
    }
    var posFilterText = stagePick === null
      ? t("全部在途阶段 · " + posFiltered.length + " 项", "All in-progress stages · " + posFiltered.length)
      : t(stageLabel(openStages[stagePick]) + " · " + posFiltered.length + " 项", stageLabel(openStages[stagePick]) + " · " + posFiltered.length);
    var posHtml = '<section class="list-shell dash-pos-shell"><div class="dash-cust-head"><h3>' + t("报价阶段分布", "Quote position") + "</h3>"
      + '<div class="dash-card-head-acts">'
      + (stagePick !== null ? '<button type="button" class="btn btn-sm" data-act="dash-stage" data-stage="">' + t("全部", "All") + "</button>" : "")
      + '<span class="mist dash-pos-sub">' + t("仅在途 (阶段 1–7)", "In progress only") + "</span></div></div>"
      + '<div class="dash-chart-wrap">' + putChart("dash-pos", posOpt, 276) + "</div>"
      + '<div class="dash-card-filter"><span>' + esc(posFilterText) + '</span><span class="mist">' + t("点击柱条筛选", "Click a bar to filter") + "</span></div>"
      + '<ul class="dash-drill dash-card-list">' + (posFiltered.length ? posFiltered.map(dashPosProjLine).join("") : '<li class="empty">' + t("当前没有在途项目。", "No open projects.") + "</li>") + "</ul></section>";
    var won = 0;
    var lost = 0;
    var nom = 0;
    var unnom = 0;
    Q.projects.forEach(function (p) {
      if (externalOf(p)) won += 1;
      else lost += 1;
      var b = bag(p.id) || {};
      if (b.prep && b.prep.nomination) nom += 1;
      else unnom += 1;
    });
    var resultPick = S.ui.dashResult || "";
    function resultBtn(id, label, n, tone) {
      return '<button type="button" class="kpi kpi-' + tone + (resultPick === id ? " is-on" : "") + '" data-act="dash-result" data-result="' + id + '"><div class="mist">' + esc(label) + '</div><div class="mono">' + esc(String(n)) + "</div></button>";
    }
    function resultLine(p) {
      var ver = latestVer(p);
      var b = bag(p.id) || {};
      var won = externalOf(p) ? t("已中标", "Won") : t("未中标", "Not won");
      var nom = b.prep && b.prep.nomination ? t("定点", "Nominated") : t("非定点", "Not nominated");
      var stage = hasQuotes(p) ? stageLabel(Q.stages[liveStage(p)]) : t("尚未建报价", "No quotation yet");
      return '<li><button type="button" data-act="go" data-latest="1" data-hash="#/p/' + esc(p.id) + '"><b>' + esc(p.short) + "</b>"
        + '<span class="mist">' + esc((ver && ver.label) || "—") + " · " + esc(stage) + " · " + esc(won) + " · " + esc(nom) + "</span></button></li>";
    }
    var resultList = Q.projects.filter(function (p) {
      if (!resultPick) return true;
      var b = bag(p.id) || {};
      if (resultPick === "won") return externalOf(p);
      if (resultPick === "lost") return !externalOf(p);
      if (resultPick === "nom") return !!(b.prep && b.prep.nomination);
      if (resultPick === "unnom") return !(b.prep && b.prep.nomination);
      return false;
    });
    var resultHtml = '<section class="list-shell dash-result-shell"><div class="dash-cust-head"><h3>' + t("中标与定点", "Result status") + "</h3>"
      + (resultPick ? '<button type="button" class="btn btn-sm" data-act="dash-result" data-result="">' + t("全部", "All") + "</button>" : "")
      + '</div><div class="kpi-row dash-kpis">'
      + resultBtn("won", t("已中标", "Won"), won, "green")
      + resultBtn("lost", t("未中标", "Not won"), lost, "stone")
      + resultBtn("nom", t("定点", "Nominated"), nom, "green")
      + resultBtn("unnom", t("非定点", "Not nominated"), unnom, "stone")
      + "</div><p class=\"mist\">" + t("Demo 用已对外报价表示中标，用准备页定点日期表示定点。点卡片可筛选下方明细。", "Demo uses external quote as won, and nomination date as nominated. Click a card to filter the list.") + "</p>"
      + '<ul class="dash-drill dash-result-list">' + (resultList.length ? resultList.map(resultLine).join("") : '<li class="empty">' + t("没有对应项目。", "No matching projects.") + "</li>") + "</ul>"
      + "</section>";
    return '<div class="dash-root"><section class="list-shell kpi-shell">' + cards + '</section><div class="dash-grid">' + custHtml + posHtml + resultHtml + "</div></div>";
  }
  function viewArchive() {
    var active = [];
    var archived = [];
    var scope = wbScope("archive");
    var source = scope ? wbProjects(scope) : Q.projects;
    source.forEach(function (p) {
      if (isArchivedProject(p)) archived.push(p);
      else active.push(p);
    });
    if (!S.ui) S.ui = {};
    var filter = S.ui.archiveFilter || "";
    function groupByCustomer(list, bucket) {
      var groups = {};
      var order = [];
      list.forEach(function (p) {
        var cust = customerOf(p);
        if (!groups[cust]) { groups[cust] = []; order.push(cust); }
        groups[cust].push(p);
      });
      var statusCls = bucket === "archived" ? "is-archived" : "is-active";
      var statusText = bucket === "archived" ? t("已归档", "Archived") : t("在办", "Active");
      return order.map(function (cust) {
        var rows = groups[cust].map(function (p) {
          var quoted = hasQuotes(p);
          var vers = quoted ? versionsOf(p).map(function (v) {
            var st = stageFor(p, v);
            var ext = externalOn(p.id, v.id);
            return '<a class="arch-ver" href="#/p/' + p.id + "/s/" + st + '" data-act="go" data-hash="#/p/' + p.id + "/s/" + st + '" data-ver="' + esc(v.id) + '">'
              + esc(v.label) + (v.latest ? " · " + t("最新", "Latest") : "")
              + '<span class="mono">' + esc(stageShort(Q.stages[st])) + (ext ? " · " + t("已对外", "External") : "") + "</span></a>";
          }).join("") : '<span class="arch-empty">' + t("尚未建报价", "No quotation yet") + "</span>";
          var acts = !canCreateQuote() ? "" : quoted
            ? '<button type="button" class="btn btn-sm btn-primary" data-act="new-round" data-pid="' + p.id + '">' + t("新开一轮", "New Round") + "</button>"
            : '<button type="button" class="btn btn-sm btn-primary" data-act="new-round" data-pid="' + p.id + '">' + t("发起报价", "Start Quote") + "</button>";
          var openAttrs = quoted
            ? ' data-act="go" data-latest="1" data-hash="#/p/' + p.id + '"'
            : "";
          return '<div class="arch-proj"' + openAttrs + ">"
            + '<div class="arch-proj-id"><b>' + esc(p.short) + '</b><span class="code">' + esc(p.code) + "</span></div>"
            + '<div class="arch-proj-desc mist">' + esc(p.name) + "</div>"
            + '<div class="arch-proj-right">'
              + '<div class="arch-vers">' + vers + "</div>"
              + (acts ? '<div class="arch-acts">' + acts + "</div>" : "")
            + "</div></div>";
        }).join("");
        if (!rows) return "";
        return '<div class="arch-cust"><h3><span class="arch-cust-name">' + esc(cust) + '</span><span class="arch-status ' + statusCls + '">' + statusText + "</span></h3>" + rows + "</div>";
      }).join("");
    }
    var chips = '<div class="arch-toolbar">'
      + '<div class="todo-filters arch-filters" role="tablist" aria-label="' + esc(t("档案筛选", "Archive filter")) + '">'
      + '<button type="button" class="todo-chip' + (!filter ? " is-on" : "") + '" data-act="arch-filter" data-bucket="">' + t("全部", "All")
      + ' <span class="mono">' + (active.length + archived.length) + "</span></button>"
      + '<button type="button" class="todo-chip' + (filter === "active" ? " is-on" : "") + '" data-act="arch-filter" data-bucket="active">' + t("在办", "Active")
      + ' <span class="mono">' + active.length + "</span></button>"
      + '<button type="button" class="todo-chip' + (filter === "archived" ? " is-on" : "") + '" data-act="arch-filter" data-bucket="archived">' + t("已归档", "Archived")
      + ' <span class="mono">' + archived.length + "</span></button>"
      + "</div>"
      + '<div class="page-head-acts">' + listSearchCtl()
      + (canCreateQuote() ? '<button type="button" class="btn btn-sm btn-primary" data-act="new-project">' + t("新建项目", "New Project") + "</button>" : "") + "</div>"
      + "</div>";
    var showActive = !filter || filter === "active";
    var showArchived = !filter || filter === "archived";
    var qOn = listQueryRaw().trim() !== "";
    function archSection(bucket, list, emptyText) {
      var shown = list.filter(projectMatchesQuery);
      if (shown.length) return '<section data-arch-bucket="' + bucket + '">' + groupByCustomer(shown, bucket) + "</section>";
      if (qOn) return "";
      return '<section data-arch-bucket="' + bucket + '"><p class="empty">' + emptyText + "</p></section>";
    }
    var stack = [];
    if (showActive && (!scope || filter || active.length)) stack.push(archSection("active", active, t("没有在办项目", "No active projects")));
    if (showArchived && (!scope || filter || archived.length)) stack.push(archSection("archived", archived, t("还没有归档报价", "No archived quotes yet")));
    stack = stack.filter(Boolean).join("");
    if ((qOn || scope) && !stack) stack = '<p class="empty">' + t("没有匹配的项目", "No matching projects") + "</p>";
    return '<div class="list-shell arch-shell"><div class="arch-sticky">'
      + (scope ? wbScopeBar("archive", scope, source.length) : "")
      + chips
      + "</div>"
      + '<div class="arch-stack">' + stack + "</div></div>";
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
    function pushRole(role) {
      if (seen[role]) return;
      seen[role] = true;
      var ns = assignNames(bag(p.id).assign[role]);
      if (ns.length) ns.forEach(function (n) { names.push(n); });
      else names.push(roleName(role));
    }
    blocksFor(p.id, stage).forEach(function (b) { pushRole(b.role); });
    if (!names.length) {
      if (stage === 6) pushRole("pm");
      else if (stage === 7) pushRole("bd");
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
      ["二阶段成本", "材料、人工、CAPEX、研发、补偿、投产前、辅料，加上物流卡。"],
      ["PM 确认 2", "再做一次放行检查，仍写进同一条推进记录。"],
      ["项目表现", "对齐 Excel Program Performance：顶栏 KPI + 按年明细（Summary / Per Unit / Cashflow / Income Statement）。Demo 用假数据排版，不是全表公式引擎。"],
      ["审批与报价", "盈利出来之后、对外报价之前，销售侧留下审批记录。确认是否对外报价。确认之后，动作旁边盖一枚黑印。"]
    ];
  }
  function isoShift(iso, delta) {
    var t = Date.parse(String(iso) + "T00:00:00Z");
    if (isNaN(t)) return String(iso);
    return new Date(t + delta * 86400000).toISOString().slice(0, 10);
  }
  function eventDay(ev) {
    if (!ev || ev.at == null || ev.at === "") return "";
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(String(ev.at));
    return m ? m[1] : "";
  }
  function fillTrendBuckets(span) {
    var n = span === "month" ? 30 : 7;
    var days = [];
    var index = {};
    var i;
    for (i = 0; i < n; i++) {
      var day = isoShift(TODAY, i - (n - 1));
      days.push({ day: day, n: 0 });
      index[day] = i;
    }
    var events = S.events || {};
    var only = wbScope("board") ? wbProjects("mine").map(function (p) { return p.id; }) : null;
    Object.keys(events).forEach(function (pid) {
      if (only && only.indexOf(pid) < 0) return;
      (events[pid] || []).forEach(function (ev) {
        var day = eventDay(ev);
        if (day && index[day] != null) days[index[day]].n += 1;
      });
    });
    return days;
  }
  function trendNum(n) {
    return String(Math.round(n * 100) / 100);
  }
  function trendDayLabel(iso) {
    var p = String(iso).split("-");
    if (p.length < 3) return String(iso);
    return String(Number(p[1])) + "/" + String(Number(p[2]));
  }
  function monotonePath(pts) {
    var n = pts.length;
    if (!n) return "";
    if (n === 1) return "M" + trendNum(pts[0].x) + "," + trendNum(pts[0].y);
    var dx = [];
    var slope = [];
    var tan = [];
    var i;
    for (i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1].x - pts[i].x || 1;
      slope[i] = (pts[i + 1].y - pts[i].y) / dx[i];
    }
    tan[0] = slope[0];
    tan[n - 1] = slope[n - 2];
    for (i = 1; i < n - 1; i++) {
      tan[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
    }
    for (i = 0; i < n - 1; i++) {
      if (Math.abs(slope[i]) < 1e-8) {
        tan[i] = 0;
        tan[i + 1] = 0;
        continue;
      }
      var a = tan[i] / slope[i];
      var b = tan[i + 1] / slope[i];
      var hyp = a * a + b * b;
      if (hyp > 9) {
        var scale = 3 / Math.sqrt(hyp);
        tan[i] = scale * a * slope[i];
        tan[i + 1] = scale * b * slope[i];
      }
    }
    var d = "M" + trendNum(pts[0].x) + "," + trendNum(pts[0].y);
    for (i = 0; i < n - 1; i++) {
      var h = dx[i] / 3;
      d += "C" + trendNum(pts[i].x + h) + "," + trendNum(pts[i].y + tan[i] * h)
        + " " + trendNum(pts[i + 1].x - h) + "," + trendNum(pts[i + 1].y - tan[i + 1] * h)
        + " " + trendNum(pts[i + 1].x) + "," + trendNum(pts[i + 1].y);
    }
    return d;
  }
  function fillTrendSvg(buckets, span) {
    var w = 360;
    var h = 118;
    var left = 32;
    var right = 12;
    var top = 14;
    var bottom = 28;
    var plotW = w - left - right;
    var plotH = h - top - bottom;
    var baseY = top + plotH;
    var max = 0;
    var total = 0;
    buckets.forEach(function (b) {
      if (b.n > max) max = b.n;
      total += b.n;
    });
    var yMax = max > 0 ? max : 1;
    var count = buckets.length;
    var pts = buckets.map(function (b, i) {
      var x = count === 1 ? left + plotW / 2 : left + (plotW * i) / (count - 1);
      var y = baseY - (b.n / yMax) * plotH;
      return { x: x, y: y, n: b.n, day: b.day };
    });
    var line = monotonePath(pts);
    var area = line
      + " L" + trendNum(pts[pts.length - 1].x) + "," + trendNum(baseY)
      + " L" + trendNum(pts[0].x) + "," + trendNum(baseY) + " Z";
    var ticks = [0];
    if (max > 0) ticks.push(max);
    if (max >= 4) ticks.splice(1, 0, Math.round(max / 2));
    var seenTick = {};
    var grid = "";
    ticks.forEach(function (v) {
      if (seenTick[v]) return;
      seenTick[v] = true;
      var y = baseY - (max > 0 ? (v / yMax) * plotH : 0);
      grid += '<line class="board-trend-grid" x1="' + trendNum(left) + '" y1="' + trendNum(y) + '" x2="' + trendNum(w - right) + '" y2="' + trendNum(y) + '"></line>';
      grid += '<text class="board-trend-ylab" x="' + trendNum(left - 6) + '" y="' + trendNum(y + 3) + '" text-anchor="end">' + v + "</text>";
    });
    var labels = "";
    pts.forEach(function (p, i) {
      var show = count <= 7 || i === count - 1 || i % 6 === 0;
      if (!show) return;
      var anchor = i === 0 ? "start" : (i === count - 1 ? "end" : "middle");
      labels += '<text class="board-trend-xlab" x="' + trendNum(p.x) + '" y="' + (h - 8) + '" text-anchor="' + anchor + '">' + trendDayLabel(p.day) + "</text>";
    });
    var dots = pts.map(function (p) {
      return '<circle class="board-trend-dot" cx="' + trendNum(p.x) + '" cy="' + trendNum(p.y) + '" r="1.6"><title>'
        + trendDayLabel(p.day) + " · " + p.n + "</title></circle>";
    }).join("");
    var motion = reducedMotion() ? "" : " is-motion";
    var aria = span === "month"
      ? t("近 30 日填写 " + total + " 次", total + " fills over 30 days")
      : t("近 7 日填写 " + total + " 次", total + " fills over 7 days");
    var beamW = Math.round(plotW * 0.42);
    var beamTravel = plotW + beamW;
    var beamAnim = motion
      ? '<animateTransform attributeName="transform" type="translate" from="0 0" to="' + trendNum(beamTravel) + ' 0" dur="3.2s" begin="1.55s" repeatCount="indefinite"/>'
        + '<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.88;1" dur="3.2s" begin="1.55s" repeatCount="indefinite"/>'
      : "";
    return '<svg class="board-trend-svg' + motion + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(aria) + '">'
      + '<defs>'
      + '<linearGradient id="board-trend-beam-g" x1="0" y1="0" x2="1" y2="0">'
      + '<stop offset="0%" stop-color="#fff" stop-opacity="0"/>'
      + '<stop offset="35%" stop-color="#fff" stop-opacity="0.08"/>'
      + '<stop offset="50%" stop-color="#fff" stop-opacity="0.2"/>'
      + '<stop offset="65%" stop-color="#fff" stop-opacity="0.08"/>'
      + '<stop offset="100%" stop-color="#fff" stop-opacity="0"/>'
      + "</linearGradient>"
      + '<clipPath id="board-trend-beam-clip"><rect x="' + trendNum(left) + '" y="' + trendNum(top) + '" width="' + trendNum(plotW) + '" height="' + trendNum(plotH) + '"/></clipPath>'
      + "</defs>"
      + grid
      + '<path class="board-trend-area" d="' + area + '"></path>'
      + '<path class="board-trend-line" pathLength="100" d="' + line + '"></path>'
      + '<g class="board-trend-beam-layer" clip-path="url(#board-trend-beam-clip)">'
      + '<rect class="board-trend-beam" x="' + trendNum(left - beamW) + '" y="' + trendNum(top) + '" width="' + beamW + '" height="' + trendNum(plotH) + '" fill="url(#board-trend-beam-g)">' + beamAnim + "</rect>"
      + "</g>"
      + dots + labels + "</svg>";
  }
  function fillTrendPanel() {
    var span = S.ui && S.ui.boardSpan === "month" ? "month" : "week";
    var buckets = fillTrendBuckets(span);
    function spanBtn(id, label) {
      var on = span === id;
      return '<button type="button" data-act="board-span" data-span="' + id + '" aria-pressed="' + (on ? "true" : "false") + '"'
        + (on ? ' class="is-on"' : "") + ">" + label + "</button>";
    }
    return '<section class="board-panel board-trend">'
      + '<div class="board-trend-head"><h3>' + t("填写趋势", "Fill Trend") + "</h3>"
      + '<div class="board-trend-switch" role="group" aria-label="' + esc(t("填写趋势范围", "Fill trend range")) + '">'
      + spanBtn("week", t("周", "Week"))
      + spanBtn("month", t("月", "Month"))
      + "</div></div>"
      + fillTrendSvg(buckets, span)
      + "</section>";
  }
  function boardLower(_stats) {
    var dueRows = [];
    boardProjects().forEach(function (p) {
      if (!hasQuotes(p) || quoteSettled(p)) return;
      var kind = dueKind(p.due);
      if (kind !== "near" && kind !== "over") return;
      dueRows.push({ p: p, kind: kind, stage: liveStage(p) });
    });
    dueRows.sort(function (a, b) {
      if (a.kind !== b.kind) return a.kind === "over" ? -1 : 1;
      if ((a.p.due || "") < (b.p.due || "")) return -1;
      if ((a.p.due || "") > (b.p.due || "")) return 1;
      if (a.p.short < b.p.short) return -1;
      if (a.p.short > b.p.short) return 1;
      return 0;
    });
    var dueBody = dueRows.length
      ? '<ul class="board-due-list">' + dueRows.map(function (row) {
        var stage = row.stage;
        return '<li><button type="button" class="board-due-row is-' + row.kind + '" data-act="go" data-latest="1" data-hash="#/p/' + row.p.id + '">'
          + '<span class="board-due-name">' + esc(row.p.short) + "</span>"
          + '<span class="board-due-stage">' + esc(stageShort(Q.stages[stage])) + "</span>"
          + '<span class="board-due-date mono">' + esc(row.p.due || "—") + "</span>"
          + "</button></li>";
      }).join("") + "</ul>"
      : '<p class="empty">' + esc(t("暂无临期或逾期", "No due-soon or overdue")) + "</p>";
    var duePanel = '<section class="board-panel">'
      + "<h3>" + t("临期与逾期", "Due Soon & Overdue") + "</h3>"
      + dueBody + "</section>";

    return '<div class="board-lower">' + duePanel + fillTrendPanel() + "</div>";
  }
  function viewBoard() {
    var pcts = [];
    var list = boardProjects();
    list.forEach(function (p) {
      if (!hasQuotes(p)) return;
      var ver = latestVer(p);
      pcts.push(stagePct(p.id, liveStage(p), ver && ver.id));
    });
    var stats = boardStats();
    var stageCounts = stats.stageCounts;
    var avg = pcts.length ? Math.round(pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length) : 0;
    var openShare = stats.totalN ? (stats.openN / stats.totalN * 100).toFixed(1) : "0.0";
    var approvalShare = stats.totalN ? (stats.approvalN / stats.totalN * 100).toFixed(1) : "0.0";
    function boardKpi(label, value, unit, note, tone) {
      return '<article class="kpi kpi-' + tone + '"><div class="mist">' + esc(label) + "</div>"
        + '<div class="kpi-val"><span class="mono">' + esc(String(value)) + '</span><span class="kpi-unit">' + esc(unit) + "</span></div>"
        + '<div class="zh">' + esc(note) + "</div></article>";
    }
    var counts = '<div class="kpi-row board-kpis" role="group" aria-label="' + esc(t("报价项目总览计数", "Quote project overview counts")) + '">'
      + boardKpi(
        t("报价项目总数", "Total Quote Projects"),
        stats.totalN,
        t("项", "items"),
        t(stats.openN + " 在办 · " + stats.archivedN + " 已归档", stats.openN + " in progress - " + stats.archivedN + " archived"),
        "stone"
      )
      + boardKpi(
        t("开放报价盒", "Open Quote Boxes"),
        stats.openN,
        t("项", "items"),
        t(openShare + "% 占比", openShare + "% share"),
        "green"
      )
      + boardKpi(
        t("平均进度", "Average Progress"),
        avg,
        "%",
        t("八个阶段平均", "Average across eight stages"),
        "green"
      )
      + boardKpi(
        t("审批阶段", "At Approval Stage"),
        stats.approvalN,
        t("项", "items"),
        t(approvalShare + "% 占比", approvalShare + "% share"),
        "olive"
      )
      + boardKpi(
        t("已归档项目", "Archived Projects"),
        stats.archivedN,
        t("项", "items"),
        t("审批流程已完成", "Approval workflow fully completed"),
        "stone"
      )
      + "</div>";
    boardPreviews = {};
    function previewOf(p, stage) {
      var ver = latestVer(p);
      var pct = stagePct(p.id, stage, ver && ver.id);
      var latest = ver && ver.latest ? '<span class="latest-mark">' + t("最新", "Latest") + "</span>" : "";
      var pm = assignLabel(((bag(p.id) || {}).assign || {}).pm, "PM");
      return '<p class="cascade-kicker">' + esc(stageShort(Q.stages[stage])) + "</p>"
        + "<h2>" + esc(p.short) + "</h2>"
        + '<p class="cascade-en">' + esc(p.name) + "</p>"
        + '<p class="cascade-rfq mono">' + esc(p.code) + "</p>"
        + '<div class="cascade-meta">' + (ver ? '<span class="ver-pill">' + esc(ver.label) + "</span>" : "") + latest
        + dueBadge(p.due, false, quoteSettled(p)) + "</div>"
        + '<p class="cascade-next">' + t("开始 ", "Start ") + '<span class="mono">' + esc(taskStart(p)) + "</span>"
        + " · PM " + esc(pm || "—") + "</p>"
        + '<p class="cascade-next">' + esc(summaryShort(p, stage)) + "</p>"
        + '<div class="cascade-foot"><span class="mono">' + pct + "%</span></div>"
        + '<button type="button" class="btn btn-primary cascade-open" data-act="go" data-latest="1" data-hash="#/p/' + p.id + '">' + t("打开", "Open") + "</button>";
    }
    var lanes = Q.stages.map(function (s, stage) {
      var here = list.filter(function (p) { return hasQuotes(p) && liveStage(p) === stage; });
      var cards = here.map(function (p, i) {
        var ver = latestVer(p);
        var pct = stagePct(p.id, stage, ver && ver.id);
        var settled = quoteSettled(p);
        var kind = settled ? "far" : dueKind(p.due);
        var edge = kind === "over" ? " is-over" : (kind === "near" ? " is-near" : "");
        boardPreviews[p.id] = previewOf(p, stage);
        return '<button type="button" class="cascade-card' + edge + '" style="--i:' + i + ";--stage:" + stageColor(stage) + '" data-pid="' + esc(p.id) + '" data-act="go" data-latest="1" data-hash="#/p/' + p.id + '">'
          + '<span class="cascade-head"><span class="cascade-ico">' + ico("board") + '</span><span class="cascade-name">' + esc(p.short) + '</span><span class="cascade-code mono">' + esc(p.code || "") + "</span></span>"
          + '<span class="cascade-row"><span class="cascade-pct mono">' + pct + "%</span></span>"
          + '<span class="cascade-tags">' + (ver ? '<span class="ver-pill">' + esc(ver.label) + "</span>" : "") + '<span class="cascade-pct mono">' + pct + "%</span></span>"
          + '<span class="cascade-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>'
          + '<span class="cascade-due mono">' + esc(p.due || "—") + "</span>"
          + '<span class="cascade-sum">' + esc(summaryShort(p, stage)) + "</span></button>";
      }).join("");
      var col = here.length
        ? '<div class="cascade-col" style="--n:' + here.length + '" role="group" aria-label="' + esc(stageLabel(s)) + '">' + cards + "</div>"
        : '<p class="cascade-empty">' + t("暂无", "None") + "</p>";
      var pm = (s.id === "pm1" || s.id === "pm2") ? " is-pm" : "";
      var chev = '<button type="button" class="chev board-chev" data-act="board-stage" data-i="' + stage + '" title="' + esc(stageLabel(s)) + '"><span class="chev-lab">' + esc(stageShort(s)) + '</span><span class="chev-n">' + (stageCounts[stage] || 0) + "</span></button>";
      return '<li class="board-lane' + pm + '" data-stage="' + stage + '" style="--stage:' + stageColor(stage) + '">' + chev + col + "</li>";
    }).join("");
    return '<section class="board-panel kpi-shell">' + (wbScope("board") ? wbScopeBar("board", "mine", list.length) : "") + counts + "</section>"
      + '<div class="board-wrap">'
      + '<section class="board-panel board-lanes-panel"><div class="board-query"><ol class="board-lanes">' + lanes + "</ol></div></section>"
      + '<div class="cascade-pop" aria-hidden="true"></div>' + boardLower(stats) + "</div>";
  }
  function stepper(p) {
    var cur = stageOf(p);
    var look = S.view === "project" ? S.look : -1;
    return '<div class="rail-bar">' + chevronStrip({ cur: cur, look: look, selected: look >= 0 ? look : cur, act: "look" }) + "</div>";
  }
  function stageTools(p) {
    var cur = stageOf(p);
    var back = "";
    if (S.look !== cur) back = '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/s/" + cur + '">' + t("回到当前步", "Current Stage") + "</button>";
    var rollback = cur > 0 ? '<button type="button" class="btn btn-sm" data-act="rollback">' + t("回退到上一阶段", "Rollback Stage") + "</button>" : "";
    return '<div class="stage-tools"><div class="stage-tools-l">'
      + (canCreateQuote() ? '<button type="button" class="btn btn-sm" data-act="new-round" data-pid="' + p.id + '">' + t("新开一轮", "New Round") + "</button>" : "")
      + rollback + back
      + '</div><div class="stage-tools-r">'
      + '<button type="button" class="btn btn-sm" data-act="overlay" data-overlay="log">' + t("推进记录", "Activity Log") + "</button>"
      + "</div></div>";
  }
  function prepBits(p) {
    var f = bag(p.id).prep;
    return [f.customerName || "客户未填", f.plant || "工厂未填", "SOP " + (f.sop || "未填") + " / EOP " + (f.eop || "未填"), f.currency || "币种未填"];
  }
  function summaryShort(p, stage) {
    if (stage === 0) return prepBits(p).join(" · ");
    if (stage === 1) {
      var n = Q.roles.filter(function (r) { return !assignEmpty(bag(p.id).assign[r.id]); }).length;
      return "已指派 " + n + "/" + Q.roles.length;
    }
    if (stage === 2) return "基价 " + (bag(p.id).volume.basePrice || "未填") + " · 客户量纲 " + volumeCalc(Object.assign({}, bag(p.id).volume, { years: yearsOf(p) })).customerTotal;
    if (stage === 3 || stage === 5) {
      var which = stage === 3 ? "pm1" : "pm2";
      var items = which === "pm1" ? Q.pm1Items : Q.costModules;
      var done = items.filter(function (it) { return bag(p.id)[which][it.id]; }).length;
      return done + "/" + items.length + " 已勾";
    }
    if (stage === 4) {
      var sum4 = 0;
      var any4 = false;
      Q.costModules.forEach(function (m) {
        var n4 = moduleMoney(p, m);
        if (n4 == null) return;
        sum4 += n4;
        any4 = true;
      });
      return any4 ? "单件成本 " + money2(sum4) : "还没有模块合计";
    }
    if (stage === 6) {
      var pr = profitOf(p);
      if (!pr) return "尚未出结果";
      return "EBIT " + pr.ebit + "%，从 " + pr.profitFrom + " 年开始盈利";
    }
    return externalOf(p) ? "已对外" : "还没确认对外报价";
  }
  function whoLine(p) {
    var seen = {};
    var names = [];
    blocksFor(p.id, stageOf(p)).forEach(function (b) {
      if (!b.gaps.length || seen[b.role]) return;
      seen[b.role] = true;
      assignNames(bag(p.id).assign[b.role]).forEach(function (n) { names.push(n); });
      if (!assignNames(bag(p.id).assign[b.role]).length) names.push(roleName(b.role));
    });
    return names.length ? names.join("、") + "在做。" : "";
  }
  function logList(p, focusStage) {
    var curStage = stageOf(p);
    var items = [];
    var i;
    var focus = typeof focusStage === "number" ? focusStage : null;
    for (i = 0; i < curStage; i++) {
      var n = stageGapCount(p.id, i);
      var doneText = isEn()
        ? (n ? n + " items still empty." : "Completed.")
        : (n ? "还有 " + n + " 项空着。" : "已做完。");
      items.push({ stage: i, now: false, title: stageLabel(Q.stages[i]), text: doneText, mist: summaryShort(p, i) });
    }
    var cur = stageGapCount(p.id, curStage);
    var extra = cur ? whoLine(p) : summaryShort(p, curStage);
    var curText = isEn()
      ? (cur ? "In progress, " + cur + " missing." : "In progress, this step is complete.")
      : (cur ? "进行中，缺 " + cur + " 项。" : "进行中，这一步已齐。");
    items.push({ stage: curStage, now: true, title: stageLabel(Q.stages[curStage]), text: curText, mist: extra });
    (S.events[p.id] || []).forEach(function (ev) {
      if (ev && typeof ev.stage === "number") return;
      items.push({ stage: null, now: false, title: ev.title, text: ev.text, mist: "" });
    });
    if (focus != null) {
      items = items.filter(function (it) {
        return it.stage == null || it.stage === focus;
      });
      if (!items.length) {
        items.push({
          stage: focus,
          now: focus === curStage,
          title: stageLabel(Q.stages[focus]),
          text: t("这一阶段还没有记录。", "No log entries for this stage yet."),
          mist: summaryShort(p, focus)
        });
      }
    }
    return '<ol class="bubble-tl">' + items.map(function (it) {
      return '<li class="' + (it.now ? "is-now" : "") + '"><div class="bubble-card"><strong>' + esc(it.title) + "</strong>"
        + esc(it.text)
        + (it.mist ? '<div class="mist">' + esc(it.mist) + "</div>" : "")
        + "</div></li>";
    }).join("") + "</ol>";
  }
  function drawerShell(title, body, aria) {
    return '<div class="overlay is-drawer" data-act="close-overlay"><div class="overlay-card drawer-panel" role="dialog" aria-modal="true" aria-label="' + esc(aria || title) + '" data-stop="1">'
      + '<div class="drawer-head"><h2>' + esc(title) + '</h2><button type="button" class="btn btn-sm" data-act="close-overlay">' + t("关闭", "Close") + "</button></div>"
      + '<div class="drawer-body">' + body + "</div></div></div>";
  }
  function flowOverlay() {
    var cards = flowCopy().map(function (c) {
      return '<article class="flow-card"><h3>' + esc(c[0]) + "</h3><p>" + esc(c[1]) + "</p></article>";
    }).join("");
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card" role="dialog" aria-modal="true" aria-label="' + t("流程说明", "Workflow") + '"><h2>' + t("流程说明", "Workflow") + '</h2><div class="flow-grid">' + cards + "</div></div></div>";
  }
  function logOverlay() {
    var p = project(S.projectId) || (S.lastProject && project(S.lastProject));
    if (!p) return "";
    var focus = typeof S._rail === "number" ? S._rail : null;
    var title = focus != null
      ? (t("推进记录 · ", "Activity · ") + stageLabel(Q.stages[focus]))
      : t("推进记录", "Activity Log");
    return drawerShell(title, logList(p, focus), title);
  }
  function lookModOverlay() {
    if (!S._lookMod) return "";
    var p = project(S.projectId);
    if (!p) return "";
    var meta = Q.costModules.filter(function (m) { return m.id === S._lookMod; })[0];
    if (!meta) return "";
    var f = bag(p.id)[meta.id] || {};
    var gaps = moduleGaps(meta, f);
    var who = assignLabel(bag(p.id).assign[meta.role], roleName(meta.role));
    var gapN = gaps.length;
    var status = gapN ? t("缺 " + gapN + " 项", gapN + " missing") : t("已齐", "Complete");
    var title = modName(meta);
    var enHint = isEn() ? "" : '<span class="pop-en mist">' + esc(meta.en) + "</span>";
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card pop-detail" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" data-stop="1">'
      + '<div class="pop-head"><div class="pop-title"><h2>' + esc(title) + '</h2>'
      + '<span class="stage-badge' + (gapN ? " is-gap" : "") + '">' + esc(status) + "</span></div>"
      + '<button type="button" class="btn btn-sm" data-act="close-overlay">' + t("关闭", "Close") + "</button></div>"
      + '<p class="pop-sum"><span class="mist">' + esc(who) + "</span>"
      + (enHint ? " · " + enHint : "") + "</p>"
      + '<div class="pop-section">' + moduleLook(p, meta) + "</div></div></div>";
  }
  function newProjectFields() {
    var draft = (S.ui && S.ui.newProject) || {};
    var short = draft.short || "";
    var customer = draft.customer || "";
    var code = draft.code || "";
    var vehicle = draft.vehicle || "";
    return '<div class="new-project-grid">'
      + '<label class="field"><span class="en">' + t("项目简称", "Short name") + '</span><input data-np="short" value="' + esc(short) + '" placeholder="' + esc(t("如：新客户", "e.g. New OEM")) + '" /></label>'
      + '<label class="field"><span class="en">' + t("客户", "Customer") + '</span><input data-np="customer" value="' + esc(customer) + '" placeholder="' + esc(t("客户名称", "Customer name")) + '" /></label>'
      + '<label class="field"><span class="en">' + t("项目代号", "Project code") + '</span><input data-np="code" value="' + esc(code) + '" placeholder="QWS-DEMO-xxxx" /></label>'
      + '<label class="field"><span class="en">' + t("产品 / 车型", "Product / vehicle") + '</span><input data-np="vehicle" value="' + esc(vehicle) + '" placeholder="' + esc(t("待定", "TBD")) + '" /></label>'
      + "</div>";
  }
  function newProjectOverlay() {
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card new-project-card" role="dialog" aria-modal="true" aria-label="' + t("新建项目", "New Project") + '" data-stop="1">'
      + "<h2>" + t("新建项目", "New Project") + "</h2>"
      + '<p class="mist">' + t("演示级：生成一个空壳项目并进入报价准备。", "Demo: create a starter project shell and open prep.") + "</p>"
      + newProjectFields()
      + '<div class="confirm-row" style="margin-top:16px">'
      + '<button type="button" class="btn btn-primary" data-act="create-project">' + t("创建并进入准备", "Create & open prep") + "</button>"
      + '<button type="button" class="btn" data-act="close-overlay">' + t("取消", "Cancel") + "</button>"
      + "</div></div></div>";
  }
  function roundSource(p) {
    var vs = versionsOf(p);
    var id = S._newRoundFrom || "";
    var hit = vs.filter(function (v) { return v.id === id; })[0];
    return hit || latestVer(p);
  }
  function roundSrcList(p, src) {
    var options = "";
    if (p && src) {
      options = versionsOf(p).map(function (v) {
        var on = v.id === src.id;
        var mark = v.latest ? '<span class="latest-mark">' + t("最新", "Latest") + "</span>" : "";
        var fromMark = v.from ? '<span class="ver-from">' + esc(t("承自 " + v.from, "From " + v.from)) + "</span>" : "";
        return '<button type="button" class="ver-opt' + (on ? " is-on" : "") + '" role="option" data-act="round-from" data-ver="' + esc(v.id) + '" aria-selected="' + (on ? "true" : "false") + '">'
          + esc(v.label) + mark + fromMark + "</button>";
      }).join("");
    }
    return options ? '<p class="round-src-lab mist">' + t("从这一版复制", "Copy from") + "</p>"
      + '<div class="round-src" role="listbox" aria-label="' + esc(t("从哪一版复制", "Copy from")) + '">' + options + "</div>" : "";
  }
  function newRoundOverlay() {
    var pid = S._newRoundPid || "";
    var p = project(pid);
    var src = p && roundSource(p);
    var label = src ? src.label : "";
    var sentence = label
      ? t("从 " + label + " 复制出新版本，回到报价准备。已有版本不变。", "Copy " + label + " into a new version and return to prep. Existing versions stay unchanged.")
      : t("选择一版作为复制来源。新版本回到报价准备，已有版本不变。", "Pick a version to copy. The new version returns to prep. Existing versions stay unchanged.");
    return '<div class="overlay" data-act="close-overlay"><div class="overlay-card confirm-card" role="dialog" aria-modal="true" aria-label="' + t("新开一轮", "New Round") + '" data-stop="1">'
      + "<h2>" + t("新开一轮", "New Round") + "</h2>"
      + "<p>" + esc(sentence) + "</p>"
      + roundSrcList(p, src)
      + '<div class="confirm-row" style="margin-top:16px">'
      + '<button type="button" class="btn btn-primary" data-act="confirm-new-round" data-pid="' + esc(pid) + '" data-ver="' + esc(src ? src.id : "") + '">' + t("确定", "Confirm") + "</button>"
      + '<button type="button" class="btn" data-act="close-overlay">' + t("取消", "Cancel") + "</button>"
      + "</div></div></div>";
  }
  function quickQuoteList() {
    var qq = S._quickQuote;
    var raw = String(qq.query || "").trim();
    var q = raw.toLowerCase();
    var rows = Q.projects.filter(function (p) {
      if (!q) return true;
      return [p.short, p.name, p.code, customerOf(p)].some(function (v) {
        return String(v || "").toLowerCase().indexOf(q) >= 0;
      });
    });
    if (!rows.length) {
      return '<div class="qq-empty"><p class="empty">' + t("没有匹配的项目", "No matching projects") + "</p>"
        + (raw ? '<button type="button" class="btn btn-sm" data-act="qq-from-query">' + t("用这个名称新建项目", "Create a new project with this name") + "</button>" : "")
        + "</div>";
    }
    return rows.map(function (p) {
      var on = p.id === qq.pid;
      var ver = latestVer(p);
      var state = ver
        ? '<span class="qq-state"><b class="mono">' + esc(ver.label) + '</b><span class="mist">' + esc(stageLabel(Q.stages[liveStage(p)])) + "</span>"
          + (isArchivedProject(p) ? '<span class="arch-status is-archived">' + t("已归档", "Archived") + "</span>" : "") + "</span>"
        : '<span class="qq-state is-new">' + t("尚未建报价", "No quotation yet") + "</span>";
      return '<button type="button" class="qq-row' + (on ? " is-on" : "") + '" role="option" aria-selected="' + on + '" data-act="qq-pick" data-pid="' + esc(p.id) + '">'
        + '<span class="qq-id"><b>' + esc(p.short) + '</b><span class="mist">' + esc(customerOf(p)) + ' · <span class="code">' + esc(p.code) + "</span></span></span>"
        + state + "</button>";
    }).join("");
  }
  function quickQuoteDetail(p) {
    if (!p) return '<p class="qq-hint mist">' + t("选择一个项目后即可创建报价。", "Select a project to create a quote.") + "</p>";
    if (!hasQuotes(p)) {
      return '<p class="qq-hint">' + esc(t("将为 " + p.short + " 建立首轮报价 V1，并进入报价准备。", "Start the first quotation V1 for " + p.short + " and open prep.")) + "</p>";
    }
    var src = roundSource(p);
    var next = "V" + nextRoundNum(p);
    return '<p class="qq-hint">' + esc(t(p.short + "：从 " + src.label + " 复制出 " + next + "，回到报价准备。已有版本不变。", p.short + ": copy " + src.label + " into " + next + " and return to prep. Existing versions stay unchanged.")) + "</p>"
      + roundSrcList(p, src);
  }
  function quickQuoteInner() {
    var qq = S._quickQuote;
    var isNew = qq.mode === "new";
    var p = qq.pid ? project(qq.pid) : null;
    function seg(mode, label) {
      var on = qq.mode === mode;
      return '<button type="button" class="seg-btn' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + on + '" data-act="qq-mode" data-mode="' + mode + '">' + label + "</button>";
    }
    var body = isNew
      ? '<p class="qq-hint mist">' + t("演示级：生成一个空壳项目并进入报价准备。", "Demo: create a starter project shell and open prep.") + "</p>" + newProjectFields()
      : '<label class="field qq-search"><input type="search" data-qq-query="1" value="' + esc(qq.query) + '" autocomplete="off" aria-label="' + esc(t("搜索项目", "Search projects")) + '" placeholder="' + esc(t("搜索项目、代号或客户", "Search project, code, or customer")) + '" /></label>'
        + '<div class="qq-list" role="listbox" aria-label="' + esc(t("已有项目", "Existing project")) + '">' + quickQuoteList() + "</div>"
        + '<div class="qq-detail">' + quickQuoteDetail(p) + "</div>";
    return '<div class="qq-head"><h2>' + t("新建报价", "New Quote") + "</h2>"
      + '<div class="seg-toggle" role="tablist" aria-label="' + esc(t("创建方式", "Create from")) + '">'
      + seg("existing", t("已有项目", "Existing project")) + seg("new", t("新项目", "New project")) + "</div></div>"
      + '<div class="qq-body">' + body + "</div>"
      + '<div class="confirm-row qq-foot">'
      + '<button type="button" class="btn btn-primary" data-act="qq-confirm"' + (!isNew && !p ? " disabled" : "") + ">" + t("创建并进入准备", "Create & open prep") + "</button>"
      + '<button type="button" class="btn" data-act="close-overlay">' + t("取消", "Cancel") + "</button>"
      + "</div>";
  }
  function quickQuoteOverlay() {
    if (!S._quickQuote) S._quickQuote = { mode: "existing", query: "", pid: "" };
    return '<div class="overlay qq-overlay" data-act="close-overlay"><div class="overlay-card new-project-card qq-card" role="dialog" aria-modal="true" aria-label="' + esc(t("新建报价", "New Quote")) + '" data-stop="1">'
      + quickQuoteInner() + "</div></div>";
  }
  function focusQuickQuote(sel) {
    var card = document.querySelector(".qq-card");
    if (!card) return;
    var el = card.querySelector(sel || (S._quickQuote.mode === "new" ? '[data-np="short"]' : "[data-qq-query]"));
    if (el) el.focus({ preventScroll: true });
  }
  /* Repaint only the dialog so the page and charts behind it stay in place. */
  function paintQuickQuote(focusSel) {
    var card = document.querySelector(".qq-card");
    if (!card) {
      var app = document.getElementById("app");
      var box = document.createElement("div");
      box.innerHTML = quickQuoteOverlay();
      app.appendChild(box.firstElementChild);
      focusQuickQuote(focusSel);
      return;
    }
    var list = card.querySelector(".qq-list");
    var top = list ? list.scrollTop : 0;
    var bodyTop = card.querySelector(".qq-body").scrollTop;
    card.innerHTML = quickQuoteInner();
    list = card.querySelector(".qq-list");
    if (list) list.scrollTop = top;
    card.querySelector(".qq-body").scrollTop = bodyTop;
    focusQuickQuote(focusSel);
  }
  function closeQuickQuote(restore) {
    S._overlay = "";
    S._quickQuote = null;
    S._newRoundPid = "";
    S._newRoundFrom = "";
    if (S.ui) S.ui.newProject = {};
    var node = document.querySelector(".qq-overlay");
    if (node) node.remove();
    var back = restore && document.querySelector(".side-quick-quote");
    if (back) back.focus({ preventScroll: true });
  }
  function handleQuickQuote(act, el) {
    if (act === "quick-quote") {
      if (document.body.classList.contains("is-side-open")) {
        SIDE.c = true;
        saveSide();
        applySide();
        placeInd(true);
      }
      if (S._overlay === "quick-quote") return true;
      var stale = !!(S._overlay || S._lookMod || S.picker || typeof S._rail === "number" || document.querySelector(".ver-pop"));
      S._quickQuote = { mode: "existing", query: "", pid: "" };
      S._overlay = "quick-quote";
      S._newRoundPid = "";
      S._newRoundFrom = "";
      if (!S.ui) S.ui = {};
      S.ui.newProject = {};
      if (stale) {
        S._lookMod = "";
        S.picker = "";
        S._rail = null;
        render();
        focusQuickQuote();
        return true;
      }
      paintQuickQuote();
      return true;
    }
    var qq = S._quickQuote;
    if (!qq || S._overlay !== "quick-quote") return false;
    if (act === "qq-mode" || act === "qq-from-query") {
      readNewProjectDraft();
      qq.mode = act === "qq-from-query" || el.dataset.mode === "new" ? "new" : "existing";
      if (act === "qq-from-query") S.ui.newProject.short = String(qq.query || "").trim();
      paintQuickQuote();
      return true;
    }
    if (act === "qq-pick") {
      qq.pid = el.dataset.pid || "";
      var p = project(qq.pid);
      var latest = p && latestVer(p);
      S._newRoundPid = qq.pid;
      S._newRoundFrom = latest ? latest.id : "";
      paintQuickQuote(".qq-row.is-on");
      var picked = document.querySelector(".qq-row.is-on");
      if (picked) picked.scrollIntoView({ block: "nearest" });
      return true;
    }
    if (act === "qq-confirm") {
      if (qq.mode === "new") {
        S._quickQuote = null;
        S._newRoundPid = "";
        S._newRoundFrom = "";
        createDemoProject();
        return true;
      }
      var target = project(qq.pid);
      if (!target) return true;
      var src = hasQuotes(target) ? roundSource(target) : null;
      closeQuickQuote();
      openNewRound(target.id, src ? src.id : "");
      return true;
    }
    return false;
  }
  function overlays() {
    var html = "";
    if (S._overlay === "quick-quote") html += quickQuoteOverlay();
    if (S._overlay === "flow") html += flowOverlay();
    if (S._overlay === "log") html += logOverlay();
    if (S._overlay === "new-project") html += newProjectOverlay();
    if (S._overlay === "new-round") html += newRoundOverlay();
    if (S._lookMod) html += lookModOverlay();
    if (S.view === "compare") html += comparePop();
    return html;
  }
  function statusSentence(p) {
    var cur = stageOf(p);
    var name = stageLabel(Q.stages[cur]);
    var n = stageGapCount(p.id, cur);
    var ver = versionOf(p);
    var head = "正在看 " + ver.label + "。";
    if (cur === 7 && externalOf(p)) return head + " 停在「" + name + "」。已确认对外报价。";
    if (cur === 7) return head + " 停在「" + name + "」。盈利出来之后、对外报价之前，销售侧留下审批记录。";
    if (!n) return head + " 停在「" + name + "」。这一步已齐。";
    return head + " 停在「" + name + "」。缺 " + n + " 项。";
  }
  function projHead(p) {
    var cur = stageOf(p);
    return '<header class="proj-head"><div class="id-line"><p class="code">' + esc(p.code) + "</p><h1>" + esc(p.name) + "</h1>" + verControl(p) + '<p class="now-step">' + t("当前阶段 ", "Stage ") + esc(stageLabel(Q.stages[cur])) + '</p><p class="due-line">' + t("报价提交截止 ", "Due ") + dueBadge(p.due, false, quoteSettled(p)) + "</p></div></header>";
  }
  function isPastView(p) {
    if (!p || (S.view !== "project" && S.view !== "input")) return false;
    var stage = S.view === "input" ? KIND[S.inputKind] : S.look;
    if (stage == null || isNaN(stage)) return false;
    return stage < stageOf(p);
  }
  function railNodes(p, i) {
    var b = bag(p.id);
    if (i === 0) {
      var groups = [];
      Q.prepSchema.forEach(function (f) { if (groups.indexOf(f.group) < 0) groups.push(f.group); });
      return groups.map(function (g) { return "<li>" + esc(g === "财务" ? "Financial · 财务" : g) + "</li>"; }).join("");
    }
    if (i === 1) return Q.roles.map(function (r) { return "<li>" + esc(roleName(r.id)) + " · " + esc(assignLabel(b.assign[r.id], t("未指定", "Unassigned"))) + "</li>"; }).join("");
    if (i === 2) return "<li>量纲</li><li>单价</li><li>收入</li>";
    if (i === 3) return Q.pm1Items.map(function (it) { return "<li>" + (b.pm1[it.id] ? "已勾 " : "未勾 ") + esc(it.name) + "</li>"; }).join("");
    if (i === 4) return Q.costModules.map(function (m) {
      var money = moduleMoney(p, m);
      return "<li>" + esc(m.name) + " · " + esc(money == null ? "—" : money2(money)) + "</li>";
    }).join("");
    if (i === 5) return Q.costModules.map(function (m) { return "<li>" + (b.pm2[m.id] ? "已勾 " : "未勾 ") + esc(m.name) + "</li>"; }).join("");
    if (i === 6) {
      var shown = profitOf(p);
      return "<li>" + (shown ? "已出结果 · 从 " + esc(shown.profitFrom) + " 年开始盈利" : "尚未出结果") + "</li>";
    }
    return "<li>" + (externalOf(p) ? "已确认对外" : "尚未对外") + "</li>";
  }
  function vRail(p) {
    var cur = stageOf(p);
    var items = Q.stages.map(function (s, i) {
      var walked = i < cur;
      var now = i === cur;
      var on = S._rail === i && S._overlay === "log";
      var pct = stagePct(p.id, i);
      var statusText = walked ? t("已完成", "Done") : (now ? t("进行中 " + pct + "%", "In Progress " + pct + "%") : t("未开始", "Not Started"));
      var cls = "vstep" + (walked ? " is-done" : (now ? " is-now" : " is-future")) + (on ? " is-on" : "");
      var mark = walked
        ? '<span class="vmark" aria-hidden="true">' + checkSvg() + "</span>"
        : '<span class="vmark" aria-hidden="true">' + pad2(i) + "</span>";
      var btn = '<button type="button" class="vnode" data-act="rail" data-i="' + i + '" aria-label="' + esc(stageLabel(s) + " " + statusText) + '">'
        + mark + '<span class="vlab">' + esc(stageShort(s)) + "</span></button>";
      var conn = i < Q.stages.length - 1 ? '<i class="vconn' + (i < cur ? " is-walked" : "") + '"></i>' : "";
      return '<li class="' + cls + '">' + btn + conn + "</li>";
    }).join("");
    return '<div class="vrail" aria-label="' + t("阶段推进", "Stage Progress") + '"><ol class="vstepper">' + items + "</ol></div>";
  }
  function frame(p, inner) {
    var reveal = S._reveal === "rise" && !reducedMotion() ? " is-revealing" : "";
    S._reveal = "";
    var ro = isPastView(p) ? " is-readonly" : "";
    return projHead(p) + '<div class="sticky-stack">' + stageTools(p) + stepper(p) + '</div><div class="work"><div class="main' + reveal + ro + '">' + inner + "</div>" + vRail(p) + "</div>";
  }
  function fillBtn(pid, hash, label) {
    return '<p><button type="button" class="btn btn-sm" data-act="go" data-hash="' + hash + '">' + label + "</button></p>";
  }
  function gapList(blocks) {
    var items = [];
    blocks.forEach(function (b) {
      b.gaps.forEach(function (g) {
        items.push('<li><i class="mark" title="' + t("缺输入", "Missing") + '"></i> ' + esc(b.name) + " · " + esc(g) + "</li>");
      });
    });
    if (!items.length) return "<p>" + t("这一步已齐。", "This stage is complete.") + "</p>";
    return '<ul class="gaps">' + items.join("") + "</ul>";
  }

  function sampleTxt(v) { return v === "样例" ? t("样例", "Sample") : v; }
  function fieldSpanClass(span) {
    if (span === "full" || span === 4) return " span-full";
    if (span === 3 || span === "3") return " span-3";
    if (span === 2 || span === "2") return " span-2";
    return "";
  }
  function fieldHtml(f, value) {
    var long = f.key === "desc";
    var spanCls = fieldSpanClass(long ? "full" : 1);
    var mark = f.req && f.kind === "in" && blank(value) ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "";
    var star = f.req ? " *" : "";
    var label = isEn()
      ? '<span class="en">' + esc(f.en) + star + mark + "</span>"
      : '<span class="en">' + esc(f.en) + star + mark + '</span><span class="zh">' + esc(f.zh) + "</span>";
    if (f.kind === "ro") return '<div class="field' + spanCls + '">' + label + '<p class="ro">' + esc(sampleTxt(value || f.sample) || "—") + "</p></div>";
    if (f.kind === "over") {
      var hint = t("默认 ", "Default ") + (sampleTxt(f.sample) || "—");
      return '<label class="field' + spanCls + '">' + label + '<input data-bind="prep.' + f.key + '" data-focus="prep.' + f.key + '" value="' + esc(value || "") + '" placeholder="' + esc(hint) + '" aria-label="' + esc(f.en) + '" /></label>';
    }
    if (long) {
      return '<label class="field' + spanCls + '">' + label + '<textarea rows="3" data-bind="prep.' + f.key + '" data-focus="prep.' + f.key + '" aria-label="' + esc(f.en) + '">' + esc(value || "") + "</textarea></label>";
    }
    return '<label class="field' + spanCls + '">' + label + '<input data-bind="prep.' + f.key + '" data-focus="prep.' + f.key + '" value="' + esc(value || "") + '" aria-label="' + esc(f.en) + '" /></label>';
  }
  function prepForm(p, tab) {
    tab = tab || "project";
    var values = bag(p.id).prep;
    function col(side, title) {
      var html = "<h2>" + title + "</h2>";
      var group = "";
      var buf = [];
      function flush() {
        if (!group) return;
        var heading = group === "财务" ? (isEn() ? '<span class="en">Financial</span>' : '<span class="en">Financial</span><span class="zh">' + esc(group) + "</span>") : esc(groupName(group));
        html += '<section class="group"><h3>' + heading + '</h3><div class="field-grid">' + buf.join("") + "</div></section>";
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
    if (tab === "fx") return fxTable();
    if (tab === "param") {
      return col("right", t("参数", "Parameters")) + '<section class="group"><h3>' + (isEn() ? '<span class="en">Notes</span>' : '<span class="en">Notes</span><span class="zh">注释区</span>') + "</h3></section>";
    }
    return col("left", t("项目", "Project")) + '<p class="hint">(*) Mandatory. (1) Only Program Controlling can modify this value with RMT approval. (2) Only choose if Intra/inter.</p>';
  }
  function fxTable() {
    var head = "<tr><th class=\"sticky\">Ex-rates</th>" + Q.fx.cols.map(function (c) { return '<th class="num">' + esc(c) + "</th>"; }).join("") + "</tr>";
    var body = Q.fx.rows.map(function (row) {
      return '<tr><th class="sticky">' + esc(row[0]) + "</th>" + row[1].map(function (n) { return '<td class="num ro">' + esc(n) + "</td>"; }).join("") + "</tr>";
    }).join("");
    return '<section class="fx-wrap"><h2>Ex-rates</h2><p class="hint">' + esc(Q.fx.caption) + '</p><div class="year-scroll"><table class="fx-table">' + head + body + "</table></div></section>";
  }
  function roleBoard(p, editing) {
    var a = bag(p.id).assign || {};
    var done = 0;
    var segs = "";
    var anyOpen = false;
    var cards = Q.roles.map(function (r) {
      var ids = assignIds(a[r.id]);
      var names = assignNames(a[r.id]);
      var set = names.length > 0;
      var open = editing && S.picking === r.id;
      var name = roleName(r.id);
      if (set) done += 1;
      if (open) anyOpen = true;
      segs += '<i class="' + (set ? "is-set" : "") + '" title="' + esc(name) + '"></i>';
      var status = set ? t("已指派", "Assigned") : t("未指定", "Unassigned");
      var head = '<span class="role-head"><span class="role-ico">' + ico("r-" + r.id) + '</span><span class="role-name">' + esc(name) + '</span><span class="role-state">' + esc(status) + "</span></span>";
      var body = "";
      if (set) {
        body = '<span class="role-picked">' + names.map(function (n) { return '<span class="role-person">' + esc(n) + "</span>"; }).join("") + "</span>";
      } else if (editing) {
        body = '<span class="role-add">' + ico("plus") + "<span>" + t("指派人员", "Assign someone") + "</span></span>";
      }
      var foot = body ? '<span class="role-body">' + body + (editing ? '<span class="role-edit">' + ico(open ? "chev-up" : "fill") + "</span>" : "") + "</span>" : "";
      var main = editing
        ? '<button type="button" class="role-main" data-act="pick" data-role="' + r.id + '" aria-expanded="' + (open ? "true" : "false") + '">' + head + foot + "</button>"
        : '<div class="role-main">' + head + foot + "</div>";
      var pool = "";
      if (open) {
        var opts = Q.people.filter(function (per) { return per.dept === r.dept; }).map(function (per) {
          var on = ids.indexOf(per.id) >= 0;
          return '<button type="button" class="role-pick-opt' + (on ? " is-on" : "") + '" data-act="assign" data-role="' + r.id + '" data-person="' + per.id + '" aria-pressed="' + (on ? "true" : "false") + '"><span class="role-box">' + (on ? ico("check") : "") + "</span>" + esc(per.name) + "</button>";
        }).join("");
        pool = '<div class="role-pool"><div class="role-pool-head"><span>' + t("选择人员，可多选", "Select people") + "</span>"
          + '<button type="button" class="role-clear" data-act="assign" data-role="' + r.id + '" data-person=""' + (ids.length ? "" : " disabled") + ">" + t("全部清空", "Clear all") + "</button></div>"
          + '<div class="role-pick-opts">' + opts + "</div></div>";
      }
      return '<div class="role-card' + (set ? " is-set" : " is-empty") + (open ? " is-editing" : "") + '">' + main + pool + "</div>";
    }).join("");
    var total = Q.roles.length;
    var summary = '<div class="role-sum"><span class="role-sum-label">' + t("已指派", "Assigned") + ' <b class="mono">' + done + " / " + total + "</b></span>"
      + '<span class="role-segs" role="img" aria-label="' + esc(t("已指派 " + done + " / " + total, done + " of " + total + " assigned")) + '">' + segs + "</span></div>";
    return '<div class="role-board' + (editing ? " is-edit" : " is-view") + '">' + summary + '<div class="role-grid' + (anyOpen ? " has-open" : "") + '">' + cards + "</div></div>";
  }

  function yCells(years, map, path, ro, label) {
    return years.map(function (y) {
      var v = map && map[y] != null ? map[y] : "";
      if (ro) return '<td class="num ro" data-y="' + y + '">' + esc(v || "—") + "</td>";
      return '<td><input class="num" data-bind="' + path + "." + y + '" data-focus="' + path + "." + y + '" value="' + esc(v) + '" aria-label="' + esc(label + " " + y) + '" /></td>';
    }).join("");
  }
  function sticky(en, zh, missing) {
    var mark = missing ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "";
    if (isEn()) return '<th class="sticky"><span class="lab-zh">' + esc(en) + mark + "</span></th>";
    return '<th class="sticky"><span class="lab-zh">' + esc(zh) + mark + '</span><span class="lab-en">' + esc(en) + "</span></th>";
  }
  function stickyCalc(en, zh) {
    if (isEn()) return '<th class="sticky"><span class="lab-zh">' + esc(en) + ' <span class="calc-tag">Calc</span></span></th>';
    return '<th class="sticky"><span class="lab-zh">' + esc(zh) + ' <span class="calc-tag">' + t("计算", "Calc") + '</span></span><span class="lab-en">' + esc(en) + "</span></th>";
  }
  function volumeForm(p, tab) {
    tab = tab || "vol";
    var v = bag(p.id).volume;
    var years = yearsOf(p);
    var sample = v.sample || {};
    var c = volumeCalc(Object.assign({}, v, { years: years }), bag(p.id));
    var M = modelOf(p);
    var pr = M.price;
    function wavgText(map) { var n = M.avg(map); return n == null ? "—" : money2(n); }
    function hand(en, zh, map, path, leadPath, leadVal, missing, total) {
      var lead = leadPath ? '<td><input class="num" data-bind="' + leadPath + '" data-focus="' + leadPath + '" value="' + esc(leadVal || "") + '" aria-label="' + esc(en) + ' Default" /></td>' : '<td class="ro">—</td>';
      return "<tr>" + sticky(en, zh, missing) + lead + yCells(years, map, path, false, en) + '<td class="num ro total-end">' + esc(total || "—") + "</td></tr>";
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
    function calcRow(en, zh, map, total, key, withLead) {
      var lead = withLead ? '<td class="ro">—</td>' : "";
      return '<tr class="is-calc" data-calc="' + key + '">' + stickyCalc(en, zh) + lead + cellsOf(map) + '<td class="num ro total-end">' + esc(total) + "</td></tr>";
    }
    var headMerged = '<tr><th class="sticky">' + t("行", "Item") + "</th><th>" + t("默认", "Default") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + '<th class="num total-end">' + t("合计", "Total") + "</th></tr>";
    var headRo = '<tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + '<th class="num total-end">' + t("合计", "Total") + "</th></tr>";
    var missBase = blank(v.basePrice);
    var missCust = years.some(function (y) { return blank(v.customer[y]); });
    function volKpi(zh, en, val, attr, note) {
      var title = isEn() ? en : zh;
      var sub = isEn() ? "" : '<div class="lab-en">' + esc(en) + "</div>";
      var foot = note ? '<div class="lab-en">' + esc(note) + "</div>" : "";
      return '<article class="kpi"><div class="lab-zh">' + esc(title) + "</div>" + sub + '<div class="mono" data-calc="' + attr + '">' + esc(val) + "</div>" + foot + "</article>";
    }
    var volBlock = '<div class="kpi-row">'
      + volKpi("客户计划量纲", "Customer Planning Volume", c.customerTotal, "customer-total", t("合计", "Total"))
      + volKpi("内部计划量纲", "Internal Planning Volume", c.internalTotal, "internal-total", t("合计", "Total"))
      + volKpi("最大产能计划量纲", "Max Capacity Planning Volume", c.maxTotal, "max-total", t("合计，千件", "Total (k pcs)"))
      + "</div>"
      + '<section class="zone"><p class="hint">(1) take Customer Planning Volume</p><div class="year-scroll"><table class="sheet-table">' + headMerged
      + hand("Customer Planning Volume *", "客户计划量纲", v.customer, "volume.customer", "", "", missCust, c.customerTotal)
      + hand("Internal Planning Volume % *", "内部量纲比例", v.internalPct, "volume.internalPct", "volume.internalPctDefault", v.internalPctDefault, blank(v.internalPctDefault), "—")
      + calcRow("Internal Planning Volume", "内部计划量纲", c.internal, c.internalTotal, "internal", true)
      + calcRow("Cumulative Internal Planning Volume", "累计内部计划量纲", c.cumulative, c.internalTotal, "cumulative", true)
      + hand("Max Unit Capacity per week (1)", "每周最大单件产能", v.capWeek, "volume.capWeek", "volume.capWeekDefault", v.capWeekDefault, blank(v.capWeekDefault), "—")
      + hand("Work Weeks per year *", "每年工作周数", v.weeks, "volume.weeks", "volume.weeksDefault", v.weeksDefault, blank(v.weeksDefault), "—")
      + calcRow("Max Capacity Planning Volume", "按最大产能算出的量纲", c.maxCap, c.maxTotal, "max", true)
      + "</table></div></section>";
    var priceBlock = '<div class="kpi-row"><article class="kpi"><div class="mist">EBIT / ROCE</div><div class="mono">' + esc(sample.ebit || "—") + " / " + esc(sample.roce || "—") + '</div></article></div>'
      + '<div class="field-grid"><label class="field">' + (isEn()
        ? '<span class="lab-zh">Base Price (including LTA) *' + (missBase ? ' <i class="mark" title="Missing"></i>' : "") + "</span>"
        : '<span class="lab-zh">含年降的基价 *' + (missBase ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "") + '</span><span class="lab-en">Base Price (including LTA)</span>')
        + '<input class="num" data-bind="volume.basePrice" data-focus="volume.basePrice" value="' + esc(v.basePrice || "") + '" aria-label="Base Price (including LTA)" /></label></div>'
      + '<section class="zone"><div class="year-scroll"><table class="sheet-table">' + headMerged
      + calcRow("Base Price (including LTA)", "各年年降后基价", c.baseAfter, wavgText(pr.base), "base-after", true)
      + hand("LTA % on Base Price", "相对基价的年降比例", v.ltaBase, "volume.ltaBase", "", "", false, "—")
      + calcRow("LTA on base price", "基价上的年降金额", c.ltaBaseAmt, wavgText(pr.ltaBase), "lta-base", true)
      + calcRow("Effect LTA on Gross Quotes SP", "年降对毛报价的影响", fmtMap(pr.effect), wavgText(pr.effect), "effect", true)
      + calcRow("Piece Price Amortization", "件价摊销", fmtMap(pr.piece), wavgText(pr.piece), "piece-amort", true)
      + AMORT_KEYS.map(function (k, i) { return calcRow(AMORT_LABELS[i][0], AMORT_LABELS[i][1], fmtMap(pr.amort[k]), wavgText(pr.amort[k]), "am-" + k, true); }).join("")
      + calcRow("Net Quoted Sales Price", "净报价", c.net, wavgText(pr.net), "net", true)
      + hand("LTA % on Quoted Sales Price", "相对净报价的年降比例", v.ltaNet, "volume.ltaNet", "", "", false, "—")
      + calcRow("LTA on Quoted Sales Price", "净报价上的年降金额", c.ltaNetAmt, wavgText(pr.ltaNet), "lta-net", true)
      + calcRow("Sales Price per Program Performance", "进入盈利计算的销售单价", c.net, wavgText(pr.net), "pp-price", true)
      + "</table></div></section>";
    var revBlock = '<section class="zone zone-calc"><div class="year-scroll"><table class="sheet-table">' + headRo
      + calcRow("Base Price Revenue", "基价收入", fmtMap(pr.baseRev), sumOf(pr.baseRev), "base-rev", false)
      + calcRow("LTA (Giveback)", "年降（返还）", fmtMap(pr.ltaRev), sumOf(pr.ltaRev), "lta-rev", false)
      + calcRow("Effect LTA on Gross Quotes SP Revenue", "年降对毛报价收入的影响", fmtMap(pr.effectRev), sumOf(pr.effectRev), "effect-rev", false)
      + AMORT_KEYS.map(function (k, i) { return calcRow(AMORT_LABELS[i][0], AMORT_LABELS[i][1], fmtMap(pr.amortRev[k]), sumOf(pr.amortRev[k]), "amr-" + k, false); }).join("")
      + calcRow("Total Revenue", "收入合计，千元", c.revenue, sumOf(c.revenue, true), "revenue", false)
      + calcRow("TTO", "TTO", fmtMap(pr.tto), sumOf(pr.tto), "tto", false)
      + "</table></div></section>";
    if (tab === "price") return priceBlock;
    if (tab === "rev") return revBlock;
    return volBlock;
  }

  function pmDetail(p, which, it) {
    var b = bag(p.id);
    function pair(name, val, miss) {
      return '<li>' + (miss ? '<i class="mark" title="' + t("缺输入", "Missing") + '"></i> ' : "") + esc(name) + " · " + esc(val || "—") + "</li>";
    }
    if (which === "pm1") {
      var rows = [];
      if (it.id === "info") {
        Q.prepSchema.forEach(function (f) {
          if (!f.req || f.kind !== "in") return;
          rows.push(pair(f.en, b.prep[f.key], blank(b.prep[f.key])));
        });
      } else if (it.id === "volc") {
        yearsOf(p).forEach(function (y) {
          var val = b.volume.customer && b.volume.customer[y];
          rows.push(pair("Customer Planning Volume " + y, val, blank(val)));
        });
      } else if (it.id === "voli") {
        rows.push(pair("Internal Planning Volume %", b.volume.internalPctDefault, blank(b.volume.internalPctDefault)));
      } else if (it.id === "price") {
        rows.push(pair("Base Price (including LTA)", b.volume.basePrice, blank(b.volume.basePrice)));
      } else {
        rows.push("<li>" + t("图纸", "Drawings") + ' <span class="pending-tag">' + t("待确认", "TBD") + "</span> · " + t("本页没有对应字段", "No matching field on this page") + "</li>");
      }
      return "<ul class=\"gaps\">" + rows.join("") + "</ul>";
    }
    var meta = Q.costModules.filter(function (m) { return m.id === it.id; })[0] || it;
    var f = b[it.id] || {};
    var gaps = moduleGaps(meta, f);
    var money = moduleMoney(p, meta);
    var gapHtml = gaps.length ? gaps.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") : "<li>" + t("这一块已齐。", "This block is complete.") + "</li>";
    return '<p class="mono">' + t("合计 ", "Total ") + esc(money == null ? "—" : money2(money)) + '</p><ul class="gaps">' + gapHtml + '</ul><p><button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/in/s2/" + it.id + '">' + t("去填写", "Edit") + "</button></p>";
  }
  function pmEditor(p, which) {
    var items = which === "pm1" ? Q.pm1Items : Q.costModules;
    var flags = bag(p.id)[which];
    var n = items.filter(function (it) { return flags[it.id]; }).length;
    var pct = items.length ? Math.round(100 * n / items.length) : 0;
    var checks = items.map(function (it) {
      var on = !!flags[it.id];
      var key = "pmx:" + p.id + ":" + which + ":" + it.id;
      var open = !!(S.ui && S.ui[key] === true);
      var detail = open ? '<div class="pm-detail">' + pmDetail(p, which, it) + "</div>" : "";
      return '<div class="pm-item' + (open ? " is-open" : "") + '"><div class="pm-row" data-act="toggle" data-key="' + key + '"><label><input type="checkbox" data-gate="' + which + '" data-item="' + it.id + '"' + (on ? " checked" : "") + " /><span class=\"mini-node" + (on ? " is-on" : "") + "\">" + (on ? checkSvg() : "") + "</span></label><span class=\"pm-name\">" + esc(itemLabel(it)) + (on ? "" : ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>') + '</span><i class="pm-chev" aria-hidden="true"></i></div>' + detail + "</div>";
    }).join("");
    var confirm = "";
    if (which === "pm1" && stageOf(p) === 3 && n === items.length) {
      confirm = '<div class="confirm-row"><button type="button" class="btn btn-primary" data-act="confirm-pm1">' + t("确认并进入二阶段", "Confirm and enter Stage 2") + "</button></div>";
    }
    var title = which === "pm1" ? t("PM 确认 1", "PM Gate 1") : t("PM 确认 2", "PM Gate 2");
    return '<article class="pm-card"><header class="pm-head"><h2>' + title + "</h2>" + ringSvg(pct, { size: 44, stroke: 4 }) + '</header><p class="mono">' + n + " / " + items.length + "</p><div class=\"pm-list\">" + checks + "</div>" + confirm + "</article>";
  }

  function foldOpen(key) {
    key = String(key || "");
    if (key.indexOf("mat:") === 0 || key.indexOf("pmx:") === 0) return !!(S.ui && S.ui[key] === true);
    return !S.ui || S.ui[key] !== false;
  }
  function foldHead(key, inner) {
    var open = foldOpen(key);
    return '<button type="button" class="fold-head' + (open ? " is-open" : "") + '" data-act="toggle" data-key="' + key + '"><i class="caret" aria-hidden="true"></i><span class="fold-title">' + inner + "</span></button>";
  }
  function volCardsHtml(p) {
    var v = bag(p.id).volume || {};
    var c = volumeCalc(Object.assign({}, v, { years: yearsOf(p) }));
    function cell(en, val) {
      return '<div class="vol-cell"><span class="mist">' + esc(en) + '</span><b class="mono">' + esc(val || "—") + "</b></div>";
    }
    return '<div class="vol-grid">'
      + cell("Customer Planning Volume", c.customerTotal)
      + cell("Internal Planning Volume", c.internalTotal)
      + cell("Max Capacity Planning Volume", c.maxTotal)
      + cell("Base Price (including LTA)", v.basePrice)
      + "</div>";
  }
  function volStickyHtml(p) {
    return '<div class="vol-sticky">' + volCardsHtml(p) + "</div>";
  }
  function volYearsHtml(p) {
    if (S.ui["volyears:" + p.id] === false) return "";
    var v = bag(p.id).volume || {};
    var years = yearsOf(p);
    var c = volumeCalc(Object.assign({}, v, { years: years }));
    function roRow(en, map, calc) {
      return "<tr" + (calc ? ' class="is-calc"' : "") + "><th class=\"sticky\">" + esc(en) + (calc ? ' <span class="calc-tag">' + t("计算", "Calc") + "</span>" : "") + "</th>" + years.map(function (y) {
        var val = map && map[y] != null && String(map[y]) !== "" ? map[y] : "—";
        return '<td class="num ro">' + esc(val) + "</td>";
      }).join("") + "</tr>";
    }
    var head = '<tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    return '<div class="year-scroll vol-years"><table class="sheet-table">' + head
      + roRow("Customer Planning Volume", v.customer, false)
      + roRow("Internal Planning Volume", c.internal, true)
      + roRow("Max Capacity Planning Volume", c.maxCap, true)
      + "</table></div>";
  }
  function volFoldHtml(p) {
    return '<div class="vol-pin">' + foldHead("volyears:" + p.id, t("年份明细", "Year details")) + volYearsHtml(p) + "</div>";
  }
  function volStrip() { return ""; }
  function priceCard(p) {
    var v = bag(p.id).volume;
    return '<article class="mod-card"><h3>' + t("定价与年降", "Volume & Price") + '</h3><p class="en">Base Price (including LTA)</p><p class="mono">' + esc(v.basePrice || "—") + '</p><button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + '/in/s1">' + t("回到一阶段", "Back to Stage 1") + "</button></article>";
  }
  function modCard(p, meta) {
    var money = moduleMoney(p, meta);
    var st = moduleStats(meta, bag(p.id)[meta.id]);
    var pct = st.total ? Math.round(100 * st.filled / st.total) : 0;
    var status = pct >= 100 ? t("已齐", "Complete") : ((st.filled ? t("进行中 ", "In Progress ") : t("未开始 ", "Not Started ")) + pct + "%");
    var who = assignLabel(bag(p.id).assign[meta.role], t("未指定", "Unassigned"));
    var goFill = stageOf(p) === 4 ? '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/in/s2/" + meta.id + '">' + t("去填写", "Edit") + "</button>" : "";
    return '<article class="mod-card"><div class="mod-top">' + ringSvg(pct, { size: 36, stroke: 3 }) + '<div><h3>' + esc(modName(meta)) + (pct < 100 ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "") + '</h3>' + (isEn() ? "" : '<p class="en">' + esc(meta.en) + "</p>") + '</div></div><p class="mono">' + t("合计 ", "Total ") + esc(money == null ? "—" : money2(money)) + '</p><p>' + esc(status) + '</p><p class="mist">' + esc(roleName(meta.role)) + " · " + esc(who) + "</p>" + goFill + "</article>";
  }
  function moduleBoard(p) {
    return volStrip(p) + '<div class="mod-grid">' + modulesForRole().map(function (m) { return modCard(p, m); }).join("") + priceCard(p) + "</div>";
  }

  function addBtn(kind, group) {
    var g = group ? ' data-group="' + group + '"' : "";
    return '<button type="button" class="btn btn-sm" data-act="add" data-add="' + kind + '"' + g + ">" + t("添加行", "Add row") + "</button>";
  }
  function delBtn(path) {
    return '<button type="button" class="btn btn-sm" data-act="del" data-path="' + path + '">' + t("删除", "Delete") + "</button>";
  }
  function inCell(path, value, label) {
    return '<td><input class="num" data-bind="' + path + '" data-focus="' + path + '" value="' + esc(value || "") + '" aria-label="' + esc(label) + '" /></td>';
  }

  function materialRollup(rows) {
    rows = rows || [];
    var classes = Q.weightClasses || [];
    var weight = {};
    var cost = {};
    var inv = {};
    classes.forEach(function (c) {
      weight[c] = 0;
      cost[c] = { should: 0, bom: 0, freight: 0, duty: 0, landed: 0 };
      inv[c] = { tool: 0, gage: 0, pack: 0, test: 0, other: 0 };
    });
    var totalW = 0;
    var classW = 0;
    var costAll = { should: 0, bom: 0, freight: 0, duty: 0, landed: 0 };
    var costClass = { should: 0, bom: 0, freight: 0, duty: 0, landed: 0 };
    var invAll = { tool: 0, gage: 0, pack: 0, test: 0, other: 0, toolAmt: 0, gageAmt: 0, packAmt: 0, testAmt: 0, otherAmt: 0 };
    var invClass = { tool: 0, gage: 0, pack: 0, test: 0, other: 0 };
    rows.forEach(function (r) {
      var w = num(r.qty) * num(r.weight);
      totalW += w;
      var unit = blank(r.should) ? num(r.quote) : num(r.should);
      var should = num(r.qty) * unit;
      var pc = Q.partCost(r);
      var lc = { should: should, bom: pc.ext, freight: pc.freight, duty: pc.duty, landed: pc.landed };
      ["should", "bom", "freight", "duty", "landed"].forEach(function (k) { costAll[k] += lc[k]; });
      var bits = { tool: num(r.toolCash), gage: num(r.gageCash), pack: num(r.packCash), test: num(r.testCash), other: num(r.otherCash) };
      invAll.tool += bits.tool; invAll.gage += bits.gage; invAll.pack += bits.pack; invAll.test += bits.test; invAll.other += bits.other;
      invAll.toolAmt += num(r.toolAmt); invAll.gageAmt += num(r.gageAmt); invAll.packAmt += num(r.packAmt); invAll.testAmt += num(r.testAmt); invAll.otherAmt += num(r.otherAmt);
      if (classes.indexOf(r.commodity) >= 0) {
        classW += w;
        weight[r.commodity] += w;
        ["should", "bom", "freight", "duty", "landed"].forEach(function (k) { cost[r.commodity][k] += lc[k]; costClass[k] += lc[k]; });
        ["tool", "gage", "pack", "test", "other"].forEach(function (k) { inv[r.commodity][k] += bits[k]; invClass[k] += bits[k]; });
      }
    });
    return {
      weight: weight, totalW: totalW, otherW: totalW - classW, cost: cost, costAll: costAll,
      costOther: { should: costAll.should - costClass.should, bom: costAll.bom - costClass.bom, freight: costAll.freight - costClass.freight, duty: costAll.duty - costClass.duty, landed: costAll.landed - costClass.landed },
      inv: inv, invAll: invAll,
      invOther: { tool: invAll.tool - invClass.tool, gage: invAll.gage - invClass.gage, pack: invAll.pack - invClass.pack, test: invAll.test - invClass.test, other: invAll.other - invClass.other }
    };
  }
  function matZero(n) {
    return !(Number(n) > 0);
  }
  function matNumCell(n, zero) {
    return '<td class="num ro' + (zero ? " is-zero" : "") + '">' + money2(n) + "</td>";
  }
  function materialSummary(rows) {
    var roll = materialRollup(rows);
    var classes = (Q.weightClasses || []).concat(["Other (not in any groups above)"]);
    function gkg(n) { return money2(n) + " g / " + (Math.round(n) / 1000).toFixed(3) + " kg"; }
    var weightRows = classes.map(function (c) {
      var n = c.indexOf("Other") === 0 ? roll.otherW : roll.weight[c];
      return "<tr><th class=\"sticky\">" + esc(c) + '</th><td class="num ro' + (matZero(n) ? " is-zero" : "") + '">' + esc(gkg(n || 0)) + "</td></tr>";
    }).join("");
    var costHead = "<tr><th class=\"sticky\">" + t("分类", "Category") + "</th><th>Should Costs</th><th>BOM</th><th>Inbound Freight</th><th>Import duty</th><th>Landed Cost</th></tr>";
    function costCells(src) {
      return matNumCell(src.should, matZero(src.should)) + matNumCell(src.bom, matZero(src.bom)) + matNumCell(src.freight, matZero(src.freight)) + matNumCell(src.duty, matZero(src.duty)) + matNumCell(src.landed, matZero(src.landed));
    }
    var costRows = '<tr><th class="sticky">' + t("合计", "Total") + "</th>" + costCells(roll.costAll) + "</tr>" + (Q.weightClasses || []).map(function (c) {
      return "<tr><th class=\"sticky\">" + esc(c) + "</th>" + costCells(roll.cost[c]) + "</tr>";
    }).join("") + '<tr><th class="sticky">Other (not in any groups above)</th>' + costCells(roll.costOther) + "</tr>";
    var invHead = "<tr><th class=\"sticky\">" + t("分类", "Category") + "</th><th>Tooling Investment</th><th>Supplier Gage Cost</th><th>Packaging Cost</th><th>Test cost</th><th>Other cost</th></tr>";
    function invCells(src) {
      return matNumCell(src.tool, matZero(src.tool)) + matNumCell(src.gage, matZero(src.gage)) + matNumCell(src.pack, matZero(src.pack)) + matNumCell(src.test, matZero(src.test)) + matNumCell(src.other, matZero(src.other));
    }
    var invRows = '<tr><th class="sticky">' + t("合计", "Total") + "</th>" + invCells(roll.invAll) + "</tr>" + (Q.weightClasses || []).map(function (c) {
      return "<tr><th class=\"sticky\">" + esc(c) + "</th>" + invCells(roll.inv[c]) + "</tr>";
    }).join("") + '<tr><th class="sticky">Other (not in any groups above)</th>' + invCells(roll.invOther) + "</tr>";
    var sumHead = '<tr><th class="sticky">Summary</th><th>Cash Investment</th><th>Amortization</th><th>Cash out <span class="pending-tag">' + t("待确认", "TBD") + '</span></th></tr>';
    function sumRow(name, cash, amt) {
      return "<tr><th class=\"sticky\">" + esc(name) + "</th>" + matNumCell(cash, matZero(cash)) + matNumCell(amt, matZero(amt)) + matNumCell(cash, matZero(cash)) + "</tr>";
    }
    var sumRows = sumRow("Tooling", roll.invAll.tool, roll.invAll.toolAmt) + sumRow("Supplier Gage", roll.invAll.gage, roll.invAll.gageAmt) + sumRow("Packaging", roll.invAll.pack, roll.invAll.packAmt) + sumRow("Test", roll.invAll.test, roll.invAll.testAmt) + sumRow("Other Costs", roll.invAll.other, roll.invAll.otherAmt);
    return matInlineTabs("mat-sum", [
      { id: "weight", label: "Total Roof Weight", html: '<section class="zone zone-calc"><p class="mono' + (matZero(roll.totalW) ? " is-zero" : "") + '">' + esc(gkg(roll.totalW)) + '</p><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("分类", "Category") + "</th><th>Weight</th></tr>" + weightRows + "</table></div></section>" },
      { id: "cost", label: t("分类成本", "Cost by Category"), html: '<section class="zone zone-calc"><div class="year-scroll"><table class="sheet-table">' + costHead + costRows + "</table></div></section>" },
      { id: "inv", label: t("分类投资", "Investment by Category"), html: '<section class="zone zone-calc"><div class="year-scroll"><table class="sheet-table">' + invHead + invRows + "</table></div></section>" },
      { id: "summary", label: "Summary", html: '<section class="zone zone-calc"><div class="year-scroll"><table class="sheet-table">' + sumHead + sumRows + "</table></div></section>" }
    ]);
  }
  function matInlineTabs(storeKey, tabs) {
    var map = (S.ui && S.ui.sectionTab) || {};
    var cur = map[storeKey] || "";
    if (!tabs.some(function (tab) { return tab.id === cur; })) cur = tabs[0].id;
    var btns = tabs.map(function (tab) {
      var on = tab.id === cur;
      return '<button type="button" class="stage-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-act="section-tab" data-key="' + esc(storeKey) + '" data-tab="' + esc(tab.id) + '">' + esc(tab.label) + "</button>";
    }).join("");
    var panel = "";
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].id === cur) { panel = tabs[i].html || ""; break; }
    }
    return '<div class="mat-sum"><div class="mat-sum-head"><h3>' + t("分类汇总", "Category summary") + '</h3><p class="mist">' + t("只读，由零件行算出", "Read only, calculated from the part rows") + "</p></div>"
      + '<div class="stage-tabs mat-sum-tabs" role="tablist">' + btns + "</div>"
      + '<div class="mat-sum-panel">' + panel + "</div></div>";
  }
  function lineLanded(r) {
    var unit = blank(r.should) ? num(r.quote) : num(r.should);
    var should = num(r.qty) * unit;
    var pc = Q.partCost(r);
    return { should: should, ext: pc.ext, freight: pc.freight, duty: pc.duty, landed: pc.landed };
  }
  function matViewId() {
    var map = (S.ui && S.ui.sectionTab) || {};
    var cur = map["mat-view"] || "parts";
    if (cur !== "parts" && cur !== "cash" && cur !== "amort" && cur !== "freight") cur = "parts";
    return cur;
  }
  function matCashOf(r) {
    return num(r.toolCash) + num(r.gageCash) + num(r.packCash) + num(r.testCash) + num(r.otherCash);
  }
  function matIn(path, value, label, req) {
    var miss = req && blank(value) ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "";
    return '<td class="mat-in"><input' + (req ? "" : "") + ' data-bind="' + path + '" data-focus="' + path + '" value="' + esc(value || "") + '" aria-label="' + esc(label) + '" />' + miss + "</td>";
  }
  function matPartHead(r, i, p, editable) {
    var key = "mat:" + p.id + ":" + i;
    var open = foldOpen(key);
    var btn = '<button type="button" class="mat-exp' + (open ? " is-open" : "") + '" data-act="toggle" data-key="' + esc(key) + '" aria-expanded="' + (open ? "true" : "false") + '" aria-label="' + esc(t("展开零件", "Expand part")) + '"><i class="caret" aria-hidden="true"></i></button>';
    var body;
    if (!editable) {
      body = btn + '<span class="mat-id-text"><b>' + esc(r.pn || t("新零件", "New part")) + "</b><span>" + esc(r.desc || t("未命名", "Unnamed")) + "</span></span>";
    } else {
      var miss = blank(r.pn) ? '<i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "";
      body = btn
        + '<span class="mat-id-edit"><span class="mat-pn"><input data-bind="material.rows.' + i + '.pn" data-focus="material.rows.' + i + '.pn" value="' + esc(r.pn || "") + '" aria-label="Part Number" />' + miss + "</span>"
        + '<input class="mat-desc" data-bind="material.rows.' + i + '.desc" data-focus="material.rows.' + i + '.desc" value="' + esc(r.desc || "") + '" aria-label="Description" /></span>';
    }
    return '<th class="sticky mat-id"><span class="mat-id-box">' + body + "</span></th>";
  }
  function matDetail(p, r, i) {
    var base = "material.rows." + i;
    var lc = lineLanded(r);
    function investRow(name, enCash, enAmt, cash, type, amt, cashKey, typeKey, amtKey) {
      var cashEdit = cashKey === "toolCash"
        ? '<td class="num ro">' + esc(cash || "—") + "</td>"
        : '<td><input data-bind="' + base + "." + cashKey + '" data-focus="' + base + "." + cashKey + '" value="' + esc(cash || "") + '" aria-label="' + esc(enCash) + '" /></td>';
      return '<tr><th class="sticky">' + esc(name) + '</th><td class="num ro">' + esc(cash || "0") + ' <span class="calc-tag">' + t("合计待确认", "Total TBD") + "</span></td>"
        + cashEdit
        + '<td><input data-bind="' + base + "." + typeKey + '" data-focus="' + base + "." + typeKey + '" value="' + esc(type || "") + '" aria-label="' + esc(name + " Amortization type") + '" /></td>'
        + '<td><input data-bind="' + base + "." + amtKey + '" data-focus="' + base + "." + amtKey + '" value="' + esc(amt || "") + '" aria-label="' + esc(enAmt) + '" /></td></tr>';
    }
    return '<div class="mat-open">'
      + '<section class="mat-group"><h4>' + t("身份与属性", "Identity") + '</h4><div class="field-grid">'
      + textField(base + ".type", r.type, "Type", "类型（Purchased / Manufactured）")
      + textField(base + ".level", r.level, "Level", "层级")
      + textField(base + ".revision", r.revision, "Revision", "版本")
      + textField(base + ".findNo", r.findNo, "Find Number", "查找号")
      + textField(base + ".commodity", r.commodity, "Commodity", "商品类别")
      + "</div></section>"
      + '<section class="mat-group"><h4>' + t("尺寸与重量", "Dimensions and weight") + '</h4><div class="field-grid">'
      + textField(base + ".dimProduct", r.dimProduct, "Dimensions Product", "成品尺寸")
      + textField(base + ".dimRaw", r.dimRaw, "Dimensions RawMaterial", "原材料尺寸")
      + textField(base + ".finish", r.finish, "Finish", "表面处理")
      + textField(base + ".colour", r.colour, "Colour", "颜色")
      + textField(base + ".weightRaw", r.weightRaw, "Weight Rawmaterial", "原材料重量")
      + textField(base + ".weightAssy", r.weightAssy, "Weight Assy", "总成重量")
      + "</div></section>"
      + '<section class="mat-group"><h4>' + t("供应商", "Supplier") + '</h4><div class="field-grid">'
      + textField(base + ".country", r.country, "Country of Manufacturing", "制造国")
      + textField(base + ".shipFrom", r.shipFrom, "Ship From Location", "发运地")
      + textField(base + ".currency", r.currency, "Currency of Purchase", "采购币种")
      + "</div></section>"
      + '<section class="mat-group"><h4>' + t("到岸成本", "Landed cost") + '</h4><div class="field-grid">'
      + textField(base + ".should", r.should, "Should Costs (to be multiplied by Qty)", "应该成本（要乘数量）", { span: 2 })
      + textField(base + ".freight", r.freight, "Inbound freight cost (VALUE) @SOP Year", "SOP 年进项运费", { span: 2 })
      + textField(base + ".dutyPct", r.dutyPct, "Import duty cost (%) @SOP Year", "SOP 年进口关税率")
      + '<p class="hint span-full">Extended Material Cost ' + money2(lc.ext) + " → Inbound freight " + money2(lc.freight) + " → Import duty " + money2(lc.duty) + " → Total Landed cost (L/C) " + money2(lc.landed) + "</p>"
      + "</div></section>"
      + '<section class="mat-group"><h4>' + t("供应商投资", "Supplier investment") + '</h4><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("投资", "Investment") + "</th><th>" + t("合计", "Total") + "</th><th>" + t("现金投入", "Cash investment") + "</th><th>Amortization type</th><th>" + t("摊销金额", "Amortization amount") + "</th></tr>"
      + investRow("Tooling", "Tooling cash investment amount", "Tooling Amortization Amount", r.toolCash, r.toolType, r.toolAmt, "toolCash", "toolType", "toolAmt")
      + investRow("Supplier Gage", "Supplier Gage cash investment amount", "Supplier Gage Amortization Amount", r.gageCash, r.gageType, r.gageAmt, "gageCash", "gageType", "gageAmt")
      + investRow("Packaging", "Packaging cash investment amount", "Packaging Amortization Amount", r.packCash, r.packType, r.packAmt, "packCash", "packType", "packAmt")
      + investRow("Test", "Test cash investment amount", "Test Amortization Amount", r.testCash, r.testType, r.testAmt, "testCash", "testType", "testAmt")
      + investRow("Other", "Other cash investment amount", "Other Amortization Amount", r.otherCash, r.otherType, r.otherAmt, "otherCash", "otherType", "otherAmt")
      + "</table></div>"
      + (isPastView(p) ? "" : '<p class="hint">' + t("工装现金投入在零件表里填写。", "Tooling cash is entered on the part row.") + "</p>")
      + "</section>"
      + '<section class="mat-group"><h4>' + t("工装信息", "Tooling data") + '</h4><div class="field-grid">'
      + textField(base + ".toolDesc", r.toolDesc, "Tool description", "工装描述", { area: true, span: "full" })
      + textField(base + ".toolYearCap", r.toolYearCap, "Tool capacity Yearly", "年产能")
      + textField(base + ".toolLifeCap", r.toolLifeCap, "Tool capacity Lifetime", "寿命产能")
      + textField(base + ".toolMaker", r.toolMaker, "Toolmaker location", "模具厂地点")
      + textField(base + ".toolDest", r.toolDest, "Tool final destination", "工装最终去向")
      + textField(base + ".toolRemark", r.toolRemark, "Purchasing Remarks", "采购备注", { area: true, span: "full" })
      + textField(base + ".giveback", r.giveback, "Supplier Giveback %", "供应商返还比例")
      + "</div></section>"
      + (isPastView(p) ? "" : '<div class="mat-del">' + delBtn(base) + "</div>")
      + "</div>";
  }
  function materialForm(p) {
    var f = bag(p.id).material || { rows: [] };
    var years = yearsOf(p);
    var past = isPastView(p);
    var list = f.rows && f.rows.length ? f.rows : (past ? [] : [Q.blanks.part()]);
    var total = 0;
    var any = false;
    var landed = 0;
    var cash = 0;
    var weight = 0;
    list.forEach(function (r) {
      var u = materialUnit(r);
      if (u != null) { total += u; any = true; }
      landed += lineLanded(r).landed;
      cash += matCashOf(r);
      weight += num(r.qty) * num(r.weight);
    });
    var view = matViewId();
    var yearField = view === "cash" ? "yearCash" : view === "amort" ? "yearAmort" : view === "freight" ? "yearFreight" : "";
    var yearLabel = view === "cash" ? "Cash Investment" : view === "amort" ? "Amortization" : "Inbound Freight";
    var views = [
      ["parts", t("零件与价格", "Parts & price")],
      ["cash", t("分年现金投入", "Cash by year")],
      ["amort", t("分年摊销", "Amortization by year")],
      ["freight", t("分年运费关税", "Freight & duty by year")]
    ];
    var switcher = '<div class="seg-toggle mat-view" role="tablist" aria-label="' + esc(t("零件表视图", "Part table view")) + '">'
      + views.map(function (item) {
        return '<button type="button" class="seg-btn' + (view === item[0] ? " is-on" : "") + '" role="tab" aria-selected="' + (view === item[0] ? "true" : "false") + '" data-act="section-tab" data-key="mat-view" data-tab="' + item[0] + '">' + esc(item[1]) + "</button>";
      }).join("") + "</div>";
    var cols = view === "parts" ? 10 : 3 + years.length;
    var head = view === "parts"
      ? '<tr><th class="sticky">' + t("零件", "Part") + '</th><th class="num">Bom Quantity</th><th class="num">Weight part</th><th>Supplier Name</th><th class="num">Final Quoted Price</th><th>Type of packaging</th><th class="num">Tooling cash investment amount</th><th class="num">' + t("单件合计", "Unit Total") + '</th><th class="num">Landed Cost</th><th></th></tr>'
      : '<tr><th class="sticky">' + t("零件", "Part") + '</th><th class="num">' + t("单件合计", "Unit Total") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "<th></th></tr>";
    var body = "";
    if (!list.length) {
      body = '<tr><td class="mat-empty" colspan="' + cols + '">' + t("还没有零件。", "No parts yet.") + "</td></tr>";
    }
    list.forEach(function (r, i) {
      var base = "material.rows." + i;
      var unit = materialUnit(r);
      var unitText = unit == null ? "—" : money2(unit);
      var lc = lineLanded(r);
      var open = foldOpen("mat:" + p.id + ":" + i);
      var cells;
      if (view === "parts") {
        cells = past
          ? '<td class="num ro">' + esc(r.qty || "—") + '</td><td class="num ro">' + esc(r.weight || "—") + '</td><td class="ro">' + esc(r.supplier || "—") + '</td><td class="num ro">' + esc(r.quote || "—") + '</td><td class="ro">' + esc(r.pack || "—") + '</td><td class="num ro">' + esc(r.toolCash || "—") + "</td>"
          : matIn(base + ".qty", r.qty, "Bom Quantity", true) + matIn(base + ".weight", r.weight, "Weight part", false) + matIn(base + ".supplier", r.supplier, "Supplier Name", false) + matIn(base + ".quote", r.quote, "Final Quoted Price", false) + matIn(base + ".pack", r.pack, "Type of packaging", true) + matIn(base + ".toolCash", r.toolCash, "Tooling cash investment amount", true);
        cells += '<td class="num ro is-calc">' + esc(unitText) + '</td><td class="num ro is-calc">' + money2(lc.landed) + "</td>";
      } else {
        var map = r[yearField] || {};
        cells = '<td class="num ro is-calc">' + esc(unitText) + "</td>" + (past ? yCells(years, map, "", true, yearLabel) : yCells(years, map, base + "." + yearField, false, yearLabel));
      }
      var expand = '<td class="mat-more"><button type="button" class="btn btn-sm mat-exp-text" data-act="toggle" data-key="mat:' + p.id + ":" + i + '">' + (open ? t("收起", "Close") : t("明细", "Details")) + "</button></td>";
      body += '<tr class="mat-row' + (open ? " is-open" : "") + '">' + matPartHead(r, i, p, !past && view === "parts") + cells + expand + "</tr>";
      if (open) body += '<tr class="mat-detail"><td colspan="' + cols + '">' + matDetail(p, r, i) + "</td></tr>";
    });
    if (list.length) {
      if (view === "parts") {
        body += '<tr class="is-result"><th class="sticky">' + t("合计", "Total") + '</th><td class="num" colspan="6"></td><td class="num">' + esc(any ? money2(total) : "—") + '</td><td class="num">' + money2(landed) + "</td><td></td></tr>";
      } else {
        var totals = {};
        years.forEach(function (y) {
          var s = 0;
          var hit = false;
          list.forEach(function (r) {
            var map = r[yearField] || {};
            if (!blank(map[y])) { s += num(map[y]); hit = true; }
          });
          totals[y] = hit ? money2(s) : "";
        });
        body += '<tr class="is-result"><th class="sticky">' + t("合计", "Total") + '</th><td class="num">' + esc(any ? money2(total) : "—") + "</td>" + yCells(years, totals, "", true, yearLabel + " Total") + "<td></td></tr>";
      }
    }
    function kpi(zh, en, val, attr) {
      return '<div class="mat-kpi"><span class="mist">' + esc(t(zh, en)) + '</span><b class="mono"' + (attr ? ' data-calc="' + attr + '"' : "") + ">" + esc(val) + "</b></div>";
    }
    var kpis = '<div class="mat-kpis">'
      + kpi("单件合计", "Unit Total", any ? money2(total) : "—", "mat-total")
      + kpi("到岸成本", "Landed Cost", list.length ? money2(landed) : "—")
      + kpi("整车重量", "Total Roof Weight", money2(weight) + " g")
      + kpi("现金投入", "Cash Investment", list.length ? money2(cash) : "—")
      + "</div>";
    return volStrip(p) + kpis
      + '<div class="mat-parts"><div class="mat-parts-bar"><div><h3>' + t("零件", "Parts") + '</h3><p class="mist">' + t("一行一个零件。价格和分年数据用右侧切换。", "One row per part. Switch the columns for price or yearly values.") + "</p></div>" + switcher + "</div>"
      + '<div class="year-scroll mat-sheet"><div class="mat-scroll"><table class="sheet-table mat-table' + (view === "parts" ? "" : " is-years") + '">' + head + body + "</table></div>"
      + '<div class="mat-hbar" hidden><i class="mat-hbar-thumb"></i></div></div>'
      + (past ? "" : '<div class="mat-add">' + addBtn("material") + "</div>")
      + "</div>"
      + materialSummary(f.rows || []);
  }
  function textField(path, value, en, zh, opts) {
    opts = opts || {};
    var miss = blank(value) && (en === "Part Number" || en === "Bom Quantity" || en === "Type of packaging" || en === "Tooling cash investment amount" || en === "Item Name" || en === "Quantity");
    var cls = "field" + fieldSpanClass(opts.span);
    var label = '<span class="en">' + esc(en) + (miss ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "") + "</span>" + (isEn() ? "" : '<span class="zh">' + esc(zh) + "</span>");
    if (opts.area) {
      return '<label class="' + cls + '">' + label + '<textarea rows="3" data-bind="' + path + '" data-focus="' + path + '" aria-label="' + esc(en) + '">' + esc(value || "") + "</textarea></label>";
    }
    return '<label class="' + cls + '">' + label + '<input data-bind="' + path + '" data-focus="' + path + '" value="' + esc(value || "") + '" aria-label="' + esc(en) + '" /></label>';
  }
  function laborForm(p) {
    var f = bag(p.id).labor;
    var years = yearsOf(p);
    var M = modelOf(p);
    var L2 = M.labor;
    var vol = volumeCalc(Object.assign({}, bag(p.id).volume || {}, { years: years }));
    var head = '<tr><th class="sticky">Labor Operation</th><th>Operators</th><th>Cycle Time in seconds</th><th>Minutes per piece (decimal)</th><th>Avg. (weighted)</th><th></th></tr>';
    var bol = 0;
    var bolAny = false;
    var ops = f.ops.length ? f.ops : (isPastView(p) ? [] : [Q.blanks.op()]);
    var body = ops.map(function (o, i) {
      var base = "labor.ops." + i;
      var mins = laborMinutes(o);
      if (mins != null) { bol += mins; bolAny = true; }
      var minText = mins == null ? "—" : money2(mins);
      return "<tr>" + inCell(base + ".name", o.name, "Labor Operation") + inCell(base + ".operators", o.operators, "Operators") + inCell(base + ".seconds", o.seconds, "Cycle Time") + '<td class="num ro is-calc" data-calc="minutes">' + esc(minText) + '</td><td class="num ro is-calc">' + esc(L2.ops[i] && L2.ops[i].ok ? money2(M.avg(L2.ops[i].map)) : "—") + '</td><td>' + delBtn(base) + "</td></tr>";
    }).join("");
    var onsite = fmtMap(L2.onsite);
    var oeeMiss = blank(f.oee) ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "";
    var prep = bag(p.id).prep || {};
    var demand = "—";
    years.forEach(function (y) {
      var n = num(vol.internal && vol.internal[y]);
      if (demand === "—" || n > num(demand)) demand = intStr(n);
    });
    return volStrip(p) + '<div class="kpi-row"><article class="kpi"><div class="mist">KPI Labor Cost</div><div class="mono">&gt; -5%</div><div class="zh">Target (of Revenue) · Actual ' + (L2.card != null && M.price.card ? money2(-L2.card / M.price.card * 100) + "%" : "—") + '</div></article>'
      + '<article class="kpi"><div class="mist">BOL minutes</div><div class="mono" data-calc="bol">' + esc(bolAny ? money2(bol) : "—") + '</div></article></div>'
      + '<p class="ro">Manufacturing Location · ' + esc(prep.plant || "—") + " · Production Line · " + esc(f.prodLine || "—") + "</p>"
      + '<div class="year-scroll"><table class="sheet-table">' + head + body + "</table></div>" + addBtn("labor")
      + '<section class="zone">'
      + '<p class="ro">Max Customer demand volume · ' + esc(demand) + "</p>"
      + '<div class="field-grid">'
      + textField("labor.shifts", f.shifts, "Shifts per day", "每天班次")
      + textField("labor.upliftPct", f.upliftPct, "Plant Uplift %", "工厂上浮比例")
      + '<label class="field"><span class="en">OEE % *' + oeeMiss + "</span>" + (isEn() ? "" : '<span class="zh">设备综合效率</span>') + '<input class="num" data-bind="labor.oee" data-focus="labor.oee" value="' + esc(f.oee || "") + '" aria-label="OEE %" /></label>'
      + "</div>"
      + '<div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("Sum netto BOL Cost", "净 BOL 成本合计") + yCells(years, fmtMap(L2.netto), "", true, "netto") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("BOL Cost including Uplift", "含上浮的 BOL 成本") + yCells(years, fmtMap(L2.bol), "", true, "bol") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("Total Assembly Cost", "装配成本合计") + yCells(years, fmtMap(L2.total), "", true, "assembly") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("Takt time per year (in seconds)", "年节拍（秒）") + yCells(years, fmtMap(L2.takt), "", true, "takt") + "</tr>"
      + "<tr>" + sticky("Efficiency impact %", "效率影响 %", false) + yCells(years, f.eff, "labor.eff", false, "Efficiency") + "</tr>"
      + "<tr>" + sticky("Outsourced assembly cost per piece", "外协装配单件成本", false) + yCells(years, f.outsource, "labor.outsource", false, "Outsourced") + "</tr>"
      + "<tr>" + sticky("Factor", "现场服务系数", false) + yCells(years, f.factor, "labor.factor", false, "Factor") + "</tr>"
      + "<tr>" + sticky("Annual Cost/FTE", "每全职人员年成本", false) + yCells(years, f.fte, "labor.fte", false, "FTE") + "</tr>"
      + '<tr class="is-calc" data-calc="onsite">' + stickyCalc("On-site Service at Customer per unit", "客户现场服务单件成本") + yCells(years, onsite, "", true, "On-site") + "</tr></table></div>"
      + '<div class="field-grid">'
      + textField("labor.which", f.which, "1) which assembly company?", "哪家装配公司", { span: 2 })
      + textField("labor.where", f.where, "2) where is the assembly location?", "装配地点在哪", { span: 2 })
      + textField("labor.comment", f.comment, "Regional VP of operations comments", "运营区域副总裁评语", { area: true, span: "full" })
      + "</div>"
      + "</section>";
  }
  function capexForm(p) {
    var f = bag(p.id).capex;
    var years = yearsOf(p);
    var C = modelOf(p).capex;
    function capexYearSum(gid) {
      return addMaps(years, (C.groups[gid] || []).map(function (x) { return fmtMap(x.map); }));
    }
    var groups = Q.capexGroups.map(function (g) {
      var rows = (f.groups && f.groups[g.id]) || [];
      var displayRows = rows.length ? rows : (isPastView(p) ? [] : [Q.blanks.equip()]);
      var open = foldOpen("cap:" + p.id + ":" + g.id);
      var table = "";
      if (open) {
        var head = "<tr><th>Process flow (station with no)</th><th>Assets category</th><th>Description</th><th>Quantity</th><th>Piece Cost</th><th>Total Capital Equipment Costs</th><th>Re-use investment</th><th>Saving from re-use (OPV)</th><th>Correction of saving</th><th>Brand</th><th>Type</th><th>potential supplier</th><th>Lead time</th><th>Remark</th><th>Lifetime</th><th>Breakdown Capital Equipment Costs in years</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "<th>Check New investment</th><th></th></tr>";
        var body = displayRows.map(function (r, i) {
          var base = "capex.groups." + g.id + "." + i;
          var cx = (C.groups[g.id] || [])[i];
          var cxTotal = cx && cx.total != null ? money2(cx.total) : "—";
          var check = cx && cx.total != null && !cx.reuse ? Math.round((cx.total - Object.keys(cx.map).reduce(function (s, y) { return s + cx.map[y]; }, 0)) * 100) / 100 : 0;
          var ys = years.map(function (y) { return inCell(base + ".years." + y, (r.years && r.years[y]) || "", "Breakdown " + y); }).join("");
          return "<tr>" + inCell(base + ".flow", r.flow, "Process flow (station with no)") + inCell(base + ".category", r.category, "Assets category") + inCell(base + ".desc", r.desc, "Description") + inCell(base + ".qty", r.qty, "Quantity") + inCell(base + ".piece", r.piece, "Piece Cost") + '<td class="num ro is-calc">' + esc(cxTotal) + "</td>" + inCell(base + ".reuse", r.reuse, "Re-use") + inCell(base + ".saving", r.saving, "Saving from re-use (OPV)") + inCell(base + ".correction", r.correction, "Correction of saving") + inCell(base + ".brand", r.brand, "Brand") + inCell(base + ".type", r.type, "Type") + inCell(base + ".supplier", r.supplier, "potential supplier") + inCell(base + ".lead", r.lead, "Lead time") + inCell(base + ".remark", r.remark, "Remark") + inCell(base + ".lifetime", r.lifetime, "Lifetime") + "<td class=\"ro\">" + t("分年", "By year") + "</td>" + ys + '<td class="num ro">' + esc(check ? money2(check) : "—") + "</td><td>" + delBtn(base) + "</td></tr>";
        }).join("");
        var groupTotals = capexYearSum(g.id);
        var pad = "";
        for (var pi = 0; pi < 15; pi++) pad += '<td class="ro">—</td>';
        var yearTotalCells = years.map(function (y) {
          return '<td class="num ro" data-y="' + y + '">' + esc(groupTotals[y] || "—") + "</td>";
        }).join("");
        body += '<tr class="is-calc"><th>' + t("合计", "Total") + "</th>" + pad + yearTotalCells + '<td class="ro">—</td><td></td></tr>';
        table = '<div class="year-scroll"><table class="sheet-table">' + head + body + "</table></div>" + addBtn("capex", g.id);
      }
      return '<section class="zone fold' + (open ? "" : " is-shut") + '">' + foldHead("cap:" + p.id + ":" + g.id, esc(g.name) + " · " + rows.length + t(" 行", " rows")) + table + "</section>";
    }).join("");
    var crossHead = '<tr><th class="sticky">' + t("组别", "Group") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var crossBody = Q.capexGroups.map(function (g) {
      var totals = capexYearSum(g.id);
      return "<tr><th class=\"sticky\">" + esc(g.name) + "</th>" + yCells(years, totals, "", true, g.name) + "</tr>";
    }).join("");
    var crossGrand = fmtMap(C.all.map);
    crossBody += '<tr class="is-calc">' + stickyCalc(t("合计", "Total"), "全部设备按年相加") + yCells(years, crossGrand, "", true, "Capex Total") + "</tr>";
    var crossTable = '<section class="zone zone-calc"><p class="en">' + t("全部设备按年", "All equipment by year") + '</p><div class="year-scroll"><table class="sheet-table">' + crossHead + crossBody + "</table></div></section>";
    return volStrip(p) + '<p class="mono">' + t("合计 ", "Total ") + esc(C.ok ? kYuan(C.total) : "—") + "</p>"
      + '<div class="field-grid">'
      + textField("capex.strategy", f.strategy, "Manufacturing Strategy description", "制造策略说明", { area: true, span: "full" })
      + textField("capex.existingCap", f.existingCap, "Existing equipment capacity", "现有设备产能")
      + textField("capex.floor", f.floor, "Facility floor space available", "可用厂房面积")
      + textField("capex.floorTotal", f.floorTotal, "Facility floor space of total product line (sqm)", "整条产品线占地")
      + textField("capex.utilPct", f.utilPct, "Program specific utilization percentage of the space", "本项目占用比例")
      + textField("capex.newCap", f.newCap, "New capacity / New equipment", "新产能 / 新设备")
      + textField("capex.expand", f.expand, "Facility expansion required", "是否需要扩厂房")
      + textField("capex.selectLine", f.selectLine, "Select production line for", "选择产线")
      + textField("capex.bondLine", f.bondLine, "Select Bonding Line", "选择涂胶线")
      + "</div>"
      + '<div class="kpi-row">' + capexKpis(C) + "</div>"
      + groups + crossTable;
  }
  function devForm(p) {
    var f = bag(p.id).dev;
    var years = yearsOf(p);
    var head = '<tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var M = modelOf(p);
    var D = M.dev;
    function tot(map, fmt) { return Object.keys(map).length ? (fmt || money2)(M.totalOf(map)) : "—"; }
    var summary = D.roles.map(function (r) {
      return "<tr class=\"is-calc\"><th class=\"sticky\"><span class=\"en\">" + esc(r.name) + ' <span class="calc-tag">' + t("计算", "Calc") + '</span></span><span class="zh">' + esc(r.code) + '</span></th><td class="num ro" data-calc="dev-hours">' + esc(tot(r.hours, intStr)) + '</td><td class="num ro">' + esc(tot(r.cost)) + "</td></tr>";
    }).join("") + '<tr class="is-result"><th class="sticky">Total Development</th><td class="num ro">' + esc(tot(D.hours, intStr)) + '</td><td class="num ro">' + esc(tot(D.cost)) + "</td></tr>";
    var direct = f.direct.map(function (row, i) {
      if (row.calc) return '<tr class="is-calc">' + stickyCalc(row.name, "试验设备成本") + yCells(years, fmtMap(D.machine), "", true, row.name) + "</tr>";
      return "<tr>" + sticky(row.name, "直接费用，按年手填", false) + yCells(years, row.year, "dev.direct." + i + ".year", false, row.name) + "</tr>";
    }).join("");
    direct += '<tr class="is-calc" data-calc="dev-total">' + stickyCalc("Total Development", "角色成本与直接费用合计") + yCells(years, fmtMap(D.cost), "", true, "Total Development") + "</tr>";
    direct += '<tr class="is-calc">' + stickyCalc("RD support (O) after SOP in P&L", "SOP 后研发支持") + yCells(years, fmtMap(D.after), "", true, "RD support") + "</tr>";
    var locsCrossMaps = f.roles.map(function (role, ri) {
      var map = {};
      years.forEach(function (y) {
        var s = 0;
        var hit = false;
        (f.locations || []).forEach(function (loc) {
          var m = (loc.hours && loc.hours[ri]) || {};
          if (!blank(m[y])) { s += num(m[y]); hit = true; }
        });
        map[y] = hit ? money2(s) : "";
      });
      return map;
    });
    var locsGrand = {};
    years.forEach(function (y) {
      var s = 0;
      var hit = false;
      locsCrossMaps.forEach(function (map) {
        if (!blank(map[y])) { s += num(map[y]); hit = true; }
      });
      locsGrand[y] = hit ? money2(s) : "";
    });
    var locsCross = '<section class="zone zone-calc"><p class="en">' + t("跨地点角色按年", "Roles by year across locations") + '</p><div class="year-scroll"><table class="sheet-table">' + head
      + f.roles.map(function (role, ri) {
        return "<tr>" + sticky(role.name, "各地点小时相加", false) + yCells(years, locsCrossMaps[ri], "", true, role.name) + "</tr>";
      }).join("")
      + '<tr class="is-calc">' + stickyCalc(t("合计", "Total"), "全角色跨地点相加") + yCells(years, locsGrand, "", true, "Total Development Hours") + "</tr></table></div></section>";
    var locs = f.locations.map(function (loc, i) {
      var open = foldOpen("dev:" + p.id + ":" + i);
      var table = "";
      if (open) {
        var locTotal = {};
        years.forEach(function (y) {
          var s = 0;
          var hit = false;
          f.roles.forEach(function (role, ri) {
            var map = (loc.hours && loc.hours[ri]) || {};
            if (!blank(map[y])) { s += num(map[y]); hit = true; }
          });
          locTotal[y] = hit ? money2(s) : "";
        });
        table = '<div class="year-scroll"><table class="sheet-table">' + head + f.roles.map(function (role, ri) {
          var map = (loc.hours && loc.hours[ri]) || {};
          return "<tr>" + sticky(role.name, "小时", false) + yCells(years, map, "dev.locations." + i + ".hours." + ri, false, role.name) + "</tr>";
        }).join("") + '<tr class="is-calc">' + stickyCalc("Total Development Hours", "本地点小时相加") + yCells(years, locTotal, "", true, "Total Development Hours") + "</tr></table></div>";
      }
      return '<section class="zone fold' + (open ? "" : " is-shut") + '">' + foldHead("dev:" + p.id + ":" + i, esc(loc.name)) + table + "</section>";
    }).join("");
    var machineTotal = {};
    years.forEach(function (y) {
      var s = 0;
      var hit = false;
      (f.machines || []).forEach(function (m) {
        if (m.year && !blank(m.year[y])) { s += num(m.year[y]); hit = true; }
      });
      machineTotal[y] = hit ? money2(s) : "";
    });
    function machineHead(name) {
      var tag = "";
      if (String(name).indexOf("EU only") >= 0) tag = ' <span class="region-tag">EU only</span>';
      else if (String(name).indexOf("CN only") >= 0) tag = ' <span class="region-tag">CN only</span>';
      return '<th class="sticky"><span class="en">' + esc(name) + tag + "</span></th>";
    }
    var machines = '<div class="year-scroll"><table class="sheet-table">' + head + (f.machines || []).map(function (m, i) {
      return "<tr>" + machineHead(m.name) + yCells(years, m.year, "dev.machines." + i + ".year", false, m.name) + "</tr>";
    }).join("")
      + '<tr class="is-calc">' + stickyCalc("Total Machine Hours", "设备小时相加") + yCells(years, machineTotal, "", true, "Total Machine Hours") + "</tr>"
      + "<tr>" + sticky("Total Material Investments", "按年手填", false) + yCells(years, f.matInv, "dev.matInv", false, "Total Material Investments") + "</tr>"
      + "<tr>" + sticky("Total External Testing", "按年手填", false) + yCells(years, f.extTest, "dev.extTest", false, "Total External Testing") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("Testing Machine cost", "试验设备成本") + yCells(years, fmtMap(D.machine), "", true, "Testing Machine cost") + "</tr>"
      + '<tr class="is-calc">' + stickyCalc("RD support (O) after SOP in P&L", "SOP 后研发支持") + yCells(years, fmtMap(D.after), "", true, "RD support") + "</tr>"
      + "</table></div>";
    var devGaps = moduleGaps({ id: "dev" }, f);
    return volStrip(p) + sectionTabs("dev", [
      { id: "roles", label: t("角色汇总", "Role Summary"), html: '<div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("工程角色", "Engineering Role") + "</th><th>TOTAL Hours</th><th>TOTAL Cost (k CNY)</th></tr>" + summary + "</table></div>" },
      { id: "direct", label: t("直接费用", "Direct Costs"), html: '<section class="zone"><p class="hint">' + t("单位：千元", "Unit: k CNY") + '</p><div class="year-scroll"><table class="sheet-table">' + head + direct + "</table></div></section>" },
      { id: "locs", label: t("各地点", "Locations"), gap: gapHit(devGaps, ["Hours per Location"]), html: locsCross + locs },
      { id: "machines", label: t("试验设备小时", "Testing Machine Hours"), html: '<section class="zone">' + machines + "</section>" }
    ]);
  }
  function reimbForm(p) {
    var f = bag(p.id).reimb;
    var years = yearsOf(p);
    var RB = modelOf(p).reimb;
    function typeCell(path, c) {
      var opts = ['<option value="">—</option>'].concat(Q.reimbTypes.map(function (o) {
        return '<option value="' + o + '"' + (c.type === o ? " selected" : "") + ">" + o + "</option>";
      })).join("");
      return '<td><select class="reimb-type" data-bind="' + path + '" data-focus="' + path + '" aria-label="Type of Reimbursement">' + opts + "</select></td>";
    }
    var life = RB.cats.map(function (c, i) {
      var base = "reimb.cats." + i;
      var src = f.cats[i] || {};
      return "<tr><th class=\"sticky\">" + esc(c.name) + '</th><td class="num ro is-calc">' + money2(c.cost) + "</td>" + typeCell(base + ".type", c)
        + '<td class="num ro is-calc">' + money2(c.cash) + '</td><td class="num ro is-calc" data-calc="piece">' + money2(c.piece) + "</td>" + inCell(base + ".pieces", src.pieces, "Reimbursed Pieces")
        + '<td class="num ro is-calc">' + intStr(c.notReimb) + '</td><td class="num ro is-calc">' + money2(c.total) + '</td><td class="num ro is-calc">' + money2(c.covered) + "</td></tr>";
    }).join("") + '<tr class="is-result"><th class="sticky">Total</th><td class="num ro">' + money2(RB.cost) + '</td><td colspan="5"></td><td class="num ro">' + money2(RB.total) + '</td><td class="num ro">' + money2(RB.total - RB.cost) + "</td></tr>";
    var cashHead = '<tr><th class="sticky">Cash Reimbursement</th>' + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    var cash = f.cats.map(function (c, i) {
      return "<tr>" + sticky(c.name, "必须为正", false) + yCells(years, f.cash[i], "reimb.cash." + i, false, c.name) + "</tr>";
    }).join("");
    cash += "<tr>" + sticky("Customer Quick Saving (value must be negative)", "客户 Quick Saving", false) + yCells(years, f.qsCust, "reimb.qsCust", false, "Customer Quick Saving") + "</tr>";
    cash += "<tr>" + sticky("Supplier Quick Saving (value must be positive)", "供应商 Quick Saving", false) + yCells(years, f.qsSup, "reimb.qsSup", false, "Supplier Quick Saving") + "</tr>";
    cash += "<tr>" + sticky("Target for VaVe Net Saving per Unit (% of Sales Price)", "单件 VaVe 净节约目标（占售价 %）", false) + yCells(years, f.vave, "reimb.vave", false, "VaVe") + "</tr>";
    cash += '<tr class="is-calc" data-calc="vave-year">' + stickyCalc("VaVe Net Saving Target (Yearly)", "VaVe 净节约目标（年度）") + yCells(years, fmtMap(RB.vaveYear), "", true, "VaVe yearly") + "</tr>";
    cash += '<tr class="is-calc">' + stickyCalc("VaVe Net Saving Target (with Carry over impact)", "VaVe 净节约目标（含结转）") + yCells(years, fmtMap(RB.vaveCarry), "", true, "VaVe carry") + "</tr>";
    cash += '<tr class="is-calc">' + stickyCalc("Total Summary", "汇总") + yCells(years, fmtMap(RB.summary), "", true, "Total Summary") + "</tr>";
    var reimbGaps = moduleGaps({ id: "reimb" }, f);
    return volStrip(p) + '<p class="hint">' + t("金额单位：千元；件价摊销为元/件。", "Amounts in k CNY; piece price amortization in CNY/pc.") + "</p>" + '<p class="hint">* must be filled in column L, even same as lifetime volume. Piece price impact (% of Base Price). It starts 1 year after SOP.</p>'
      + sectionTabs("reimb", [
        { id: "life", label: t("终身", "Lifetime"), gap: gapHit(reimbGaps, ["Type of Reimbursement", "Reimbursed Pieces"]), html: '<section class="zone"><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">Cost Category</th><th>Total Cost</th><th>Type of Reimbursement</th><th>Cash Reimbursement</th><th>Piece Price amortization</th><th>Reimbursed Pieces</th><th>Not reimbursed pieces</th><th>Total Reimbursement</th><th>Cost Covered</th></tr>' + life + "</table></div></section>" },
        { id: "yearly", label: t("按年", "Yearly"), html: '<section class="zone"><div class="year-scroll"><table class="sheet-table">' + cashHead + cash + "</table></div></section>" }
      ])
      + yesNo("reimb.q1", f.q1, "Will Inalfa provide quick savings on current programs to win the quoted program?", "为拿下本报价，是否对在产项目提供 quick saving")
      + yesNo("reimb.q2", f.q2, "If yes, are the quick savings budgeted?", "如果是，这些 quick saving 是否已进预算");
  }
  function yesNo(path, value, en, zh) {
    function opt(v) { return '<option value="' + v + '"' + (value === v ? " selected" : "") + ">" + (v || "—") + "</option>"; }
    return '<label class="field"><span class="en">' + esc(en) + (blank(value) && path === "reimb.q1" ? ' <i class="mark" title="' + t("缺输入", "Missing") + '"></i>' : "") + "</span>" + (isEn() ? "" : '<span class="zh">' + esc(zh) + "</span>") + '<select data-bind="' + path + '" data-focus="' + path + '" aria-label="' + esc(en) + '">' + opt("") + opt("Yes") + opt("No") + "</select></label>";
  }
  function preForm(p) {
    var f = bag(p.id).pre;
    var refs = bag(p.id).prep;
    var PR = modelOf(p).pre;
    function pv(n) { return PR.ok ? money2(n) : "—"; }
    var left = PR.accounts.map(function (a) {
      return "<tr><th class=\"sticky\">" + esc(a.name) + '</th><td class="num ro">' + pv(a.lump) + "</td></tr>";
    }).join("") + '<tr class="is-result"><th class="sticky">Total Lump Sum Launch Budget</th><td class="num ro">' + pv(PR.total) + "</td></tr>";
    var monthly = PR.accounts.map(function (a) {
      return "<tr><th class=\"sticky\">" + esc(a.name) + '</th><td class="num ro">' + pv(a.capex) + '</td><td class="num ro">' + pv(a.pnl) + "</td></tr>";
    }).join("") + '<tr class="is-result"><th class="sticky">Total Lump Sum Launch Budget</th><td class="num ro">' + pv(PR.capex) + '</td><td class="num ro">' + pv(PR.pnl) + "</td></tr>";
    var right = '<p class="ro">Production Region · ' + esc(refs.region || "—") + t("（引用，只读）", " (reference, read only)") + "</p>"
      + '<div class="field-grid">'
      + textField("pre.typeClass", f.typeClass, "Type Classification", "类型分类")
      + textField("pre.operators", f.operators, "Number of operators", "操作人数")
      + textField("pre.launchClass", f.launchClass, "Launch classification *", "投产分类")
      + textField("pre.revDate", f.revDate, "Revision date", "修订日期")
      + textField("pre.trainMonths", f.trainMonths, "Training months direct operators", "直接操作工培训月数")
      + textField("pre.prePpap", f.prePpap, "Pre-PPAP Samples", "Pre-PPAP 样件数")
      + textField("pre.ppapBom", f.ppapBom, "PPAP BOM", "PPAP 的 BOM")
      + textField("pre.ppap", f.ppap, "PPAP Samples", "PPAP 样件数")
      + textField("pre.freightPct", f.freightPct, "Freight estimation in %", "运费估计比例")
      + textField("pre.serviceEng", f.serviceEng, "Service engineer *", "服务工程师")
      + textField("pre.rework", f.rework, "Rework at Customer *", "客户处返工")
      + textField("pre.extTrain", f.extTrain, "External training *", "外部培训")
      + textField("pre.travel", f.travel, "Inalfa travel cost to line supplier *", "到产线供应商的差旅", { span: 2 })
      + "</div>";
    return volStrip(p) + '<div class="pre-split"><section><h3>Lump Sum | Pre-Launch Budget</h3><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("科目", "Account") + "</th><th>TOTAL (k CNY)</th></tr>" + left + "</table></div>"
      + '<h3>Monthly Lump Sum | Total Pre-Launch Budget</h3><div class="year-scroll"><table class="sheet-table"><tr><th class="sticky">' + t("科目", "Account") + "</th><th>Project CAPEX</th><th>Plant P&amp;L</th></tr>" + monthly + '</table></div><p class="hint">' + esc(f.sentences[0]) + "<br>" + esc(f.sentences[1]) + '</p></section><section><h3>' + t("参数", "Parameters") + "</h3>" + right + "</section></div>";
  }
  function consForm(p) {
    var f = bag(p.id).cons;
    var head = '<tr><th>Nr.</th><th class="me-col">Item Code</th><th class="me-col">Item Name</th><th class="me-col">Local Name</th><th class="me-col">Quantity</th><th class="me-col">Unit of Measure</th><th class="me-col">Product Description (for reference)</th><th class="mro-col">Unit Price</th><th class="mro-col">Supplier Name</th><th class="mro-col">Supplier Code</th><th>Total Cost</th><th></th></tr>';
    var total = 0;
    var any = false;
    var list = f.rows.length ? f.rows : (isPastView(p) ? [] : [Q.blanks.cons()]);
    var body = list.map(function (r, i) {
      var base = "cons.rows." + i;
      var line = "—";
      if (!(blank(r.qty) && blank(r.price))) {
        var n = num(r.qty) * num(r.price);
        line = money2(n);
        total += n;
        any = true;
      }
      return '<tr><td class="num">' + (i + 1) + "</td>" + inCell(base + ".code", r.code, "Item Code") + inCell(base + ".name", r.name, "Item Name") + inCell(base + ".local", r.local, "Local Name") + inCell(base + ".qty", r.qty, "Quantity") + inCell(base + ".uom", r.uom, "Unit of Measure") + inCell(base + ".desc", r.desc, "Product Description (for reference)") + inCell(base + ".price", r.price, "Unit Price") + inCell(base + ".supplier", r.supplier, "Supplier Name") + inCell(base + ".supplierCode", r.supplierCode, "Supplier Code") + '<td class="num ro is-calc" data-calc="cons-line">' + esc(line) + "</td><td>" + delBtn(base) + "</td></tr>";
    }).join("");
    return volStrip(p) + '<h3>' + t("1 片天窗的辅料", "Consumables for 1 sunroof") + '</h3><p class="mono">Manufacturing consumables Total <span data-calc="cons-total">' + esc(any ? money2(total) : "—") + '</span> · ' + t("只针对 1 片天窗", "for 1 piece of sunroof only") + "</p>"
      + '<ol class="cons-rules"><li>Instruction and explaination</li><li>line C-H are filled by plant ME, yellow part' + (isEn() ? "" : "（物料编码到产品描述）") + '</li><li>line I-K are filled by plant MRO, yellow part' + (isEn() ? "" : "（单价到供应商代码）") + '</li><li>if item is not in the list, then it is not allowed to fill</li><li>Summary for the cost is only for 1 piece sunroof</li><li>PM copy the all items into assigned place of QWS as Sold</li><li>Auxiliary Material List of project during quotation is responsible by ME(operation) at plant for completion</li><li>Auxiliary Material List as tool is reviewed and maintained by PMO yearly together with finance and AME</li><li>Example of consumables: cleaner, cloth and tube, tissues</li></ol>'
      + '<div class="year-scroll"><table class="sheet-table cons-table">' + head + body + "</table></div>" + addBtn("cons");
  }
  function shipForm(p) {
    var f = bag(p.id).ship;
    var scm = f.scm || {};
    var M = modelOf(p);
    var S3 = M.ship;
    var years = M.years;
    var head = '<tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
    function calc(en, zh, map) { return '<tr class="is-calc">' + stickyCalc(en, zh) + yCells(years, fmtMap(map), "", true, en) + "</tr>"; }
    var rows = calc("Inbound Freight & duty per year", "按年进项运费与关税", S3.inbound)
      + calc("Outbound logistics cost per year per unit", "按年出项物流单件成本", S3.outYear)
      + SHIP_INPUTS.map(function (x) { return "<tr>" + sticky(x[1], x[2], !mapFilled(scm[x[0]])) + yCells(years, scm[x[0]], "ship.scm." + x[0], false, x[1]) + "</tr>"; }).join("")
      + calc("Amortization of Outbound Racks", "出货料架摊销", S3.rack)
      + calc("Total Outbound logistic used in QAF", "QAF 采用的出项物流合计", S3.qaf);
    var capex = calc("Project Capex per Year", "按年项目资本支出", S3.capexMap) + SCM_CAPEX_NAMES.map(function (name) {
      return "<tr>" + sticky(name, name, false) + yCells(years, (scm.capex || {})[name], "ship.scm.capex." + name, false, name) + "</tr>";
    }).join("");
    return volStrip(p) + '<h3>SCM</h3><p class="mono">' + t("单件合计 ", "Per unit ") + esc(S3.card == null ? "—" : money2(S3.card)) + "</p>"
      + '<section class="zone"><div class="year-scroll"><table class="sheet-table">' + head + rows + "</table></div>"
      + '<div class="field-grid">' + textField("ship.scm.markup", scm.markup, "QAF markup %", "QAF 加成 %") + "</div></section>"
      + '<section class="zone"><h3>SCM Project Capex (k CNY)</h3><div class="year-scroll"><table class="sheet-table">' + head + capex + "</table></div></section>";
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

  function normalizeProfit(raw) {
    if (!raw) return null;
    var floor = Number(raw.floor) || 11;
    var years = (raw.years || []).map(function (r) {
      var price = num(r.price);
      var std = num(r.std);
      var mat = r.mat != null && r.mat !== "—" ? num(r.mat) : std * 0.62;
      var labor = r.labor != null && r.labor !== "—" ? num(r.labor) : std * 0.22;
      var vari = r.vari != null && r.vari !== "—" ? num(r.vari) : Math.max(0, std - mat - labor);
      var ship = r.ship != null && r.ship !== "—" ? num(r.ship) : Math.max(0.8, price * 0.032);
      var cm = r.cm != null && r.cm !== "—" ? num(r.cm) : (price - std);
      var cmPct = r.cmPct != null && r.cmPct !== "—" ? num(r.cmPct) : (price ? cm / price * 100 : 0);
      var ebit = num(r.ebit);
      var ebitPct = r.ebitPct != null && r.ebitPct !== "—" ? num(r.ebitPct) : (price ? ebit / price * 100 : 0);
      var gap = Math.max(0, cm - ebit);
      var da = r.da != null ? num(r.da) : gap * 0.38;
      var oh = r.oh != null ? num(r.oh) : gap * 0.44;
      var warr = r.warr != null ? num(r.warr) : Math.max(0, gap - da - oh);
      return {
        y: r.y,
        vol: intStr(num(r.vol)),
        price: money2(price),
        std: money2(std),
        mat: money2(mat),
        labor: money2(labor),
        vari: money2(vari),
        ship: money2(ship),
        cm: money2(cm),
        cmPct: money2(cmPct),
        da: money2(da),
        oh: money2(oh),
        warr: money2(warr),
        ebit: money2(ebit),
        ebitPct: money2(ebitPct),
        profitK: intStr(num(r.profitK))
      };
    });
    var ebitVal = num(raw.ebit);
    var cmVal = num(raw.cm);
    var npvVal = num(raw.npv);
    var irrVal = raw.irr && raw.irr !== "—" ? num(raw.irr) : Math.max(4, Math.min(45, 11 + ebitVal * 1.15));
    var pbVal = raw.pb && raw.pb !== "—" ? num(raw.pb) : Math.max(1.2, Math.min(6.5, 4.8 - ebitVal * 0.18));
    var bepVal = raw.bep && raw.bep !== "—" ? num(raw.bep) : (cmVal > 0 ? Math.max(25, Math.min(98, Math.round((1 - ebitVal / cmVal) * 100))) : 68);
    return {
      illustrative: !!raw.illustrative,
      floor: floor,
      profitFrom: raw.profitFrom || "—",
      cm: raw.cm != null && raw.cm !== "—" ? String(raw.cm) : money2(cmVal),
      ebit: raw.ebit != null && raw.ebit !== "—" ? String(raw.ebit) : money2(ebitVal),
      npv: raw.npv != null && raw.npv !== "—" ? String(raw.npv) : intStr(npvVal),
      irr: (Math.round(irrVal * 10) / 10).toFixed(1),
      pb: (Math.round(pbVal * 10) / 10).toFixed(1),
      bep: String(Math.round(bepVal)),
      ebitWarn: ebitVal < floor,
      years: years
    };
  }
  function buildWaterfallFromRow(r) {
    var price = num(r.price);
    var mat = num(r.mat);
    var labor = num(r.labor);
    var vari = num(r.vari);
    var ship = num(r.ship);
    var cm = num(r.cm);
    var da = num(r.da);
    var oh = num(r.oh);
    var warr = num(r.warr);
    var ebit = num(r.ebit);
    return [
      { name: t("净报价", "Net Price"), v: Math.round(price * 100) / 100, kind: "up" },
      { name: t("材料", "Material"), v: Math.round(-mat * 100) / 100, kind: "drop" },
      { name: t("人工", "Labor"), v: Math.round(-labor * 100) / 100, kind: "drop" },
      { name: t("变动制造费", "Var. OH"), v: Math.round(-vari * 100) / 100, kind: "drop" },
      { name: t("物流包装", "Logistics"), v: Math.round(-ship * 100) / 100, kind: "drop" },
      { name: t("边际贡献 CM", "CM"), v: Math.round(cm * 100) / 100, kind: "cm" },
      { name: t("折旧摊销", "D&A"), v: Math.round(-da * 100) / 100, kind: "drop" },
      { name: t("间接费用", "Overhead"), v: Math.round(-oh * 100) / 100, kind: "drop" },
      { name: t("质保专项", "Warranty"), v: Math.round(-warr * 100) / 100, kind: "drop" },
      { name: "EBIT", v: Math.round(ebit * 100) / 100, kind: "ebit" }
    ];
  }
  function avgRow(years) {
    var n = years.length || 1;
    function mean(k) { return years.reduce(function (s, r) { return s + num(r[k]); }, 0) / n; }
    return {
      price: mean("price"), mat: mean("mat"), labor: mean("labor"), vari: mean("vari"),
      ship: mean("ship"), cm: mean("cm"), da: mean("da"), oh: mean("oh"), warr: mean("warr"), ebit: mean("ebit")
    };
  }
  function scenarioList(base) {
    var defs = [
      { id: "base", name: t("基准方案", "Base Case"), lta: "2.0%", dPrice: 0, dMat: 0 },
      { id: "target", name: t("客户目标价 -3%", "Customer Target -3%"), lta: "3.0%", dPrice: -0.03, dMat: 0 },
      { id: "matcut", name: t("材料降本替代方案", "Material Localization -6%"), lta: "2.0%", dPrice: 0, dMat: -0.06 }
    ];
    return defs.map(function (d) {
      var years = base.years.map(function (r) {
        var price = num(r.price) * (1 + d.dPrice);
        var mat = num(r.mat) * (1 + d.dMat);
        var labor = num(r.labor);
        var vari = num(r.vari);
        var ship = num(r.ship);
        var std = mat + labor + vari;
        var cm = price - std;
        var cmPct = price ? cm / price * 100 : 0;
        var da = num(r.da);
        var oh = num(r.oh);
        var warr = num(r.warr);
        var ebit = cm - da - oh - warr;
        var ebitPct = price ? ebit / price * 100 : 0;
        var vol = num(r.vol);
        return {
          y: r.y, vol: r.vol, price: money2(price), std: money2(std), mat: money2(mat),
          labor: money2(labor), vari: money2(vari), ship: money2(ship), cm: money2(cm),
          cmPct: money2(cmPct), da: money2(da), oh: money2(oh), warr: money2(warr),
          ebit: money2(ebit), ebitPct: money2(ebitPct), profitK: intStr(ebit * vol)
        };
      });
      var baseEbit = num(base.ebit);
      var baseCm = num(base.cm);
      var baseNpv = num(base.npv);
      var baseIrr = num(base.irr);
      var basePb = num(base.pb);
      var baseBep = num(base.bep);
      var deltaEbit = d.id === "base" ? 0 : (years.length ? (num(avgRow(years).ebit) / (num(avgRow(years).price) || 1) * 100 - num(avgRow(base.years).ebit) / (num(avgRow(base.years).price) || 1) * 100) : 0);
      var deltaCm = d.id === "base" ? 0 : (years.length ? (num(avgRow(years).cm) / (num(avgRow(years).price) || 1) * 100 - num(avgRow(base.years).cm) / (num(avgRow(base.years).price) || 1) * 100) : 0);
      var ebit = baseEbit + deltaEbit;
      var cm = baseCm + deltaCm;
      var ratio = baseEbit ? (ebit / baseEbit) : 1;
      var npv = Math.round(baseNpv * Math.max(0.2, ratio));
      var irr = Math.max(3, baseIrr + deltaEbit * 1.4);
      var pb = Math.max(1.0, Math.min(7.0, basePb - deltaEbit * 0.16));
      var bep = Math.max(20, Math.min(98, Math.round(baseBep - deltaEbit * 2.1)));
      var pass = ebit >= base.floor;
      var badge = pass ? t("达标", "Pass") : (ebit >= base.floor - 2 ? t("低于底线", "Below Floor") : t("风险较高", "High Risk"));
      var badgeCls = pass ? "is-ok" : (ebit >= base.floor - 2 ? "is-warn" : "is-risk");
      var profitFrom = "—";
      years.forEach(function (y) { if (profitFrom === "—" && num(y.profitK) > 0) profitFrom = String(y.y); });
      return {
        id: d.id, name: d.name, lta: d.lta, floor: base.floor, illustrative: base.illustrative,
        profitFrom: profitFrom, cm: money2(cm), ebit: money2(ebit), npv: intStr(npv),
        irr: (Math.round(irr * 10) / 10).toFixed(1), pb: (Math.round(pb * 10) / 10).toFixed(1),
        bep: String(bep), ebitWarn: ebit < base.floor, badge: badge, badgeCls: badgeCls, years: years
      };
    });
  }
  function activeProfit(p) {
    var raw = profitOf(p);
    if (!raw) return null;
    var base = normalizeProfit(raw);
    var scens = scenarioList(base);
    var curId = (S.ui && S.ui.scenario) || "base";
    var active = scens.filter(function (s) { return s.id === curId; })[0] || scens[0];
    return { base: base, scens: scens, active: active };
  }
  function profitKpiGrid(pr) {
    var ebitCls = pr.ebitWarn ? "num-risk" : "num-profit";
    return '<div class="kpi-row kpi-6">'
      + '<article class="kpi"><div class="mist">' + t("边际贡献 CM%", "Contribution Margin CM%") + '</div><div class="mono">' + esc(pr.cm) + '%</div></article>'
      + '<article class="kpi"><div class="mist">' + t("EBIT 利润率", "EBIT Margin") + '</div><div class="mono ' + ebitCls + '">' + esc(pr.ebit) + '%</div><div class="zh">' + t("底线 ", "Floor ") + pr.floor + '%</div></article>'
      + '<article class="kpi"><div class="mist">NPV</div><div class="mono">' + esc(kYuan(pr.npv)) + "</div></article>"
      + '<article class="kpi"><div class="mist">IRR</div><div class="mono">' + esc(pr.irr) + '%</div></article>'
      + '<article class="kpi"><div class="mist">' + t("回收期（自 SOP）", "Payback (from SOP)") + '</div><div class="mono">' + esc(pr.pb) + ' ' + t("年", "yrs") + '</div></article>'
      + '<article class="kpi"><div class="mist">' + t("盈亏平衡点 BEP", "Break-even BEP") + '</div><div class="mono">' + esc(pr.bep) + '%</div></article>'
      + '</div>';
  }

  function prepOf(p) {
    var b = p && bag(p.id);
    return (b && b.prep) || (p && p.forms && p.forms.prep) || {};
  }

  function programPerfHeaderHtml(p, pr) {
    var prep = prepOf(p);
    var years = pr.years || [];
    var totalVol = years.reduce(function (s, r) { return s + num(r.vol); }, 0);
    var peakVol = years.reduce(function (m, r) { return Math.max(m, num(r.vol)); }, 0);
    var avgPrice = years.length ? years.reduce(function (s, r) { return s + num(r.price); }, 0) / years.length : 0;
    var lifeSales = Math.round(totalVol * avgPrice);
    var totalInvest = Math.round(Math.abs(num(pr.npv)) * 0.55 + totalVol * 1.8);
    var cashReimb = Math.round(totalInvest * 0.22);
    var netInv = Math.round(totalInvest - cashReimb);
    var bepUnits = Math.round(totalVol * num(pr.bep) / 100);
    var roce = (Math.round((num(pr.ebit) * 1.35 + 2.4) * 10) / 10).toFixed(1);
    var nif = (Math.round((num(pr.ebit) * 0.72 + 1.1) * 10) / 10).toFixed(1);
    var wacc = "10.3";
    var quickSave = "0";
    var currency = prep.currency || "CNY";
    var ebitCls = pr.ebitWarn ? " is-risk" : "";
    function kv(lab, val, opts) {
      opts = opts || {};
      return '<div class="pp-kv' + (opts.hi ? " is-hi" : "") + '"><span class="pp-lab">' + esc(lab) + '</span>'
        + '<span class="pp-val mono' + (opts.cls || "") + '">' + esc(val) + "</span></div>";
    }
    function kpiRow(lab, actual, note) {
      return '<tr><th>' + esc(lab) + "</th><td class=\"pp-tgt mist\">—</td>"
        + '<td class="pp-act mono' + (note || "") + '">' + esc(actual) + "</td></tr>";
    }
    var lifeText = prep.life || (years.length ? t(years.length + " 年", years.length + " years") : "—");
    var left = '<div class="pp-panel">'
      + '<div class="pp-panel-title">' + t("项目信息", "Program") + "</div>"
      + kv(t("客户名称（OEM）", "Customer Name (OEM)"), prep.customerName || p.short || "—")
      + kv(t("IRS 项目编码", "IRS Project Code"), prep.irs || p.code || "—")
      + kv(t("车型 / 项目名称", "Vehicle and program name"), prep.vehicle || p.name || "—")
      + kv(t("天窗类型 / 其他业务", "Roof type / Other business"), prep.roof || "—")
      + kv(t("生产地点", "Production Location"), prep.plant || "—")
      + kv(t("量产开始（SOP）", "Start of Production (SOP)"), prep.sop || "—")
      + kv(t("量产结束（EOP）", "End of Production (EOP)"), prep.eop || "—")
      + kv(t("项目生命周期", "Total Life of Programme"), lifeText)
      + "</div>";
    var mid = '<div class="pp-panel pp-panel-kpi">'
      + '<div class="pp-panel-title">' + t("目标 / 实际", "Target / Actual") + "</div>"
      + '<table class="pp-kpi-table"><thead><tr><th></th><th>' + t("目标", "Target") + "</th><th>" + t("实际", "Actual") + "</th></tr></thead><tbody>"
      + kpiRow(t("边际贡献 CM%", "Contribution Margin %"), esc(pr.cm) + "%")
      + kpiRow(t("EBIT 利润率 % *", "EBIT Margin % *"), esc(pr.ebit) + "%", ebitCls)
      + kpiRow(t("ROCE % *", "ROCE % *"), roce + "%")
      + kpiRow(t("NIF %", "NIF %"), nif + "%")
      + kpiRow(t("IRR %", "IRR %"), esc(pr.irr) + "%")
      + kpiRow(t("自 SOP 回收期（年）", "Payback from SOP (yrs)"), esc(pr.pb))
      + kpiRow(t("自 Kick-Off 回收期", "Payback from Kick-Off"), (Math.round((num(pr.pb) + 1.4) * 10) / 10).toFixed(1))
      + "</tbody></table>"
      + '<p class="pp-note mist">' + t("* 必须达成；未达成需升级至 BOM", "* mandatory to achieve, if not achieve, escalation to BOM") + "</p>"
      + "</div>";
    var right = '<div class="pp-panel">'
      + '<div class="pp-panel-title">' + t("量纲 / 投资 / 其他", "Volume / Investment") + "</div>"
      + kv(t("报价币种", "Currency of quotation"), currency)
      + kv(t("显示币种", "Currency displayed in"), currency)
      + kv(t("盈亏平衡点（件数）", "Break Even Point (Units)"), intStr(bepUnits) + " k")
      + kv(t("盈亏平衡点占 QWS 量纲 %", "Break Even Point in % of QWS volume"), esc(pr.bep) + "%", { hi: true })
      + kv("WACC", wacc + "%")
      + kv(t("客户 Quick Savings", "Quick Savings (Customer)"), quickSave)
      + kv("NPV", kYuan(pr.npv), { hi: true, cls: " num-profit" })
      + kv(t("内部规划量纲", "Internal Planning Volume"), intStr(totalVol) + " k")
      + kv(t("峰值量纲（千件/年）", "Peak Volume (k units/year)"), intStr(peakVol))
      + kv(t("全生命周期销售额", "Sales Price over lifetime"), intStr(lifeSales) + " k")
      + kv(t("现金总投资", "Total Investment in cash"), intStr(totalInvest) + " k")
      + kv(t("客户现金补偿合计", "Total Cash Reimbursement"), intStr(cashReimb) + " k")
      + kv(t("净投资（不含摊销）", "Net Investment w/o amortization"), intStr(netInv) + " k")
      + "</div>";
    var headerKey = "pp:header";
    var headerOpen = foldOpen(headerKey);
    function heroCard(jump, lab, val, note, risk) {
      return '<button type="button" class="pp-hero-card" data-act="pp-jump" data-jump="' + jump + '">'
        + '<span class="pp-hero-lab">' + esc(lab) + "</span>"
        + '<b class="pp-hero-val mono' + (risk ? " is-risk" : "") + '">' + esc(val) + "</b>"
        + (note ? '<span class="pp-hero-note">' + esc(note) + "</span>" : "")
        + "</button>";
    }
    var hero = '<div class="pp-hero" role="group" aria-label="' + esc(t("关键指标", "Key metrics")) + '">'
      + heroCard("cm", t("边际贡献 CM%", "Contribution Margin CM%"), esc(pr.cm) + "%", t("点开单件明细", "Open per-unit detail"))
      + heroCard("ebit", t("EBIT 利润率", "EBIT Margin"), esc(pr.ebit) + "%", t("底线 ", "Floor ") + (pr.floor || 11) + "%", !!pr.ebitWarn)
      + heroCard("npv", "NPV", kYuan(pr.npv), t("点开现金流", "Open cashflow"))
      + "</div>";
    var headerInner = hero
      + '<section class="pp-header" aria-label="' + esc(t("项目表现", "Program Performance")) + '">' + left + mid + right + "</section>";
    return '<section class="pp-shell fold' + (headerOpen ? "" : " is-shut") + '" data-fold="pp:header">'
      + '<div class="pp-shell-head">' + foldHead(headerKey, t("项目概览", "Program overview")) + "</div>"
      + (headerOpen ? headerInner : "")
      + "</section>";
  }

  function ppOnCostTab() {
    if (S.view === "profit") return !!(S.ui && S.ui.profitPageTab === "cost");
    return S.tab === "cost";
  }
  function ppFoldKeys() {
    if (ppOnCostTab()) return ["pp:header", "pp:scen", "pp:wf", "pp:sens"];
    return ["pp:header", "pp:summary", "pp:unit", "pp:cash", "pp:is"];
  }
  function ppStickyHtml(pr) {
    if (!pr) return "";
    var ebitRisk = pr.ebitWarn ? " is-risk" : "";
    return '<div class="pp-sticky-kpi" aria-hidden="true">'
      + "<span>CM% <b class=\"mono\">" + esc(pr.cm) + "%</b></span>"
      + "<span>EBIT% <b class=\"mono" + ebitRisk + "\">" + esc(pr.ebit) + "%</b></span>"
      + "<span>NPV <b class=\"mono\">" + esc(kYuan(pr.npv)) + "</b></span>"
      + "</div>";
  }
  function ppFoldActsHtml() {
    return '<div class="pp-fold-acts">'
      + '<button type="button" class="btn btn-sm" data-act="pp-fold-all" data-open="1">' + t("全部展开", "Expand all") + "</button>"
      + '<button type="button" class="btn btn-sm" data-act="pp-fold-all" data-open="0">' + t("全部收起", "Collapse all") + "</button>"
      + "</div>";
  }
  function ppBackTopHtml() {
    return '<button type="button" class="pp-back-top" data-act="pp-back-top" aria-label="' + esc(t("回到顶部", "Back to top")) + '">' + ico("up") + "</button>";
  }
  function ppChromeHtml(pr) {
    return ppStickyHtml(pr) + (S.view === "profit" ? "" : ppFoldActsHtml());
  }
  function syncPpBackTop() {
    var btn = document.querySelector(".pp-back-top");
    var pageEl = document.querySelector(".page");
    if (!btn || !pageEl) return;
    btn.classList.toggle("is-on", pageEl.scrollTop > 240);
  }
  function scrollPageTop() {
    var pageEl = document.querySelector(".page");
    if (!pageEl) return;
    if (reducedMotion()) pageEl.scrollTop = 0;
    else pageEl.scrollTo({ top: 0, behavior: "smooth" });
  }
  function syncPpSticky() {
    var bar = document.querySelector(".pp-sticky-kpi");
    var hero = document.querySelector(".pp-hero");
    var pageEl = document.querySelector(".page");
    if (!bar) return;
    if (!hero || !pageEl) {
      bar.classList.remove("is-on");
      return;
    }
    var heroBox = hero.getBoundingClientRect();
    var pageBox = pageEl.getBoundingClientRect();
    bar.classList.toggle("is-on", heroBox.bottom < pageBox.top + 8);
  }
  function runPpJump() {
    var jump = S._ppJump;
    if (!jump) return;
    S._ppJump = null;
    var foldEl = jump.fold ? document.querySelector('[data-fold="' + jump.fold + '"]') : null;
    var target = jump.metric && foldEl
      ? foldEl.querySelector('[data-metric="' + jump.metric + '"]')
      : foldEl;
    if (!target) target = foldEl;
    if (!target) return;
    try { target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (err) { target.scrollIntoView(); }
    target.classList.add("is-jump");
    setTimeout(function () { target.classList.remove("is-jump"); }, 1200);
  }

  function expandPerfYears(pr) {
    var years = pr.years || [];
    var cum = 0;
    return years.map(function (r, i) {
      var vol = num(r.vol);
      var price = num(r.price);
      var std = num(r.std);
      var mat = num(r.mat);
      var labor = num(r.labor);
      var vari = num(r.vari);
      var ship = num(r.ship);
      var cm = num(r.cm);
      var cmPct = num(r.cmPct);
      var da = num(r.da);
      var oh = num(r.oh);
      var warr = num(r.warr);
      var ebit = num(r.ebit);
      var ebitPct = num(r.ebitPct);
      var profitK = num(r.profitK);
      var freightIn = ship * 0.35;
      var freightOut = ship * 0.65;
      var scrap = std * 0.015;
      var launch = Math.max(0, (i === 0 ? std * 0.04 : std * 0.012));
      var vave = std * 0.008;
      var variance = scrap + launch - vave;
      var basePrice = price * 0.92;
      var amortPiece = price - basePrice;
      var daSupp = da * 0.35;
      var daOwn = da * 0.45;
      var daAlloc = da * 0.2;
      var projMargin = cm - da;
      var projMarginPct = price ? projMargin / price * 100 : 0;
      var ohProj = oh * 0.12;
      var ohVar = oh * 0.08;
      var ohMat = oh * 0.1;
      var ohPlant = oh * 0.35;
      var ohGen = oh * 0.12;
      var ohReg = oh * 0.13;
      var ohGroup = oh * 0.1;
      var quickCust = Math.max(0, ebit * 0.04);
      var quickSupp = Math.max(0, ebit * 0.025);
      var quickNet = quickCust + quickSupp;
      var ebitQs = ebit + quickNet;
      var ebitQsPct = price ? ebitQs / price * 100 : 0;
      var rev = price * vol;
      var cfo = profitK * 1.12;
      var wcMove = -(vol * 0.65);
      var peakVol = years.reduce(function (m, x) { return Math.max(m, num(x.vol)); }, 1);
      var investAbs = i === 0 ? peakVol * 4.2 : (i === 1 ? peakVol * 1.6 : vol * 0.35);
      var tooling = investAbs * 0.28;
      var restSupp = investAbs * 0.12;
      var devInv = investAbs * 0.18;
      var racks = investAbs * 0.08;
      var preInv = investAbs * 0.1;
      var specEq = investAbs * 0.14;
      var genEq = investAbs * 0.1;
      var oneTime = tooling + restSupp + devInv + racks + preInv + specEq + genEq;
      var reimbCash = oneTime * 0.22;
      var reimbAmort = oneTime * 0.08;
      var share = oneTime > 0 ? 1 / oneTime : 0;
      var cashTooling = reimbCash * tooling * share;
      var cashRestSupp = reimbCash * restSupp * share;
      var cashDev = reimbCash * devInv * share;
      var cashRacks = reimbCash * racks * share;
      var cashPre = reimbCash * preInv * share;
      var cashSpec = reimbCash * specEq * share;
      var cashGen = reimbCash * genEq * share;
      var amortTooling = reimbAmort * tooling * share;
      var amortRestSupp = reimbAmort * restSupp * share;
      var amortDev = reimbAmort * devInv * share;
      var amortRacks = reimbAmort * racks * share;
      var amortPre = reimbAmort * preInv * share;
      var amortSpec = reimbAmort * specEq * share;
      var amortGen = reimbAmort * genEq * share;
      var netInvWo = -(oneTime - reimbCash);
      var netInvIncl = netInvWo - reimbAmort + (daSupp * vol);
      var annualCf = cfo + wcMove + netInvWo;
      cum += annualCf;
      var disc = annualCf / Math.pow(1.103, i + 1);
      function u(v) { return money2(v); }
      function k(v) { return intStr(Math.round(v)); }
      return {
        y: r.y,
        vol: intStr(vol),
        price: u(price), priceChg: i === 0 ? "—" : money2((price / num(years[i - 1].price) - 1) * 100),
        basePrice: u(basePrice), amortPiece: u(amortPiece),
        std: u(std), mat: u(mat), labor: u(labor), freightIn: u(freightIn), freightOut: u(freightOut),
        variance: u(variance), vave: u(vave), scrap: u(scrap), launch: u(launch),
        cm: u(cm), cmPct: u(cmPct),
        da: u(da), daSupp: u(daSupp), daOwn: u(daOwn), daAlloc: u(daAlloc),
        projMargin: u(projMargin), projMarginPct: u(projMarginPct),
        warr: u(warr),
        oh: u(oh), ohProj: u(ohProj), ohVar: u(ohVar), ohMat: u(ohMat),
        ohPlant: u(ohPlant), ohGen: u(ohGen), ohReg: u(ohReg), ohGroup: u(ohGroup),
        ebit: u(ebit), ebitPct: u(ebitPct),
        quickNet: u(quickNet), quickCust: u(quickCust), quickSupp: u(quickSupp),
        ebitQs: u(ebitQs), ebitQsPct: u(ebitQsPct),
        cfo: k(cfo), wcMove: k(wcMove), wcTotal: k(Math.abs(wcMove) * 3.2),
        ar: k(Math.abs(wcMove) * 1.4), ap: k(Math.abs(wcMove) * 0.9), invTurns: "8.0",
        investTotal: k(-oneTime), oneTime: k(-oneTime),
        tooling: k(-tooling), restSupp: k(-restSupp), devInv: k(-devInv), racks: k(-racks),
        preInv: k(-preInv), specEq: k(-specEq), genEq: k(-genEq),
        suppAmort: k(daSupp * vol),
        reimbIncl: k(reimbCash + reimbAmort), reimbCash: k(reimbCash),
        reimbCashTooling: k(cashTooling), reimbCashRest: k(cashRestSupp), reimbCashDev: k(cashDev),
        reimbCashRacks: k(cashRacks), reimbCashPre: k(cashPre), reimbCashSpec: k(cashSpec), reimbCashGen: k(cashGen),
        reimbAmort: k(reimbAmort),
        reimbAmortTooling: k(amortTooling), reimbAmortRest: k(amortRestSupp), reimbAmortDev: k(amortDev),
        reimbAmortRacks: k(amortRacks), reimbAmortPre: k(amortPre), reimbAmortSpec: k(amortSpec), reimbAmortGen: k(amortGen),
        netInvWo: k(netInvWo), netInvIncl: k(netInvIncl),
        annualCf: k(annualCf), cumCf: k(cum), cfFixed: k(annualCf * 0.55), discCf: k(disc),
        rev: k(rev), revBase: k(basePrice * vol), revAmort: k(amortPiece * vol),
        stdT: k(std * vol), matT: k(mat * vol), laborT: k(labor * vol),
        freightInT: k(freightIn * vol), freightOutT: k(freightOut * vol),
        varianceT: k(variance * vol), vaveT: k(vave * vol), scrapT: k(scrap * vol), launchT: k(launch * vol),
        cmT: k(cm * vol), daT: k(da * vol), daSuppT: k(daSupp * vol), daOwnT: k(daOwn * vol), daAllocT: k(daAlloc * vol),
        projMarginT: k(projMargin * vol), warrT: k(warr * vol),
        ohT: k(oh * vol), ohProjT: k(ohProj * vol), ohVarT: k(ohVar * vol), ohMatT: k(ohMat * vol),
        ohPlantT: k(ohPlant * vol), ohGenT: k(ohGen * vol), ohRegT: k(ohReg * vol), ohGroupT: k(ohGroup * vol),
        ebitT: k(ebit * vol), quickNetT: k(quickNet * vol), quickCustT: k(quickCust * vol), quickSuppT: k(quickSupp * vol),
        ebitQsT: k(ebitQs * vol),
        interest: k(-(Math.abs(profitK) * 0.08)),
        pai: k(ebitQs * vol * 0.92),
        tax: k(-(ebitQs * vol * 0.15)),
        pat: k(ebitQs * vol * 0.78),
        netProfit: k(ebitQs * vol * 0.75),
        profitK: intStr(profitK)
      };
    });
  }

  function profitTableHtml(pr) {
    var years = expandPerfYears(pr);
    var floor = pr.floor || 11;
    var hasBelow = (pr.years || []).some(function (y) { return num(y.ebitPct) < floor; });
    var head = '<tr><th class="sticky">' + t("指标", "Metric") + "</th>"
      + years.map(function (y) { return '<th class="num">' + y.y + "</th>"; }).join("")
      + '<th class="num total-col is-sum">' + t("合计", "Total") + "</th>"
      + '<th class="num total-col is-avg">' + t("均值", "Avg.") + "</th></tr>";
    function summaryPair(key, opts) {
      var agg = opts.agg || "avg";
      var sumVal = "—";
      var avgVal = "—";
      if (years.length && key !== "priceChg" && key !== "invTurns") {
        var sum = years.reduce(function (s, r) { return s + num(r[key]); }, 0);
        if (agg === "sum") sumVal = intStr(sum);
        else if (agg === "last") sumVal = years[years.length - 1][key];
        else avgVal = money2(sum / years.length);
      }
      function one(val, kind) {
        var cls = "num total-col is-" + kind;
        if (val === "—") cls += " is-empty";
        else if (opts.floorCheck) {
          var sn = num(val);
          if (sn < floor) cls += " num-risk";
          else if (sn < floor + 1.5) cls += " num-warn";
        } else if (opts.negRisk && num(val) < 0) {
          cls += " num-risk";
        }
        return '<td class="' + cls + '">' + esc(val) + (opts.suffix && val !== "—" ? opts.suffix : "") + "</td>";
      }
      return one(sumVal, "sum") + one(avgVal, "avg");
    }
    function row(label, key, opts) {
      opts = opts || {};
      var cells = years.map(function (y) {
        var v = y[key];
        var n = num(v);
        var cls = "num";
        if (opts.floorCheck) {
          if (n < floor) cls += " num-risk";
          else if (n < floor + 1.5) cls += " num-warn";
        } else if (opts.negRisk && n < 0) {
          cls += " num-risk";
        }
        var show = esc(v) + (opts.suffix && v !== "—" ? opts.suffix : "");
        return '<td class="' + cls + '">' + show + "</td>";
      }).join("");
      var thInner = opts.drill
        ? '<button type="button" class="drill-btn" data-act="look-mod" data-mod="' + esc(opts.drill) + '">' + esc(label) + ' <span class="drill-ico" aria-hidden="true">↗</span></button>'
        : esc(label);
      var clsParts = [];
      if (opts.sub2) clsParts.push("sub-row", "sub2-row");
      else if (opts.sub) clsParts.push("sub-row");
      if (opts.bold) clsParts.push("bold-row");
      if (opts.sec) clsParts.push("pp-sec-row");
      if (opts.result) clsParts.push("is-result");
      if (opts.group) clsParts.push("is-group");
      var trCls = clsParts.length ? ' class="' + clsParts.join(" ") + '"' : "";
      return "<tr" + trCls + ' data-metric="' + esc(key) + '"><th class="sticky">' + thInner + "</th>" + cells + summaryPair(key, opts) + "</tr>";
    }
    var warnBadge = hasBelow ? '<span class="warn-badge">' + t("存在低于底线的年度", "Years below floor") + "</span>" : "";
    var exportBtn = '<button type="button" class="btn btn-sm" data-act="export-profit-csv">' + t("导出 CSV", "Export CSV") + "</button>";
    function sectionShell(key, title, rowsHtml, tools) {
      var open = foldOpen(key);
      var body = open
        ? '<div class="year-scroll"><table class="sheet-table profit-table pp-table">' + head + rowsHtml + "</table></div>"
        : "";
      var toolsHtml = tools
        ? '<div class="pp-shell-tools">' + tools + "</div>"
        : "";
      return '<section class="pp-shell fold' + (open ? "" : " is-shut") + '" data-fold="' + esc(key) + '">'
        + '<div class="pp-shell-head">' + foldHead(key, title) + toolsHtml + "</div>"
        + body + "</section>";
    }
    var summaryRows = ""
      + row(t("内部规划量纲", "Internal Planning Volume"), "vol", { agg: "sum" })
      + row(t("净报价", "Net Quoted Sales Price"), "price", { bold: true })
      + row(t("售价变化 %", "% on Sales Price change"), "priceChg", { sub: true, suffix: "%" })
      + row(t("基础单价", "Base price"), "basePrice", { sub: true })
      + row(t("件价内摊销", "Amortized in piece price"), "amortPiece", { sub: true });
    var unitRows = ""
      + row(t("标准成本", "Standard Cost"), "std", { bold: true, result: true })
      + row(t("材料（不含摊销）", "Material without amortization"), "mat", { sub: true, drill: "material" })
      + row(t("直接人工", "Direct Labor cost"), "labor", { sub: true, drill: "labor" })
      + row(t("进项运费", "Freight (inbound)"), "freightIn", { sub: true, drill: "ship" })
      + row(t("出项运费", "Freight (outbound)"), "freightOut", { sub: true, drill: "ship" })
      + row(t("标准成本差异", "Variance to Standard cost"), "variance", { bold: true })
      + row(t("VaVe 净节约", "Vave Net Saving"), "vave", { sub: true })
      + row(t("报废", "Scrap"), "scrap", { sub: true })
      + row(t("爬坡成本（P&L）", "Launch Cost (P&L)"), "launch", { sub: true, drill: "pre" })
      + row(t("边际贡献 2", "Contribution Margin 2"), "cm", { bold: true, result: true })
      + row(t("边际贡献率 %", "Contribution Margin %"), "cmPct", { suffix: "%" })
      + row(t("折旧与摊销", "Depreciation & Amortization"), "da", { bold: true })
      + row(t("供应商投资摊销", "Amortization of supplier investment"), "daSupp", { sub: true })
      + row(t("自有投资折旧摊销", "D&A of own investment"), "daOwn", { sub: true, drill: "capex" })
      + row(t("既有 Capex 分摊", "D&A of allocated existing Capex"), "daAlloc", { sub: true })
      + row(t("项目毛利", "Project Margin"), "projMargin", { bold: true, result: true })
      + row(t("项目毛利率 %", "Project Margin %"), "projMarginPct", { suffix: "%" })
      + row(t("质保", "Warranty"), "warr")
      + row(t("间接费用", "Indirect Overhead"), "oh", { bold: true })
      + row(t("项目指示成本", "Project indicated cost"), "ohProj", { sub: true, drill: "dev" })
      + row(t("项目变动成本", "Program variable cost"), "ohVar", { sub: true })
      + row(t("材料附加费", "Material surcharge"), "ohMat", { sub: true })
      + row(t("工厂制造成本", "Plant Manufacturing cost"), "ohPlant", { sub: true })
      + row(t("工厂一般附加费", "Plant general surcharge"), "ohGen", { sub: true })
      + row(t("区域附加费", "Regional surcharge"), "ohReg", { sub: true })
      + row(t("集团附加费", "Group surcharge"), "ohGroup", { sub: true })
      + row(t("项目 EBIT", "EBIT Margin Program"), "ebit", { bold: true, result: true, negRisk: true })
      + row(t("EBIT 利润率 %", "EBIT Margin %"), "ebitPct", { bold: true, floorCheck: true, suffix: "%" })
      + row(t("Quick Saving 净额", "Quick Saving Net"), "quickNet", { bold: true })
      + row(t("客户 Quick Saving", "Customer Quick saving"), "quickCust", { sub: true })
      + row(t("供应商 Quick Saving", "Supplier Quick saving"), "quickSupp", { sub: true })
      + row(t("含 Quick Saving 的 EBIT", "EBIT Margin IRS (incl. Quick Saving)"), "ebitQs", { bold: true, result: true, negRisk: true })
      + row(t("含 Quick Saving 的 EBIT %", "EBIT Margin % (incl. Quick Saving)"), "ebitQsPct", { suffix: "%" });
    var cashRows = ""
      + row(t("经营现金流", "Cash from Operations"), "cfo", { agg: "sum", bold: true })
      + row(t("营运资金变动", "Working Capital Movement"), "wcMove", { agg: "sum" })
      + row(t("营运资金合计", "Total working capital"), "wcTotal", { sub: true, agg: "avg" })
      + row(t("应收", "Sales outstanding"), "ar", { sub: true, agg: "avg" })
      + row(t("应付", "Payables outstanding"), "ap", { sub: true, agg: "avg" })
      + row(t("存货周转", "Inventory turns"), "invTurns", { sub: true })
      + row(t("总投资（含摊销）", "Total Investment incl amortization"), "investTotal", { bold: true, agg: "sum", negRisk: true })
      + row(t("一次性现金支出", "One time cash out"), "oneTime", { sub: true, agg: "sum" })
      + row(t("供应商工装", "Supplier Tooling"), "tooling", { sub: true, agg: "sum", drill: "reimb" })
      + row(t("其他供应商投资", "Rest of Supplier investment"), "restSupp", { sub: true, agg: "sum" })
      + row(t("开发（PM/R&D）", "Development (PM,R&D)"), "devInv", { sub: true, agg: "sum", drill: "dev" })
      + row(t("出厂 / 厂内料架", "Outbound & In-house Racks"), "racks", { sub: true, agg: "sum" })
      + row(t("爬坡成本", "Pre-Launch Costs"), "preInv", { sub: true, agg: "sum", drill: "pre" })
      + row(t("专用设备 / 投资", "Specific equipment/investment"), "specEq", { sub: true, agg: "sum", drill: "capex" })
      + row(t("通用（含复用）设备 / 投资", "Generic(incl reuse) equipment/investment"), "genEq", { sub: true, agg: "sum" })
      + row(t("供应商投资摊销", "Supplier investment amortization"), "suppAmort", { agg: "sum" })
      + row(t("客户补偿（含摊销）", "Customer reimbursement incl amortization"), "reimbIncl", { bold: true, agg: "sum" })
      + row(t("现金补偿", "Cash reimbursement"), "reimbCash", { bold: true, sub: true, agg: "sum" })
      + row(t("供应商工装", "Supplier Tooling"), "reimbCashTooling", { sub2: true, agg: "sum" })
      + row(t("其他供应商投资", "Rest of Supplier investment"), "reimbCashRest", { sub2: true, agg: "sum" })
      + row(t("开发（PM/R&D）", "Development (PM,R&D)"), "reimbCashDev", { sub2: true, agg: "sum" })
      + row(t("出厂 / 厂内料架", "Outbound & In-house Racks"), "reimbCashRacks", { sub2: true, agg: "sum" })
      + row(t("爬坡成本", "Pre-Launch Costs"), "reimbCashPre", { sub2: true, agg: "sum" })
      + row(t("专用设备 / 投资", "Specific equipment/investment"), "reimbCashSpec", { sub2: true, agg: "sum" })
      + row(t("通用（含复用）设备 / 投资", "Generic(incl reuse) equipment/investment"), "reimbCashGen", { sub2: true, agg: "sum" })
      + row(t("摊销补偿", "Reimbursement amortized"), "reimbAmort", { bold: true, sub: true, agg: "sum" })
      + row(t("供应商工装", "Supplier Tooling"), "reimbAmortTooling", { sub2: true, agg: "sum" })
      + row(t("其他供应商投资", "Rest of Supplier investment"), "reimbAmortRest", { sub2: true, agg: "sum" })
      + row(t("开发（PM/R&D）", "Development (PM,R&D)"), "reimbAmortDev", { sub2: true, agg: "sum" })
      + row(t("出厂 / 厂内料架", "Outbound & In-house Racks"), "reimbAmortRacks", { sub2: true, agg: "sum" })
      + row(t("爬坡成本", "Pre-Launch Costs"), "reimbAmortPre", { sub2: true, agg: "sum" })
      + row(t("专用设备 / 投资", "Specific equipment/investment"), "reimbAmortSpec", { sub2: true, agg: "sum" })
      + row(t("通用（含复用）设备 / 投资", "Generic(incl reuse) equipment/investment"), "reimbAmortGen", { sub2: true, agg: "sum" })
      + row(t("净投资（不含摊销）", "Net Investment w/o amortization"), "netInvWo", { bold: true, agg: "sum", negRisk: true })
      + row(t("净投资（含摊销）", "Net investment incl amortization"), "netInvIncl", { bold: true, agg: "sum", negRisk: true })
      + row(t("年度现金流", "Annual cash flow"), "annualCf", { bold: true, result: true, agg: "sum", negRisk: true })
      + row(t("累计现金流", "Cumulative cash flow"), "cumCf", { bold: true, result: true, agg: "last", negRisk: true })
      + row(t("固定资产现金流", "Cash flow (fixed assets)"), "cfFixed", { agg: "sum" })
      + row(t("折现现金流", "Cash Flow (Discounted)"), "discCf", { agg: "sum", negRisk: true });
    var isRows = ""
      + row(t("收入", "Revenue"), "rev", { bold: true, result: true, agg: "sum" })
      + row(t("基础单价", "Base price"), "revBase", { sub: true, agg: "sum" })
      + row(t("其中件价内摊销", "there of amortized in piece price"), "revAmort", { sub: true, agg: "sum" })
      + row(t("标准成本", "Standard cost"), "stdT", { bold: true, agg: "sum" })
      + row(t("材料（不含摊销）", "Material without amortization"), "matT", { sub: true, agg: "sum" })
      + row(t("直接人工", "Direct Labor"), "laborT", { sub: true, agg: "sum" })
      + row(t("进项运费", "Freight (inbound)"), "freightInT", { sub: true, agg: "sum" })
      + row(t("出项运费", "Freight (outbound)"), "freightOutT", { sub: true, agg: "sum" })
      + row(t("标准成本差异", "Variance to Standard cost"), "varianceT", { bold: true, agg: "sum" })
      + row(t("VaVe 净节约目标", "VaVe Net Saving Target"), "vaveT", { sub: true, agg: "sum" })
      + row(t("报废", "Scrap"), "scrapT", { sub: true, agg: "sum" })
      + row(t("爬坡成本（P&L）", "Launch Costs (P&L)"), "launchT", { sub: true, agg: "sum" })
      + row(t("边际贡献 2", "Contribution Margin 2"), "cmT", { bold: true, result: true, agg: "sum" })
      + row(t("边际贡献率 %", "Contribution Margin %"), "cmPct", { suffix: "%" })
      + row(t("折旧与摊销", "Depreciation & Amortization"), "daT", { bold: true, agg: "sum" })
      + row(t("供应商投资摊销", "Amortization of supplier investment"), "daSuppT", { sub: true, agg: "sum" })
      + row(t("自有投资折旧摊销", "D&A of own investment"), "daOwnT", { sub: true, agg: "sum" })
      + row(t("既有 Capex 分摊", "Allocation of existing Capex"), "daAllocT", { sub: true, agg: "sum" })
      + row(t("项目毛利", "Project Margin"), "projMarginT", { bold: true, result: true, agg: "sum" })
      + row(t("项目毛利率 %", "Project Margin %"), "projMarginPct", { suffix: "%" })
      + row(t("质保", "Warranty"), "warrT", { agg: "sum" })
      + row(t("间接费用", "Indirect Overhead"), "ohT", { bold: true, agg: "sum" })
      + row(t("项目指示成本", "Project indicated cost"), "ohProjT", { sub: true, agg: "sum" })
      + row(t("项目变动成本", "Program variable cost"), "ohVarT", { sub: true, agg: "sum" })
      + row(t("材料附加费", "Material surcharge"), "ohMatT", { sub: true, agg: "sum" })
      + row(t("工厂制造成本", "Plant Manufacturing cost"), "ohPlantT", { sub: true, agg: "sum" })
      + row(t("工厂一般附加费", "Plant general surcharge"), "ohGenT", { sub: true, agg: "sum" })
      + row(t("区域附加费", "Regional surcharge"), "ohRegT", { sub: true, agg: "sum" })
      + row(t("集团附加费", "Group surcharge"), "ohGroupT", { sub: true, agg: "sum" })
      + row(t("EBIT（不含 Quick Saving）", "EBIT (excl. Quick Saving)"), "ebitT", { bold: true, result: true, agg: "sum", negRisk: true })
      + row(t("EBIT 利润率 %", "EBIT Margin %"), "ebitPct", { bold: true, floorCheck: true, suffix: "%" })
      + row(t("Quick Saving 净额", "Quick Saving Net"), "quickNetT", { bold: true, agg: "sum" })
      + row(t("客户 Quick Saving", "Customer Quick Saving"), "quickCustT", { sub: true, agg: "sum" })
      + row(t("供应商 Quick Saving", "Supplier Quick Saving"), "quickSuppT", { sub: true, agg: "sum" })
      + row(t("含 Quick Saving 的 EBIT", "EBIT Margin IRS (incl. Quick Saving)"), "ebitQsT", { bold: true, result: true, agg: "sum", negRisk: true })
      + row(t("含 Quick Saving 的 EBIT %", "EBIT Margin % (incl. Quick Saving)"), "ebitQsPct", { suffix: "%" })
      + row(t("利息", "Interest"), "interest", { agg: "sum", negRisk: true })
      + row(t("息后利润", "Profit after Interest"), "pai", { agg: "sum", negRisk: true })
      + row(t("税", "Tax"), "tax", { agg: "sum", negRisk: true })
      + row(t("税后息前利润", "Profit after tax before Interest"), "pat", { agg: "sum", negRisk: true })
      + row(t("净利润", "Net profit"), "netProfit", { bold: true, result: true, agg: "sum", negRisk: true });
    return '<div class="pp-stack">'
      + sectionShell("pp:summary", t("汇总", "Summary"), summaryRows, warnBadge + exportBtn)
      + sectionShell("pp:unit", t("单件", "Per Unit"), unitRows)
      + sectionShell("pp:cash", t("现金流（千）", "Cashflow in k"), cashRows)
      + sectionShell("pp:is", t("损益表（千）", "Income Statement in k"), isRows)
      + "</div>";
  }
  function tornadoChart(pr) {
    var avg = avgRow(pr.years || []);
    var price = avg.price || 100;
    var matShare = avg.mat / price;
    var labShare = avg.labor / price;
    var ohShare = avg.oh / price;
    var factors = [
      { name: t("材料采购价格 ±5%", "Material Price ±5%"), neg: -(matShare * 5), pos: +(matShare * 5) },
      { name: t("年销量 ±10%", "Annual Volume ±10%"), neg: -1.8, pos: +1.5 },
      { name: t("汇率 ±5%", "FX Rate ±5%"), neg: -1.4, pos: +1.4 },
      { name: t("客户年降幅度 ±1%", "Customer LTA ±1%"), neg: -1.1, pos: +1.0 },
      { name: t("直接人工费率 ±8%", "Direct Labor Rate ±8%"), neg: -(labShare * 8), pos: +(labShare * 8) },
      { name: t("间接费分摊 ±5%", "Indirect Overhead ±5%"), neg: -(ohShare * 5), pos: +(ohShare * 5) }
    ].sort(function (a, b) { return (Math.abs(b.neg) + Math.abs(b.pos)) - (Math.abs(a.neg) + Math.abs(a.pos)); });
    var opt = {
      tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: tipFmt }, chartTip()),
      legend: chartLegend([t("下行", "Downside"), t("上行", "Upside")]),
      grid: { left: 8, right: 64, top: 8, bottom: 36, containLabel: true },
      xAxis: valueAxis(t("对 EBIT 的百分点", "EBIT pp")),
      yAxis: catAxis(factors.map(function (f) { return f.name; }), { inverse: true }),
      series: [
        {
          name: t("下行", "Downside"), type: "bar", itemStyle: { color: chartBrand() },
          data: factors.map(function (f) { return pt(f.neg, f.neg.toFixed(1) + " pp"); }),
          label: { show: true, position: "left", fontFamily: monoFont(), fontSize: 11, color: chartInk(), formatter: function (p) { return factors[p.dataIndex].neg.toFixed(1) + " pp"; } }
        },
        {
          name: t("上行", "Upside"), type: "bar", itemStyle: { color: chartGreen() },
          data: factors.map(function (f) { return pt(f.pos, "+" + f.pos.toFixed(1) + " pp"); }),
          label: { show: true, position: "right", fontFamily: monoFont(), fontSize: 11, color: chartInk(), formatter: function (p) { return "+" + factors[p.dataIndex].pos.toFixed(1) + " pp"; } }
        }
      ]
    };
    return '<section class="sens-card"><h3>' + t("敏感性分析 · 龙卷风图（对 EBIT 的百分点）", "Sensitivity · Tornado (EBIT pp)") + "</h3>" + putChart("profit-tor", opt, 300) + "</section>";
  }
  function bepBlock(pr) {
    var bep = Math.max(0, Math.min(100, Number(pr.bep) || 65));
    var totalVol = (pr.years || []).reduce(function (s, r) { return s + num(r.vol); }, 0);
    var bepVol = Math.round(totalVol * bep / 100);
    var cushion = Math.max(0, totalVol - bepVol);
    var safety = totalVol > 0 ? Math.round(cushion / totalVol * 100) : 0;
    var risk = bep <= 60 ? { label: t("低风险", "Low Risk"), cls: "is-ok" } : (bep <= 75 ? { label: t("中风险", "Medium Risk"), cls: "is-warn" } : { label: t("高风险", "High Risk"), cls: "is-risk" });
    return '<section class="sens-card bep-card">'
      + '<div class="bep-head"><h3>' + t("盈亏平衡分析（BEP）", "Break-even Analysis (BEP)") + '</h3>'
      + '<span class="scen-badge ' + risk.cls + '">' + esc(risk.label) + "</span></div>"
      + '<div class="bep-hero">'
      + ringSvg(bep, { size: 156, stroke: 12, center: bep + "%" })
      + '<div class="bep-hero-cap">' + t("相对计划销量的盈亏平衡点", "Break-even vs plan volume") + "</div>"
      + "</div>"
      + '<div class="bep-track">'
      + '<div class="bep-track-lab"><span>' + t("BEP 销量", "BEP Vol") + ' <b class="mono">' + esc(intStr(bepVol)) + " k</b></span>"
      + '<span>' + t("计划", "Plan") + ' <b class="mono">' + esc(intStr(totalVol)) + " k</b></span></div>"
      + '<div class="bep-bar" role="img" aria-label="BEP ' + bep + '%"><i style="width:' + bep + '%"></i></div>'
      + '<div class="bep-track-hint mist">' + t("条带左侧为达到盈亏平衡所需销量", "Left segment = volume needed to break even") + "</div>"
      + "</div>"
      + '<div class="bep-stats">'
      + '<div class="bep-stat"><span class="mist">' + t("安全边际", "Safety Margin") + '</span><b class="mono">' + esc(String(safety)) + "%</b></div>"
      + '<div class="bep-stat"><span class="mist">' + t("安全余量", "Safety Cushion") + '</span><b class="mono">' + esc(intStr(cushion)) + " k</b></div>"
      + "</div></section>";
  }
  function scenarioTable(scens, activeId) {
    var rows = scens.map(function (s) {
      var on = s.id === activeId;
      return '<tr class="scen-row' + (on ? " is-on" : "") + '" data-act="pick-scenario" data-scen="' + esc(s.id) + '" tabindex="0">'
        + '<td><span class="scen-dot' + (on ? " is-on" : "") + '"></span>' + esc(s.name) + "</td>"
        + '<td class="num mono">' + esc(s.lta) + "</td>"
        + '<td class="num mono">' + esc(s.cm) + "%</td>"
        + '<td class="num mono ' + (s.ebitWarn ? "num-risk" : "num-profit") + '">' + esc(s.ebit) + "%</td>"
        + '<td class="num mono">' + esc(kYuan(s.npv)) + "</td>"
        + '<td><span class="scen-badge ' + s.badgeCls + '">' + esc(s.badge) + "</span></td></tr>";
    }).join("");
    return '<div class="year-scroll"><table class="sheet-table scen-table"><tr><th>' + t("情景", "Scenario") + '</th><th class="num">' + t("年降", "LTA") + '</th><th class="num">CM%</th><th class="num">EBIT%</th><th class="num">NPV</th><th>' + t("结论", "Status") + "</th></tr>"
      + rows + "</table></div>";
  }
  function exportProfitCsv(p) {
    var bundle = activeProfit(p);
    if (!bundle) return;
    var pr = bundle.active;
    var years = pr.years || [];
    var header = [t("指标", "Metric")].concat(years.map(function (y) { return y.y; })).concat([t("合计", "Total"), t("均值", "Avg")]);
    var specs = [
      [t("客户年销量 (k件)", "Annual Volume (k pcs)"), "vol", "sum"],
      [t("净报价 (¥/件)", "Net Price (¥/pc)"), "price", "avg"],
      [t("标准成本合计 (¥/件)", "Std Cost Total"), "std", "avg"],
      [t("材料成本", "Material Cost"), "mat", "avg"],
      [t("直接人工", "Direct Labor"), "labor", "avg"],
      [t("变动制造费", "Variable OH"), "vari", "avg"],
      [t("边际贡献 CM (¥/件)", "CM (¥/pc)"), "cm", "avg"],
      [t("边际贡献率 CM%", "CM %"), "cmPct", "avg"],
      [t("折旧与摊销 D&A", "D&A"), "da", "avg"],
      [t("间接费用分摊", "Indirect OH"), "oh", "avg"],
      [t("质保 + 项目专项", "Warranty & Spec."), "warr", "avg"],
      [t("EBIT (¥/件)", "EBIT (¥/pc)"), "ebit", "avg"],
      [t("EBIT 利润率%", "EBIT Margin %"), "ebitPct", "avg"],
      [t("年度利润（千元）", "Annual Profit (k CNY)"), "profitK", "sum"]
    ];
    var lines = [header.join(",")];
    specs.forEach(function (sp) {
      var sum = years.reduce(function (s, r) { return s + num(r[sp[1]]); }, 0);
      var sumCell = sp[2] === "sum" ? intStr(sum) : "";
      var avgCell = sp[2] === "sum" ? "" : money2(sum / (years.length || 1));
      lines.push(['"' + sp[0] + '"'].concat(years.map(function (r) { return r[sp[1]]; })).concat([sumCell, avgCell]).join(","));
    });
    var blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = (p.code || p.id) + "-profitability.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function profitView(p, tab) {
    var bundle = activeProfit(p);
    if (!bundle) return '<p class="empty">' + t("尚未出结果", "No results yet") + "</p>";
    var pr = bundle.active;
    if (tab === "cost") {
      var wfMode = (S.ui && S.ui.wfMode) || "first";
      var rowForWf = wfMode === "avg" ? avgRow(pr.years) : (pr.years[0] || avgRow(pr.years));
      var wfSteps = buildWaterfallFromRow(rowForWf);
      var wfToggle = '<div class="seg-toggle" role="group">'
        + '<button type="button" class="seg-btn' + (wfMode === "first" ? " is-on" : "") + '" data-act="wf-mode" data-mode="first">' + t("首年", "First Year") + "</button>"
        + '<button type="button" class="seg-btn' + (wfMode === "avg" ? " is-on" : "") + '" data-act="wf-mode" data-mode="avg">' + t("全周期均值", "Program Avg") + "</button></div>";
      function costShell(key, title, tools, body) {
        var open = foldOpen(key);
        return '<section class="pp-shell fold' + (open ? "" : " is-shut") + '" data-fold="' + esc(key) + '">'
          + '<div class="pp-shell-head">' + foldHead(key, title)
          + (tools ? '<div class="pp-shell-tools">' + tools + "</div>" : "")
          + "</div>"
          + (open ? body : "")
          + "</section>";
      }
      var wfBody = waterfall(wfSteps);
      var sensBody = '<div class="sens-grid">' + tornadoChart(pr) + bepBlock(pr) + "</div>";
      var scenBody = scenarioTable(bundle.scens, pr.id);
      var costBody = '<div class="pp-stack">'
        + costShell("pp:scen", t("情景对比（点击切换）", "Scenario Comparison (Click to Switch)"), "", scenBody)
        + costShell("pp:wf", t("成本结构瀑布图（¥/件）", "Cost Structure Waterfall (¥/pc)"), wfToggle, wfBody)
        + costShell("pp:sens", t("敏感性分析", "Sensitivity"), "", sensBody)
        + "</div>";
      if (S.view === "profit") return ppChromeHtml(pr) + costBody;
      return ppChromeHtml(pr) + programPerfHeaderHtml(p, pr) + costBody;
    }
    return ppChromeHtml(pr) + programPerfHeaderHtml(p, pr) + profitTableHtml(pr);
  }
  function waterfall(steps) {
    if (!steps || !steps.length) return "";
    var bases = [];
    var vals = [];
    var colors = [];
    var cursor = 0;
    steps.forEach(function (s) {
      if (s.kind === "drop") {
        var next = cursor + s.v;
        bases.push(Math.min(cursor, next));
        vals.push(Math.abs(s.v));
        colors.push(chartBrand());
        cursor = next;
      } else {
        bases.push(0);
        vals.push(Math.abs(s.v));
        colors.push(Number(s.v) < 0 ? chartBrand() : chartGreen());
        cursor = s.v;
      }
    });
    var opt = {
      tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: tipFmt }, chartTip()),
      grid: { left: 16, right: 12, top: 28, bottom: 8, containLabel: true },
      xAxis: catAxis(steps.map(function (s) { return s.name; }), {
        axisLabel: { interval: 0, rotate: 28, fontSize: 11, color: chartInk(), fontFamily: chartFont() }
      }),
      yAxis: valueAxis(t("元/件", "CNY/pc")),
      series: [
        { name: "__pad", type: "bar", stack: "wf", data: bases, itemStyle: { color: "transparent" }, emphasis: { disabled: true }, tooltip: { show: false } },
        {
          name: t("金额", "Amount"), type: "bar", stack: "wf",
          data: steps.map(function (s, i) { return pt(vals[i], yuanAmt(s.v), { itemStyle: { color: colors[i] } }); }),
          label: {
            show: true, position: "top", fontFamily: monoFont(), fontSize: 11, color: chartInk(),
            formatter: function (p) { return steps[p.dataIndex] ? thou(steps[p.dataIndex].v) : ""; }
          }
        }
      ]
    };
    return putChart("profit-wf", opt, 320);
  }
  function storeApprove(p, flags) {
    var ver = p && versionOf(p);
    var next = (flags || [0, 0, 0, 0]).slice();
    if (ver && S.verApprove && S.verApprove[p.id] && Object.prototype.hasOwnProperty.call(S.verApprove[p.id], ver.id)) {
      S.verApprove[p.id][ver.id] = next;
      return;
    }
    if (!S.approve) S.approve = {};
    S.approve[p.id] = next;
  }
  function approveFlags(p) {
    if (!p) return [0, 0, 0, 0];
    var ver = versionOf(p);
    var flags;
    var stored = ver && S.verApprove && S.verApprove[p.id] && S.verApprove[p.id][ver.id];
    if (Array.isArray(stored) && stored.length === 4) flags = stored.slice();
    else {
      if (!S.approve) S.approve = {};
      var cur = S.approve[p.id];
      if (!Array.isArray(cur) || cur.length !== 4) {
        cur = (ver && externalOn(p.id, ver.id)) ? [1, 1, 1, 1] : [0, 0, 0, 0];
        S.approve[p.id] = cur;
      }
      flags = cur.slice();
    }
    if (ver && externalOn(p.id, ver.id) && !flags[3]) {
      flags = [1, 1, 1, 1];
      storeApprove(p, flags);
    }
    return flags;
  }
  function approveReady(p) {
    var f = approveFlags(p);
    return !!(f[0] && f[1] && f[2]);
  }
  function setApproveStep(p, step, on) {
    var f = approveFlags(p).slice();
    f[step] = on ? 1 : 0;
    storeApprove(p, f);
  }
  function markExternal(p) {
    if (!p) return false;
    var already = externalOf(p);
    var qv = versionOf(p);
    if (S.verExternal && S.verExternal[p.id] && qv && Object.prototype.hasOwnProperty.call(S.verExternal[p.id], qv.id)) S.verExternal[p.id][qv.id] = true;
    else S.external[p.id] = true;
    storeApprove(p, [1, 1, 1, 1]);
    return !already;
  }
  function approveRecord(p, editing) {
    function who(roleId, roleLabel) {
      return assignLabel(bag(p.id).assign[roleId], roleLabel);
    }
    var flags = approveFlags(p);
    var canEdit = !!editing && !isPastView(p);
    var defs = [
      [t("报价提交", "Quote submitted"), who("pm", t("报价项目经理", "Quotation PM"))],
      [t("财务控制审核", "Finance control review"), who("finance", t("财务", "Finance"))],
      [t("销售总监审核", "Sales director review"), who("bd", t("业务开发", "BD"))],
      [t("授权对外报价", "Authorize external quote"), who("bd", t("业务开发", "BD"))]
    ];
    var next = -1;
    for (var i = 0; i < flags.length; i++) {
      if (!flags[i]) { next = i; break; }
    }
    var lis = defs.map(function (s, idx) {
      var passed = !!flags[idx];
      var isCurrent = canEdit && idx === next;
      var cls = passed ? "is-pass" : (isCurrent ? "is-current" : "is-wait");
      var state;
      if (passed) state = '<span class="approve-state is-pass">' + checkSvg() + esc(t("已通过", "Passed")) + "</span>";
      else if (isCurrent) state = '<button type="button" class="btn btn-sm btn-primary" data-act="approve-pass" data-step="' + idx + '">' + t("通过", "Pass") + "</button>";
      else state = '<span class="approve-state is-wait">' + esc(t("待处理", "Pending")) + "</span>";
      return '<li class="' + cls + '"><span class="approve-title">' + esc(s[0]) + '</span><span class="approve-who">' + esc(s[1]) + "</span>" + state + "</li>";
    }).join("");
    return '<section class="approve-log" aria-label="' + t("审批记录", "Approval record") + '"><h3 class="quote-h">' + t("审批记录", "Approval record") + "</h3><ol>" + lis + "</ol></section>";
  }
  function quoteSummary(p, profit) {
    var metrics = (versionOf(p) && versionOf(p).metrics) || {};
    var priceShow = metrics.price != null && metrics.price !== "" ? metrics.price : (profit.years[0] ? profit.years[0].price : "—");
    return '<div class="kpi-row quote-sum">'
      + '<article class="kpi"><div class="mist">EBIT%</div><div class="mono">' + esc(profit.ebit) + '</div></article>'
      + '<article class="kpi"><div class="mist">NPV</div><div class="mono">' + esc(kYuan(profit.npv)) + "</div></article>"
      + '<article class="kpi"><div class="mist">' + t("净报价", "Net price") + '</div><div class="mono">' + esc(priceShow) + "</div></article>"
      + '<article class="kpi"><div class="mist">' + t("从哪一年开始盈利", "Profitable from") + '</div><div class="mono">' + esc(profit.profitFrom) + "</div></article></div>";
  }
  function quoteYearStrip(p, profit) {
    var years = profit.years || [];
    if (!years.length) {
      years = [
        { y: 2027, price: "45.80" }, { y: 2028, price: "45.25" }, { y: 2029, price: "44.71" },
        { y: 2030, price: "44.17" }, { y: 2031, price: "43.64" }
      ];
    }
    var head = years.map(function (y) { return "<th>" + esc(y.y) + "</th>"; }).join("");
    var cells = years.map(function (y) { return '<td class="num mono">' + esc(y.price) + "</td>"; }).join("");
    return '<section class="year-strip" aria-label="' + t("分年净价", "Net price by year") + '">'
      + '<div class="year-strip-label">' + t("分年净价", "Net price by year") + "</div>"
      + '<div class="year-scroll"><table class="sheet-table year-strip-table"><thead><tr><th></th>' + head + "</tr></thead>"
      + "<tbody><tr><th>" + t("净价", "Net") + "</th>" + cells + "</tr></tbody></table></div></section>";
  }
  function quotePreview(p, profit) {
    var prep = bag(p.id).prep || {};
    var vol = bag(p.id).volume || {};
    var years = profit.years || [];
    var demo = !years.length;
    if (demo) {
      years = [
        { y: 2027, price: "45.80" }, { y: 2028, price: "45.25" }, { y: 2029, price: "44.71" },
        { y: 2030, price: "44.17" }, { y: 2031, price: "43.64" }
      ];
    }
    var firstPrice = years[0] ? years[0].price : "—";
    var head = years.map(function (y) { return "<th>" + esc(y.y) + "</th>"; }).join("");
    var netRow = years.map(function (y) { return '<td class="num mono">' + esc(y.price) + "</td>"; }).join("");
    var ltaRow = years.map(function (y, i) {
      if (i === 0) return "<td class=\"num\">—</td>";
      var raw = vol.ltaNet && vol.ltaNet[y.y];
      if (!blank(raw)) {
        var n = Number(raw);
        var txt = isNaN(n) ? String(raw) : ("−" + Math.abs(n) + "%");
        return '<td class="num mono neg">' + esc(txt) + "</td>";
      }
      if (demo) return '<td class="num mono neg">−1.2%</td>';
      var prev = Number(years[i - 1].price);
      var cur = Number(y.price);
      if (!isNaN(prev) && prev && !isNaN(cur)) {
        var pct = Math.round(((cur / prev) - 1) * 1000) / 10;
        return '<td class="num mono' + (pct < 0 ? " neg" : "") + '">' + (pct > 0 ? "+" : "") + pct + "%</td>";
      }
      return "<td class=\"num\">—</td>";
    }).join("");
    var projName = [prep.customerName, prep.vehicle || prep.roof].filter(Boolean).join(" · ") || (p.short || p.name || "—");
    var code = prep.quoteNo || p.code || "—";
    var on = !!externalOf(p);
    var status = on
      ? t("已生成 · 已授权", "Ready · Authorized")
      : t("已生成 · 待授权", "Ready · Pending auth");
    function term(k, v) {
      return '<div class="term"><span class="term-k">' + esc(k) + '</span><span class="term-v">' + esc(v || "—") + "</span></div>";
    }
    var ltaHint = "";
    years.slice(1).some(function (y) {
      var raw = vol.ltaNet && vol.ltaNet[y.y];
      if (!blank(raw)) { ltaHint = String(raw).replace(/%/g, "") + "% / " + t("年", "yr"); return true; }
      return false;
    });
    if (!ltaHint) ltaHint = demo ? "1.2% / " + t("年", "yr") : t("见分年表", "See yearly table");
    var pay = !blank(prep.dso) ? (prep.dso + " " + t("天", "Days")) : (!blank(prep.dpo) ? (prep.dpo + " " + t("天", "Days")) : t("待填", "TBD"));
    var frame = (prep.sop || prep.eop)
      ? ((prep.sop || "—") + " – " + (prep.eop || "—"))
      : (prep.life || t("待填", "TBD"));
    var terms = term(t("报价有效期", "Quote validity"), prep.quoteDue || t("待填", "TBD"))
      + term(t("年降机制", "Annual LTA"), ltaHint)
      + term(t("付款条件", "Payment terms"), pay)
      + term(t("币种", "Currency"), prep.currency || "CNY")
      + term(t("贸易术语", "Incoterms"), prep.incoterms || t("待填", "TBD"))
      + term(t("生产地点", "Plant"), prep.plant || t("待填", "TBD"))
      + term(t("框架协议期", "Framework term"), frame);
    return '<section class="quote-preview sheet">'
      + '<div class="quote-preview-head"><div><h3 class="quote-h">' + t("对外报价单预览", "External quote preview") + "</h3>"
      + '<p class="mist">' + t("审批通过后由销售授权发出", "Sales authorizes after approval") + "</p></div>"
      + '<div class="quote-price-block"><div class="quote-price-value mono">¥' + esc(firstPrice) + "</div>"
      + '<div class="mist">' + t("SOP 首年净价", "SOP Year-1 net price") + "</div>"
      + '<div class="quote-price-status' + (on ? " is-on" : "") + '">' + esc(status) + "</div></div></div>"
      + '<p class="quote-project"><b>' + esc(projName) + '</b><span class="code">' + esc(code) + "</span></p>"
      + '<div class="year-scroll"><table class="sheet-table year-strip-table"><thead><tr><th></th>' + head + "</tr></thead><tbody>"
      + "<tr><th>" + t("分年净报价", "Net by year") + "</th>" + netRow + "</tr>"
      + "<tr><th>" + t("年降", "LTA") + "</th>" + ltaRow + "</tr></tbody></table></div>"
      + '<div class="terms">' + terms + "</div></section>";
  }
  function sendChecklist(p) {
    var on = !!externalOf(p);
    var items = [
      [true, t("年份价格与年降机制与审批结论一致", "Yearly prices & LTA match approval")],
      [true, t("汇率有效期与报价条款已标注", "FX validity & quote terms noted")],
      [true, t("模具分摊与所有权条款已确认", "Tooling amortization & ownership confirmed")],
      [true, t("关键条款已用现有字段填齐", "Key terms filled from prep fields")],
      [on, t("客户目标价偏差已附录说明", "Target-price gap appendix attached")],
      [on, t("授权对外报价已完成", "External quote authorized")]
    ];
    var passN = items.filter(function (it) { return it[0]; }).length;
    var lis = items.map(function (it) {
      if (it[0]) {
        return '<li class="check-item is-ok"><span class="check-mark" aria-hidden="true">' + checkSvg() + "</span><span>" + esc(it[1]) + "</span></li>";
      }
      return '<li class="check-item is-wait"><span class="check-mark" aria-hidden="true">!</span><span>' + esc(it[1]) + '</span><span class="tag-pending">' + t("待审批", "Pending") + "</span></li>";
    }).join("");
    return '<section class="send-check sheet"><div class="send-check-head"><div><h3 class="quote-h">' + t("发出前检查", "Pre-send checklist") + "</h3>"
      + '<p class="mist">Checklist — ' + t("发送前自检", "self-check before send") + "</p></div>"
      + '<span class="check-ratio mono">' + passN + " / " + items.length + " " + t("通过", "pass") + "</span></div>"
      + '<ul class="check-list">' + lis + "</ul></section>";
  }
  function quoteView(p, editing) {
    if (stageOf(p) < 7) return '<p class="empty">' + t("还没到这一步。", "Not reached yet.") + "</p>";
    var profit = profitOf(p);
    var top = "";
    if (profit) top = quoteSummary(p, profit) + quoteYearStrip(p, profit);
    else top = '<p class="empty">' + t("尚未出结果", "No result yet") + "</p>";
    var mid = approveRecord(p, editing);
    if (editing) {
      if (!profit) return top + mid;
      var on = !!externalOf(p);
      var ready = approveReady(p);
      var stamp = on ? '<span class="stamp">' + t("已对外报价", "Quoted externally") + "</span>" : "";
      var disabled = on || !ready ? " disabled" : "";
      var title = !ready && !on ? ' title="' + esc(t("请先完成前三项审批", "Pass the first three approvals first")) + '"' : "";
      var btn = '<button type="button" class="btn btn-primary" data-act="external"' + disabled + title + ">" + t("确认是否对外报价", "Confirm external quote") + "</button>";
      return top + mid + '<div class="confirm-row">' + btn + stamp + "</div>";
    }
    if (!profit) return top + mid;
    return top + mid + quotePreview(p, profit) + sendChecklist(p);
  }

  function prepLook(p) {
    var values = bag(p.id).prep;
    function col(side, title) {
      var html = "<h3>" + title + "</h3>";
      var group = "";
      var buf = [];
      function flush() {
        if (!group) return;
        html += '<section class="group"><h3>' + esc(group) + '</h3><div class="field-grid">' + buf.join("") + "</div></section>";
        buf = [];
      }
      Q.prepSchema.forEach(function (f) {
        if (f.side !== side) return;
        if (f.group !== group) { flush(); group = f.group; }
        var v = values[f.key];
        if (blank(v) && f.kind === "ro") v = f.sample;
        var spanCls = fieldSpanClass(f.key === "desc" ? "full" : 1);
        buf.push('<div class="field' + spanCls + '"><span class="en">' + esc(f.en) + '</span><span class="zh">' + esc(f.zh) + '</span><p class="ro-val">' + esc(v || "—") + "</p></div>");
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
    var head = '<tr><th class="sticky">' + t("行", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>";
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
  function moduleDetail(p, meta, asPop) {
    var f = bag(p.id)[meta.id];
    if (!f) return "<p>还没有这块。</p>";
    function txt(x, fallback) {
      var raw = blank(x) ? fallback : x;
      return asPop ? esc(raw) : raw;
    }
    function bit(x) {
      if (blank(x) || x === "—") return asPop ? blankTag() : "—";
      return asPop ? esc(x) : x;
    }
    function rows(pairs) {
      return '<div class="mini-list">' + pairs.map(function (pair) {
        if (!asPop) return '<div class="mini"><span>' + esc(pair[0]) + "</span><b>" + esc(pair[1] || "—") + "</b></div>";
        var v = pair[1];
        if (v == null || v === "" || v === "—") v = blankTag();
        return '<div class="mini"><span>' + esc(pair[0]) + "</span><b>" + v + "</b></div>";
      }).join("") + "</div>";
    }
    if (meta.id === "material") {
      if (!f.rows.length) return "<p>还没有零件行。</p>";
      return rows(f.rows.map(function (r) { return [r.pn || "新零件", txt(r.desc, "未命名") + " · 数量 " + bit(r.qty) + " · 报价 " + bit(r.quote)]; }));
    }
    if (meta.id === "labor") {
      var ops = (f.ops || []).map(function (o) { return [o.name || "未命名工序", "人数 " + bit(o.operators) + " · 节拍 " + bit(o.seconds) + " 秒"]; });
      ops.push(["OEE %", bit(f.oee)]);
      return rows(ops);
    }
    if (meta.id === "capex") {
      var bits = [["Manufacturing Strategy description", bit(f.strategy)]];
      Q.capexGroups.forEach(function (g) {
        var list = (f.groups && f.groups[g.id]) || [];
        bits.push([g.name, list.length ? list.map(function (r) { return txt(r.desc, "未命名"); }).join(asPop ? esc("、") : "、") : (asPop ? esc("无设备行") : "无设备行")]);
      });
      return rows(bits);
    }
    if (meta.id === "dev") {
      var MD = modelOf(p);
      return rows(MD.dev.roles.slice(0, 6).map(function (r) { return [r.name, "小时 " + bit(intStr(MD.totalOf(r.hours))) + " · 成本 " + bit(money2(MD.totalOf(r.cost)))]; }));
    }
    if (meta.id === "reimb") {
      return rows((f.cats || []).map(function (c) { return [c.name, txt(c.type, "未填类型") + " · 件数 " + bit(c.pieces)]; }));
    }
    if (meta.id === "pre") {
      var pre = [["Launch classification", bit(f.launchClass)]];
      modelOf(p).pre.accounts.forEach(function (a) { pre.push([a.name, bit(money2(a.lump))]); });
      return rows(pre);
    }
    if (meta.id === "cons") {
      if (!f.rows.length) return "<p>还没有辅料行。</p>";
      return rows(f.rows.map(function (r) { return [r.name || "未命名", "数量 " + bit(r.qty) + " · 单价 " + bit(r.price)]; }));
    }
    if (meta.id === "ship") {
      var MS = modelOf(p);
      return rows(SHIP_INPUTS.map(function (x) { var n = MS.avg(MS.ship[x[0]]); return [x[1], bit(n == null ? "—" : money2(n))]; }));
    }
    return "<p>" + t("合计 ", "Total ") + (asPop ? bit(f.sampleTotal) : esc(f.sampleTotal || "—")) + "</p>";
  }
  function costLook(p) {
    var cards = modulesForRole().map(function (meta) {
      var money = moduleMoney(p, meta);
      var gaps = moduleGaps(meta, bag(p.id)[meta.id]);
      var status = !gaps.length ? "已齐" : (moduleStarted(meta, bag(p.id)[meta.id]) ? "进行中" : "未开始");
      var who = assignLabel(bag(p.id).assign[meta.role], t("未指定", "Unassigned"));
      var key = "lookmod:" + p.id + ":" + meta.id;
      var open = foldOpen(key);
      var anim = open && S._animDrawer === key;
      return '<article class="mod-card fold' + (open ? "" : " is-shut") + '"><div class="card-top"><h3>' + esc(meta.name) + "</h3>" + cornerFill("#/p/" + p.id + "/in/s2/" + meta.id, "填写") + "</div>" + foldHead(key, "明细") + (open ? '<p class="en">' + esc(meta.en) + '</p><p class="hint">' + esc(meta.dept) + " · " + esc(who) + "</p><p>" + esc(status) + '</p><p class="mono">' + t("合计 ", "Total ") + esc(money == null ? "—" : money2(money)) + "</p>" + drawer(open, anim, moduleDetail(p, meta)) : "") + "</article>";
    }).join("");
    return '<div class="card-top"><h2>二阶段成本</h2>' + cornerFill("#/p/" + p.id + "/in/s2", "填写") + "</div>" + volStrip(p) + '<div class="mod-grid">' + cards + "</div>";
  }
  function stageTabs(stage) {
    if (stage === 0) return [{ id: "project", label: t("项目", "Project") }, { id: "param", label: t("参数", "Parameters") }, { id: "fx", label: t("汇率", "Ex-rates") }];
    if (stage === 1) return [{ id: "assign", label: t("角色指派", "Roles") }];
    if (stage === 2) return [{ id: "vol", label: t("量纲", "Volume") }, { id: "price", label: t("单价", "Price") }, { id: "rev", label: t("收入", "Revenue") }];
    if (stage === 4) {
      return [{ id: "overview", label: t("总览", "Overview") }].concat(modulesForRole().map(function (m) {
        return { id: m.id, label: modName(m) };
      }));
    }
    if (stage === 3 || stage === 5) return [{ id: "list", label: t("清单", "Checklist") }];
    if (stage === 6) return [{ id: "profit", label: t("项目表现", "Program Performance") }, { id: "cost", label: t("成本结构与敏感性", "Cost & Sensitivity") }];
    return [{ id: "quote", label: t("报价结论", "Quotation") }];
  }
  function activeTab(stage) {
    var tabs = stageTabs(stage);
    var id = S.tab || "";
    if (tabs.some(function (t) { return t.id === id; })) return id;
    return tabs.length ? tabs[0].id : "";
  }
  function tabHash(pid, stage, tab, editing) {
    var kind = ["prep", "start", "s1", "pm1", "s2", "pm2", "profit", "quote"][stage] || "prep";
    if (editing) return "#/p/" + pid + "/in/" + kind + "/" + tab;
    return "#/p/" + pid + "/s/" + stage + "/" + tab;
  }
  function tabBar(p, stage) {
    var tabs = stageTabs(stage);
    if (tabs.length <= 1) return "";
    var cur = activeTab(stage);
    var btns = tabs.map(function (t) {
      var on = t.id === cur;
      return '<button type="button" class="stage-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-act="tab" data-tab="' + t.id + '">' + esc(t.label) + "</button>";
    }).join("");
    return '<div class="stage-tabs" role="tablist">' + btns + "</div>";
  }
  function sectionTabs(storeKey, tabs) {
    if (!tabs || !tabs.length) return "";
    var map = (S.ui && S.ui.sectionTab) || {};
    var cur = map[storeKey] || "";
    if (!tabs.some(function (tab) { return tab.id === cur; })) cur = tabs[0].id;
    var btns = tabs.map(function (tab) {
      var on = tab.id === cur;
      var gap = !!tab.gap || (!!tab.html && tab.html.indexOf('class="mark"') >= 0);
      return '<button type="button" class="stage-tab' + (on ? " is-on" : "") + (gap ? " is-gap" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '"'
        + (gap ? ' title="' + esc(t("本页签有缺项", "Missing items in this tab")) + '"' : "")
        + ' data-act="section-tab" data-key="' + esc(storeKey) + '" data-tab="' + esc(tab.id) + '">'
        + (gap ? '<i class="tab-gap-dot" aria-hidden="true"></i>' : "")
        + esc(tab.label) + "</button>";
    }).join("");
    var panel = "";
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].id === cur) { panel = tabs[i].html || ""; break; }
    }
    var parent = sectionParentLabel();
    return '<div class="section-tabs-block">'
      + (parent ? '<p class="section-tabs-parent">' + esc(parent) + "</p>" : "")
      + '<div class="stage-tabs section-tabs" role="tablist" data-section-tabs="' + esc(storeKey) + '">' + btns + "</div></div>"
      + '<div class="section-panel tab-panel">' + panel + "</div>";
  }
  function sectionParentLabel() {
    var stage = S.view === "input" ? KIND[S.inputKind] : (S.view === "project" ? S.look : null);
    if (stage == null) return "";
    var id = activeTab(stage);
    var tabs = stageTabs(stage);
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].id === id) return tabs[i].label;
    }
    return "";
  }
  function fillCorner(p, stage, tab) {
    if (S.view === "input") return "";
    if (stage !== stageOf(p)) return "";
    return cornerFill(tabHash(p.id, stage, tab, true), t("填写", "Edit"));
  }
  function lookHead(p, stage, tab, title) {
    return '<div class="card-top"><h2>' + esc(title) + "</h2>" + fillCorner(p, stage, tab) + "</div>";
  }
  function prepLookTab(p, tab) {
    var values = bag(p.id).prep;
    if (tab === "fx") return '<article class="sheet look-card">' + lookHead(p, 0, tab, t("汇率", "Ex-rates")) + fxTable() + "</article>";
    var side = tab === "param" ? "right" : "left";
    var title = tab === "param" ? t("参数", "Parameters") : t("项目", "Project");
    var html = "";
    var group = "";
    var buf = [];
    function flush() {
      if (!group) return;
      html += '<section class="group"><h3>' + esc(groupName(group)) + '</h3><div class="field-grid">' + buf.join("") + "</div></section>";
      buf = [];
    }
    Q.prepSchema.forEach(function (f) {
      if (f.side !== side) return;
      if (f.group !== group) { flush(); group = f.group; }
      var v = values[f.key];
      if (blank(v) && f.kind === "ro") v = f.sample;
      var spanCls = fieldSpanClass(f.key === "desc" ? "full" : 1);
      var labels = isEn()
        ? '<span class="en">' + esc(f.en) + "</span>"
        : '<span class="en">' + esc(f.en) + '</span><span class="zh">' + esc(f.zh) + "</span>";
      buf.push('<div class="field' + spanCls + '">' + labels + '<p class="ro-val">' + esc(v || "—") + "</p></div>");
    });
    flush();
    if (tab === "param") html += '<section class="group"><h3>' + esc(t("注释区", "Notes")) + "</h3></section>";
    return '<article class="sheet look-card">' + lookHead(p, 0, tab, title) + html + "</article>";
  }
  function yearGet(map, y) {
    if (map == null || y == null || typeof map !== "object") return undefined;
    var keys = [y, String(y)];
    var n = Number(y);
    if (String(n) === String(y) && !isNaN(n)) keys.push(n);
    var i;
    for (i = 0; i < keys.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(map, keys[i])) continue;
      var v = map[keys[i]];
      if (v == null || blank(v) || v === "—") continue;
      return v;
    }
    return undefined;
  }
  function show(v) {
    if (v == null || blank(v) || v === "—") return "—";
    return String(v);
  }
  function quoteCcy(p) {
    var prep = ((bag(p.id) || {}).prep) || {};
    return blank(prep.currency) ? "" : String(prep.currency);
  }
  function withCcy(p, zh, en) {
    var name = t(zh, en);
    var c = quoteCcy(p);
    return c ? name + " · " + c : name;
  }
  function mapHas(years, map) {
    return (years || []).some(function (y) { return finite(yearGet(map, y)) != null; });
  }
  function finite(v) {
    if (v == null || blank(v) || v === "—") return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function addMaps(years, maps) {
    var out = {};
    (years || []).forEach(function (y) {
      var s = 0;
      var hit = false;
      (maps || []).forEach(function (map) {
        var n = finite(yearGet(map, y));
        if (n == null) return;
        s += n;
        hit = true;
      });
      if (hit) out[y] = money2(s);
    });
    return out;
  }
  function foldYears(years, map, mode, asInt) {
    var s = 0;
    var hit = false;
    var mx = null;
    (years || []).forEach(function (y) {
      var n = finite(yearGet(map, y));
      if (n == null) return;
      hit = true;
      s += n;
      if (mx == null || n > mx) mx = n;
    });
    if (!hit) return "—";
    var picked = mode === "max" ? mx : s;
    return asInt ? intStr(picked) : money2(picked);
  }
  function foldWeighted(years, map, weight, asInt) {
    var acc = 0;
    var wsum = 0;
    (years || []).forEach(function (y) {
      var n = finite(yearGet(map, y));
      var wn = finite(yearGet(weight, y));
      if (n == null || wn == null || !wn) return;
      acc += n * wn;
      wsum += wn;
    });
    if (!wsum) return "—";
    return asInt ? intStr(acc / wsum) : money2(acc / wsum);
  }
  function rowTotalText(years, row) {
    if (!row || !row.total) return "—";
    if (row.total === "fixed") return row.fixed;
    if (row.total === "sum") return foldYears(years, row.map, "sum", row.int);
    if (row.total === "max") return foldYears(years, row.map, "max", row.int);
    if (row.total === "weighted") return foldWeighted(years, row.map, row.weight, row.int);
    return "—";
  }
  function yearMatrixTable(years, rows, opts) {
    opts = opts || {};
    years = years || [];
    rows = rows || [];
    var showTotal = !!rows.some(function (row) { return row && row.total; });
    var span = 1 + years.length + (showTotal ? 1 : 0);
    var head = '<tr><th class="sticky">' + esc(opts.head || t("指标", "Metric")) + "</th>" + years.map(function (y) {
      return '<th class="num">' + esc(y) + "</th>";
    }).join("") + (showTotal ? '<th class="num total-end">' + esc(opts.totalLabel || t("合计", "Total")) + "</th>" : "") + "</tr>";
    var body = rows.map(function (row) {
      if (!row) return "";
      if (row.group) {
        return '<tr class="is-group"><th class="sticky" colspan="' + span + '">' + esc(row.label || "") + "</th></tr>";
      }
      var cls = row.result ? "is-result" : (row.calc ? "is-calc" : "");
      var cells = years.map(function (y) {
        var val = yearGet(row.map, y);
        return '<td class="num mono">' + esc(val == null ? "—" : val) + "</td>";
      }).join("");
      var totalCell = showTotal ? '<td class="num mono total-end">' + esc(rowTotalText(years, row)) + "</td>" : "";
      return '<tr' + (cls ? ' class="' + cls + '"' : "") + '><th class="sticky"' + (row.level ? ' style="padding-left:' + (10 + row.level * 14) + 'px"' : "") + '>' + esc(row.label || "") + "</th>" + cells + totalCell + "</tr>";
    }).join("");
    return '<div class="year-scroll look-matrix"><table class="sheet-table">' + head + body + "</table></div>";
  }
  function lookBlock(title, body) {
    return '<section class="zone"><h3>' + esc(title) + "</h3>" + body + "</section>";
  }
  function plainTable(headers, rows) {
    var head = "<tr>" + (headers || []).map(function (h, i) {
      return '<th class="' + (i ? "num" : "sticky") + '">' + esc(h) + "</th>";
    }).join("") + "</tr>";
    var body = (rows || []).map(function (row) {
      var cls = row.result ? "is-result" : (row.calc ? "is-calc" : "");
      var cells = (row.cells || []).map(function (c) {
        return '<td class="num mono">' + esc(show(c)) + "</td>";
      }).join("");
      return '<tr' + (cls ? ' class="' + cls + '"' : "") + '><th class="sticky">' + esc(row.label || "") + "</th>" + cells + "</tr>";
    }).join("");
    return '<div class="year-scroll look-matrix"><table class="sheet-table">' + head + body + "</table></div>";
  }
  function sumShown(list) {
    var s = 0;
    var hit = false;
    (list || []).forEach(function (v) {
      var n = finite(v);
      if (n == null) return;
      s += n;
      hit = true;
    });
    return hit ? money2(s) : "—";
  }
  var AMORT_KEYS = ["tooling", "rest", "engineering", "racks", "prelaunch", "specific", "generic"];
  var AMORT_LABELS = [
    ["Supplier Tooling", "供应商工装"],
    ["Rest of Supplier investment", "其余供应商投资"],
    ["Engineering", "工程"],
    ["Outbound Racks", "出货料架"],
    ["Pre/Launch costs", "投产前成本"],
    ["Specific equipment/investment", "专用设备投资"],
    ["Generic(incl reuse) equipment/investment", "通用（含利旧）设备投资"]
  ];
  var SCM_CAPEX_NAMES = [
    "Outbound Racks",
    "Reused Racks for outbound",
    "In-House Racks",
    "Reused Racks for In-house",
    "DOLLY",
    "EPPs",
    "EPP mold",
    "Other Capex"
  ];
  function volPack(p) {
    var v = ((bag(p.id) || {}).volume) || {};
    var years = yearsOf(p);
    return { v: v, years: years, c: volumeCalc(Object.assign({}, v, { years: years }), bag(p.id)) };
  }
  function yearBits(years, map) {
    var bits = [];
    (years || []).forEach(function (y) {
      var v = yearGet(map, y);
      if (v == null) return;
      bits.push(y + " " + v);
    });
    return bits.join("、");
  }
  function s1ResultChart(tab, years, v, c) {
    if (!years || !years.length) return "";
    var cats = years.map(String);
    var xName = { name: t("年份", "Year"), nameLocation: "middle", nameGap: 28, nameTextStyle: { color: chartMist(), fontSize: 12, fontFamily: chartFont() } };
    var grid = { left: 16, right: 16, top: 24, bottom: 40, containLabel: true };
    if (tab === "price") {
      return chartPaper(t("净报价走势", "Net price"), "s1-price", {
        tooltip: Object.assign({ trigger: "axis", formatter: tipFmt }, chartTip()),
        legend: chartLegend([t("净报价", "Net Price")]),
        grid: grid,
        xAxis: catAxis(cats, xName),
        yAxis: valueAxis(t("元/件", "CNY/pc")),
        series: [{
          name: t("净报价", "Net Price"), type: "line", showSymbol: true, itemStyle: { color: chartBrand() },
          data: years.map(function (y) {
            var n = c.net && !blank(c.net[y]) ? num(c.net[y]) : null;
            return n == null ? null : pt(n, yuanAmt(n));
          })
        }]
      }, 280);
    }
    if (tab === "rev") {
      return chartPaper(t("收入", "Revenue"), "s1-rev", {
        tooltip: Object.assign({ trigger: "axis", formatter: tipFmt }, chartTip()),
        legend: chartLegend([t("收入", "Revenue")]),
        grid: grid,
        xAxis: catAxis(cats, xName),
        yAxis: valueAxis(t("千元", "k CNY")),
        series: [{
          name: t("收入", "Revenue"), type: "bar", itemStyle: { color: chartBrand() }, barMaxWidth: 28,
          data: years.map(function (y) {
            var n = c.revenue && !blank(c.revenue[y]) ? num(c.revenue[y]) : 0;
            return pt(n, kYuan(n));
          })
        }]
      }, 280);
    }
    return chartPaper(t("量纲", "Volume"), "s1-vol", {
      color: [chartBrand(), chartGreen()],
      tooltip: Object.assign({ trigger: "axis", formatter: tipFmt }, chartTip()),
      legend: chartLegend([t("客户量", "Customer"), t("内部量", "Internal")]),
      grid: grid,
      xAxis: catAxis(cats, xName),
      yAxis: valueAxis(t("千件", "k pcs")),
      series: [
        { name: t("客户量", "Customer"), type: "bar", data: years.map(function (y) { var n = num(v.customer && v.customer[y]); return pt(n, thou(n) + " " + t("千件", "k pcs")); }) },
        { name: t("内部量", "Internal"), type: "bar", data: years.map(function (y) { var n = num(c.internal && c.internal[y]); return pt(n, thou(n) + " " + t("千件", "k pcs")); }) }
      ]
    }, 280);
  }
  function volumeMeta(p, v, years) {
    var ccy = quoteCcy(p);
    var base = blank(v.basePrice) ? "—" : (v.basePrice + (ccy ? " " + ccy : ""));
    var bits = [
      t("周产能", "Weekly capacity") + " " + esc(show(v.capWeekDefault)),
      t("年工作周", "Work weeks") + " " + esc(show(v.weeksDefault)),
      t("基价", "Base price") + " " + esc(base)
    ];
    var capOver = yearBits(years, v.capWeek);
    var wkOver = yearBits(years, v.weeks);
    var ltaB = yearBits(years, v.ltaBase);
    var ltaN = yearBits(years, v.ltaNet);
    var extra = "";
    if (capOver) extra += " · " + t("周产能分年", "Capacity by year") + " " + esc(capOver);
    if (wkOver) extra += " · " + t("工作周分年", "Weeks by year") + " " + esc(wkOver);
    if (ltaB) extra += " · " + t("基价年降%", "LTA % on base") + " " + esc(ltaB);
    if (ltaN) extra += " · " + t("净报价年降%", "LTA % on net") + " " + esc(ltaN);
    return '<p class="look-meta mist">' + bits.join(" · ") + extra + "</p>";
  }
  function pctShown(v, years) {
    var map = {};
    (years || []).forEach(function (y) {
      var raw = yearGet(v.internalPct, y);
      if (raw != null) map[y] = raw;
      else if (!blank(v.internalPctDefault)) map[y] = v.internalPctDefault;
    });
    return map;
  }
  function volumeLookTab(p, tab) {
    var pack = volPack(p);
    var v = pack.v;
    var years = pack.years;
    var c = pack.c;
    var title = tab === "price" ? t("单价", "Price") : (tab === "rev" ? t("收入", "Revenue") : t("量纲", "Volume"));
    var body = "";
    var M = modelOf(p);
    var pr = M.price;
    if (tab === "price") {
      var sh = moduleSheet(bag(p.id), "price", M);
      body = sh ? sheetMatrix(sh, function (r) { return r.key !== "cust" && r.key !== "int"; }) : lookEmpty();
    } else if (tab === "rev") {
      var revRows = [
        { label: t("基价收入", "Base Price Revenue"), map: fmtMap(pr.baseRev), total: "sum" },
        { label: t("年降（返还）", "LTA (Giveback)"), map: fmtMap(pr.ltaRev), total: "sum" },
        { label: t("年降对毛报价收入的影响", "Effect LTA on Gross Quotes SP Revenue"), map: fmtMap(pr.effectRev), total: "sum" }
      ].concat(AMORT_KEYS.map(function (key, i) {
        return { label: t(AMORT_LABELS[i][1], AMORT_LABELS[i][0]), map: fmtMap(pr.amortRev[key]), total: "sum" };
      })).concat([
        { label: t("收入合计", "Total Revenue"), map: fmtMap(pr.revenue, intStr), result: true, total: "sum" },
        { label: "TTO", map: fmtMap(pr.tto), result: true, total: "sum" }
      ]);
      body = yearMatrixTable(years, revRows);
    } else {
      body = yearMatrixTable(years, [
        { label: t("客户计划量纲", "Customer Planning Volume"), map: v.customer, total: "sum", int: true },
        { label: t("内部量纲比例", "Internal Planning Volume %"), map: pctShown(v, years) },
        { label: t("内部计划量纲", "Internal Planning Volume"), map: c.internal, calc: true, total: "sum", int: true },
        { label: t("累计内部计划量纲", "Cumulative Internal Planning Volume"), map: c.cumulative, calc: true, total: "max", int: true },
        { label: t("最大产能计划量纲", "Max Capacity Planning Volume"), map: c.maxCap, calc: true, total: "sum", int: true }
      ]);
    }
    var which = tab === "price" || tab === "rev" ? tab : "vol";
    return '<article class="sheet look-card">' + lookHead(p, 2, tab, title) + volumeMeta(p, v, years) + s1ResultChart(which, years, v, c) + body + "</article>";
  }
  function sheetMatrix(sh, keys) {
    var rows = sh.rows.filter(function (r) { return r.group || (r.map && (!keys || keys(r))); });
    rows = rows.filter(function (r, i) { return !r.group || (rows[i + 1] && !rows[i + 1].group); });
    return yearMatrixTable(sh.years, rows.map(function (r) {
      var label = sheetLabel(r.en, r.zh);
      if (r.group) return { group: true, label: label + (r.unit ? " · " + r.unit : "") };
      return { label: label, level: r.level, map: fmtMap(r.map, r.kind === "int" ? intStr : money2), result: r.total, total: "fixed", fixed: sheetVal(r.value, r.kind) };
    }), { totalLabel: sh.big ? t("合计", "Total") : t("加权平均", "Avg. (weighted)") });
  }
  function withK(p, zh, en) {
    var c = quoteCcy(p) || "CNY";
    return t(zh, en) + " · k " + c;
  }
  function lookEmpty() { return '<p class="hint">' + t("还没有可计算的数据。", "Nothing to calculate yet.") + "</p>"; }
  function lookMaterial(p) {
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "material", M);
    if (!sh) return lookEmpty();
    var inv = M.material.invest.map(function (x) { return { label: x.name, cells: [money2(x.cash), money2(x.amort)] }; });
    inv.push({ label: t("一次性合计", "Lump sum amount"), cells: [sumShown(inv.map(function (r) { return r.cells[0]; })), sumShown(inv.map(function (r) { return r.cells[1]; }))], result: true });
    return lookBlock(withCcy(p, "按年采购成本", "Total Purchase Cost per year"), sheetMatrix(sh))
      + lookBlock(withK(p, "投资汇总", "Investment summary"), plainTable([t("行", "Item"), t("现金", "Cash Investment"), t("摊销", "Amortization")], inv));
  }
  function lookLabor(p) {
    var f = ((bag(p.id) || {}).labor) || {};
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "labor", M);
    if (!sh) return lookEmpty();
    var L2 = M.labor;
    var brief = L2.ops.filter(function (x) { return x.ok; }).map(function (x) {
      return esc(x.o.name) + " · " + t("人数", "Operators") + " " + esc(show(x.o.operators)) + " · " + t("秒", "Seconds") + " " + esc(show(x.o.seconds));
    }).join(" · ");
    var meta = "Plant Uplift " + esc(L2.uplift) + "% · OEE " + esc(L2.oee) + "% · " + t("班次", "Shifts") + " " + esc(show(f.shifts));
    return '<p class="look-meta mist">' + meta + (brief ? "<br>" + brief : "") + "</p>"
      + lookBlock(withCcy(p, "装配成本", "Assembly cost"), sheetMatrix(sh))
      + lookBlock(t("现场服务", "On-site service"), '<p class="hint">' + esc(t("现场服务不计入装配成本合计。", "On-site service is not part of Total Assembly Cost.")) + "</p>" + yearMatrixTable(M.span, [
        { label: t("系数", "Factor"), map: f.factor },
        { label: t("每人年成本", "Annual Cost/FTE"), map: f.fte },
        { label: t("现场服务单件", "On-site Service at Customer per unit"), map: fmtMap(L2.onsite), calc: true }
      ]));
  }
  function capexKpis(c) {
    return [
      ["Total Capital Equipment/investment", c.all.total],
      ["New Investment", c.all.total - c.all.reuse],
      ["Re-use (no cash)", c.all.reuse],
      ["Total Program Generic", c.generic.total],
      ["Total Program Specific", c.specific.total],
      ["Total Idle Equipment", c.idle.total]
    ].map(function (pair) {
      return '<article class="kpi"><div class="mist">' + esc(pair[0]) + '</div><div class="mono">' + esc(c.ok ? money2(pair[1]) : "—") + "</div></article>";
    }).join("");
  }
  function lookCapex(p) {
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "capex", M);
    if (!sh) return lookEmpty();
    return '<div class="kpi-row">' + capexKpis(M.capex) + "</div>" + lookBlock(withK(p, "按年设备", "Capital equipment by year"), sheetMatrix(sh));
  }
  function lookDev(p) {
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "dev", M);
    if (!sh) return lookEmpty();
    var d = M.dev;
    var hours = d.roles.concat(d.direct.filter(function (x) { return !x.calc; })).map(function (x) { return { label: x.name, map: fmtMap(x.hours, intStr), total: "sum", int: true }; });
    hours.push({ label: t("研发合计", "Total Development"), map: fmtMap(d.hours, intStr), result: true, total: "sum", int: true });
    return lookBlock(t("研发小时", "Development hours"), yearMatrixTable(M.years, hours))
      + lookBlock(withK(p, "研发成本", "Development cost"), sheetMatrix(sh));
  }
  function lookReimb(p) {
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "reimb", M);
    if (!sh) return lookEmpty();
    var r = M.reimb;
    var life = r.cats.map(function (c) {
      return { label: c.name, cells: [money2(c.cost), c.type || c.raw, money2(c.cash), money2(c.piece), intStr(c.pieces), intStr(c.notReimb), money2(c.total), money2(c.covered)] };
    });
    life.push({ label: t("合计", "Total"), cells: [money2(r.cost), "—", "—", "—", "—", "—", money2(r.total), money2(r.total - r.cost)], result: true });
    return lookBlock(withK(p, "全周期", "Lifetime"), plainTable(
      [t("类别", "Cost Category"), "Total Cost", "Type of Reimbursement", "Cash Reimbursement", "Piece Price amortization", "Reimbursed Pieces", "Not reimbursed pieces", "Total Reimbursement", "Cost Covered"],
      life
    )) + lookBlock(withK(p, "按年", "By year"), sheetMatrix(sh));
  }
  function lookPre(p) {
    var M = modelOf(p);
    var sh = moduleSheet(bag(p.id), "pre", M);
    if (!sh) return lookEmpty();
    var x = M.pre;
    var rows = x.accounts.map(function (a) { return { label: a.name, cells: [money2(a.lump), money2(a.capex), money2(a.pnl)] }; });
    rows.push({ label: t("投产预算合计", "Total Lump Sum Launch Budget"), cells: [money2(x.total), money2(x.capex), money2(x.pnl)], result: true });
    var cap = fmtMap(x.monthCap);
    var pnl = fmtMap(x.monthPnl);
    return lookBlock(withK(p, "投产前科目", "Pre-launch accounts"), plainTable([t("科目", "Account"), "TOTAL", "CAPEX", "P&L"], rows))
      + lookBlock(withK(p, "按年", "By year"), sheetMatrix(sh))
      + (x.months.length ? lookBlock(withK(p, "月度预算", "Monthly budget"), yearMatrixTable(x.months, [
        { label: "CAPEX", map: cap, total: "sum" },
        { label: "P&L", map: pnl, total: "sum" },
        { label: t("合计", "Total"), map: addMaps(x.months, [cap, pnl]), result: true, total: "sum" }
      ], { head: t("行", "Item") })) : "");
  }
  function lookCons(p) {
    var f = ((bag(p.id) || {}).cons) || {};
    var c = modelOf(p).cons;
    var rows = f.rows || [];
    var body = c.rows.map(function (x) {
      var r = x.r;
      return "<tr><td>" + esc(show(r.code)) + "</td><td>" + esc(show(r.name)) + "</td><td class=\"num mono\">" + esc(show(r.qty)) + "</td><td>" + esc(show(r.uom)) + "</td><td class=\"num mono\">" + esc(show(r.price)) + "</td><td>" + esc(show(r.supplier)) + "</td><td class=\"num mono\">" + esc(x.total == null ? "—" : money2(x.total)) + "</td></tr>";
    }).join("");
    var head = "<tr><th>Item Code</th><th>Item Name</th><th class=\"num\">Quantity</th><th>Unit of Measure</th><th class=\"num\">Unit Price</th><th>Supplier Name</th><th class=\"num\">Total Cost</th></tr>";
    var top = '<tr class="is-result"><th class="sticky" colspan="6">' + esc(t("辅料合计", "Manufacturing consumables Total")) + '</th><td class="num mono">' + esc(c.ok ? money2(c.total) : "—") + "</td></tr>";
    var empty = rows.length ? "" : '<p class="hint">' + esc(t("还没有辅料行。", "No consumable rows yet.")) + "</p>";
    return lookBlock(withCcy(p, "辅料清单", "Manufacturing consumables"), '<div class="year-scroll look-matrix"><table class="sheet-table">' + head + top + body + "</table></div>" + empty);
  }
  function lookShip(p) {
    var sh = moduleSheet(bag(p.id), "ship");
    if (!sh) return lookEmpty();
    return lookBlock(withCcy(p, "物流", "SCM"), sheetMatrix(sh));
  }
  function moduleLook(p, meta) {
    if (!meta) return "";
    if (meta.id === "material") return lookMaterial(p);
    if (meta.id === "labor") return lookLabor(p);
    if (meta.id === "capex") return lookCapex(p);
    if (meta.id === "dev") return lookDev(p);
    if (meta.id === "reimb") return lookReimb(p);
    if (meta.id === "pre") return lookPre(p);
    if (meta.id === "cons") return lookCons(p);
    if (meta.id === "ship") return lookShip(p);
    return moduleDetail(p, meta, true);
  }
  /** 成本构成系列色：走 --stage-*，切主题后整盘换色；不用 --lower/--higher，避免和涨跌语义抢色。 */
  function costPalette() {
    return [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return stageColor(i); });
  }
  function costTip(name, amt, pct) {
    return "<div style=\"font-weight:600;margin-bottom:4px\">" + esc(name) + "</div>"
      + esc(amt) + "<br/>" + esc(t("占单件成本 ", "Share of unit cost ")) + esc(pct);
  }
  function costBars(p) {
    var rows = modulesForRole().map(function (m, i) {
      return { name: m.name, en: m.en, n: moduleMoney(p, m), i: i };
    });
    rows.sort(function (a, b) {
      var av = a.n == null ? -Infinity : a.n;
      var bv = b.n == null ? -Infinity : b.n;
      if (av !== bv) return bv - av;
      return a.i - b.i;
    });
    var sum = 0;
    var any = false;
    rows.forEach(function (r) {
      if (r.n == null) return;
      any = true;
      sum += r.n;
    });
    function pctOf(n) {
      if (n == null || !sum) return "—";
      return (Math.round(n / sum * 1000) / 10).toFixed(1) + "%";
    }
    function labelOf(r) { return isEn() ? r.en : r.name; }
    function colorAt(r) { return stageColor(r.i); }
    var sliceStroke = chartBg();
    var guide = chartMist();
    var barOpt = {
      color: costPalette(),
      tooltip: Object.assign({
        trigger: "item",
        formatter: function (item) {
          var d = (item && item.data) || {};
          return costTip(item.name || "", d.tip || "—", d.pct || "—");
        }
      }, chartTip()),
      grid: { left: 4, right: 112, top: 8, bottom: 8, containLabel: true },
      xAxis: valueAxis(t("元", "CNY")),
      yAxis: catAxis(rows.map(labelOf), {
        inverse: true,
        axisLabel: { width: 84, overflow: "truncate", margin: 12 }
      }),
      series: [{
        type: "bar",
        barMaxWidth: 14,
        barCategoryGap: "46%",
        data: rows.map(function (r) {
          var v = r.n == null ? 0 : r.n;
          return pt(v, r.n == null ? "—" : yuanAmt(r.n), {
            name: labelOf(r),
            pct: pctOf(r.n),
            itemStyle: { color: colorAt(r) }
          });
        }),
        label: {
          show: true,
          position: "right",
          distance: 8,
          fontFamily: monoFont(),
          fontSize: 11,
          lineHeight: 14,
          color: chartInk(),
          formatter: function (item) { return item.data && item.data.tip ? item.data.tip : ""; }
        }
      }]
    };
    var pieOpt = {
      color: costPalette(),
      tooltip: Object.assign({
        trigger: "item",
        formatter: function (item) {
          var d = (item && item.data) || {};
          return costTip(item.name || "", d.tip || "—", d.pct || "—");
        }
      }, chartTip()),
      series: [{
        type: "pie",
        radius: ["46%", "68%"],
        center: ["50%", "52%"],
        avoidLabelOverlap: true,
        minShowLabelAngle: 0,
        labelLayout: { hideOverlap: false, moveOverlap: "shiftY" },
        label: {
          show: true,
          position: "outside",
          fontSize: 12,
          lineHeight: 16,
          color: chartInk(),
          formatter: function (item) {
            var d = (item && item.data) || {};
            return (item.name || "") + "\n" + (d.pct || "—");
          }
        },
        labelLine: {
          show: true,
          length: 12,
          length2: 10,
          smooth: false,
          lineStyle: { color: guide, width: 1 }
        },
        itemStyle: {
          borderColor: sliceStroke,
          borderWidth: 2
        },
        emphasis: {
          focus: "none",
          scale: true,
          scaleSize: 6,
          itemStyle: { borderColor: sliceStroke, borderWidth: 2 }
        },
        blur: { itemStyle: { opacity: 1 } },
        data: rows.map(function (r) {
          var v = r.n == null || r.n < 0 ? 0 : r.n;
          return {
            name: labelOf(r),
            value: v,
            tip: r.n == null ? "—" : yuanAmt(r.n),
            pct: pctOf(r.n),
            itemStyle: { color: colorAt(r), borderColor: sliceStroke, borderWidth: 2 }
          };
        })
      }]
    };
    return '<section class="chart-paper cost-overview"><h3>' + t("成本构成", "Cost Breakdown") + "</h3>"
      + '<div class="cost-split"><div class="cost-bars">' + putChart("cost-compose", barOpt, 336) + "</div>"
      + '<div class="cost-pie">' + putChart("cost-pie", pieOpt, 400) + "</div></div>"
      + '<p class="mono cost-unit">' + t("单件成本 ", "Unit Cost ") + esc(any ? yuanAmt(sum) : "—") + "</p></section>";
  }
  function moduleLookCard(p, meta) {
    var f = bag(p.id)[meta.id] || {};
    var st = moduleStats(meta, f);
    var pct = st.total ? Math.round(100 * st.filled / st.total) : 0;
    var gaps = moduleGaps(meta, f);
    var money = moduleMoney(p, meta);
    var gapText = gaps.length ? t("缺 " + gaps.length + " 项", gaps.length + " missing") : t("已齐", "Complete");
    return '<article class="mod-card is-clickable" data-act="look-mod" data-mod="' + esc(meta.id) + '" tabindex="0" role="button"><div class="mod-top">' + ringSvg(pct, { size: 36, stroke: 3 }) + '<div><h3>' + esc(modName(meta)) + "</h3>" + (isEn() ? "" : '<p class="en">' + esc(meta.en) + "</p>") + "</div>" + cornerFill("#/p/" + p.id + "/in/s2/" + meta.id, t("填写", "Edit")) + "</div><p>" + esc(gapText) + '</p><p class="mono">' + t("合计 ", "Total ") + esc(money == null ? "—" : money2(money)) + "</p></article>";
  }
  function profitSvg(series) {
    var years = [];
    series.forEach(function (s) {
      (s.points || []).forEach(function (pt) {
        if (years.indexOf(pt.y) < 0) years.push(pt.y);
      });
    });
    years.sort(function (a, b) { return a - b; });
    if (!years.length) return "";
    var vals = [0];
    series.forEach(function (s) { (s.points || []).forEach(function (pt) { vals.push(pt.v); }); });
    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    if (min === max) { min -= 1; max += 1; }
    var w = 720;
    var h = 280;
    var padL = 58;
    var padR = 16;
    var padT = 26;
    var padB = 44;
    var mono = "JetBrains Mono, ui-monospace, monospace";
    function xOf(i) {
      if (years.length <= 1) return padL + (w - padL - padR) / 2;
      return padL + i * (w - padL - padR) / (years.length - 1);
    }
    function yOf(v) { return padT + (max - v) / (max - min) * (h - padT - padB); }
    var zero = yOf(0);
    var plotB = h - padB;
    var ticks = [0, 1, 2, 3].map(function (i) { return min + (max - min) * i / 3; });
    var axis = ticks.map(function (v) {
      var y = yOf(v);
      return '<line x1="' + (padL - 4) + '" y1="' + y.toFixed(1) + '" x2="' + padL + '" y2="' + y.toFixed(1) + '" stroke="#6b6b66" />'
        + '<text x="' + (padL - 8) + '" y="' + y.toFixed(1) + '" text-anchor="end" dominant-baseline="middle" font-size="11" font-family="' + mono + '" fill="#6b6b66">' + esc(String(Math.round(v))) + "</text>";
    }).join("");
    var drawn = series.map(function (s) {
      var d = (s.points || []).map(function (pt, i) {
        var xi = years.indexOf(pt.y);
        return (i ? "L" : "M") + xOf(xi).toFixed(1) + "," + yOf(pt.v).toFixed(1);
      }).join(" ");
      return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />';
    }).join("");
    var marks = [];
    series.forEach(function (s, si) {
      (s.points || []).forEach(function (pt) {
        marks.push({
          si: si,
          year: pt.y,
          x: xOf(years.indexOf(pt.y)),
          py: yOf(pt.v),
          text: String(Math.round(pt.v)),
          color: s.color,
          above: si === 0
        });
      });
    });
    var grouped = {};
    marks.forEach(function (lb) {
      var k = String(lb.year);
      if (!grouped[k]) grouped[k] = [];
      grouped[k].push(lb);
    });
    Object.keys(grouped).forEach(function (k) {
      var up = null;
      var dn = null;
      grouped[k].forEach(function (lb) { if (lb.above) up = lb; else dn = lb; });
      var lift = 12;
      if (up && dn && Math.abs(up.py - dn.py) < 22) lift = 20;
      if (up) up.ly = Math.max(13, up.py - lift);
      if (dn) dn.ly = Math.min(plotB - 4, dn.py + lift);
    });
    var dots = marks.map(function (lb) {
      return '<g class="pt" data-year="' + lb.year + '"><circle cx="' + lb.x.toFixed(1) + '" cy="' + lb.py.toFixed(1) + '" r="4" data-r="4" fill="' + lb.color + '" stroke="#fff" stroke-width="1.5" /></g>';
    }).join("");
    var valueTexts = marks.map(function (lb) {
      var base = lb.above ? "" : ' dominant-baseline="hanging"';
      return '<text x="' + lb.x.toFixed(1) + '" y="' + lb.ly.toFixed(1) + '" text-anchor="middle" font-size="11" font-family="' + mono + '" fill="' + lb.color + '"' + base + ">" + esc(lb.text) + "</text>";
    }).join("");
    var yearTexts = years.map(function (yr, i) {
      return '<text x="' + xOf(i).toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="11" fill="#6b6b66">' + yr + "</text>";
    }).join("");
    var byYear = {};
    series.forEach(function (s) {
      (s.points || []).forEach(function (pt) {
        var k = String(pt.y);
        if (!byYear[k]) byYear[k] = [];
        byYear[k].push({ name: s.label, v: String(Math.round(pt.v)), color: s.color });
      });
    });
    var span = years.length <= 1 ? (w - padL - padR) : (w - padL - padR) / (years.length - 1);
    var hits = years.map(function (yr, i) {
      var x = xOf(i);
      var hw = Math.max(22, span * 0.7);
      var hx = Math.max(padL, Math.min(w - padR - hw, x - hw / 2));
      return '<rect class="yr-hit" x="' + hx.toFixed(1) + '" y="' + padT + '" width="' + hw.toFixed(1) + '" height="' + (plotB - padT).toFixed(1) + '" fill="transparent" data-year="' + yr + '" data-x="' + x.toFixed(1) + '" data-rows="' + esc(JSON.stringify(byYear[String(yr)] || [])) + '" />';
    }).join("");
    return '<svg class="profit-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(t("年度盈利（千元）", "Annual profit (k CNY)")) + '">'
      + '<line class="yr-guide" y1="' + padT + '" y2="' + plotB + '" stroke="#1a1a18" stroke-opacity="0.35" stroke-dasharray="3 3" visibility="hidden" />'
      + '<line x1="' + padL + '" y1="' + zero.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + zero.toFixed(1) + '" stroke="rgba(23,25,27,0.28)" />'
      + axis + drawn + dots + valueTexts + yearTexts + hits + "</svg>";
  }
  function curveBlock(series) {
    if (!series.length) return "";
    var legend = series.map(function (s) {
      var from = s.from && s.from !== "—" ? t("从 " + s.from + " 年开始盈利", "Profitable from " + s.from) : t("还没有为正的年份", "No positive year yet");
      return '<span class="curve-key"><i style="background:' + s.color + '"></i>' + esc(s.label) + " · " + esc(from) + "</span>";
    }).join("");
    return '<section class="curve-box curve-live"><h3>' + t("年度盈利（千元）", "Annual Profit (k CNY)") + "</h3>" + profitSvg(series) + '<div class="curve-tip" hidden></div><p class="curve-legend">' + legend + "</p></section>";
  }
  function pointsOf(profit) {
    return (profit.years || []).map(function (y) { return { y: Number(y.y), v: num(y.profitK) }; });
  }
  function stageBody(p, stage, editing) {
    var tab = activeTab(stage);
    if (stage === 0) return editing ? prepForm(p, tab) : prepLookTab(p, tab);
    if (stage === 1) {
      if (editing) return roleBoard(p, stageOf(p) <= 1);
      return '<article class="sheet look-card">' + lookHead(p, 1, tab, t("角色指派", "Roles")) + roleBoard(p, false) + "</article>";
    }
    if (stage === 2) return editing ? volumeForm(p, tab) : volumeLookTab(p, tab);
    if (stage === 3) return pmEditor(p, "pm1");
    if (stage === 5) return pmEditor(p, "pm2");
    if (stage === 4) {
      if (tab === "overview" || !tab) {
        var head = editing ? '<div class="card-top"><h2>' + t("二阶段模块", "Stage 2 Modules") + "</h2></div>" : lookHead(p, 4, "overview", t("二阶段模块", "Stage 2 Modules"));
        var mine = modulesForRole();
        var emptyMods = !mine.length ? '<p class="empty">' + t("当前角色没有可编辑的成本模块。", "No cost modules for this role.") + "</p>" : "";
        return '<div class="stage4-entry">' + head + emptyMods + (mine.length ? costBars(p) : "") + "</div>";
      }
      var metaGate = Q.costModules.filter(function (m) { return m.id === tab; })[0];
      if (!metaGate || !canAccessModule(metaGate)) {
        return '<p class="empty">' + t("当前角色无权查看该成本模块。", "This role cannot access this cost module.") + "</p>";
      }
      if (editing) return moduleForm(p, tab);
      var meta = metaGate;
      if (!meta) return '<p class="empty">' + t("没有这一模块。", "Module not found.") + "</p>";
      var f = bag(p.id)[meta.id] || {};
      var gaps = moduleGaps(meta, f);
      var status = gaps.length ? t("缺 " + gaps.length + " 项", gaps.length + " missing") : t("已齐", "Complete");
      return '<article class="sheet look-card">' + lookHead(p, 4, tab, modName(meta))
        + (isEn() ? "" : '<p class="en">' + esc(meta.en) + "</p>")
        + '<p class="mono">' + esc(status) + "</p>"
        + moduleLook(p, meta) + "</article>";
    }
    if (stage === 6) return profitView(p, tab);
    return (editing ? "" : lookHead(p, 7, tab, t("报价结论", "Quotation"))) + quoteView(p, editing);
  }
  function panel(p, stage) {
    var future = stage > stageOf(p);
    var note = future ? '<p class="hint">' + t("尚未到达这一阶段，可先查看（空数据也正常）。", "This stage is ahead — viewing is allowed; empty data is fine.") + "</p>" : "";
    return note + tabBar(p, stage) + '<div class="tab-panel">' + stageBody(p, stage, false) + "</div>" + (future ? "" : confirmBar(p, stage));
  }
  function viewProject() {
    var p = project(S.projectId);
    if (!p) return viewTodo();
    return frame(p, panel(p, S.look));
  }
  function dockConfirm(p, stage) {
    if (stage !== stageOf(p)) return "";
    if (stage === 0 || stage === 1) {
      var n = stageGapCount(p.id, stage);
      if (n === 0) return '<button type="button" class="btn btn-primary" data-act="confirm-stage" data-next="' + (stage + 1) + '">' + t("确认本阶段", "Confirm Stage") + "</button>";
      return '<button type="button" class="btn btn-primary" disabled title="' + esc(t("补齐缺项后才能确认", "Fill the missing items to confirm")) + '">' + t("确认本阶段 · 缺 " + n + " 项", "Confirm Stage · " + n + " missing") + "</button>";
    }
    if (stage === 4) return '<button type="button" class="btn btn-primary" data-act="enter-pm2">' + t("进入 PM 确认 2", "Enter PM Gate 2") + "</button>";
    return "";
  }
  function inputFrame(p, inner) {
    var reveal = S._reveal === "rise" && !reducedMotion() ? " is-revealing" : "";
    S._reveal = "";
    var stage = KIND[S.inputKind];
    if (stage == null) stage = stageOf(p);
    var cur = stageOf(p);
    var past = stage < cur;
    var list = leafList(p, stage).filter(function (lf) { return lf.stage === stage; });
    var idx = leafIndex(list, S.inputKind, S.tab || defaultTab(S.inputKind));
    var leaf = curLeaf(p);
    var title = leaf ? leaf.name : stageLabel(Q.stages[stage]);
    var pct = stagePct(p.id, stage);
    var nGaps = stageGapCount(p.id, stage);
    var tag = past ? '<span class="in-tag is-ro">' + t("只读", "Read only") + "</span>" : '<span class="in-tag">' + t("填写中", "Editing") + "</span>";
    var stageNote = past
      ? t("这一阶段已过，只能查看", "This stage is behind you. View only.")
      : (nGaps ? t("本阶段缺 " + nGaps + " 项", nGaps + " missing in this stage") : t("本阶段已齐", "This stage is complete"));
    var actions = '<span class="in-note in-gap">' + esc(stageNote) + "</span>"
      + '<button type="button" class="btn btn-sm" data-act="overlay" data-overlay="log">' + t("推进记录", "Activity Log") + "</button>"
      + (past ? '<button type="button" class="btn btn-sm" data-act="rollback-to" data-stage="' + stage + '">' + t("回退到这一阶段", "Roll back to this stage") + "</button>" : "")
      + '<button type="button" class="btn btn-sm" data-act="go" data-hash="#/p/' + p.id + "/s/" + Math.min(stage, cur) + '">' + t("查看结果", "View results") + "</button>";
    var gapRow = "";
    if (leaf && !past && leaf.gaps.length) {
      var gapKey = p.id + ":" + S.inputKind + ":" + (S.tab || "");
      var gapOpen = !!(S.ui && S.ui.gapLeaf === gapKey);
      var gapRows = leaf.gaps.map(function (g, i) {
        return '<li><button type="button" class="gap-item" data-act="gap-focus" data-i="' + i + '"><i class="mark" aria-hidden="true"></i><span>' + esc(gapText(g.label)) + "</span></button></li>";
      }).join("");
      gapRow = '<div class="gap-row"><button type="button" class="gap-toggle" data-act="gap-toggle" data-key="' + esc(gapKey) + '" aria-expanded="' + (gapOpen ? "true" : "false") + '">'
        + esc(t("本块缺 " + leaf.gaps.length + " 项", leaf.gaps.length + " missing in this block"))
        + "</button>" + (gapOpen ? '<ul class="gap-list">' + gapRows + "</ul>" : "") + "</div>";
    }
    var head = '<header class="inws-head"><div class="inws-id">' + tag + "<h1>" + esc(p.short) + '</h1><span class="code">' + esc(p.code) + "</span>" + verControl(p)
      + '<span class="due-line">' + t("截止 ", "Due ") + dueBadge(p.due, false, quoteSettled(p) || stage >= 7) + '</span><span class="in-stage">' + esc(stageLabel(Q.stages[stage])) + '</span><div class="actions">' + actions + "</div></div>"
      + '<div class="inws-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + t("本阶段完成度", "Stage completion") + '"><span class="in-pct mono">' + pct + '%</span><span class="in-bar"><i style="width:' + pct + '%"></i></span></div>'
      + gapRow + "</header>";
    var volSticky = stage === 4 && !past
      ? '<div class="vol-sticky">' + volCardsHtml(p) + volFoldHtml(p) + "</div>"
      : "";
    var prev = idx > 0 ? list[idx - 1] : null;
    var next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    function nav(lf, dir) {
      var label = dir < 0 ? t("上一块", "Previous") : t("下一块", "Next");
      if (!lf) return '<button type="button" class="btn dock-nav" disabled>' + (dir < 0 ? ico("chev") : "") + "<span>" + label + "</span>" + (dir > 0 ? ico("chev") : "") + "</button>";
      return '<button type="button" class="btn dock-nav is-' + (dir < 0 ? "prev" : "next") + '" data-act="go" data-hash="' + lf.hash + '" title="' + esc(lf.name) + '">' + (dir < 0 ? ico("chev") : "") + "<span>" + label + '<em>' + esc(lf.name) + "</em></span>" + (dir > 0 ? ico("chev") : "") + "</button>";
    }
    var hasStageTabs = stageTabs(stage).length > 1;
    var dockNav = hasStageTabs ? "" : nav(prev, -1) + nav(next, 1);
    var dock = '<footer class="inws-dock"><div class="dock-in' + (hasStageTabs ? " is-solo" : "") + '">' + dockNav
      + '<span class="saved' + (S._flash ? " is-flash" : "") + '" role="status" aria-live="polite"><i aria-hidden="true"></i>' + t("已保存", "Saved") + "</span>"
      + '<div class="dock-confirm">' + dockConfirm(p, stage) + "</div></div></footer>";
    var tabsHtml = hasStageTabs ? tabBar(p, stage) : "";
    var leafTitle = hasStageTabs ? "" : '<h2 class="leaf-title">' + esc(title) + "</h2>";
    return '<div class="inws">' + head + volSticky + '<div class="inws-cols"><section class="main inws-main' + reveal + (past ? " is-readonly" : "") + '" aria-label="' + esc(title) + '">' + leafTitle + tabsHtml + '<div class="inws-scroll">' + inner + "</div></section></div>" + dock + "</div>";
  }
  function viewInput() {
    if (S._inEmpty) return '<div class="todo-list"><p class="empty">' + t("这一身份此刻没有任务。", "No pending tasks for this role.") + "</p></div>";
    var p = project(S.projectId);
    if (!p) return viewTodo();
    var stage = KIND[S.inputKind];
    if (stage == null) return inputFrame(p, '<p class="empty">' + t("没有这一页。", "This page does not exist.") + "</p>");
    return inputFrame(p, '<div class="tab-panel">' + stageBody(p, stage, true) + "</div>");
  }

  function takeSide(key) {
    var bits = String(key || "").split("@");
    var p = project(bits[0]);
    var v = p && versionsOf(p).filter(function (item) { return item.id === bits[1]; })[0];
    return { key: key, p: p, v: v };
  }
  function sideLabel(side) {
    if (!side.p || !side.v) return t("未选", "Unselected");
    return side.p.short + " " + side.v.label;
  }
  function tone(a, b, isLeft) {
    if (a == null || b == null || isNaN(Number(a)) || isNaN(Number(b)) || Number(a) === Number(b)) return "";
    var leftHi = Number(a) > Number(b);
    return (isLeft ? leftHi : !leftHi) ? "num-hi" : "num-lo";
  }
  function sideCard(which, title) {
    var side = takeSide(S.compare[which]);
    var ver = side.p ? verControl(side.p, { ver: side.v, change: "side-ver", which: which }) : "";
    var id = !side.p
      ? '<button type="button" class="cmp-name" data-act="open-picker" data-which="' + which + '">' + t("未选", "Unselected") + "</button>"
      : '<button type="button" class="cmp-name" data-act="open-picker" data-which="' + which + '">' + esc(side.p.short) + "</button>"
        + '<span class="code">' + esc(side.p.code) + "</span>";
    return '<div class="cmp-side' + (which === "right" ? " is-current" : " is-base") + '">'
      + '<span class="cmp-side-lab">' + esc(title) + "</span>"
      + '<span class="cmp-side-id">' + id + "</span>"
      + ver
      + "</div>";
  }
  function pickerOverlay() {
    if (S.view !== "compare" || !S.picker) return "";
    var which = S.picker;
    var items = Q.projects.map(function (p) {
      return '<button type="button" class="proj-pick" data-act="pick-project" data-which="' + which + '" data-pid="' + p.id + '"><b>' + esc(p.name) + '</b><span class="code">' + esc(p.code) + '</span><span class="stage-badge">' + esc(stageLabel(Q.stages[liveStage(p)])) + "</span></button>";
    }).join("");
    return '<div class="overlay" data-act="close-picker"><div class="overlay-card pick-pop" role="dialog" aria-modal="true" aria-label="' + t("选择项目", "Select Project") + '"><h2>' + t("选择项目", "Select Project") + '</h2><div class="pick-list">' + items + "</div></div></div>";
  }
  function blankTag() {
    return '<span class="blank-tag">' + t("未填", "Blank") + "</span>";
  }
  function moneyDiff(a, b) {
    var na = parseFloat(a);
    var nb = parseFloat(b);
    if (isNaN(na) || isNaN(nb)) return "—";
    var d = Math.round((nb - na) * 100) / 100;
    return (d > 0 ? "+" : "") + d.toFixed(2);
  }
  function diffPill(lv, rv, kind) {
    if (lv == null || rv == null || blank(lv) || blank(rv) || lv === "—" || rv === "—") return "";
    if (kind === "text") return String(lv) === String(rv) ? "" : '<span class="diff-pill is-chg">' + t("已变更", "Changed") + "</span>";
    var text = moneyDiff(lv, rv);
    if (text === "—") return "";
    var d = parseFloat(text);
    var cls = d < 0 ? "is-lo" : (d > 0 ? "is-hi" : "is-mid");
    if (kind === "int") text = (d > 0 ? "+" : "") + thou(d);
    else if (kind === "pct") text += " " + t("个百分点", "pp");
    else if (kind === "k") text = (d > 0 ? "+" : "") + fmtK(d);
    return '<span class="diff-pill ' + cls + '">' + esc(text) + "</span>";
  }
  function fmtK(n) {
    var s = money2(Math.abs(n)).split(".");
    return (n < 0 ? "-" : "") + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + s[1];
  }
  function sheetVal(v, kind) {
    if (v == null || blank(v)) return "—";
    if (kind === "text") return String(v);
    if (kind === "pct") return money2(v) + "%";
    if (kind === "int") return thou(Math.round(v));
    if (kind === "k") return fmtK(v);
    return money2(v);
  }
  function alignCell(v, sideCls, kind) {
    if (v == null || blank(v) || v === "—") return '<span class="mono mist">—</span>';
    return '<span class="mono ' + sideCls + '">' + esc(sheetVal(v, kind)) + "</span>";
  }
  function sideMetrics(side) {
    if (!side || !side.p || !side.v) return null;
    if (side.v.metrics && (side.v.hasProfit || profitUnlocked(side.p, side.v))) return side.v.metrics;
    var pr = curveOf(side) || illustrateProfit(side.p, side.v.id);
    var b = bag(side.p.id, side.v.id) || {};
    var years = yearsFromBag(b);
    var vol = volumeCalc(Object.assign({}, b.volume || {}, { years: years }), b);
    var hasVol = years.some(function (y) { return !blank(b.volume && b.volume.customer && b.volume.customer[y]); });
    var hasPrice = !blank(b.volume && b.volume.basePrice);
    var unlocked = profitUnlocked(side.p, side.v);
    if (!unlocked && !hasVol && !hasPrice) return null;
    var p0 = pr && pr.years && pr.years.length ? pr.years[0].price : (b.volume && b.volume.basePrice ? b.volume.basePrice : "—");
    return {
      vol: hasVol ? vol.customerTotal : "—",
      price: (hasPrice || (pr && pr.years && pr.years.length)) ? p0 : "—",
      cm: unlocked && pr ? pr.cm : "—",
      ebit: unlocked && pr ? pr.ebit : "—",
      npv: unlocked && pr ? pr.npv : "—",
      pb: unlocked && pr ? pr.pb : "—",
      bep: unlocked && pr ? pr.bep : "—",
      irr: unlocked && pr ? pr.irr : "—"
    };
  }
  var SHEET_NAMES = {
    material: "Material", labor: "Labor_and_Onsite_Service", ship: "SCM", capex: "CAPEX (Production&QA)",
    dev: "Development (PM,R&D)", reimb: "Cost & Reimbursement", pre: "Pre-Launch Costs",
    cons: "Manufacturing consumables", price: "Volume & Price"
  };
  var TOTAL_SHEETS = { capex: 1, dev: 1, reimb: 1, pre: 1 };
  function sheetLabel(en, zh) { return isEn() || !zh ? en : zh; }
  function numOr(v) { return finite(v); }
  function moduleSheet(b, id, M) {
    M = M || Q.calcModel(b || {});
    var mod = M[id];
    if (!mod || !mod.ok) return null;
    var big = !!TOTAL_SHEETS[id];
    var main = big ? "k" : "money";
    var S2 = { id: id, card: mod.card, rows: [], years: M.span, big: big, life: M.life, lump: mod.total, basis: "" };
    function row(key, en, zh, o) {
      o = o || {};
      var r = { key: key, en: en, zh: zh, kind: o.kind || main, map: o.map || null, value: o.value, level: o.level || 0, total: !!o.total, chart: !!o.chart, fields: o.fields || null, onlyYear: !!o.onlyYear };
      if (r.value === undefined) {
        if (!r.map || !Object.keys(r.map).length) r.value = o.zero ? 0 : null;
        else r.value = (o.fold || (big ? "sum" : "avg")) === "sum" ? M.totalOf(r.map) : M.avg(r.map);
      }
      S2.rows.push(r);
      return r;
    }
    function group(key, en, zh, unit) { S2.rows.push({ key: key, en: en, zh: zh, group: true, unit: unit || "" }); }
    function fld(en, zh, value, kind) { return { key: en, en: en, zh: zh, value: value, kind: kind || main }; }
    var kUnit = t("千元", "k CNY");
    if (id === "material") {
      S2.basis = "Total Purchase Cost per year";
      row("purchase", "Total Purchase Cost per year", "按年采购成本合计", { map: mod.purchase, total: true });
      row("cons", "Manufacturing consumables", "制造辅料", { map: mod.cons, level: 1, chart: true });
      row("eng", "Engineering BOM", "工程 BOM", { map: mod.eng, level: 1 });
      row("purchased", "Purchased BOM", "外购 BOM", { map: mod.purchased, level: 2, zero: true });
      row("manufactured", "Manufactured BOM", "自制 BOM", { map: mod.manufactured, level: 2, zero: true });
      group("g-parts", "Total Purchase Cost (including supplier giveback)", "采购成本（含供应商返还）");
      mod.rows.forEach(function (x) {
        if (!x.ok) return;
        var r = x.r;
        var name = (r.pn || "#" + (x.i + 1)) + (r.desc ? " · " + r.desc : "");
        row("p:" + (r.pn || x.i), name, "", { map: x.buy, chart: true, fields: [
          fld("Type", "类型", x.type, "text"),
          fld("Bom Quantity", "BOM 用量", numOr(r.qty), "num"),
          fld("Final Quoted Price", "最终报价", numOr(r.quote)),
          fld("Extended Material Cost", "扩展材料成本", x.cost.ext),
          fld("Inbound freight cost (VALUE) @SOP Year", "SOP 年进项运费", numOr(r.freight)),
          fld("Import duty cost (%) @SOP Year", "SOP 年进口关税率", numOr(r.dutyPct), "pct"),
          fld("Import duty value", "进口关税金额", x.cost.duty),
          fld("Total Landed cost (L/C)", "到岸成本", x.cost.landed),
          fld("Supplier Giveback %", "供应商返还比例", numOr(r.giveback), "pct")
        ] });
      });
      row("inbound", "Total Inbound Freight & Duty Cost", "进项运费与关税合计", { map: mod.inbound, total: true });
      group("g-inv", "Investment Summary", "投资汇总", kUnit);
      mod.invest.forEach(function (x) {
        row("inv:" + x.key, x.name, "", { value: Math.round((x.cash + x.amort) * 100) / 100, kind: "k", fields: [
          fld("Cash Investment", "现金投入", x.cash, "k"),
          fld("Amortization", "摊销", x.amort, "k")
        ] });
      });
    } else if (id === "labor") {
      S2.basis = "Total Assembly Cost";
      row("eff", "Efficiency impact", "效率影响", { map: mod.eff, kind: "pct", zero: true });
      mod.ops.forEach(function (x) {
        if (!x.ok) return;
        var name = x.o.name || "Labor Operation " + (x.i + 1);
        row("op:" + name, name, "", { map: x.map, chart: true, fields: [
          fld("Operators", "人数", numOr(x.o.operators), "num"),
          fld("Cycle Time in seconds", "节拍（秒）", numOr(x.o.seconds), "num"),
          fld("Minutes per piece (decimal)", "单件分钟", x.minutes, "num")
        ] });
      });
      row("netto", "Sum netto BOL Cost", "净 BOL 成本合计", { map: mod.netto, total: true });
      row("uplift", "Plant Uplift %", "工厂上浮比例", { value: mod.uplift, kind: "pct" });
      row("oee", "OEE %", "设备综合效率", { value: mod.oee, kind: "pct" });
      row("bol", "BOL Cost including Uplift", "含上浮的 BOL 成本", { map: mod.bol });
      row("out", "Outsourced assembly cost per piece", "外协装配单件成本", { map: mod.out, chart: true, zero: true });
      row("total", "Total Assembly Cost", "装配成本合计", { map: mod.total, total: true });
      row("takt", "Takt time per year (in seconds)", "年节拍（秒）", { map: mod.takt, kind: "num" });
      group("g-onsite", "On-site Service", "现场服务");
      row("onsite", "On-site Service at Customer per unit (part of OH)", "客户现场服务单件成本", { map: mod.onsite, zero: true });
    } else if (id === "ship") {
      S2.basis = "Freight (inbound) + Freight (outbound)";
      S2.years = M.years.filter(function (y) { return M.span.indexOf(y) >= 0 || mod.capexMap[y] != null; });
      row("inbound", "Inbound Freight & duty per year", "按年进项运费与关税", { map: mod.inbound, chart: true, zero: true });
      group("g-out", "Outbound Freight", "出项运费");
      row("outYear", "Outbound logistics cost per year per unit", "按年出项物流单件成本", { map: mod.outYear, total: true });
      row("outbound", "Outbound logistics cost per unit", "出项物流单件成本", { map: mod.outbound, level: 1, chart: true });
      row("repack", "Repackaging cost per unit", "翻包单件成本", { map: mod.repack, level: 1, chart: true });
      row("warehouse", "Other outbound Warehouse related Services per unit", "其他出项仓储服务单件成本", { map: mod.warehouse, level: 1, chart: true });
      row("rack", "Amortization of Outbound Racks", "出货料架摊销", { map: mod.rack, zero: true });
      row("qaf", "Total Outbound logistic used in QAF", "QAF 采用的出项物流合计", { map: mod.qaf, total: true });
      group("g-cap", "SCM Project Capex", "SCM 项目资本支出", kUnit);
      row("capex", "Project Capex per Year", "按年项目资本支出", { map: mod.capexMap, kind: "k", fold: "sum", total: true, zero: true });
      mod.capex.forEach(function (x) {
        if (!Object.keys(x.map).length) return;
        row("cap:" + x.name, x.name, "", { map: x.map, kind: "k", fold: "sum", level: 1 });
      });
    } else if (id === "capex") {
      S2.basis = "Total Capital Equipment";
      S2.years = M.years;
      row("total", "Total Capital Equipment", "设备投资合计", { map: mod.all.map, value: mod.all.total, total: true, fields: [
        fld("Re-use investment", "利旧投资", mod.all.reuse),
        fld("New Investment", "新投资", Math.round((mod.all.total - mod.all.reuse) * 100) / 100)
      ] });
      [["generic", "Total Program Generic", "项目通用设备合计"], ["specific", "Total Program Specific", "项目专用设备合计"], ["idle", "Total Idle Equipment", "闲置设备合计"]].forEach(function (g) {
        var grp = mod[g[0]];
        row(g[0], g[1], g[2], { map: grp.map, value: grp.total, total: true, chart: true });
        grp.list.forEach(function (x) {
          if (x.total == null) return;
          var name = (x.eq.flow ? x.eq.flow + " · " : "") + (x.eq.desc || "Equipment " + (x.i + 1));
          row("eq:" + x.gid + ":" + (x.eq.desc || x.i), name, "", { map: x.map, value: x.total, level: 1, fields: [
            fld("Quantity", "数量", numOr(x.eq.qty), "num"),
            fld("Piece Cost", "单价", numOr(x.eq.piece)),
            fld("Re-use investment", "利旧投资", x.reuse ? "yes" : "no", "text")
          ] });
        });
      });
    } else if (id === "dev") {
      S2.basis = "Total Development";
      S2.years = M.years;
      mod.roles.concat(mod.direct).forEach(function (x) {
        row("d:" + x.name, x.name, "", { map: x.cost, chart: true, zero: true, fields: x.calc ? null : [fld("TOTAL Hours", "工时合计", M.totalOf(x.hours), "int")] });
      });
      row("total", "Total Development", "研发合计", { map: mod.cost, total: true, fields: [fld("TOTAL Hours", "工时合计", M.totalOf(mod.hours), "int")] });
      row("after", "RD support (O) after SOP in P&L", "SOP 后研发支持", { map: mod.after, zero: true });
    } else if (id === "reimb") {
      S2.basis = "Total Reimbursement";
      S2.years = M.years;
      group("g-life", "Total Reimbursement by Cost Category", "按成本类别的补偿合计");
      mod.cats.forEach(function (c, i) {
        row("c:" + i, c.name, "", { value: c.total, chart: true, fields: [
          fld("Total Cost", "总成本", c.cost),
          fld("Type of Reimbursement", "补偿方式", c.type || c.raw || null, "text"),
          fld("Cash Reimbursement", "现金补偿", c.cash),
          fld("Piece Price amortization", "件价摊销（元/件）", c.piece, "money"),
          fld("Reimbursed Pieces", "补偿件数", c.pieces, "int"),
          fld("Not reimbursed pieces", "未补偿件数", c.notReimb, "int"),
          fld("Cost Covered", "成本覆盖", c.covered)
        ] });
      });
      row("total", "Total", "合计", { value: mod.total, total: true, fields: [
        fld("Total Cost", "总成本", mod.cost),
        fld("Cost Covered", "成本覆盖", Math.round((mod.total - mod.cost) * 100) / 100)
      ] });
      group("g-cash", "Cash Reimbursement", "现金补偿");
      mod.cats.forEach(function (c, i) {
        if (!Object.keys(c.cashMap).length) return;
        row("cash:" + i, c.name, "", { map: c.cashMap });
      });
      group("g-qs", "Lumpsum / Quick Saving", "一次性 / 快速节约");
      row("qsCust", "Customer Quick Saving", "客户快速节约", { map: mod.qsCust, zero: true });
      row("qsSup", "Supplier Quick Saving", "供应商快速节约", { map: mod.qsSup, zero: true });
      row("vave", "Target for VaVe Net Saving per Unit", "单件 VaVe 净节约目标", { map: mod.vave, kind: "pct", fold: "avg", zero: true });
      row("vaveYear", "VaVe Net Saving Target (Yearly)", "VaVe 净节约目标（年度）", { map: mod.vaveYear, zero: true });
      row("vaveCarry", "VaVe Net Saving Target (with Carry over impact)", "VaVe 净节约目标（含结转）", { map: mod.vaveCarry, zero: true });
      row("summary", "Total Summary", "汇总", { map: mod.summary, total: true, zero: true });
    } else if (id === "pre") {
      S2.basis = "Total Lump Sum Launch Budget";
      S2.years = mod.years;
      mod.accounts.forEach(function (a) {
        row("a:" + a.name, a.name, "", { map: a.map, value: a.lump, chart: true, fields: [fld("CAPEX", "资本支出", a.capex), fld("P&L", "损益", a.pnl)] });
      });
      row("total", "Total Lump Sum Launch Budget", "投产预算合计", { map: mod.map, value: mod.total, total: true, fields: [fld("CAPEX", "资本支出", mod.capex), fld("P&L", "损益", mod.pnl)] });
    } else if (id === "cons") {
      S2.basis = "Manufacturing consumables Total";
      S2.years = [];
      row("total", "Manufacturing consumables Total", "制造辅料合计", { value: mod.total, total: true });
      mod.rows.forEach(function (x) {
        if (x.total == null) return;
        var r = x.r;
        var name = (r.code ? r.code + " · " : "") + (r.name || "Item " + (x.i + 1));
        row("i:" + (r.code || r.name || x.i), name, "", { value: x.total, chart: true, fields: [
          fld("Quantity", "数量", numOr(r.qty), "num"),
          fld("Unit of Measure", "计量单位", r.uom || null, "text"),
          fld("Unit Price", "单价", numOr(r.price))
        ] });
      });
    } else if (id === "price") {
      S2.basis = "Sales Price per Program Performance";
      var v = b.volume || {};
      function pctMap(src) {
        var o = {};
        M.span.forEach(function (y) { o[y] = num(src && src[y]); });
        return o;
      }
      row("cust", "Customer Planning Volume", "客户计划量纲", { map: M.vol.customer, value: M.vol.customerTotal, kind: "int" });
      row("int", "Internal Planning Volume", "内部计划量纲", { map: M.vol.internal, value: M.vol.internalTotal, kind: "int" });
      group("g-price", "Yearly Price per Unit", "按年单价");
      row("base", "Base Price (including LTA)", "含年降的基价", { map: mod.base, chart: true });
      row("ltaB%", "LTA % on Base Price", "基价年降比例", { map: pctMap(v.ltaBase), kind: "pct" });
      row("ltaB", "LTA on base price", "基价年降金额", { map: mod.ltaBase });
      row("effect", "Effect LTA on Gross Quotes SP", "年降对毛报价的影响", { map: mod.effect, chart: true });
      row("piece", "Piece Price Amortization", "件价摊销", { map: mod.piece, chart: true });
      AMORT_KEYS.forEach(function (k, i) {
        row("am:" + k, AMORT_LABELS[i][0], AMORT_LABELS[i][1], { map: mod.amort[k], level: 1, zero: true });
      });
      row("net", "Net Quoted Sales Price", "净报价", { map: mod.net, total: true });
      row("ltaN%", "LTA % on Quoted Sales Price", "净报价年降比例", { map: pctMap(v.ltaNet), kind: "pct" });
      row("ltaN", "LTA on Quoted Sales Price", "净报价年降金额", { map: mod.ltaNet });
      row("pp", "Sales Price per Program Performance", "进入盈利计算的销售单价", { map: mod.net, total: true });
    }
    return S2;
  }
  function sideModule(side, id) {
    if (!side || !side.p || !side.v) return null;
    var sh = moduleSheet(bag(side.p.id, side.v.id) || {}, id);
    if (!sh) return null;
    sh.total = sh.card == null ? null : money2(sh.card);
    return sh;
  }
  function mergeSheetRows(a, b) {
    var out = [];
    var seen = {};
    var la = (a && a.rows) || [];
    var lb = (b && b.rows) || [];
    var bIdx = {};
    lb.forEach(function (r) { bIdx[r.key] = r; });
    la.forEach(function (r) { seen[r.key] = 1; out.push({ key: r.key, r: r, a: r, b: bIdx[r.key] || null }); });
    var prev = null;
    lb.forEach(function (r) {
      if (!seen[r.key]) {
        var item = { key: r.key, r: r, a: null, b: r };
        var at2 = prev ? out.map(function (x) { return x.key; }).indexOf(prev) + 1 : 0;
        out.splice(at2, 0, item);
        seen[r.key] = 1;
      }
      prev = r.key;
    });
    return out;
  }
  function rowName(r) {
    if (isEn() || !r.zh) return esc(r.en);
    return '<span class="lab-zh">' + esc(r.zh) + '</span><span class="lab-en">' + esc(r.en) + "</span>";
  }
  function groupRow(r, span) {
    return '<tr class="cmp-grp"><th colspan="' + span + '">' + rowName(r) + (r.unit ? ' <span class="cmp-unit">' + esc(r.unit) + "</span>" : "") + "</th></tr>";
  }
  function cmpRowHtml(key, r, lv, rv, extra) {
    extra = extra || {};
    var cls = (r.total ? " is-total" : "") + (extra.cls || "");
    var lead = extra.toggle || "";
    return '<tr class="cmp-row lv' + (r.level || 0) + cls + '" data-row="' + esc(key) + '"><th class="sticky">' + lead + '<span class="cmp-row-name">' + rowName(r) + "</span></th>"
      + '<td class="align-left">' + alignCell(lv, "align-fade", r.kind) + '</td><td class="align-right">' + alignCell(rv, "align-now", r.kind) + "</td><td>" + diffPill(lv, rv, r.kind) + "</td></tr>";
  }
  function cmpHead(first) {
    return '<tr><th class="sticky">' + esc(first) + '</th><th class="align-left">' + t("基准", "Base") + '</th><th class="align-right">' + t("当前", "Current") + "</th><th>" + t("差额", "Diff") + "</th></tr>";
  }
  function alignedTable(a, b, id) {
    var rows = mergeSheetRows(a, b);
    if (!rows.length) return "<p>" + blankTag() + "</p>";
    var open = (S.ui && S.ui.cmpOpen) || {};
    var body = rows.map(function (x) {
      if (x.r.group) return groupRow(x.r, 4);
      var fields = (x.a && x.a.fields) || (x.b && x.b.fields);
      var fk = id + "|" + x.key;
      var isOpen = !!(fields && open[fk]);
      var toggle = fields ? '<button type="button" class="cmp-exp' + (isOpen ? " is-open" : "") + '" data-act="cmp-exp" data-key="' + esc(fk) + '" aria-expanded="' + isOpen + '" aria-label="' + esc(t("展开字段", "Expand fields")) + '"><i class="caret" aria-hidden="true"></i></button>' : "";
      var html = cmpRowHtml(x.key, x.r, x.a && x.a.value, x.b && x.b.value, { toggle: toggle, cls: fields ? " has-exp" : "" });
      if (isOpen) {
        html += fields.map(function (f, i) {
          var fa = x.a && x.a.fields && x.a.fields[i];
          var fb = x.b && x.b.fields && x.b.fields[i];
          return cmpRowHtml(x.key + "/" + f.key, { en: f.en, zh: f.zh, kind: f.kind, level: (x.r.level || 0) + 1 }, fa && fa.value, fb && fb.value, { cls: " is-field" });
        }).join("");
      }
      return html;
    }).join("");
    var sh = a || b;
    var head = sh.big ? t("明细项 · 全周期合计", "Item · Lifetime total") : (id === "cons" ? t("明细项", "Item") : t("明细项 · 加权平均", "Item · Avg. (weighted)"));
    return '<div class="year-scroll cmp-sheet"><table class="sheet-table align-table">' + cmpHead(head) + body + "</table></div>";
  }
  function yearRows(a, b) {
    var rows = mergeSheetRows(a, b).filter(function (x) { return x.r.group || (x.a && x.a.map) || (x.b && x.b.map); });
    return rows.filter(function (x, i) { return !x.r.group || (rows[i + 1] && !rows[i + 1].r.group); });
  }
  function yearVal(sheet, r, y) {
    if (!sheet) return null;
    var v = r && r.map ? r.map[y] : null;
    if (v != null) return v;
    if (r && (r.kind === "k" || r.value === 0)) return 0;
    return null;
  }
  function sheetYears(a, b) {
    var ys = [];
    [a, b].forEach(function (s) { ((s && s.years) || []).forEach(function (y) { if (ys.indexOf(y) < 0) ys.push(y); }); });
    return ys.sort();
  }
  function yearCompareHtml(a, b) {
    var years = sheetYears(a, b);
    var rows = yearRows(a, b);
    if (!years.length || !rows.length) return "";
    var mode = (S.ui && S.ui.cmpYearMode) || "diff";
    var pick = S.ui && S.ui.compareYearCell;
    var modes = [["diff", t("差额", "Diff")], ["cur", t("当前", "Current")], ["base", t("基准", "Base")]];
    var sw = '<div class="seg-toggle cmp-mode" role="tablist">' + modes.map(function (m) {
      return '<button type="button" class="seg-btn' + (mode === m[0] ? " is-on" : "") + '" role="tab" aria-selected="' + (mode === m[0]) + '" data-act="cmp-year-mode" data-mode="' + m[0] + '">' + esc(m[1]) + "</button>";
    }).join("") + "</div>";
    var body = rows.map(function (x) {
      if (x.r.group) return groupRow(x.r, years.length + 1);
      var kind = x.r.kind;
      var cells = years.map(function (y) {
        var lv = yearVal(a, x.a, y);
        var rv = yearVal(b, x.b, y);
        var d = lv != null && rv != null ? Math.round((rv - lv) * 100) / 100 : null;
        var chg = d != null && d !== 0;
        var text;
        if (mode === "diff") text = d == null ? "—" : (d === 0 ? "0" : (d > 0 ? "+" : "") + (kind === "int" ? thou(d) : kind === "k" ? fmtK(d) : money2(d)));
        else text = sheetVal(mode === "cur" ? rv : lv, kind);
        var on = pick && String(pick.year) === String(y) && pick.row === x.key;
        return '<td class="num"><button type="button" class="cmp-year-cell' + (chg ? (d > 0 ? " is-up" : " is-down") : "") + (on ? " is-on" : "") + '" data-act="compare-year-cell" data-year="' + y + '" data-row="' + esc(x.key) + '">' + esc(text) + "</button></td>";
      }).join("");
      return '<tr class="cmp-row lv' + (x.r.level || 0) + (x.r.total ? " is-total" : "") + '"><th class="sticky"><span class="cmp-row-name">' + rowName(x.r) + "</span></th>" + cells + "</tr>";
    }).join("");
    return '<div class="cmp-year-head"><h3 class="cmp-year-title">' + t("按年看变化", "Change by year") + "</h3>" + sw + "</div>"
      + '<div class="year-scroll cmp-matrix-wrap"><table class="sheet-table cmp-matrix"><tr><th class="sticky">' + t("明细项", "Item") + "</th>" + years.map(function (y) { return '<th class="num">' + y + "</th>"; }).join("") + "</tr>" + body + "</table></div>"
      + '<p class="cmp-year-note mist">' + t("点击任一单元格，查看该年全部明细并定位到这一行。", "Click any cell to open that year's detail at the selected row.") + "</p>";
  }
  function yearDrillHtml(a, b, year, focus) {
    var rows = yearRows(a, b);
    if (!rows.length) return '<p class="mist">' + t("这一年没有可下钻的明细。", "No drill-down lines for this year.") + "</p>";
    var body = rows.map(function (x) {
      if (x.r.group) return groupRow(x.r, 4);
      return cmpRowHtml(x.key, x.r, yearVal(a, x.a, year), yearVal(b, x.b, year), { cls: x.key === focus ? " is-focus" : "" });
    }).join("");
    return '<div class="cmp-year-drill"><div class="year-scroll cmp-sheet"><table class="sheet-table align-table">' + cmpHead(t("明细项", "Item")) + body + "</table></div></div>";
  }
  function convertHtml(a, b) {
    var sh = a || b;
    if (!sh || !sh.big) return "";
    function line(label, s) {
      if (!s) return '<div class="cmp-conv-line"><span class="mist">' + label + "</span>" + blankTag() + "</div>";
      return '<div class="cmp-conv-line"><span class="mist">' + label + '</span><b class="mono">' + esc(fmtK(s.lump)) + " " + t("千元", "k CNY") + '</b><i>÷</i><b class="mono">' + esc(thou(s.life)) + " " + t("千件", "k pcs") + '</b><i>=</i><b class="mono cmp-conv-res">' + esc(s.card == null ? "—" : money2(s.card)) + " " + t("元/件", "CNY/pc") + "</b></div>";
    }
    return '<div class="cmp-conv"><p>' + esc(sh.basis) + " ÷ " + t("全周期内部计划量纲", "Lifetime Internal Planning Volume") + " = " + t("卡片单件金额", "per-unit amount on the card") + "</p>"
      + line(t("基准", "Base"), a) + line(t("当前", "Current"), b) + "</div>";
  }
  function comparePop() {
    if (S.view !== "compare" || !S.compare.open) return "";
    var id = S.compare.open;
    var left = takeSide(S.compare.left);
    var right = takeSide(S.compare.right);
    var meta = Q.costModules.filter(function (m) { return m.id === id; })[0] || { name: "定价与年降", en: "Volume & Price" };
    var a = sideModule(left, id);
    var b = sideModule(right, id);
    var big = !!TOTAL_SHEETS[id];
    var unit = big ? t("千元", "k CNY") : t("元/件", "CNY/pc");
    var popChart = "";
    var merged = mergeSheetRows(a, b);
    function paired(x) { return x.a && x.b && x.a.value != null && x.b.value != null; }
    var chartRows = merged.filter(function (x) { return x.r.chart; });
    var bars = chartRows.filter(paired);
    var shared = { material: ["cons", "purchased", "manufactured"], labor: ["bol", "out"] }[id];
    if (shared && a && b && chartRows.some(function (x) { return !x.a || !x.b; })) {
      bars = merged.filter(function (x) { return shared.indexOf(x.key) >= 0 && paired(x); });
    }
    var nonzero = bars.filter(function (x) { return x.a.value || x.b.value; });
    if (nonzero.length) bars = nonzero;
    if (bars.length > 8) {
      var keep = bars.slice().sort(function (p, q) { return Math.abs(q.b.value - q.a.value) - Math.abs(p.b.value - p.a.value) || q.b.value - p.b.value; }).slice(0, 8);
      bars = bars.filter(function (x) { return keep.indexOf(x) >= 0; });
    }
    if (bars.length) {
      var lName = sideLabel(left);
      var rName = sideLabel(right);
      var both = bars.map(function (x) { return sheetLabel(x.r.en, x.r.zh); });
      var popLeft = bars.map(function (x) { return x.a.value; });
      var popRight = bars.map(function (x) { return x.b.value; });
      var amt = big ? kYuan : yuanAmt;
      var popDeltas = horizCmpDeltaExtras(both, popLeft, popRight, { distance: big ? 124 : 108 });
      var popTip = function (params) {
        var base = tipFmt(params);
        var list = Array.isArray(params) ? params : [params];
        var idx = list[0] && typeof list[0].dataIndex === "number" ? list[0].dataIndex : -1;
        var d = idx >= 0 ? cmpCostDelta(popLeft[idx], popRight[idx]) : null;
        if (d && big) d.diffText = (d.diff > 0 ? "+" : "") + kYuan(d.diff);
        return base + cmpCostDeltaTipHtml(d);
      };
      var lab = { show: true, position: "right", fontFamily: monoFont(), fontSize: 11, color: chartInk(), formatter: function (p) { return p.data && p.data.tip ? p.data.tip : ""; } };
      var popOpt = {
        color: [chartBrand(), chartGreen()],
        tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: popTip }, chartTip()),
        legend: chartLegendWithDelta([lName, rName], popDeltas.legendNames),
        grid: { left: 8, right: big ? 244 : 228, top: 8, bottom: 36, containLabel: true },
        xAxis: valueAxis(unit),
        yAxis: catAxis(both, { inverse: true, axisLabel: { width: 260, overflow: "truncate" } }),
        series: [
          { name: lName, type: "bar", data: popLeft.map(function (n) { return pt(n, amt(n)); }), barMaxWidth: 14, label: lab },
          { name: rName, type: "bar", data: popRight.map(function (n) { return pt(n, amt(n)); }), barMaxWidth: 14, label: lab }
        ].concat(popDeltas.series)
      };
      popChart = chartPaper("", "cmp-pop", popOpt, Math.max(180, Math.min(360, 56 + both.length * 38)));
    }
    var popTitle = esc(modName(meta)) + " · " + t("填报明细对比", "Detail comparison");
    var sh = a || b;
    var basis = sh && !big ? '<p class="cmp-basis mist">' + t("卡片金额", "Card amount") + " = " + esc(sh.basis) + (id === "cons" ? "" : " · " + t("按内部计划量纲加权平均", "weighted by Internal Planning Volume")) + "</p>" : "";
    return '<div class="overlay" data-act="close-compare"><div class="overlay-card pop-detail cmp-pop" role="dialog" aria-modal="true" aria-label="' + popTitle + '" data-stop="1">'
      + '<div class="pop-head"><div class="pop-title"><h2>' + popTitle + '</h2><span class="cmp-sheet-tag">' + t("工作表", "Sheet") + " · " + esc(SHEET_NAMES[id] || "") + '</span><span class="cmp-sheet-tag">' + esc(unit) + "</span></div>"
      + '<button type="button" class="btn btn-sm" data-act="close-compare" aria-label="' + esc(t("关闭", "Close")) + '">×</button></div>'
      + convertHtml(a, b) + basis + popChart + alignedTable(a, b, id) + yearCompareHtml(a, b)
      + '<p class="pop-foot mist">' + t("差额 = 当前 − 基准；红=当前更高，绿=当前更低。", "Diff = Current − Base; red = Current higher, green = Current lower.") + "</p>"
      + "</div></div>" + yearDrillPop(a, b);
  }
  function yearDrillPop(a, b) {
    var pick = S.ui && S.ui.compareYearCell;
    if (!pick || !pick.year) return "";
    var title = esc(String(pick.year)) + " · " + t("各项明细", "Line detail");
    return '<div class="overlay cmp-year-overlay" data-act="close-year-drill"><div class="overlay-card pop-detail cmp-year-pop" role="dialog" aria-modal="true" aria-label="' + title + '" data-stop="1">'
      + '<div class="pop-head"><h2>' + title + '</h2>'
      + '<button type="button" class="btn btn-sm" data-act="close-year-drill" aria-label="' + esc(t("关闭", "Close")) + '">×</button></div>'
      + yearDrillHtml(a, b, pick.year, pick.row)
      + "</div></div>";
  }
  function cmpSplit(leftSide, rightSide, av, bv, leftText, rightText) {
    var aOk = !isNaN(av);
    var bOk = !isNaN(bv);
    if (!aOk || !bOk) {
      return '<p class="vs-line"><span class="vs-num mono">' + esc(aOk ? leftText : "—") + '</span><span class="vs-word">vs</span><span class="vs-num mono">' + esc(bOk ? rightText : "—") + "</span></p>";
    }
    var equal = av === bv;
    var loLeft = av < bv;
    var leftCls = equal ? "is-mid" : (loLeft ? "is-lo" : "is-hi");
    var rightCls = equal ? "is-mid" : (loLeft ? "is-hi" : "is-lo");
    var head = "";
    if (!equal) {
      var smaller = Math.min(av, bv);
      var larger = Math.max(av, bv);
      var pct = larger ? Math.round((larger - smaller) / larger * 100) : 0;
      var loName = loLeft ? (leftSide.p ? leftSide.p.short : "") : (rightSide.p ? rightSide.p.short : "");
      head = '<p class="cmp-delta"><span class="mono cmp-delta-n">' + esc(money2(smaller - larger)) + "</span><span>" + esc(loName) + " " + esc(t("低于 " + pct + "%", "lower by " + pct + "%")) + "</span></p>";
    }
    var leftFlex = Math.max(Math.abs(av), 0.001);
    var rightFlex = Math.max(Math.abs(bv), 0.001);
    return head + '<div class="cmp-split"><span class="cmp-seg ' + leftCls + '" style="flex:' + leftFlex + ' 1 0"><b class="mono">' + esc(leftText) + '</b></span><span class="cmp-seg ' + rightCls + '" style="flex:' + rightFlex + ' 1 0"><b class="mono">' + esc(rightText) + "</b></span></div>";
  }
  function viewCompare() {
    var left = takeSide(S.compare.left);
    var right = takeSide(S.compare.right);
    var lm = sideMetrics(left);
    var rm = sideMetrics(right);
    var leftName = sideLabel(left);
    var rightName = sideLabel(right);
    function cmpYen(n, suffix) {
      var text = thou(n);
      if (text === "—") return "—";
      var neg = text.charAt(0) === "-";
      var body = neg ? text.slice(1) : text;
      return (neg ? "-￥" : "￥") + body + (suffix || "");
    }
    function fmtMetric(key, raw) {
      if (raw == null || raw === "" || raw === "—") return "—";
      var n = Number(raw);
      if (isNaN(n)) return String(raw);
      if (key === "npv") return cmpYen(n, " k");
      if (key === "vol") return thou(n) + " " + t("千件", "k pcs");
      if (key === "price") return cmpYen(n, t("/件", "/pc"));
      if (key === "pb") return thou(n) + " " + t("年", "yr");
      return thou(n) + "%";
    }
    var defs = [
      ["vol", t("销量", "Volume")],
      ["price", t("净报价", "Net Price")],
      ["cm", "CM%"],
      ["ebit", "EBIT%"],
      ["npv", "NPV"],
      ["pb", t("回收期", "Payback")],
      ["bep", t("盈亏平衡", "BEP")],
      ["irr", "IRR"]
    ];
    function fmtAbsDelta(key, av, bv) {
      if (isNaN(av) || isNaN(bv)) return "—";
      var d = bv - av;
      if (Math.abs(d) < 1e-9) return "0";
      var sign = d > 0 ? "+" : "";
      if (key === "npv") return sign + cmpYen(d, " k");
      if (key === "vol") return sign + thou(Math.round(d * 10) / 10);
      if (key === "price" || key === "pb") return sign + (Math.round(d * 100) / 100).toFixed(2);
      return sign + (Math.round(d * 10) / 10).toFixed(1);
    }
    var rows = defs.map(function (d) {
      var a = lm && lm[d[0]] != null && lm[d[0]] !== "" ? lm[d[0]] : "—";
      var b = rm && rm[d[0]] != null && rm[d[0]] !== "" ? rm[d[0]] : "—";
      var av = a === "—" ? NaN : Number(a);
      var bv = b === "—" ? NaN : Number(b);
      var changed = !isNaN(av) && !isNaN(bv) && Math.abs(av - bv) >= 1e-9;
      var sideDelta = cmpSideDelta(av, bv);
      var absText = fmtAbsDelta(d[0], av, bv);
      var pctText = sideDelta ? sideDelta.text : ((!isNaN(av) && !isNaN(bv) && av !== 0)
        ? (((bv - av) / Math.abs(av) * 100)).toFixed(1) + "%"
        : "—");
      if (!isNaN(av) && !isNaN(bv) && Math.abs(av - bv) < 1e-9) pctText = "0%";
      var toneCls = "";
      if (sideDelta) toneCls = sideDelta.good ? " is-hi" : " is-lo";
      else if (changed) toneCls = (bv - av) > 0 ? " is-hi" : " is-lo";
      return {
        key: d[0],
        name: d[1],
        changed: changed,
        av: av,
        bv: bv,
        leftText: fmtMetric(d[0], a),
        rightText: fmtMetric(d[0], b),
        absText: absText,
        pctText: pctText,
        toneCls: toneCls
      };
    });
    if (!S.ui) S.ui = {};
    var onlyChanged = !!S.ui.compareMetricsChanged;
    var shown = onlyChanged ? rows.filter(function (r) { return r.changed; }) : rows;
    var changeN = rows.filter(function (r) { return r.changed; }).length;
    function tally(list, upIf) {
      var up = 0;
      var down = 0;
      var same = 0;
      list.forEach(function (r) {
        var av = r.av;
        var bv = r.bv;
        if (av == null) {
          av = parseFloat(String(r.leftText || "").replace(/[^\d.-]/g, ""));
          bv = parseFloat(String(r.rightText || "").replace(/[^\d.-]/g, ""));
        }
        if (isNaN(av) || isNaN(bv) || Math.abs(av - bv) < 1e-9) { same += 1; return; }
        if (upIf ? upIf(av, bv) : bv > av) up += 1;
        else down += 1;
      });
      return { n: list.length, up: up, down: down, same: same };
    }
    var l1Tally = tally(rows);
    var relText = { up: t("高于基准", "Above base"), down: t("低于基准", "Below base"), same: t("无变化", "Unchanged") };
    var relIco = { up: "up", down: "down", same: "flat" };
    function tallyHtml(x, cost) {
      var parts = [
        { k: "up", n: x.up, tone: cost ? "is-lo" : "is-hi" },
        { k: "down", n: x.down, tone: cost ? "is-hi" : "is-lo" },
        { k: "same", n: x.same, tone: "is-same" }
      ];
      return '<div class="cmp-tally" role="group" aria-label="' + esc(t("当前相对基准", "Current compared with Base")) + '">'
        + '<span class="cmp-tally-total">' + t("一共", "Total") + ' <b class="mono">' + x.n + "</b></span>"
        + parts.map(function (q) {
          return '<span class="cmp-rel ' + q.tone + (q.n ? "" : " is-zero") + '">' + ico(relIco[q.k]) + "<span>" + esc(relText[q.k]) + '</span><b class="mono">' + q.n + "</b></span>";
        }).join("")
        + '<span class="cmp-tally-bar" aria-hidden="true">' + parts.filter(function (q) { return q.n; }).map(function (q) {
          return '<i class="' + q.tone + '" style="flex:' + q.n + '"></i>';
        }).join("") + "</span></div>";
    }
    function relPill(r) {
      if (isNaN(r.av) || isNaN(r.bv)) return '<span class="mist">—</span>';
      var k = !r.changed ? "same" : (r.bv > r.av ? "up" : "down");
      var tone = k === "same" ? "is-same" : (k === "up" ? "is-hi" : "is-lo");
      return '<span class="cmp-rel ' + tone + '">' + ico(relIco[k]) + "<span>" + esc(relText[k]) + "</span></span>";
    }
    var metricRowsHtml = shown.map(function (r) {
      return "<tr>"
        + '<th class="sticky">' + esc(r.name) + "</th>"
        + '<td class="num mono">' + esc(r.leftText) + "</td>"
        + '<td class="num mono">' + esc(r.rightText) + "</td>"
        + '<td class="num mono' + r.toneCls + '">' + esc(r.absText) + "</td>"
        + '<td class="num mono' + r.toneCls + '">' + esc(r.pctText) + "</td>"
        + '<td class="cmp-rel-cell">' + relPill(r) + "</td>"
        + "</tr>";
    }).join("");
    if (!metricRowsHtml) {
      metricRowsHtml = '<tr><td colspan="6" class="mist">' + t("没有差异项。", "No differences.") + "</td></tr>";
    }
    var diffOpen = !!S.ui.compareDiffOpen;
    var diffFold = '<div class="cmp-diff-fold' + (diffOpen ? " is-open" : "") + '"><div class="cmp-diff-head">'
      + '<button type="button" class="cmp-diff-toggle" data-act="compare-diff-toggle" aria-expanded="' + (diffOpen ? "true" : "false") + '">' + ico("chev")
      + "<span>" + t("差异明细", "Difference detail") + ' <span class="mist">(' + changeN + " " + t("项变化", "changes") + ")</span></span></button>"
      + '<button type="button" class="btn btn-sm' + (onlyChanged ? " is-on" : "") + '" data-act="compare-metrics-filter" aria-pressed="' + (onlyChanged ? "true" : "false") + '">'
      + (onlyChanged ? ico("check") : "") + t("仅看有变化", "Changed only") + "</button></div>"
      + (diffOpen ? '<div class="cmp-diff"><div class="year-scroll"><table class="sheet-table cmp-diff-table">'
        + "<tr><th class=\"sticky\">" + t("指标", "Account") + "</th>"
        + '<th class="num">' + t("基准", "Base") + "</th>"
        + '<th class="num">' + t("当前", "Current") + "</th>"
        + '<th class="num">Δ</th><th class="num">Δ%</th>'
        + '<th class="cmp-rel-cell">' + t("相对基准", "vs Base") + "</th></tr>"
        + metricRowsHtml + "</table></div></div>" : "")
      + "</div>";
    var modIds = ["material", "labor", "ship", "capex", "dev", "reimb", "pre", "cons", "price"];
    var modRows = modIds.map(function (id) {
      var meta = Q.costModules.filter(function (m) { return m.id === id; })[0] || { name: "定价与年降", en: "Volume & Price" };
      var a = sideModule(left, id);
      var b = sideModule(right, id);
      var av = a && a.total != null && a.total !== "" ? parseFloat(a.total) : NaN;
      var bv = b && b.total != null && b.total !== "" ? parseFloat(b.total) : NaN;
      return {
        id: id,
        name: modName(meta),
        av: av,
        bv: bv,
        leftText: isNaN(av) ? "—" : cmpYen(av),
        rightText: isNaN(bv) ? "—" : cmpYen(bv)
      };
    });
    modRows.sort(function (a, b) {
      var da = (!isNaN(a.av) && !isNaN(a.bv)) ? Math.abs(a.bv - a.av) : -1;
      var db = (!isNaN(b.av) && !isNaN(b.bv)) ? Math.abs(b.bv - b.av) : -1;
      if (da < 1e-9) da = 0;
      if (db < 1e-9) db = 0;
      if (da === 0 && db !== 0) return 1;
      if (db === 0 && da !== 0) return -1;
      return db - da;
    });
    var l2Tally = tally(modRows);
    function costSeries(which) {
      return modRows.map(function (r) {
        var n = which === "left" ? r.av : r.bv;
        var text = which === "left" ? r.leftText : r.rightText;
        return pt(isNaN(n) ? 0 : n, text, { mod: r.id });
      });
    }
    var costCats = modRows.map(function (r) { return r.name; });
    var costLeftVals = modRows.map(function (r) { return r.av; });
    var costRightVals = modRows.map(function (r) { return r.bv; });
    var costDeltas = horizCmpDeltaExtras(costCats, costLeftVals, costRightVals);
    var costTip = function (params) {
      var base = tipFmt(params);
      var list = Array.isArray(params) ? params : [params];
      var idx = list[0] && typeof list[0].dataIndex === "number" ? list[0].dataIndex : -1;
      var row = idx >= 0 ? modRows[idx] : null;
      var d = row ? cmpCostDelta(row.av, row.bv) : null;
      return base + cmpCostDeltaTipHtml(d);
    };
    var costOpt = {
      color: [chartBrand(), chartGreen()],
      tooltip: Object.assign({ trigger: "axis", axisPointer: { type: "shadow" }, formatter: costTip }, chartTip()),
      legend: chartLegendWithDelta([leftName, rightName], costDeltas.legendNames),
      grid: { left: 8, right: 176, top: 12, bottom: 40, containLabel: true },
      xAxis: valueAxis(t("元", "CNY")),
      yAxis: catAxis(costCats, { inverse: true }),
      series: [
        { name: leftName, type: "bar", cursor: "pointer", data: costSeries("left"), barMaxWidth: 14, label: { show: true, position: "right", fontFamily: monoFont(), fontSize: 11, color: chartInk(), formatter: function (p) { return p.data && p.data.tip ? p.data.tip : ""; } } },
        { name: rightName, type: "bar", cursor: "pointer", data: costSeries("right"), barMaxWidth: 14, label: { show: true, position: "right", fontFamily: monoFont(), fontSize: 11, color: chartInk(), formatter: function (p) { return p.data && p.data.tip ? p.data.tip : ""; } } }
      ].concat(costDeltas.series)
    };
    var costView = (S.ui && S.ui.compareCostView) === "bars" ? "bars" : "cards";
    function costCardBar(av, bv, leftText, rightText) {
      var aOk = !isNaN(av);
      var bOk = !isNaN(bv);
      if (!aOk && !bOk) return '<div class="cmp-cost-split is-empty"></div>';
      var a = aOk ? Math.abs(av) : 0;
      var b = bOk ? Math.abs(bv) : 0;
      if (a < 1e-9 && b < 1e-9) return '<div class="cmp-cost-split is-empty"></div>';
      var max = Math.max(a, b, 0.001);
      var aPct = Math.max(8, a / max * 100);
      var bPct = Math.max(8, b / max * 100);
      var sum = aPct + bPct;
      aPct = aPct / sum * 100;
      bPct = bPct / sum * 100;
      return '<div class="cmp-cost-split" title="' + esc(leftText + " / " + rightText) + '" aria-hidden="true">'
        + '<span class="cmp-cost-seg is-base" style="width:' + aPct.toFixed(2) + '%"><i class="mono">' + esc(leftText) + "</i></span>"
        + '<span class="cmp-cost-seg is-cur" style="width:' + bPct.toFixed(2) + '%"><i class="mono">' + esc(rightText) + "</i></span>"
        + "</div>";
    }
    var costCards = modRows.map(function (r) {
      var d = cmpCostDelta(r.av, r.bv);
      var absText = "—";
      if (!isNaN(r.av) && !isNaN(r.bv)) {
        var abs = Math.round((r.bv - r.av) * 100) / 100;
        absText = (abs > 0 ? "+" : "") + money2(abs);
      }
      var tone = d ? (d.good ? " is-hi" : " is-lo") : "";
      if (!d && absText !== "—" && absText !== "+0.00" && absText !== "0.00" && absText !== "-0.00") {
        tone = (r.bv - r.av) > 0 ? " is-lo" : " is-hi";
      }
      var rel = "";
      if (d) {
        rel = d.good
          ? t("当前低于基准 " + d.text.replace(/^\+/, ""), "Current is " + d.text.replace(/^\+/, "") + " lower than Base")
          : t("当前高于基准 " + d.text.replace(/^\+/, ""), "Current is " + d.text.replace(/^\+/, "") + " higher than Base");
      }
      return '<button type="button" class="cmp-cost-card' + tone + '" data-act="compare-open" data-mod="' + esc(r.id) + '">'
        + '<div class="cmp-cost-top">'
        + '<span class="cmp-metric-ico" aria-hidden="true">' + ico("m-" + r.id) + "</span>"
        + "<h4>" + esc(r.name) + "</h4>"
        + "</div>"
        + '<div class="cmp-cost-diffrow">'
        + '<span class="cmp-cost-delta' + tone + '">' + esc(t("差异", "Diff")) + " " + esc(absText) + "</span>"
        + (rel ? '<span class="cmp-cost-rel mist">' + esc(rel) + "</span>" : "")
        + "</div>"
        + '<div class="cmp-cost-vals"><span class="mono" title="' + esc(r.leftText) + '">' + esc(r.leftText) + '</span><span class="mono" title="' + esc(r.rightText) + '">' + esc(r.rightText) + "</span></div>"
        + costCardBar(r.av, r.bv, r.leftText, r.rightText)
        + '<p class="cmp-cost-more">' + t("查看明细", "View detail") + "</p>"
        + "</button>";
    }).join("");
    var legendHtml = '<p class="cmp-shell-legend mist"><span class="cmp-dot is-base"></span>' + esc(leftName) + " · " + t("基准", "Base")
      + ' <span class="cmp-dot is-cur"></span>' + esc(rightName) + " · " + t("当前", "Current") + "</p>";
    var costToggle = '<div class="cmp-cost-toolbar">' + tallyHtml(l2Tally, true)
      + '<div class="seg-toggle" role="group" aria-label="' + esc(t("成本展示", "Cost view")) + '">'
      + '<button type="button" class="seg-btn' + (costView === "cards" ? " is-on" : "") + '" data-act="compare-cost-view" data-mode="cards">' + t("卡片", "Cards") + "</button>"
      + '<button type="button" class="seg-btn' + (costView === "bars" ? " is-on" : "") + '" data-act="compare-cost-view" data-mode="bars">' + t("横条", "Bars") + "</button>"
      + "</div></div>";
    var costBody = costView === "cards"
      ? '<div class="cmp-cost-grid">' + costCards + "</div>"
      : chartPaper("", "cmp-cost", costOpt, 360)
        + '<p class="mist">' + t("点击柱形打开明细。", "Click a bar to open the detail.") + "</p>";
    var metricCards = rows.map(function (r) {
      return '<article class="cmp-metric-card' + r.toneCls + '">'
        + '<div class="cmp-metric-top">'
        + '<span class="cmp-metric-ico" aria-hidden="true">' + ico("m-" + r.key) + "</span>"
        + '<p class="cmp-metric-lab mist">' + esc(r.name) + "</p>"
        + "</div>"
        + '<div class="cmp-metric-vals">'
        + '<b class="mono cmp-metric-base">' + esc(r.leftText) + "</b>"
        + '<span class="cmp-metric-vs mist">vs</span>'
        + '<span class="mono cmp-metric-cur">' + esc(r.rightText) + "</span>"
        + "</div>"
        + (r.changed ? '<p class="cmp-metric-delta mono' + r.toneCls + '">' + esc(r.absText) + " · " + esc(r.pctText) + "</p>" : "")
        + "</article>";
    }).join("");
    var curves = [];
    var leftProfit = curveOf(left);
    var rightProfit = curveOf(right);
    if (leftProfit && leftProfit.years && leftProfit.years.length) curves.push({ label: leftName, color: chartBrand(), focus: true, from: leftProfit.profitFrom, points: pointsOf(leftProfit) });
    if (rightProfit && rightProfit.years && rightProfit.years.length) curves.push({ label: rightName, color: chartGreen(), from: rightProfit.profitFrom, points: pointsOf(rightProfit) });
    var profitInner = curves.length
      ? chartPaper(t("盈利走势", "Profit trend"), "cmp-profit", lineOpt(curves, t("千元", "k CNY")), 280)
      : '<p class="empty">' + t("还没有年份盈利。", "No annual profit yet.") + "</p>";
    var picksShell = '<section class="cmp-shell cmp-shell-picks">'
      + '<div class="cmp-picks">'
      + sideCard("left", t("基准", "Base"))
      + '<button type="button" class="cmp-vs" data-act="swap" title="' + esc(t("点击对调基准 / 当前", "Click to swap Base / Current")) + '" aria-label="' + esc(t("对调两侧", "Swap sides")) + '">vs</button>'
      + sideCard("right", t("当前", "Current"))
      + "</div></section>";
    var level1Shell = '<section class="cmp-shell cmp-shell-l1">'
      + '<div class="cmp-shell-head"><h3>' + t("第一级 · 项目级指标", "Level 1 · Project metrics") + "</h3>" + legendHtml + "</div>"
      + tallyHtml(l1Tally, false)
      + '<div class="cmp-metric-grid">' + metricCards + "</div>"
      + '<div class="cmp-l1-profit">' + profitInner + "</div>"
      + diffFold + "</section>";
    var level2Shell = '<section class="cmp-shell cmp-shell-l2 is-' + costView + '">'
      + '<div class="cmp-shell-head"><h3>' + t("第二级 · 成本模块", "Level 2 · Cost modules") + "</h3>" + legendHtml + "</div>"
      + '<p class="cmp-sort-note mist">' + t("按差异从大到小", "Sorted by difference, largest first") + "</p>"
      + costToggle + costBody + "</section>";
    return picksShell
      + '<div class="cmp-stack">' + level1Shell + level2Shell + "</div>"
      + pickerOverlay();
  }

  function profitCmpSvg(series, meanY) {
    var years = [];
    series.forEach(function (s) {
      (s.points || []).forEach(function (pt) {
        if (years.indexOf(pt.y) < 0) years.push(pt.y);
      });
    });
    years.sort(function (a, b) { return a - b; });
    if (!years.length) return "";
    var vals = [0];
    series.forEach(function (s) { (s.points || []).forEach(function (pt) { vals.push(pt.v); }); });
    if (meanY != null && !isNaN(meanY)) vals.push(meanY);
    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    if (min === max) { min -= 1; max += 1; }
    var w = 720;
    var h = 300;
    var padL = 58;
    var padR = 16;
    var padT = 26;
    var padB = 44;
    var mono = "JetBrains Mono, ui-monospace, monospace";
    function xOf(i) {
      if (years.length <= 1) return padL + (w - padL - padR) / 2;
      return padL + i * (w - padL - padR) / (years.length - 1);
    }
    function yOf(v) { return padT + (max - v) / (max - min) * (h - padT - padB); }
    var zero = yOf(0);
    var plotB = h - padB;
    var ticks = [0, 1, 2, 3].map(function (i) { return min + (max - min) * i / 3; });
    var axis = ticks.map(function (v) {
      var y = yOf(v);
      return '<line x1="' + (padL - 4) + '" y1="' + y.toFixed(1) + '" x2="' + padL + '" y2="' + y.toFixed(1) + '" stroke="#6b6b66" />'
        + '<text x="' + (padL - 8) + '" y="' + y.toFixed(1) + '" text-anchor="end" dominant-baseline="middle" font-size="11" font-family="' + mono + '" fill="#6b6b66">' + esc(String(Math.round(v))) + "</text>";
    }).join("");
    var meanLine = "";
    if (meanY != null && !isNaN(meanY)) {
      var my = yOf(meanY);
      meanLine = '<line class="profit-mean" x1="' + padL + '" y1="' + my.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + my.toFixed(1) + '" stroke="#8a8a84" stroke-width="1.6" stroke-dasharray="6 5" />'
        + '<text x="' + (w - padR) + '" y="' + Math.max(padT + 10, my - 6).toFixed(1) + '" text-anchor="end" font-size="11" fill="#8a8a84">' + esc(t("当前版均值", "Focus avg")) + " " + Math.round(meanY) + "</text>";
    }
    var drawn = series.map(function (s) {
      var d = (s.points || []).map(function (pt, i) {
        var xi = years.indexOf(pt.y);
        return (i ? "L" : "M") + xOf(xi).toFixed(1) + "," + yOf(pt.v).toFixed(1);
      }).join(" ");
      var sw = s.focus ? "3.2" : "2";
      return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round" />';
    }).join("");
    var marks = [];
    series.forEach(function (s) {
      (s.points || []).forEach(function (pt) {
        marks.push({
          year: pt.y,
          x: xOf(years.indexOf(pt.y)),
          py: yOf(pt.v),
          text: String(Math.round(pt.v)),
          color: s.color,
          focus: !!s.focus
        });
      });
    });
    var dots = marks.map(function (lb) {
      return '<g class="pt" data-year="' + lb.year + '"><circle cx="' + lb.x.toFixed(1) + '" cy="' + lb.py.toFixed(1) + '" r="' + (lb.focus ? "5" : "3.5") + '" data-r="' + (lb.focus ? "5" : "3.5") + '" fill="' + lb.color + '" stroke="#fff" stroke-width="1.5" /></g>';
    }).join("");
    var valueTexts = marks.filter(function (lb) { return lb.focus; }).map(function (lb) {
      return '<text x="' + lb.x.toFixed(1) + '" y="' + Math.max(13, lb.py - 12).toFixed(1) + '" text-anchor="middle" font-size="11" font-family="' + mono + '" fill="' + lb.color + '">' + esc(lb.text) + "</text>";
    }).join("");
    var yearTexts = years.map(function (yr, i) {
      return '<text x="' + xOf(i).toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="11" fill="#6b6b66">' + yr + "</text>";
    }).join("");
    var byYear = {};
    years.forEach(function (yr) {
      var focusS = series.filter(function (s) { return s.focus; })[0];
      var focusPt = focusS && (focusS.points || []).filter(function (pt) { return pt.y === yr; })[0];
      var focusV = focusPt ? focusPt.v : null;
      var rows = [];
      if (focusS && focusV != null) {
        rows.push({ name: focusS.label, v: String(Math.round(focusV)), color: focusS.color, focus: true });
      }
      series.forEach(function (s) {
        if (s.focus) return;
        var pt = (s.points || []).filter(function (x) { return x.y === yr; })[0];
        if (!pt) return;
        var delta = focusV == null ? null : (focusV - pt.v);
        var pct = null;
        var pctText = "—";
        if (delta != null && focusV !== 0) {
          pct = delta / Math.abs(focusV) * 100;
          pctText = (pct > 0 ? "+" : "") + (Math.round(pct * 10) / 10).toFixed(1) + "%";
        }
        var deltaText = delta == null ? "—" : ((delta > 0 ? "+" : "") + String(Math.round(delta)));
        var tone = delta == null || delta === 0 ? "" : (delta > 0 ? "up" : "down");
        rows.push({
          name: s.label,
          v: String(Math.round(pt.v)),
          color: s.color,
          focus: false,
          delta: deltaText,
          pct: pctText,
          tone: tone
        });
      });
      byYear[String(yr)] = rows;
    });
    var span = years.length <= 1 ? (w - padL - padR) : (w - padL - padR) / (years.length - 1);
    var hits = years.map(function (yr, i) {
      var x = xOf(i);
      var hw = Math.max(22, span * 0.7);
      var hx = Math.max(padL, Math.min(w - padR - hw, x - hw / 2));
      return '<rect class="yr-hit" x="' + hx.toFixed(1) + '" y="' + padT + '" width="' + hw.toFixed(1) + '" height="' + (plotB - padT).toFixed(1) + '" fill="transparent" data-year="' + yr + '" data-x="' + x.toFixed(1) + '" data-rows="' + esc(JSON.stringify(byYear[String(yr)] || [])) + '" />';
    }).join("");
    return '<svg class="profit-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(t("多版本年度盈利（千元）", "Multi-version annual profit (k CNY)")) + '">'
      + '<line class="yr-guide" y1="' + padT + '" y2="' + plotB + '" stroke="#1a1a18" stroke-opacity="0.35" stroke-dasharray="3 3" visibility="hidden" />'
      + '<line x1="' + padL + '" y1="' + zero.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + zero.toFixed(1) + '" stroke="rgba(23,25,27,0.28)" />'
      + axis + meanLine + drawn + dots + valueTexts + yearTexts + hits + "</svg>";
  }
  function viewProfit() {
    var p = ensureProfitCmp();
    if (!p) {
      return '<p class="empty">' + t("还没有项目。", "No projects yet.") + "</p>";
    }
    S.projectId = p.id;
    var focusId = S.profitCmp.focus;
    if (focusId) {
      if (!S.ver) S.ver = {};
      S.ver[p.id] = focusId;
    }
    var ready = profitReadyVers(p);
    var projPick = '<div class="profit-proj"><span class="mist">' + t("项目", "Project") + '</span><button type="button" class="cmp-proj" data-act="profit-pick-open" aria-haspopup="listbox"><b>' + esc(p.short) + '</b><span class="code">' + esc(p.code) + '</span></button></div>';
    if (S.picker === "profit") {
      var items = Q.projects.map(function (pp) {
        var n = profitReadyVers(pp).length;
        return '<button type="button" class="proj-pick' + (pp.id === p.id ? " is-on" : "") + '" data-act="profit-pick" data-pid="' + pp.id + '"><b>' + esc(pp.short) + '</b><span class="code">' + esc(pp.code) + '</span><span class="stage-badge">' + (n ? t(n + " 个版本有结果", n + " versions ready") : t("暂无结果", "No result")) + "</span></button>";
      }).join("");
      projPick += '<div class="overlay" data-act="profit-pick-close"><div class="overlay-card pick-pop" role="dialog" aria-modal="true" aria-label="' + t("选择项目", "Select Project") + '"><h2>' + t("选择项目", "Select Project") + '</h2><div class="pick-list">' + items + "</div></div></div>";
    }
    if (!ready.length) {
      return '<div class="profit-tabbar">' + projPick + "</div>"
        + '<p class="empty">' + t("这个项目还没有 Program Performance 结果。请推进到该阶段后再查看。", "No Program Performance result yet. Advance to that stage first.") + "</p>";
    }
    if (!S.ui) S.ui = {};
    var pageTab = S.ui.profitPageTab || "profit";
    if (pageTab === "curve" || (pageTab !== "profit" && pageTab !== "cost")) pageTab = "profit";
    var pageTabs = [
      ["profit", t("项目表现", "Program Performance")],
      ["cost", t("成本结构与敏感性", "Cost & Sensitivity")]
    ];
    var tabBtns = pageTabs.map(function (pair) {
      var on = pair[0] === pageTab;
      return '<button type="button" class="stage-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-act="profit-page-tab" data-tab="' + pair[0] + '">' + esc(pair[1]) + "</button>";
    }).join("");
    var panel = pageTab === "cost" ? profitView(p, "cost") : profitView(p, "profit");
    return '<div class="profit-deep"><div class="profit-tabbar"><div class="stage-tabs" role="tablist">' + tabBtns + "</div>"
      + '<div class="profit-tabbar-acts">' + projPick + ppFoldActsHtml() + "</div></div>"
      + panel + ppBackTopHtml() + "</div>";
  }

  function itemName(gate, id) {
    var items = gate === "pm1" ? Q.pm1Items : Q.costModules;
    var hit = items.filter(function (it) { return it.id === id; })[0];
    return hit ? hit.name : id;
  }
  function pushEvent(pid, title, text) {
    if (!S.events[pid]) S.events[pid] = [];
    S.events[pid].push({ title: title, text: text, at: TODAY });
  }
  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = 0;
      save();
    }, 200);
  }
  function restoreFocus(focus, caret) {
    if (!focus) return;
    var el = document.querySelector('[data-focus="' + String(focus).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]');
    if (!el || !el.focus) return;
    try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    if (el.setSelectionRange && typeof el.value === "string") {
      var start = caret && caret.start != null ? caret.start : el.value.length;
      var end = caret && caret.end != null ? caret.end : start;
      try { el.setSelectionRange(start, end); } catch (err2) { /* number inputs */ }
    }
  }
  function lightCalcRefresh() {
    if (S.view !== "input" || S._inEmpty) return;
    var p = project(S.projectId);
    if (!p || isPastView(p)) return;
    var panel = document.querySelector(".inws-main .tab-panel");
    if (!panel) return;
    var stage = KIND[S.inputKind];
    if (stage == null) stage = stageOf(p);
    var focus = S.focus;
    var caret = S._caret;
    var active = document.activeElement;
    if (active && active.dataset && active.dataset.focus) {
      focus = active.dataset.focus;
      S.focus = focus;
      try {
        if (active.selectionStart != null) caret = { start: active.selectionStart, end: active.selectionEnd };
      } catch (err) { /* number inputs */ }
    }
    var matX = 0;
    var matScroll = document.querySelector(".mat-scroll");
    if (matScroll) matX = matScroll.scrollLeft;
    disposeCharts();
    panel.innerHTML = stageBody(p, stage, true);
    restoreFocus(focus, caret);
    S._caret = null;
    hoistInputTabs();
    mountCharts();
    syncStickyOffset();
    restoreMatScroll(matX);
    requestAnimationFrame(function () { restoreMatScroll(matX); });
  }
  function restoreMatScroll(matX) {
    var matScroll = document.querySelector(".mat-scroll");
    if (matScroll) matScroll.scrollLeft = matX || 0;
    bindMatHbar();
  }
  function syncMatHbar() {
    var sc = document.querySelector(".mat-scroll");
    var bar = document.querySelector(".mat-hbar");
    if (!sc || !bar) return;
    var max = sc.scrollWidth - sc.clientWidth;
    if (max <= 1) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    var thumb = bar.querySelector(".mat-hbar-thumb");
    if (!thumb) return;
    var track = bar.clientWidth;
    var tw = Math.max(36, Math.round(track * (sc.clientWidth / sc.scrollWidth)));
    var left = Math.round((track - tw) * (sc.scrollLeft / max));
    thumb.style.width = tw + "px";
    thumb.style.transform = "translateX(" + left + "px)";
  }
  function bindMatHbar() {
    var sc = document.querySelector(".mat-scroll");
    var bar = document.querySelector(".mat-hbar");
    if (!sc || !bar) return;
    syncMatHbar();
    if (sc._matHbarBound) return;
    sc._matHbarBound = true;
    sc.addEventListener("scroll", syncMatHbar, { passive: true });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(syncMatHbar);
      ro.observe(sc);
      var table = sc.querySelector("table");
      if (table) ro.observe(table);
      sc._matHbarRo = ro;
    }
    var thumb = bar.querySelector(".mat-hbar-thumb");
    var drag = null;
    bar.addEventListener("pointerdown", function (e) {
      var max = sc.scrollWidth - sc.clientWidth;
      if (max <= 0 || !thumb) return;
      var rect = bar.getBoundingClientRect();
      var tw = thumb.offsetWidth;
      if (e.target !== thumb) {
        var ratio = (e.clientX - rect.left - tw / 2) / Math.max(1, rect.width - tw);
        sc.scrollLeft = Math.max(0, Math.min(max, ratio * max));
      }
      drag = { x: e.clientX, left: sc.scrollLeft };
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* capture optional */ }
      e.preventDefault();
    });
    bar.addEventListener("pointermove", function (e) {
      if (!drag || !thumb) return;
      var max = sc.scrollWidth - sc.clientWidth;
      var travel = Math.max(1, bar.clientWidth - thumb.offsetWidth);
      sc.scrollLeft = drag.left + (e.clientX - drag.x) * (max / travel);
    });
    function endDrag() { drag = null; }
    bar.addEventListener("pointerup", endDrag);
    bar.addEventListener("pointercancel", endDrag);
  }
  function scheduleCalcRefresh() {
    if (calcTimer) clearTimeout(calcTimer);
    calcTimer = setTimeout(function () {
      calcTimer = 0;
      lightCalcRefresh();
    }, 200);
  }
  function applyBindTyping(el) {
    var pid = S.projectId;
    if (!pid || !bag(pid) || isPastView(project(pid))) return;
    setPath(bag(pid), el.dataset.bind, el.value);
    S.focus = el.dataset.bind;
    try {
      if (el.selectionStart != null) S._caret = { start: el.selectionStart, end: el.selectionEnd };
      else S._caret = null;
    } catch (err) { S._caret = null; }
    scheduleSave();
    scheduleCalcRefresh();
  }
  function applyBind(el) {
    var pid = S.projectId;
    if (!pid || !bag(pid) || isPastView(project(pid))) return;
    setPath(bag(pid), el.dataset.bind, el.value);
    S.focus = el.dataset.bind;
    S._scroll = captureScroll();
    S._flash = true;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    if (calcTimer) { clearTimeout(calcTimer); calcTimer = 0; }
    save();
    render();
  }
  function onInput(e) {
    var el = e.target;
    if (S._overlay === "quick-quote" && S._quickQuote && el && el.hasAttribute) {
      if (el.hasAttribute("data-qq-query")) {
        S._quickQuote.query = el.value || "";
        var qqList = document.querySelector(".qq-list");
        if (qqList) {
          qqList.innerHTML = quickQuoteList();
          qqList.scrollTop = 0;
        }
        return;
      }
      if (el.hasAttribute("data-np")) {
        readNewProjectDraft();
        return;
      }
    }
    if (el && el.hasAttribute && el.hasAttribute("data-list-query")) {
      if (e.isComposing) return;
      if (!S.ui) S.ui = {};
      S.ui.listQuery = el.value || "";
      S.ui.todoPage = 1;
      S.ui.listSearchOpen = true;
      S.focus = "list-query";
      try {
        if (el.selectionStart != null) S._caret = { start: el.selectionStart, end: el.selectionEnd };
        else S._caret = null;
      } catch (err) { S._caret = null; }
      render();
      return;
    }
    if (el && el.hasAttribute && el.hasAttribute("data-todo-col-q")) {
      if (e.isComposing) return;
      if (!S.ui) S.ui = {};
      if (!S.ui.todoColPop || S.ui.todoColPop.col !== el.dataset.col) return;
      S.ui.todoColPop.query = el.value || "";
      S.focus = "todo-col-q";
      try {
        if (el.selectionStart != null) S._caret = { start: el.selectionStart, end: el.selectionEnd };
        else S._caret = null;
      } catch (errCol) { S._caret = null; }
      render();
      return;
    }
    if (!el.dataset || !el.dataset.bind || el.tagName === "SELECT") return;
    applyBindTyping(el);
  }
  function onChange(e) {
    var el = e.target;
    if (!el.dataset) return;
    if (el.hasAttribute("data-todo-page-size")) {
      if (!S.ui) S.ui = {};
      var sizePick = parseInt(el.value, 10);
      S.ui.todoPageSize = (sizePick === 20 || sizePick === 50) ? sizePick : 10;
      S.ui.todoPage = 1;
      render();
      return;
    }
    if (el.hasAttribute("data-todo-col-toggle")) {
      if (!S.ui || !S.ui.todoColPop || S.ui.todoColPop.col !== el.dataset.col) return;
      var val = el.dataset.val || "";
      var draftT = S.ui.todoColPop.draft || [];
      var ix = draftT.indexOf(val);
      if (el.checked) {
        if (ix < 0) draftT.push(val);
      } else if (ix >= 0) {
        draftT.splice(ix, 1);
      }
      S.ui.todoColPop.draft = draftT;
      render();
      return;
    }
    if (el.hasAttribute("data-todo-col-all")) {
      if (!S.ui || !S.ui.todoColPop || S.ui.todoColPop.col !== el.dataset.col) return;
      var qAll = String(S.ui.todoColPop.query || "").trim().toLowerCase();
      var vis = (S.ui.todoColPop.universe || []).filter(function (v) {
        return !qAll || String(v).toLowerCase().indexOf(qAll) >= 0;
      });
      if (el.checked) {
        var merged = (S.ui.todoColPop.draft || []).slice();
        vis.forEach(function (v) { if (merged.indexOf(v) < 0) merged.push(v); });
        S.ui.todoColPop.draft = merged;
      } else {
        S.ui.todoColPop.draft = (S.ui.todoColPop.draft || []).filter(function (v) {
          return vis.indexOf(v) < 0;
        });
      }
      render();
      return;
    }
    if (el.dataset.act === "role-select") {
      S.role = canonRole(el.value);
      if (clampCostTab()) {
        var pSel = project(S.projectId);
        if (pSel) {
          if (S.view === "input") go("#/p/" + pSel.id + "/in/s2");
          else if (S.view === "project" && S.look === 4) go("#/p/" + pSel.id + "/s/4/overview");
        }
      }
      save();
      render();
      return;
    }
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
      var who = assignLabel(bag(pid).assign.pm, "PM");
      pushEvent(pid, el.dataset.gate === "pm1" ? "PM 确认 1" : "PM 确认 2", who + (on ? " 勾上「" : " 取消「") + itemName(el.dataset.gate, el.dataset.item) + "」");
      var p = project(pid);
      if (el.dataset.gate === "pm2" && on && p && stageOf(p) === 5 && stageGapCount(pid, 5) === 0) {
        save();
        slideTo(pid, 6, "盈利分析", who + " 勾齐 PM 确认 2，生成盈利分析。", { profit: true, collapse: true });
        return;
      }
      save();
      render();
      return;
    }
    if (el.dataset.bind) applyBind(el);
  }
  function readNewProjectDraft() {
    if (!S.ui) S.ui = {};
    if (!S.ui.newProject) S.ui.newProject = {};
    var card = document.querySelector(".new-project-card");
    if (!card) return S.ui.newProject;
    Array.prototype.forEach.call(card.querySelectorAll("[data-np]"), function (el) {
      S.ui.newProject[el.getAttribute("data-np")] = el.value || "";
    });
    return S.ui.newProject;
  }
  function createDemoProject() {
    var draft = readNewProjectDraft();
    var short = String(draft.short || "").trim() || t("新项目", "New Project");
    var customer = String(draft.customer || "").trim() || short;
    var vehicle = String(draft.vehicle || "").trim() || t("待定产品", "TBD product");
    var n = ((S.extraProjects && S.extraProjects.length) || 0) + 1;
    var code = String(draft.code || "").trim() || ("QWS-DEMO-" + String(9000 + n));
    var id = "demo-" + Date.now().toString(36);
    while (project(id)) id = "demo-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1000);
    var emptySrc = Q.projects.filter(function (p) { return p.id === "caf" || p.id === "byd"; })[0] || Q.projects[0];
    var forms = clone(emptySrc.forms);
    ensureForms(forms);
    Q.roles.forEach(function (r) { forms.assign[r.id] = []; });
    forms.prep = forms.prep || {};
    forms.prep.customerName = customer;
    forms.prep.irs = code;
    forms.prep.vehicle = vehicle;
    forms.prep.quoteNo = "Q-DEMO-" + n;
    forms.prep.modelYear = forms.prep.modelYear || "2028";
    forms.prep.currency = forms.prep.currency || "CNY";
    forms.prep.kickoff = forms.prep.kickoff || "06/12/2026";
    forms.prep.quoteDue = forms.prep.quoteDue || "20/12/2026";
    forms.volume = forms.volume || { years: [2028], customer: {}, sample: {} };
    if (!forms.volume.years || !forms.volume.years.length) forms.volume.years = [2028];
    var p = {
      id: id,
      code: code,
      short: short,
      name: customer + " · " + vehicle,
      due: "2026-12-20",
      currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms
    };
    if (!S.extraProjects) S.extraProjects = [];
    S.extraProjects.push(p);
    Q.projects.push(p);
    S.forms[id] = clone(forms);
    S.ver[id] = "v1";
    S.external[id] = false;
    S.approve[id] = [0, 0, 0, 0];
    S.events[id] = [];
    S.seen[id] = true;
    if (!S.verStage) S.verStage = {};
    S.verStage[id] = { v1: 0 };
    if (!S.verExternal) S.verExternal = {};
    S.verExternal[id] = { v1: false };
    S.look = 0;
    S._overlay = "";
    if (S.ui) S.ui.newProject = {};
    pushEvent(id, t("新建项目", "New Project"), t("演示空壳已建，进入报价准备。", "Demo shell created; opening prep."));
    save();
    go("#/p/" + id + "/in/prep/project");
  }
  function nextRoundNum(p) {
    var vs = versionsOf(p);
    var maxN = 0;
    vs.forEach(function (v) {
      var m = /V(\d+)/i.exec(v.label || "");
      if (m) maxN = Math.max(maxN, Number(m[1]));
    });
    var num = maxN + 1;
    while (vs.some(function (v) { return v.id === "v" + num; })) num += 1;
    return num;
  }
  function openNewRound(pid, fromId) {
    var p = project(pid);
    if (!p) return;
    var prev = latestVer(p);
    if (!prev) {
      var firstId = "v1";
      var firstVs = [{ id: firstId, label: "V1", latest: true, hasProfit: false }];
      p.versions = firstVs;
      if (!S.verMeta) S.verMeta = {};
      S.verMeta[pid] = firstVs;
      if (!S.verForms) S.verForms = {};
      S.verForms[pid] = {};
      S.verForms[pid][firstId] = clone(S.forms[pid] || p.forms || {});
      ensureForms(S.verForms[pid][firstId]);
      if (!S.verStage) S.verStage = {};
      S.verStage[pid] = {};
      S.verStage[pid][firstId] = 0;
      if (!S.verExternal) S.verExternal = {};
      S.verExternal[pid] = {};
      S.verExternal[pid][firstId] = false;
      if (!S.approve) S.approve = {};
      S.approve[pid] = [0, 0, 0, 0];
      S.ver[pid] = firstId;
      S.external[pid] = false;
      S.look = 0;
      S.seen[pid] = true;
      pushEvent(pid, t("发起报价", "Start Quote"), t("为本项目建立首轮报价 V1，进入报价准备。", "Opened first quotation V1 for this project; entering prep."));
      save();
      go("#/p/" + pid + "/in/prep/project");
      return;
    }
    var src = versionsOf(p).filter(function (v) { return fromId && v.id === fromId; })[0] || prev;
    var oldVersions = versionsOf(p);
    var stageSnap = {};
    var extSnap = {};
    var formSnap = {};
    var approveSnap = {};
    oldVersions.forEach(function (v) {
      stageSnap[v.id] = stageFor(p, v);
      if (S.verExternal && S.verExternal[pid] && Object.prototype.hasOwnProperty.call(S.verExternal[pid], v.id)) extSnap[v.id] = !!S.verExternal[pid][v.id];
      else extSnap[v.id] = !!S.external[pid];
      formSnap[v.id] = clone(bag(pid, v.id));
      if (S.verApprove && S.verApprove[pid] && Array.isArray(S.verApprove[pid][v.id]) && S.verApprove[pid][v.id].length === 4) approveSnap[v.id] = S.verApprove[pid][v.id].slice();
      else if (S.approve && Array.isArray(S.approve[pid]) && S.approve[pid].length === 4) approveSnap[v.id] = S.approve[pid].slice();
      else approveSnap[v.id] = extSnap[v.id] ? [1, 1, 1, 1] : [0, 0, 0, 0];
    });
    var num = nextRoundNum(p);
    var newId = "v" + num;
    var vs = oldVersions.map(function (v) {
      var copy = clone(v);
      copy.latest = false;
      return copy;
    });
    vs.push({
      id: newId,
      label: "V" + num,
      latest: true,
      from: src.label,
      hasProfit: false,
      metrics: src.metrics ? clone(src.metrics) : null,
      profit: null
    });
    if (!S.verMeta) S.verMeta = {};
    S.verMeta[pid] = vs;
    formSnap[newId] = clone(bag(pid, src.id));
    if (!S.verForms) S.verForms = {};
    S.verForms[pid] = formSnap;
    stageSnap[newId] = 0;
    if (!S.verStage) S.verStage = {};
    S.verStage[pid] = stageSnap;
    extSnap[newId] = false;
    if (!S.verExternal) S.verExternal = {};
    S.verExternal[pid] = extSnap;
    approveSnap[newId] = [0, 0, 0, 0];
    if (!S.verApprove) S.verApprove = {};
    S.verApprove[pid] = approveSnap;
    S.ver[pid] = newId;
    S.look = 0;
    pushEvent(pid, t("新一轮", "New Round"), t("从 " + src.label + " 复制出 V" + num + "。", "Copied " + src.label + " to V" + num + "."));
    save();
    go("#/p/" + pid + "/s/0");
  }
  function onClick(e) {
    var railClosed = false;
    if (flyKey && !e.target.closest("#side-fly") && !e.target.closest(".side-link[data-top]")) closeFly();
    if (typeof S._rail === "number" && !e.target.closest(".vrail") && !e.target.closest(".overlay")) {
      S._rail = null;
      railClosed = true;
    }
    var el = e.target.closest("[data-act]");
    if (schedPop.anchor && !e.target.closest(".wb-day-pop, .wb-chip, [data-act=\"sched-list\"]")) hideSchedPop();
    if (S._roleOpen && !e.target.closest(".role-ctl")) closeRoleMenu(!el);
    if (S.ui && S.ui.listSearchOpen && !(e.target.closest && e.target.closest(".search-ctl"))) closeListSearch(false);
    if (S.ui && S.ui.todoColPop && !(e.target.closest && e.target.closest(".todo-col-h"))) {
      S.ui.todoColPop = null;
      if (!(e.target.closest && e.target.closest("[data-act]"))) {
        render();
        return;
      }
    }
    var gateLabel = e.target.closest && e.target.closest("label");
    if (gateLabel && gateLabel.querySelector("input[data-gate]")) {
      e.stopPropagation();
      return;
    }
    if (!el) {
      if (S.verOpen && !e.target.closest(".ver-menu")) { S.verOpen = ""; render(); return; }
      if (railClosed) render();
      return;
    }
    var act = el.dataset.act;
    if (act !== "ver-toggle" && act !== "ver-pick" && S.verOpen) S.verOpen = "";
    var pid = S.projectId;
    S.focus = "";
    var lockEdit = { add: 1, del: 1, assign: 1, pick: 1, "confirm-stage": 1, "confirm-pm1": 1, "enter-pm2": 1, external: 1, "approve-pass": 1 };
    if (lockEdit[act] && isPastView(project(pid))) return;
    if (act === "ver-toggle") {
      S.verOpen = S.verOpen === el.dataset.key ? "" : el.dataset.key;
      render();
      return;
    }
    if (act === "ver-pick") {
      S.verOpen = "";
      if (el.dataset.change === "side-ver") {
        var whichPick = el.dataset.which;
        var sidePick = takeSide(S.compare[whichPick]);
        if (!sidePick.p) return;
        S.compare[whichPick] = sidePick.p.id + "@" + el.dataset.ver;
        go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
        return;
      }
      var vid = el.dataset.pid || S.projectId;
      if (vid) S.ver[vid] = el.dataset.ver;
      var pvPick = project(vid);
      if (pvPick && S.look > stageOf(pvPick)) S.look = stageOf(pvPick);
      save();
      if (S.view === "project" && vid) go("#/p/" + vid + "/s/" + stageOf(pvPick));
      else render();
      return;
    }
    if (act === "side-collapse") {
      SIDE.c = !sideCollapsed();
      saveSide();
      closeFly();
      applySide();
      trackInd(320);
      return;
    }
    if (act === "gap-toggle") {
      if (!S.ui) S.ui = {};
      var gk = el.dataset.key || "";
      S.ui.gapLeaf = S.ui.gapLeaf === gk ? "" : gk;
      save();
      render();
      return;
    }
    if (act === "gap-focus") {
      var gp = project(pid);
      var gl = gp && curLeaf(gp);
      var gg = gl && gl.gaps[Number(el.dataset.i)];
      if (gg && S.view === "input" && S.inputKind === "s2" && S.tab === "material" && matViewId() !== "parts") {
        if (!S.ui) S.ui = {};
        if (!S.ui.sectionTab) S.ui.sectionTab = {};
        S.ui.sectionTab["mat-view"] = "parts";
        S.focus = null;
        save();
        render();
      }
      if (gg) {
        focusGap(gg);
        var hit = document.activeElement;
        if (hit && hit.closest && hit.closest(".mat-scroll")) {
          hit.scrollIntoView({ inline: "nearest", block: "nearest" });
        }
      }
      return;
    }
    if (act === "rollback-to") {
      var rtp = project(pid);
      var target = Number(el.dataset.stage);
      if (!rtp || isNaN(target) || target < 0) return;
      var rtCur = stageOf(rtp);
      if (target >= rtCur) return;
      var rtv = versionOf(rtp);
      if (!S.verStage) S.verStage = {};
      if (!S.verStage[pid]) S.verStage[pid] = {};
      if (rtv) S.verStage[pid][rtv.id] = target;
      pushEvent(pid, "回退", "从「" + stageLabel(Q.stages[rtCur]) + "」回退到「" + stageLabel(Q.stages[target]) + "」。已填内容保留，这一阶段重新可改。");
      S.look = target;
      save();
      render();
      return;
    }
    if (act === "resume-task") {
      var resumeHash = el.dataset.hash || "";
      var resumeId = (resumeHash.match(/^#\/p\/([^/]+)/) || [])[1];
      if (resumeId && el.dataset.ver) S.ver[resumeId] = el.dataset.ver;
      go(resumeHash);
      return;
    }
    if (act === "go") {
      closeFly();
      if (window.innerWidth < 900 && !sideCollapsed()) {
        SIDE.c = true;
        saveSide();
        applySide();
      }
      var hash = el.dataset.hash || "";
      if (el.dataset.latest) {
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
      pruneExtraProjects();
      S = fresh();
      if ((location.hash || "") !== "#/home") location.hash = "#/home";
      else render();
      return;
    }
    if (act === "role-toggle") {
      var ctl = el.closest(".role-ctl");
      if (!ctl) return;
      var opening = !ctl.classList.contains("is-open");
      S._roleOpen = opening;
      ctl.classList.toggle("is-open", opening);
      el.setAttribute("aria-expanded", opening ? "true" : "false");
      if (!opening) {
        try { el.focus({ preventScroll: true }); } catch (errRole) { el.focus(); }
      }
      return;
    }
    if (act === "role") {
      S.role = canonRole(el.dataset.role);
      S._roleOpen = false;
      if (clampCostTab()) {
        var pRole = project(S.projectId);
        if (pRole) {
          if (S.view === "input") go("#/p/" + pRole.id + "/in/s2");
          else if (S.view === "project" && S.look === 4) go("#/p/" + pRole.id + "/s/4/overview");
        }
      }
      save();
      render();
      var roleBtn = document.querySelector(".role-btn");
      if (roleBtn) { try { roleBtn.focus({ preventScroll: true }); } catch (errRole2) { roleBtn.focus(); } }
      return;
    }
    if (act === "home-stage") {
      var hi = Number(el.dataset.i);
      if (isNaN(hi) || hi < 0 || hi > 7) return;
      S._boardJump = hi;
      go("#/board");
      return;
    }
    if (act === "board-stage") {
      var bi = Number(el.dataset.i);
      if (isNaN(bi) || bi < 0 || bi > 7) return;
      flashBoardLane(bi);
      return;
    }
    if (act === "board-span") {
      var spanPick = el.dataset.span === "month" ? "month" : "week";
      if (!S.ui) S.ui = {};
      if ((S.ui.boardSpan || "week") === spanPick) return;
      S.ui.boardSpan = spanPick;
      var trendHost = document.querySelector(".board-trend");
      if (trendHost && S.view === "board") {
        var trendBox = document.createElement("div");
        trendBox.innerHTML = fillTrendPanel();
        if (trendBox.firstElementChild) trendHost.replaceWith(trendBox.firstElementChild);
        var trendBtn = document.querySelector('.board-trend-switch [data-span="' + spanPick + '"]');
        if (trendBtn) {
          try { trendBtn.focus({ preventScroll: true }); } catch (errTrend) { trendBtn.focus(); }
        }
        return;
      }
      render();
      return;
    }
    if (act === "look") {
      var i = Number(el.dataset.i);
      var p = project(pid);
      if (!p || i < 0 || i > 7) return;
      go("#/p/" + pid + "/s/" + i);
      return;
    }
    if (act === "section-tab") {
      if (!S.ui) S.ui = {};
      if (!S.ui.sectionTab) S.ui.sectionTab = {};
      S.ui.sectionTab[el.dataset.key || ""] = el.dataset.tab || "";
      save();
      render();
      return;
    }
    if (act === "profit-page-tab") {
      if (!S.ui) S.ui = {};
      S.ui.profitPageTab = el.dataset.tab || "profit";
      save();
      render();
      return;
    }
    if (act === "tab") {
      if (S.view === "profit") {
        S.tab = el.dataset.tab;
        save();
        render();
        return;
      }
      var stageNow = S.view === "input" ? KIND[S.inputKind] : S.look;
      var tabId = el.dataset.tab;
      if (S.view === "input") go(tabHash(pid, stageNow, tabId, true));
      else go(tabHash(pid, stageNow, tabId, false));
      return;
    }
    if (act === "rail") {
      var ri = Number(el.dataset.i);
      var railP = project(pid);
      if (!railP || ri < 0 || ri > 7) return;
      if (S._overlay === "log" && S._rail === ri) {
        S._rail = null;
        S._overlay = "";
      } else {
        S._rail = ri;
        S._overlay = "log";
        overlayReturn = { act: "rail", i: String(ri) };
        S._lookMod = "";
      }
      render();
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
    var createAct = act === "quick-quote" || act.indexOf("qq-") === 0 || act === "new-round" || act === "confirm-new-round" || act === "new-project" || act === "create-project";
    if (createAct && !canCreateQuote()) return;
    if ((act === "quick-quote" || act.indexOf("qq-") === 0) && handleQuickQuote(act, el)) return;
    if (act === "round-from") {
      var roundVer = el.dataset.ver || "";
      if (!roundVer) return;
      S._newRoundFrom = roundVer;
      if (S._overlay === "quick-quote") {
        paintQuickQuote(".round-src .ver-opt.is-on");
        return;
      }
      render();
      return;
    }
    if (act === "new-round") {
      var nrPid = el.dataset.pid || pid;
      var nrp = project(nrPid);
      if (nrp && hasQuotes(nrp)) {
        var nrLatest = latestVer(nrp);
        S._newRoundPid = nrPid;
        S._newRoundFrom = nrLatest ? nrLatest.id : "";
        S._overlay = "new-round";
        render();
        return;
      }
      openNewRound(nrPid);
      return;
    }
    if (act === "confirm-new-round") {
      var crPid = el.dataset.pid || S._newRoundPid || "";
      var crFrom = el.dataset.ver || S._newRoundFrom || "";
      S._overlay = "";
      S._newRoundPid = "";
      S._newRoundFrom = "";
      if (!crPid) { render(); return; }
      openNewRound(crPid, crFrom);
      return;
    }
    if (act === "new-project") {
      S._overlay = "new-project";
      if (!S.ui) S.ui = {};
      if (!S.ui.newProject) S.ui.newProject = {};
      render();
      return;
    }
    if (act === "create-project") {
      createDemoProject();
      return;
    }
    if (act === "list-search") {
      if (!S.ui) S.ui = {};
      var searchCtl = el.closest(".search-ctl");
      var opening = !(searchCtl && searchCtl.classList.contains("is-open"));
      S.ui.listSearchOpen = opening;
      if (searchCtl) searchCtl.classList.toggle("is-open", opening);
      el.setAttribute("aria-expanded", opening ? "true" : "false");
      if (opening && searchCtl) {
        var searchInp = searchCtl.querySelector("[data-list-query]");
        if (searchInp) {
          try { searchInp.focus({ preventScroll: true }); } catch (errSearch) { searchInp.focus(); }
        }
      }
      return;
    }
    if (act === "list-search-clear") {
      if (!S.ui) S.ui = {};
      S.ui.listQuery = "";
      S.ui.todoPage = 1;
      S.ui.listSearchOpen = true;
      S.focus = "list-query";
      render();
      return;
    }
    if (act === "arch-filter") {
      if (!S.ui) S.ui = {};
      S.ui.archiveFilter = el.dataset.bucket || "";
      render();
      return;
    }
    if (act === "todo-filter") {
      if (!S.ui) S.ui = {};
      S.ui.todoFilter = el.dataset.bucket || "";
      S.ui.todoPage = 1;
      save();
      render();
      return;
    }
    if (act === "wb-scope") {
      if (!S.ui) S.ui = {};
      S.ui.todoFilter = "";
      S.ui.todoColFilters = {};
      S.ui.todoColPop = null;
      S.ui.todoPage = 1;
      S.ui.archiveFilter = "";
      S.ui.listQuery = "";
      S.ui.listSearchOpen = false;
      go(el.dataset.hash);
      return;
    }
    if (act === "wb-scope-clear") {
      if (!S.ui) S.ui = {};
      if (el.dataset.view === "todo") { S.ui.todoFilter = ""; S.ui.todoPage = 1; }
      go("#/" + el.dataset.view);
      return;
    }
    if (act === "home-tab") {
      if (!S.ui) S.ui = {};
      S.ui.homeTab = el.dataset.tab === "schedule" ? "schedule" : "overview";
      render();
      return;
    }
    if (act === "sched-step") {
      if (!S.ui) S.ui = {};
      var curDay = schedAnchor();
      var step = parseInt(el.getAttribute("data-dir"), 10) || 0;
      if (schedView() === "week") S.ui.schedAnchor = addDays(curDay, step * 7);
      else {
        var nextYm = shiftMonth(parseInt(curDay.slice(0, 4), 10), parseInt(curDay.slice(5, 7), 10), step);
        S.ui.schedAnchor = nextYm === TODAY.slice(0, 7) ? TODAY : nextYm + "-01";
      }
      render();
      return;
    }
    if (act === "sched-today") {
      if (!S.ui) S.ui = {};
      S.ui.schedAnchor = TODAY;
      render();
      return;
    }
    if (act === "sched-view") {
      if (!S.ui) S.ui = {};
      S.ui.schedView = el.dataset.view === "week" ? "week" : "month";
      render();
      return;
    }
    if (act === "sched-task" || act === "sched-list") {
      openSchedPop(el, true);
      return;
    }
    if (act === "sched-close") {
      hideSchedPop();
      return;
    }
    if (act === "dash-cust-sort") {
      if (!S.ui) S.ui = {};
      S.ui.dashCustAsc = !S.ui.dashCustAsc;
      refreshDashCard("cust");
      return;
    }
    if (act === "dash-cust") {
      if (!S.ui) S.ui = {};
      var custName = el.dataset.cust || "";
      S.ui.dashCust = (!custName || S.ui.dashCust === custName) ? "" : custName;
      refreshDashCard("cust");
      return;
    }
    if (act === "dash-stage") {
      if (!S.ui) S.ui = {};
      var stRaw = el.dataset.stage;
      var stVal = stRaw === "" || stRaw == null ? null : parseInt(stRaw, 10);
      S.ui.dashStage = (stVal === null || isNaN(stVal) || S.ui.dashStage === stVal) ? null : stVal;
      refreshDashCard("pos");
      return;
    }
    if (act === "dash-result") {
      if (!S.ui) S.ui = {};
      var rid = el.dataset.result || "";
      S.ui.dashResult = S.ui.dashResult === rid ? "" : rid;
      var hadFocus = document.activeElement === el;
      refreshDashCard("result");
      var resultBtn = hadFocus && rid && document.querySelector('.dash-result-shell [data-act="dash-result"][data-result="' + rid + '"]');
      if (resultBtn) resultBtn.focus({ preventScroll: true });
      return;
    }
    if (act === "todo-page") {
      if (el.disabled) return;
      if (!S.ui) S.ui = {};
      var nextPage = parseInt(el.dataset.page, 10) || 1;
      if (nextPage < 1 || nextPage === S.ui.todoPage) return;
      S.ui.todoPage = nextPage;
      render();
      return;
    }
    if (act === "todo-col-open") {
      if (!S.ui) S.ui = {};
      var colOpen = el.dataset.col || "";
      if (S.ui.todoColPop && S.ui.todoColPop.col === colOpen) {
        S.ui.todoColPop = null;
        render();
        return;
      }
      var filtersOpen = todoColFilters();
      S.ui.todoColPop = {
        col: colOpen,
        query: "",
        draft: Array.isArray(filtersOpen[colOpen]) ? filtersOpen[colOpen].slice() : null
      };
      S.focus = "todo-col-q";
      render();
      return;
    }
    if (act === "todo-col-only") {
      if (!S.ui) S.ui = {};
      var onlyCol = el.dataset.col || "";
      var onlyVal = el.dataset.val || "";
      if (onlyCol) todoColFilters()[onlyCol] = [onlyVal];
      S.ui.todoColPop = null;
      S.ui.todoPage = 1;
      render();
      return;
    }
    if (act === "todo-col-ok") {
      if (!S.ui || !S.ui.todoColPop || S.ui.todoColPop.col !== el.dataset.col) return;
      var colOk = el.dataset.col || "";
      var draftOk = S.ui.todoColPop.draft || [];
      var universeOk = S.ui.todoColPop.universe || [];
      var filtersOk = todoColFilters();
      if (universeOk.length && draftOk.length >= universeOk.length && universeOk.every(function (v) { return draftOk.indexOf(v) >= 0; })) {
        delete filtersOk[colOk];
      } else {
        filtersOk[colOk] = draftOk.slice();
      }
      S.ui.todoColPop = null;
      S.ui.todoPage = 1;
      render();
      return;
    }
    if (act === "todo-col-reset") {
      if (!S.ui) S.ui = {};
      var colReset = el.dataset.col || "";
      delete todoColFilters()[colReset];
      if (S.ui.todoColSort && S.ui.todoColSort.col === colReset) S.ui.todoColSort = null;
      S.ui.todoColPop = null;
      S.ui.todoPage = 1;
      render();
      return;
    }
    if (act === "todo-col-sort") {
      if (!S.ui) S.ui = {};
      var colSort = el.dataset.col || "";
      var dirSort = el.dataset.dir === "desc" ? "desc" : "asc";
      if (S.ui.todoColSort && S.ui.todoColSort.col === colSort && S.ui.todoColSort.dir === dirSort) S.ui.todoColSort = null;
      else S.ui.todoColSort = { col: colSort, dir: dirSort };
      S.ui.todoColPop = null;
      S.ui.todoPage = 1;
      render();
      return;
    }
    if (act === "lang") {
      S.lang = S.lang === "en" ? "zh" : "en";
      save();
      render();
      return;
    }
    if (act === "theme") {
      setTheme(el.dataset.theme);
      render();
      return;
    }
    if (act === "look-mod") {
      S._lookMod = el.dataset.mod || "";
      render();
      return;
    }
    if (act === "profit-top") {
      if (!S.ui) S.ui = {};
      S.ui.profitTop = el.dataset.mode || "curve";
      save();
      render();
      return;
    }
    if (act === "wf-mode") {
      if (!S.ui) S.ui = {};
      S.ui.wfMode = el.dataset.mode || "first";
      save();
      render();
      return;
    }
    if (act === "pick-scenario") {
      if (!S.ui) S.ui = {};
      S.ui.scenario = el.dataset.scen || "base";
      save();
      render();
      return;
    }
    if (act === "export-profit-csv") {
      var ep = project(pid);
      if (ep) exportProfitCsv(ep);
      return;
    }
    if (act === "overlay") {
      S._overlay = el.dataset.overlay || "";
      overlayReturn = S._overlay === "log" ? { act: "overlay", overlay: "log" } : null;
      if (S._overlay === "log") S._rail = null;
      S._lookMod = "";
      render();
      return;
    }
    if (act === "close-overlay") {
      var fromBackdrop = el.classList.contains("overlay") && e.target === el;
      var fromCloseBtn = el.classList.contains("btn") || el.tagName === "BUTTON";
      if (!fromBackdrop && !fromCloseBtn) return;
      if (S._overlay === "quick-quote") { closeQuickQuote(true); return; }
      S._overlay = "";
      S._newRoundPid = "";
      S._newRoundFrom = "";
      S._lookMod = "";
      S._rail = null;
      render();
      return;
    }
    if (act === "close-year-drill") {
      var yearBackdrop = el.classList.contains("overlay") && e.target === el;
      var yearCloseBtn = el.classList.contains("btn") || el.tagName === "BUTTON";
      if (!yearBackdrop && !yearCloseBtn) return;
      if (!S.ui) S.ui = {};
      S.ui.compareYearCell = null;
      renderCmpPop();
      return;
    }
    if (act === "close-compare") {
      var cmpBackdrop = el.classList.contains("overlay") && e.target === el;
      var cmpCloseBtn = el.classList.contains("btn") || el.tagName === "BUTTON";
      if (!cmpBackdrop && !cmpCloseBtn) return;
      if (S.ui) S.ui.compareYearCell = null;
      S.compare.open = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right);
      return;
    }
    if (act === "confirm-stage") {
      var next = Number(el.dataset.next);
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
    if (act === "open-picker") { S.picker = el.dataset.which; render(); return; }
    if (act === "close-picker" || act === "profit-pick-close") {
      if (e.target.closest(".overlay-card")) return;
      S.picker = "";
      render();
      return;
    }
    if (act === "profit-pick-open") {
      S.picker = "profit";
      render();
      return;
    }
    if (act === "profit-pick") {
      var profitPid = el.dataset.pid;
      if (!project(profitPid)) return;
      S.picker = "";
      resetProfitCmp(profitPid);
      save();
      go("#/profit/" + profitPid);
      return;
    }
    if (act === "profit-chip") {
      ensureProfitCmp();
      var chipVer = el.dataset.ver;
      if (!chipVer || !S.profitCmp) return;
      if (chipVer === S.profitCmp.focus) return;
      var onList = S.profitCmp.on || [];
      var at = onList.indexOf(chipVer);
      if (at >= 0) S.profitCmp.on = onList.filter(function (id) { return id !== chipVer; });
      else S.profitCmp.on = onList.concat([chipVer]);
      save();
      render();
      return;
    }
    if (act === "profit-focus") {
      ensureProfitCmp();
      var focusVer = el.dataset.ver;
      if (!focusVer || !S.profitCmp) return;
      S.profitCmp.focus = focusVer;
      if ((S.profitCmp.on || []).indexOf(focusVer) < 0) S.profitCmp.on = (S.profitCmp.on || []).concat([focusVer]);
      if (!S.ver) S.ver = {};
      S.ver[S.profitCmp.pid] = focusVer;
      S.projectId = S.profitCmp.pid;
      save();
      render();
      return;
    }
    if (act === "pick-project") {
      var chosen = project(el.dataset.pid);
      if (!chosen) return;
      var latest = latestVer(chosen);
      S.compare[el.dataset.which] = chosen.id + "@" + (latest ? latest.id : "v1");
      S.picker = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
      return;
    }
    if (act === "pick") { S.picking = S.picking === el.dataset.role ? "" : el.dataset.role; save(); render(); return; }
    if (act === "assign") {
      var roleKey = el.dataset.role;
      var personId = el.dataset.person || "";
      var curIds = assignIds(bag(pid).assign[roleKey]);
      if (!personId) curIds = [];
      else {
        var ix = curIds.indexOf(personId);
        if (ix >= 0) curIds.splice(ix, 1);
        else curIds.push(personId);
      }
      bag(pid).assign[roleKey] = curIds;
      save();
      render();
      return;
    }
    if (act === "toggle") {
      var key = el.dataset.key;
      if (!S.ui) S.ui = {};
      var wasOpen = foldOpen(key);
      S.ui[key] = !wasOpen;
      if (!wasOpen) S._animDrawer = key;
      render();
      return;
    }
    if (act === "pp-back-top") {
      scrollPageTop();
      return;
    }
    if (act === "pp-fold-all") {
      if (!S.ui) S.ui = {};
      var openAll = el.dataset.open === "1";
      ppFoldKeys().forEach(function (foldKey) { S.ui[foldKey] = openAll; });
      save();
      render();
      return;
    }
    if (act === "pp-jump") {
      if (!S.ui) S.ui = {};
      var jump = el.dataset.jump;
      var spec = jump === "cm" ? { fold: "pp:unit", metric: "cmPct" }
        : jump === "ebit" ? { fold: "pp:is", metric: "ebitPct" }
          : { fold: "pp:cash", metric: "" };
      if (ppOnCostTab()) {
        if (S.view === "profit") S.ui.profitPageTab = "profit";
        else S.tab = "profit";
      }
      S.ui[spec.fold] = true;
      S.ui["pp:header"] = true;
      S._ppJump = spec;
      save();
      render();
      return;
    }
    if (act === "add") {
      var kind = el.dataset.add;
      var f = bag(pid);
      if (kind === "material") {
        if (!f.material) f.material = { rows: [] };
        if (!f.material.rows) f.material.rows = [];
        f.material.rows.push(Q.blanks.part());
        if (!S.ui) S.ui = {};
        if (!S.ui.sectionTab) S.ui.sectionTab = {};
        S.ui.sectionTab["mat-view"] = "parts";
        S.focus = "material.rows." + (f.material.rows.length - 1) + ".pn";
      } else if (kind === "labor") f.labor.ops.push(Q.blanks.op());
      else if (kind === "cons") f.cons.rows.push(Q.blanks.cons());
      else if (kind === "capex") f.capex.groups[el.dataset.group].push(Q.blanks.equip());
      save();
      render();
      return;
    }
    if (act === "del") {
      var delPathName = el.dataset.path || "";
      delPath(bag(pid), delPathName);
      if (delPathName.indexOf("material.rows.") === 0 && S.ui) {
        Object.keys(S.ui).forEach(function (k) {
          if (k.indexOf("mat:" + pid + ":") === 0) delete S.ui[k];
        });
      }
      save();
      render();
      return;
    }
    if (act === "approve-pass") {
      var ap = project(pid);
      if (!ap || isPastView(ap)) return;
      var step = Number(el.dataset.step);
      if (isNaN(step) || step < 0 || step > 3) return;
      var flags = approveFlags(ap);
      for (var ai = 0; ai < step; ai++) if (!flags[ai]) return;
      if (flags[step]) return;
      setApproveStep(ap, step, true);
      var aWho = assignLabel(bag(pid).assign[step === 1 ? "finance" : (step === 0 ? "pm" : "bd")], step === 1 ? t("财务", "Finance") : (step === 0 ? "PM" : t("业务开发", "BD")));
      var aLabel = [t("报价提交", "Quote submitted"), t("财务控制审核", "Finance control review"), t("销售总监审核", "Sales director review"), t("授权对外报价", "Authorize external quote")][step];
      if (step === 3) {
        markExternal(ap);
        pushEvent(pid, "已对外", aWho + " " + aLabel + " · " + t("确认对外报价", "confirmed external quote") + "。");
      } else {
        pushEvent(pid, "审批", aWho + " · " + aLabel + " · " + t("已通过", "Passed") + "。");
      }
      save();
      render();
      return;
    }
    if (act === "external") {
      var qp = project(pid);
      if (!qp || externalOf(qp)) return;
      if (!approveReady(qp)) return;
      markExternal(qp);
      var who = assignLabel(bag(pid).assign.bd, t("业务开发", "BD"));
      pushEvent(pid, "已对外", who + " 确认对外报价。");
      save();
      render();
      return;
    }
    if (act === "side") {
      S.compare[el.dataset.which] = el.dataset.key;
      var open = S.compare.open ? "/" + S.compare.open : "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right + open);
      return;
    }
    if (act === "compare-tab") {
      if (!S.ui) S.ui = {};
      S.ui.compareTab = el.dataset.mode === "metrics" ? "metrics" : (el.dataset.mode === "cost" ? "cost" : "curve");
      save();
      render();
      return;
    }
    if (act === "compare-diff-toggle") {
      if (!S.ui) S.ui = {};
      S.ui.compareDiffOpen = !S.ui.compareDiffOpen;
      save();
      render();
      return;
    }
    if (act === "compare-metrics-filter") {
      if (!S.ui) S.ui = {};
      S.ui.compareMetricsChanged = !S.ui.compareMetricsChanged;
      S.ui.compareDiffOpen = true;
      save();
      render();
      return;
    }
    if (act === "compare-cost-view") {
      if (!S.ui) S.ui = {};
      S.ui.compareCostView = el.dataset.mode === "cards" ? "cards" : "bars";
      save();
      render();
      return;
    }
    if (act === "swap") {
      var tmp = S.compare.left;
      S.compare.left = S.compare.right;
      S.compare.right = tmp;
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (S.compare.open ? "/" + S.compare.open : ""));
      return;
    }
    if (act === "compare-year-cell") {
      if (!S.ui) S.ui = {};
      S.ui.compareYearCell = { year: el.dataset.year || "", row: el.dataset.row || "" };
      renderCmpPop();
      var hitRow = document.querySelector(".cmp-year-pop .is-focus");
      if (hitRow) hitRow.scrollIntoView({ block: "center" });
      return;
    }
    if (act === "cmp-year-mode") {
      if (!S.ui) S.ui = {};
      S.ui.cmpYearMode = el.dataset.mode || "diff";
      renderCmpPop();
      return;
    }
    if (act === "cmp-exp") {
      if (!S.ui) S.ui = {};
      if (!S.ui.cmpOpen) S.ui.cmpOpen = {};
      S.ui.cmpOpen[el.dataset.key] = !S.ui.cmpOpen[el.dataset.key];
      renderCmpPop();
      return;
    }
    if (act === "compare-open") {
      var mod = el.dataset.mod;
      var nextOpen = S.compare.open === mod ? "" : mod;
      S.compare.open = nextOpen;
      if (nextOpen) S._animDrawer = "cmp:" + nextOpen;
      go("#/compare/" + S.compare.left + "/" + S.compare.right + (nextOpen ? "/" + nextOpen : ""));
    }
  }

  var _renderedView = null;
  /* Overlay / picker / drawer / float state is NOT part of view identity — open/close
     must keep background scroll. Stage / leaf / project switches do reset. */
  function viewKey() {
    if (S.view === "project") return "project:" + S.projectId + ":" + S.look + ":" + (S.tab || "");
    if (S.view === "input") return "input:" + S.projectId + ":" + S.inputKind + ":" + (S.tab || "");
    if (S.view === "profit") return "profit:" + ((S.profitCmp && S.profitCmp.pid) || "");
    if (S.view === "compare") return "compare:" + S.compare.left + ":" + S.compare.right;
    return S.view || "";
  }
  function hoistInputTabs() {
    var main = document.querySelector(".inws-main");
    var scroll = main && main.querySelector(".inws-scroll");
    if (!main || !scroll) return;
    var stale = [];
    Array.prototype.forEach.call(main.children, function (n) {
      if (n.classList && (n.classList.contains("section-tabs") || n.classList.contains("section-tabs-block"))) stale.push(n);
    });
    stale.forEach(function (n) { n.remove(); });
    var first = scroll.querySelector(".section-tabs-block") || scroll.querySelector(".section-tabs");
    if (first) main.insertBefore(first, scroll);
  }
  function renderCmpPop() {
    var pop = document.querySelector(".cmp-pop");
    var mx = document.querySelector(".cmp-matrix-wrap");
    var top = pop ? pop.scrollTop : 0;
    var x = mx ? mx.scrollLeft : 0;
    S._scroll = captureScroll();
    render();
    pop = document.querySelector(".cmp-pop");
    mx = document.querySelector(".cmp-matrix-wrap");
    if (pop) pop.scrollTop = top;
    if (mx) mx.scrollLeft = x;
  }
  function captureScroll() {
    var pageEl = document.querySelector(".page");
    var inws = document.querySelector(".inws-scroll");
    return {
      page: pageEl ? pageEl.scrollTop : 0,
      inws: inws ? inws.scrollTop : null
    };
  }
  function normalizeScroll(raw) {
    if (raw && typeof raw === "object") {
      return { page: raw.page || 0, inws: raw.inws != null ? raw.inws : null };
    }
    return { page: raw || 0, inws: null };
  }
  function restoreScroll(pos) {
    if (!pos) return;
    var pageEl = document.querySelector(".page");
    var inws = document.querySelector(".inws-scroll");
    if (pageEl) pageEl.scrollTop = pos.page || 0;
    /* Input view: the form grows with its content; .page owns the scroll. */
    if (inws && pos.inws != null) inws.scrollTop = pos.inws;
  }
  function viewMissing() {
    return '<header class="page-head"><div><h1>' + t("找不到这一页", "Page not found") + "</h1>"
      + '<p class="lede">' + t("这个地址没有对应的页面。", "Nothing lives at this address.") + "</p>"
      + '<p><button type="button" class="btn btn-primary" data-act="go" data-hash="#/home">' + t("回首页", "Back home") + "</button></p></div></header>";
  }
  function render() {
    document.documentElement.setAttribute("lang", isEn() ? "en" : "zh-CN");
    document.title = isEn() ? "QWS Quotation" : "QWS 报价";
    clampCostTab();
    if (calcTimer) { clearTimeout(calcTimer); calcTimer = 0; }
    disposeCharts();
    chartOpts = {};
    cascadeToken += 1;
    clearTimeout(popHideTimer);
    popHideTimer = 0;
    /* Scroll owner is .page, including the input form. Keep it across
       same-identity re-renders (overlay / drawer / picker / gap panel / ver menu). */
    var pos = { page: 0, inws: null };
    var key = viewKey();
    if (S._scroll != null) {
      pos = normalizeScroll(S._scroll);
      S._scroll = null;
    } else if (_renderedView === key) {
      pos = captureScroll();
    }
    var matX = 0;
    var matBefore = document.querySelector(".mat-scroll");
    if (matBefore) matX = matBefore.scrollLeft;
    var focus = S.focus;
    var caret = S._caret;
    var inner = S.view === "home" ? viewHome()
      : S.view === "dash" ? viewDash()
        : S.view === "board" ? viewBoard()
        : S.view === "archive" ? viewArchive()
          : S.view === "compare" ? viewCompare()
            : S.view === "profit" ? viewProfit()
              : S.view === "input" ? viewInput()
                : S.view === "project" ? viewProject()
                : S.view === "missing" ? viewMissing()
                  : viewTodo();
    S._flash = false;
    S._caret = null;
    document.getElementById("app").innerHTML = shell(inner);
    _renderedView = key;
    renderSide();
    hoistInputTabs();
    restoreFocus(focus, caret);
    restoreMatScroll(matX);
    document.querySelectorAll(".main.is-readonly input, .main.is-readonly select, .main.is-readonly textarea").forEach(function (node) {
      node.disabled = true;
    });
    if (S.verOpen && !focus) {
      var opt = document.querySelector(".ver-opt.is-on") || document.querySelector(".ver-opt");
      if (opt) {
        try { opt.focus({ preventScroll: true }); } catch (err) { opt.focus(); }
      }
    }
    paintMotion();
    bindPpSticky();
    /* After focus()/layout: browsers may still scrollIntoView — re-apply twice. */
    var boardJump = null;
    if (S.view === "board" && typeof S._boardJump === "number") {
      boardJump = S._boardJump;
      S._boardJump = null;
    }
    restoreScroll(pos);
    restoreMatScroll(matX);
    requestAnimationFrame(function () {
      restoreScroll(pos);
      restoreMatScroll(matX);
      if (boardJump != null) flashBoardLane(boardJump);
      syncPpSticky();
      syncPpBackTop();
      runPpJump();
    });
  }
  function bindPpSticky() {
    var pageEl = document.querySelector(".page");
    if (!pageEl || pageEl._ppStickyBound) return;
    pageEl._ppStickyBound = true;
    pageEl.addEventListener("scroll", function () {
      if (schedPop.anchor) hideSchedPop();
      syncPpSticky();
      syncPpBackTop();
    }, { passive: true });
  }
  function bindCurveHover() {
    var box = document.querySelector(".curve-live");
    if (!box) return;
    var svg = box.querySelector(".profit-svg");
    var tip = box.querySelector(".curve-tip");
    var guide = svg && svg.querySelector(".yr-guide");
    if (!svg || !tip) return;
    function hide() {
      tip.hidden = true;
      if (guide) guide.setAttribute("visibility", "hidden");
      Array.prototype.forEach.call(svg.querySelectorAll(".pt.is-hot"), function (g) {
        g.classList.remove("is-hot");
        var c = g.querySelector("circle");
        if (c) c.setAttribute("r", c.getAttribute("data-r") || "4");
      });
    }
    function show(hit) {
      var year = hit.getAttribute("data-year");
      var x = hit.getAttribute("data-x");
      Array.prototype.forEach.call(svg.querySelectorAll(".pt"), function (g) {
        var c = g.querySelector("circle");
        var on = g.getAttribute("data-year") === year;
        g.classList.toggle("is-hot", on);
        if (c) c.setAttribute("r", on ? "7" : (c.getAttribute("data-r") || "4"));
      });
      if (guide && x) {
        guide.setAttribute("x1", x);
        guide.setAttribute("x2", x);
        guide.setAttribute("visibility", "visible");
      }
      var rows = [];
      try { rows = JSON.parse(hit.getAttribute("data-rows") || "[]"); } catch (err) { rows = []; }
      var cmpMode = box.classList.contains("is-profit-cmp");
      tip.innerHTML = "<b>" + esc(year) + "</b>" + rows.map(function (r) {
        if (cmpMode && !r.focus && (r.delta != null || r.pct != null)) {
          var toneCls = r.tone === "up" ? " is-up" : (r.tone === "down" ? " is-down" : "");
          return '<div class="curve-tip-row"><i style="background:' + esc(r.color) + '"></i><span>' + esc(r.name) + '</span><span class="curve-tip-vals"><b class="mono">' + esc(kYuan(r.v)) + '</b><em class="curve-tip-delta mono' + toneCls + '">' + esc(r.delta || "—") + " · " + esc(r.pct || "—") + "</em></span></div>";
        }
        return '<div class="curve-tip-row"><i style="background:' + esc(r.color) + '"></i><span>' + esc(r.name) + '</span><b class="mono">' + esc(kYuan(r.v)) + "</b></div>";
      }).join("");
      tip.hidden = false;
      var br = box.getBoundingClientRect();
      var dot = svg.querySelector(".pt.is-hot circle") || hit;
      var dr = dot.getBoundingClientRect();
      var left = dr.left - br.left + dr.width + 10;
      var top = dr.top - br.top - 8;
      tip.style.left = Math.max(8, left) + "px";
      tip.style.top = Math.max(8, top) + "px";
      var tw = tip.offsetWidth;
      if (left + tw > box.clientWidth - 8) tip.style.left = Math.max(8, dr.left - br.left - tw - 10) + "px";
    }
    svg.addEventListener("mouseover", function (e) {
      var hit = e.target.closest && e.target.closest(".yr-hit");
      if (hit) show(hit);
    });
    svg.addEventListener("mouseleave", hide);
  }
  function paintMotion() {
    var bar = document.querySelector(".topbar");
    if (bar) document.documentElement.style.setProperty("--topbar-h", bar.offsetHeight + "px");
    syncStickyOffset();
    bindCurveHover();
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
    mountCharts();
    bindCascade();
    bindSchedPop();
    syncRoleMenu();
    focusOverlay();
  }
  var schedPop = { anchor: null, pinned: false, show: 0, hide: 0 };
  function hideSchedPop() {
    clearTimeout(schedPop.show);
    clearTimeout(schedPop.hide);
    schedPop.anchor = null;
    schedPop.pinned = false;
    var pop = document.querySelector(".wb-day-pop");
    if (!pop) return;
    pop.classList.remove("is-open");
    pop.hidden = true;
    pop.innerHTML = "";
  }
  function placeSchedPop(anchor, pop) {
    var r = anchor.getBoundingClientRect();
    var w = pop.offsetWidth || 320;
    var h = pop.offsetHeight || 160;
    var left = Math.min(r.left, window.innerWidth - 8 - w);
    left = Math.max(8, left);
    var top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - 6 - h);
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }
  function schedClose() {
    return '<button type="button" class="wb-pop-close" data-act="sched-close" aria-label="' + esc(t("关闭", "Close")) + '">×</button>';
  }
  function schedPreview(it) {
    var role = it.b.role;
    var who = assignLabel(((bag(it.p.id) || {}).assign || {})[role], roleName(role));
    var gaps = it.b.gaps && it.b.gaps.length ? gapPhrase(it.b.gaps) : t("待处理", "Open");
    var kind = dueKind(it.p.due);
    var word = kind === "over" ? t("已超期", "Overdue") : kind === "near" ? t("临近", "Due Soon") : t("还早", "On Track");
    function line(icon, html) { return '<div class="wb-pop-line">' + ico(icon) + "<span>" + html + "</span></div>"; }
    return '<div class="wb-pop-head ' + schedTone(it.p.due) + '"><i></i><h4>' + esc(it.p.short) + " · " + esc(taskName(it)) + "</h4>" + schedClose() + "</div>"
      + line("cal", '<span class="mono">' + esc(taskStart(it.p)) + " → " + esc(it.p.due || "—") + '</span> <span class="due-badge is-' + kind + '">' + word + "</span>")
      + line("board", esc(stageLabel(Q.stages[it.stage])) + " · " + esc(who || "—"))
      + line("todo", esc(gaps))
      + '<div class="wb-pop-foot"><button type="button" class="btn btn-sm btn-primary" data-act="go" data-latest="1" data-hash="' + esc(it.b.href) + '">' + t("去处理", "Open task") + "</button></div>";
  }
  function openSchedPop(el, pin) {
    var pop = document.querySelector(".wb-day-pop");
    if (!pop || !el) return;
    clearTimeout(schedPop.show);
    clearTimeout(schedPop.hide);
    var open = todoItems();
    var html = "";
    if (el.dataset.act === "sched-task") {
      var it = open.filter(function (x) { return schedKey(x) === el.dataset.task; })[0];
      if (it) html = schedPreview(it);
    } else {
      var day = el.dataset.day || "";
      var pid = el.dataset.pid || "";
      var items = open.filter(function (x) { return pid ? x.p.id === pid : x.p.due === day; });
      if (items.length) {
        var head = pid ? items[0].p.short + " · " + t(items.length + " 项任务", items.length + " tasks") : day + " · " + items.length + t(" 条到期", " due");
        html = '<div class="wb-pop-head"><h4>' + esc(head) + "</h4>" + schedClose() + '</div><div class="wb-pop-list">' + items.map(schedChip).join("") + "</div>";
      }
    }
    if (!html) { hideSchedPop(); return; }
    var anchor = pop.contains(el) && schedPop.anchor ? schedPop.anchor : el;
    pop.innerHTML = html;
    pop.hidden = false;
    pop.classList.add("is-open");
    schedPop.anchor = anchor;
    schedPop.pinned = !!pin;
    placeSchedPop(anchor, pop);
  }
  function bindSchedPop() {
    schedPop.anchor = null;
    schedPop.pinned = false;
    clearTimeout(schedPop.show);
    clearTimeout(schedPop.hide);
    var root = document.querySelector(".wb-schedule");
    var pop = root && root.querySelector(".wb-day-pop");
    if (!pop || root._schedPopBound) return;
    root._schedPopBound = true;
    function laterHide() {
      clearTimeout(schedPop.show);
      clearTimeout(schedPop.hide);
      if (!schedPop.pinned) schedPop.hide = setTimeout(hideSchedPop, 220);
    }
    root.addEventListener("mouseover", function (e) {
      if (schedPop.pinned || !e.target.closest) return;
      if (pop.contains(e.target)) { clearTimeout(schedPop.hide); return; }
      var chip = e.target.closest(".wb-chip");
      if (!chip) { if (!pop.hidden) laterHide(); else clearTimeout(schedPop.show); return; }
      clearTimeout(schedPop.hide);
      if (chip === schedPop.anchor) return;
      clearTimeout(schedPop.show);
      schedPop.show = setTimeout(function () { if (!schedPop.pinned && chip.isConnected) openSchedPop(chip, false); }, 180);
    });
    root.addEventListener("mouseleave", laterHide);
    pop.addEventListener("pointerdown", function () { schedPop.pinned = true; clearTimeout(schedPop.hide); });
  }

  applyTheme(loadTheme());
  S = load();
  SIDE = loadSide();
  initSide();
  applySide();
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  document.addEventListener("keydown", function (e) {
    var cascadeCard = document.activeElement && document.activeElement.closest && document.activeElement.closest(".cascade-card");
    if (cascadeCard && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      var lane = cascadeCard.closest(".board-lane");
      if (lane) {
        e.preventDefault();
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          var cards = Array.prototype.slice.call(lane.querySelectorAll(".cascade-card"));
          var ix = cards.indexOf(cascadeCard);
          if (ix >= 0) {
            var nx = e.key === "ArrowDown" ? Math.min(cards.length - 1, ix + 1) : Math.max(0, ix - 1);
            if (cards[nx]) cards[nx].focus();
          }
        } else {
          var laneList = Array.prototype.filter.call(document.querySelectorAll(".board-lane"), function (el) {
            return el.offsetParent && el.querySelector(".cascade-card");
          });
          var li = laneList.indexOf(lane);
          var dir = e.key === "ArrowRight" ? 1 : -1;
          var nextLane = li >= 0 ? laneList[li + dir] : null;
          if (nextLane) {
            var hereCards = Array.prototype.slice.call(lane.querySelectorAll(".cascade-card"));
            var idxHere = hereCards.indexOf(cascadeCard);
            var nextCards = Array.prototype.slice.call(nextLane.querySelectorAll(".cascade-card"));
            var target = nextCards[Math.min(Math.max(idxHere, 0), nextCards.length - 1)];
            if (target) target.focus();
          }
        }
      }
      return;
    }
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
    if (S._overlay === "quick-quote") {
      if (e.isComposing) return;
      e.preventDefault();
      closeQuickQuote(true);
      return;
    }
    if (schedPop.anchor) {
      var back = schedPop.anchor;
      hideSchedPop();
      if (back.isConnected) back.focus({ preventScroll: true });
      return;
    }
    if (S._roleOpen) { closeRoleMenu(true); return; }
    if (S.ui && S.ui.listSearchOpen) { closeListSearch(true); return; }
    if (flyKey) { closeFly(); return; }
    if (S.verOpen) { S.verOpen = ""; render(); return; }
    if (S._overlay || S._lookMod || typeof S._rail === "number") {
      S._overlay = "";
      S._newRoundPid = "";
      S._newRoundFrom = "";
      S._lookMod = "";
      S._rail = null;
      render();
      return;
    }
    if (S.picker) { S.picker = ""; render(); return; }
    if (S.view === "compare" && S.compare.open && S.ui && S.ui.compareYearCell) {
      S.ui.compareYearCell = null;
      renderCmpPop();
      return;
    }
    if (S.view === "compare" && S.compare.open) {
      S.compare.open = "";
      go("#/compare/" + S.compare.left + "/" + S.compare.right);
    }
  });
  window.addEventListener("resize", function () {
    chartInst.forEach(function (c) { try { c.resize(); } catch (err) { /* disposed */ } });
    repositionCascade();
  });
  window.addEventListener("hashchange", onHash);
  if (!location.hash) location.hash = "#/home";
  else onHash();
})();
