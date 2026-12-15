/* QWS demo seed. Profit figures stay on each version and are never written by inputs. */
(function (root) {
  function L(name, value, note, count) {
    return { name: name, value: String(value), note: note || "", count: count !== false };
  }
  function pack(lines) {
    var n = 0;
    var any = false;
    lines.forEach(function (l) {
      if (l.count === false) return;
      var v = parseFloat(l.value);
      if (!isNaN(v)) { n += v; any = true; }
    });
    return { total: any ? Math.round(n * 100) / 100 : null, lines: lines };
  }
  function bump(lines, factor) {
    return lines.map(function (l) {
      if (l.count === false) return L(l.name, l.value, l.note, false);
      var v = parseFloat(l.value);
      if (isNaN(v)) return L(l.name, l.value, l.note, true);
      return L(l.name, (v * factor).toFixed(2), l.note, true);
    });
  }
  function mapArr(years, arr) {
    var o = {};
    years.forEach(function (y, i) { o[y] = arr && arr[i] != null ? String(arr[i]) : ""; });
    return o;
  }
  function yearStep(years, start, step) {
    var o = {};
    years.forEach(function (y, i) {
      o[y] = (Math.round((start + step * i) * 100) / 100).toFixed(2);
    });
    return o;
  }
  function F(side, group, key, en, zh, req, kind, sample) {
    return { side: side, group: group, key: key, en: en, zh: zh, req: !!req, kind: kind || "in", sample: sample || "" };
  }

  var FAW_Y = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034];
  var BMW_Y = [2028, 2029, 2030, 2031];
  var GWM_Y = [2027, 2028, 2029];
  var BB_Y = [2027, 2028, 2029, 2030];

  var prepSchema = [
    F("left", "一般信息", "customerName", "Customer Name (OEM)", "客户名称（主机厂）", true),
    F("left", "一般信息", "region", "Customer Region", "客户区域", true),
    F("left", "一般信息", "irs", "IRS Project Code", "待确认", true),
    F("left", "一般信息", "vehicle", "Vehicle and program name", "车型与项目名称", true),
    F("left", "一般信息", "modelYear", "Model year", "车型年", true),
    F("left", "一般信息", "quoteNo", "Customer quotation number", "客户报价编号"),
    F("left", "一般信息", "contact", "Customer contact name", "客户联系人"),
    F("left", "一般信息", "email", "Customer contact email", "客户联系邮箱"),
    F("left", "一般信息", "roof", "Roof type / Other business", "天窗类型 / 其他业务", true),
    F("left", "一般信息", "ihr", "Type of IHR/IHE", "待确认。注释 (2)"),
    F("left", "一般信息", "life", "Program life (years)", "项目寿命", false, "ro", "0 years"),
    F("left", "一般信息", "director", "Global Sales Director Inalfa", "英纳法全球销售总监"),
    F("left", "关键日期", "rfqDate", "RFQ Date received (dd/mm/yyyy)", "收到询价日期"),
    F("left", "关键日期", "kickoff", "RFQ Kick-off Date (dd/mm/yyyy)", "询价启动日期", true),
    F("left", "关键日期", "quoteDue", "Quotation due to customer (dd/mm/yyyy)", "向客户交报价的日期"),
    F("left", "关键日期", "nomination", "Project Nomination (dd/mm/yyyy)", "项目定点日期", true),
    F("left", "关键日期", "proto", "First prototype or pilot delivery (dd/mm/yyyy)", "首次样件或试制交付"),
    F("left", "关键日期", "tooled", "First production tooled part delivery (dd/mm/yyyy)", "首次正式工装件交付"),
    F("left", "关键日期", "ppap", "Full customer PPAP (dd/mm/yyyy)", "客户 PPAP"),
    F("left", "关键日期", "sop", "Start of Production (SOP) (dd/mm/yyyy)", "量产开始", true),
    F("left", "关键日期", "eop", "End of Production (EOP) (dd/mm/yyyy)", "量产结束", true),
    F("left", "产品开发", "desc", "Description of roof system", "天窗系统描述"),
    F("left", "产品开发", "newOrCarry", "New program or carry over", "新项目或沿用", true),
    F("left", "产品开发", "carry", "If carry over, what is the current program?", "若沿用，当前项目是什么", true),
    F("left", "产品开发", "ab", "A/B supplier", "A/B 点供应商", true),
    F("left", "产品开发", "bPct", "If B supplier what % of volume?", "若为 B 点，份额百分比", true),
    F("left", "产品开发", "roofDesign", "Inalfa responsible for roof design?", "英纳法是否负责天窗设计"),
    F("left", "产品开发", "drain", "Inalfa responsible for drain hose routing design?", "英纳法是否负责排水管布置设计"),
    F("left", "产品开发", "onsiteEng", "On site engineering support at customer required?", "是否需要在客户现场的工程支持"),
    F("left", "产品开发", "protoPhase", "Prototype phase or straight to production tooling?", "先样件阶段，还是直接生产工装"),
    F("right", "财务", "currency", "Currency of quotation", "报价币种", true),
    F("right", "财务", "dpo", "Days payables outstanding (DPO)", "应付账款天数。注释 (1)", false, "over", "60"),
    F("right", "财务", "dso", "Days sales outstanding (DSO)", "应收账款天数", false, "over", "45"),
    F("right", "财务", "turns", "Inventory turns (in days)", "库存周转天数。注释 (1)", false, "over", "30"),
    F("right", "财务", "matSurcharge", "Material surcharge (% of Material Cost)", "材料附加费", false, "ro", "样例"),
    F("right", "财务", "plantMfg", "Plant Manufacturing cost", "工厂制造成本", false, "ro", "样例"),
    F("right", "财务", "plantGen", "Plant general surcharges", "工厂一般附加费", false, "ro", "样例"),
    F("right", "财务", "projExp", "Project indicated exp.", "待确认", false, "ro", "样例"),
    F("right", "财务", "progVar", "Program variable cost", "项目变动成本", false, "ro", "样例"),
    F("right", "财务", "regional", "Regional Charge %(for special cases, value manually adjustable)", "区域费用比例", false, "ro", "样例"),
    F("right", "财务", "groupCharge", "Group Charge % (for special cases, value manually adjustable)", "集团费用比例", false, "ro", "样例"),
    F("right", "财务", "warrantyPct", "Warranty % (for special cases, value manually adjustable)", "质保比例。注释 (1)", false, "over", "2"),
    F("right", "财务", "warrantyUnit", "Warranty/unit (value)", "单件质保金额。注释 (1)", false, "over", "1.9"),
    F("right", "财务", "scrap", "Scrap % of sales", "报废占销售额比例。注释 (1)", false, "over", "0.5"),
    F("right", "财务", "interest", "Interest piece price amortization", "摊进件价的利息。注释 (1)", false, "over", "0.1027"),
    F("right", "财务", "panels", "# of panels", "面板数", true),
    F("right", "供应链", "plant", "Production Location", "生产地点", true),
    F("right", "供应链", "sequenced", "Sequenced shipping", "排序发运"),
    F("right", "供应链", "packOwn", "Outbound Packaging Ownership", "出货包装归属", true),
    F("right", "供应链", "incoterms", "Outbound Incoterms", "出货贸易术语"),
    F("right", "供应链", "packDev", "Responsibility for developing packaging", "包装开发责任方"),
    F("right", "供应链", "freight", "Responsibility for outgoing freight", "出货运费责任方", true),
    F("right", "供应链", "duty", "Responsibility for import duties", "进口关税责任方"),
    F("right", "供应链", "cplant1", "Location of customer plant 1", "客户工厂 1 地点"),
    F("right", "供应链", "cplant2", "Location of customer plant 2", "客户工厂 2 地点"),
    F("right", "供应链", "cplant3", "Location of customer plant 3", "客户工厂 3 地点"),
    F("right", "供应链", "kplant1", "Location of competitor plant 1", "竞争对手工厂 1 地点"),
    F("right", "供应链", "kplant2", "Location of competitor plant 2", "竞争对手工厂 2 地点"),
    F("right", "供应链", "kplant3", "Location of competitor plant 3", "竞争对手工厂 3 地点"),
    F("right", "供应链", "encap", "In-house Encapsulation", "待确认"),
    F("right", "供应链", "rollo", "In-house Rollo", "自制卷帘"),
    F("right", "材料前提", "rmDate", "Which date to be used for calculation raw material", "原材料计价用哪个日期"),
    F("right", "材料前提", "toolDemand", "Are there specific tool capacity demands ( yes / no )", "是否有专门的工装产能要求")
  ];

  function prepBag(over) {
    var o = {};
    prepSchema.forEach(function (f) {
      if (over && Object.prototype.hasOwnProperty.call(over, f.key)) o[f.key] = over[f.key];
      else if (f.kind === "ro") o[f.key] = f.sample || "";
      else o[f.key] = "";
    });
    return o;
  }
  function prepDone(over) {
    return prepBag(Object.assign({
      region: "China", irs: "IRS", vehicle: "Program", modelYear: "2027", roof: "Panorama",
      kickoff: "11/11/2026", nomination: "15/01/2027", sop: "01/03/2027", eop: "31/12/2034",
      newOrCarry: "New", carry: "N/A", ab: "A", bPct: "0",
      currency: "CNY", panels: "1", plant: "Foshan", packOwn: "Inalfa", freight: "Inalfa",
      life: "8 years"
    }, over || {}));
  }

  function volumeBag(years, opt) {
    opt = opt || {};
    return {
      years: years.slice(),
      customer: mapArr(years, opt.customer || []),
      internalPctDefault: opt.internalPctDefault || "",
      internalPct: opt.internalPct || {},
      capWeekDefault: opt.capWeekDefault || "",
      capWeek: opt.capWeek || {},
      weeksDefault: opt.weeksDefault || "",
      weeks: opt.weeks || {},
      basePrice: opt.basePrice || "",
      ltaBase: opt.ltaBase || {},
      ltaNet: opt.ltaNet || {},
      sample: opt.sample || {
        customerTotal: "—", internalTotal: "—", maxTotal: "—", ebit: "—", roce: "—",
        internal: {}, cumulative: {}, maxCap: {}, net: {}, revenue: {}, tto: {}
      }
    };
  }
  function volumeDone(years, opt) {
    return volumeBag(years, Object.assign({
      internalPctDefault: "94", capWeekDefault: "2500", weeksDefault: "48", basePrice: "100.00"
    }, opt || {}));
  }

  function part(o) {
    return Object.assign({
      pn: "", desc: "", qty: "", weight: "", supplier: "", currency: "CNY", quote: "",
      pack: "", toolCash: "", toolType: "", toolAmt: "", year: {},
      level: "", revision: "", findNo: "", commodity: "",
      dimProduct: "", dimRaw: "", finish: "", colour: "",
      weightRaw: "", weightAssy: "",
      country: "", shipFrom: "",
      should: "", freight: "", dutyPct: "",
      gageCash: "", gageType: "", gageAmt: "",
      packCash: "", packType: "", packAmt: "",
      testCash: "", testType: "", testAmt: "",
      otherCash: "", otherType: "", otherAmt: "",
      toolDesc: "", toolYearCap: "", toolLifeCap: "", toolMaker: "", toolDest: "", toolRemark: "",
      giveback: "",
      yearCash: {}, yearAmort: {}, yearFreight: {}
    }, o || {});
  }
  function emptyMaterial() { return { sampleTotal: "—", rows: [] }; }
  function fawMaterial() {
    return {
      sampleTotal: "49.80",
      rows: [
        part({
          pn: "P-1001", desc: "导轨组件", qty: "2", weight: "800", supplier: "华南冲压", quote: "12.40", pack: "回用箱",
          toolCash: "80", toolType: "件价", toolAmt: "0.40", year: yearStep(FAW_Y, 24.8, 0.15),
          level: "1", revision: "A", findNo: "10", commodity: "Guides / Aluminium Extrusions",
          dimProduct: "420 x 40 x 30", dimRaw: "450 x 50 x 35", finish: "anodized", colour: "black",
          weightRaw: "900", weightAssy: "800", country: "CN", shipFrom: "Foshan",
          should: "12.40", freight: "0.80", dutyPct: "5",
          gageCash: "10", gageType: "件价", gageAmt: "0.05",
          packCash: "4", packType: "现金", packAmt: "0",
          testCash: "6", testType: "件价", testAmt: "0.02",
          otherCash: "2", otherType: "现金", otherAmt: "0",
          toolDesc: "导轨冲压模", toolYearCap: "120000", toolLifeCap: "800000", toolMaker: "华南模厂", toolDest: "Foshan", toolRemark: "样例",
          giveback: "0", yearCash: { 2027: "80" }, yearAmort: { 2027: "0.40" }, yearFreight: { 2027: "0.80" }
        }),
        part({
          pn: "P-1002", desc: "电机总成", qty: "1", weight: "400", supplier: "进口电机", quote: "18.20", pack: "纸箱",
          toolCash: "20", toolType: "现金", toolAmt: "0", year: yearStep(FAW_Y, 18.2, 0.05),
          level: "1", revision: "B", findNo: "20", commodity: "Motors",
          dimProduct: "80 x 80 x 60", dimRaw: "—", finish: "painted", colour: "black",
          weightRaw: "420", weightAssy: "400", country: "DE", shipFrom: "Hamburg",
          should: "18.20", freight: "1.50", dutyPct: "8",
          gageCash: "3", gageType: "现金", gageAmt: "0",
          packCash: "1", packType: "现金", packAmt: "0",
          testCash: "2", testType: "现金", testAmt: "0",
          otherCash: "0", otherType: "现金", otherAmt: "0",
          toolDesc: "电机检具", toolYearCap: "80000", toolLifeCap: "500000", toolMaker: "进口", toolDest: "Foshan", toolRemark: "样例"
        }),
        part({
          pn: "P-1003", desc: "密封条", qty: "4", weight: "100", supplier: "本地橡塑", quote: "1.10", pack: "袋",
          toolCash: "5", toolType: "件价", toolAmt: "0.05", year: yearStep(FAW_Y, 4.4, 0.02),
          level: "2", revision: "A", findNo: "30", commodity: "Felt / Tapes / Gaskets",
          dimProduct: "1200 x 8 x 6", dimRaw: "1300 x 10 x 8", finish: "—", colour: "black",
          weightRaw: "110", weightAssy: "100", country: "CN", shipFrom: "Guangzhou",
          should: "1.10", freight: "0.10", dutyPct: "0",
          gageCash: "1", gageType: "件价", gageAmt: "0.01",
          packCash: "0.5", packType: "件价", packAmt: "0.01",
          testCash: "0", testType: "现金", testAmt: "0",
          otherCash: "0", otherType: "现金", otherAmt: "0",
          toolDesc: "挤出模", toolYearCap: "200000", toolLifeCap: "1000000", toolMaker: "本地", toolDest: "Foshan", toolRemark: "样例"
        })
      ]
    };
  }
  function doneMaterial(total, row, commodity) {
    var r = Object.assign({
      pn: "P-1", desc: "样例零件", qty: "1", weight: "1", supplier: "本地", quote: "10",
      pack: "箱", toolCash: "1", toolType: "件价", toolAmt: "0.10"
    }, row || {});
    if (commodity) r.commodity = commodity;
    return { sampleTotal: total, rows: [part(r)] };
  }

  function op(o) {
    return Object.assign({ name: "", operators: "", seconds: "", minutes: "—", year: {} }, o || {});
  }
  function laborBag(total, ops, oee) {
    return {
      sampleTotal: total, oee: oee == null ? "" : oee, ops: ops || [],
      eff: {}, outsource: {}, factor: {}, fte: {}, onsiteRo: {},
      which: "", where: "", comment: "",
      shifts: "", prodLine: ""
    };
  }
  function fawLabor() {
    var bag = laborBag("10.60", [
      op({ name: "导轨装配", operators: "2.0", seconds: "45", minutes: "1.50", year: yearStep(FAW_Y, 4.2, 0.05) }),
      op({ name: "电机压装", operators: "1.0", seconds: "30", minutes: "0.50", year: yearStep(FAW_Y, 2.4, 0.02) }),
      op({ name: "在线检验", operators: "1.0", seconds: "20", minutes: "0.33", year: yearStep(FAW_Y, 1.2, 0.01) })
    ], "85");
    bag.eff = mapArr(FAW_Y, ["100", "100", "98", "98", "97", "97", "96", "96"]);
    bag.shifts = "2";
    bag.prodLine = "Roof line 1";
    bag.factor = { 2027: "1" };
    bag.fte = { 2027: "180000" };
    bag.onsiteRo = { 2027: "0.20" };
    return bag;
  }
  function doneLabor(total) {
    var bag = laborBag(total, [op({ name: "装配", operators: "2.0", seconds: "30", minutes: "1.00" })], "85");
    bag.eff = { 2027: "100" };
    return bag;
  }
  function bbLabor() {
    var bag = laborBag("6.50", [op({ name: "缝制与装配", operators: "2.0", seconds: "40", minutes: "1.33" })], "");
    bag.factor = { 2027: "1" };
    bag.fte = { 2027: "120000" };
    return bag;
  }

  function shipBag(total, lines) {
    return { sampleTotal: total, lines: lines };
  }
  function shipLines(a, b, c, d) {
    return [
      { name: "进项运费", value: a, note: "入厂" },
      { name: "出项运费", value: b, note: "出厂" },
      { name: "包装", value: c, note: "一次性包装" },
      { name: "料架", value: d, note: "循环料架摊销" }
    ];
  }

  function equip(o) {
    return Object.assign({
      flow: "", category: "", desc: "", qty: "", piece: "", totalRo: "—",
      reuse: "", saving: "", correction: "", brand: "", type: "", supplier: "", lead: "", remark: "", checkRo: "—", years: {},
      lifetime: ""
    }, o || {});
  }
  function capexBag(total, groups, strategy) {
    return {
      sampleTotal: total,
      strategy: strategy || "",
      existingCap: strategy ? "1200" : "",
      floor: strategy ? "800" : "",
      newCap: strategy ? "200" : "",
      expand: strategy ? "No" : "",
      floorTotal: strategy ? "860" : "",
      utilPct: strategy ? "70" : "",
      bondLine: strategy ? "No" : "",
      selectLine: strategy ? "Line A" : "",
      totals: strategy ? { total: total, fresh: "2.40", reuse: "0.80", generic: "0.40", specific: "2.80" } : { total: "—", fresh: "—", reuse: "—", generic: "—", specific: "—" },
      groups: groups || { reuse: [], generic: [], specific: [], idle: [] }
    };
  }
  function fawCapex() {
    return capexBag("3.20", {
      reuse: [equip({ flow: "10", category: "Reuse assets", desc: "利旧压机", qty: "1", piece: "0", totalRo: "0.80", reuse: "0.80", brand: "现有", lead: "在厂" })],
      generic: [],
      specific: [
        equip({ flow: "20", category: "Program Specific", desc: "导轨压装", qty: "1", piece: "180", totalRo: "2.40", brand: "样例品牌", supplier: "本地设备", lead: "16 周", years: { 2027: "180" } }),
        equip({ flow: "30", category: "Program Specific", desc: "专用检具", qty: "2", piece: "40", totalRo: "0.80", brand: "样例品牌", supplier: "检具厂", lead: "12 周", years: { 2027: "80" } })
      ],
      idle: []
    }, "现有产线改造，专用检具新投。");
  }
  function doneCapex(total) {
    return capexBag(total, {
      reuse: [],
      generic: [],
      specific: [equip({
        flow: "10", category: "Specific", desc: "样例设备", qty: "1", piece: "100", totalRo: total,
        brand: "样例", supplier: "本地", lead: "12 周", years: { 2027: "100" }
      })],
      idle: []
    }, "样例制造策略。");
  }
  function emptyCapex() { return capexBag("—", null, ""); }

  var DEV_ROLES = [
    ["00010", "Program Management"],
    ["10030", "CAD Engineering (internal)"],
    ["10090", "CAD Outsourcing (external)"],
    ["10020", "Project Engineering"],
    ["10050", "Electrical Engineering (internal)"],
    ["10090", "Electrical Engineering (external)"],
    ["10060", "Test Engineering"],
    ["10061", "CAE Engineering"],
    ["10070", "Resident Engineering"],
    ["10020", "Proto Engineering"],
    ["10020", "Sales Design Team"]
  ];
  var DEV_LOCS = ["First R&D Location", "Second R&D Location", "Third R&D Location", "Fourth R&D Location", "RD support after SOP"];
  var DEV_DIRECT = [
    ["Prototype - Internal Tools", false],
    ["Prototype - Internal Parts", false],
    ["Sample cost - saleable", false],
    ["Sample cost - non-saleable", false],
    ["Testing - Materials", false],
    ["Testing Machine cost", true],
    ["FuSa engineering cost", false],
    ["Electrical Materials", false],
    ["Electric Development supplier", false],
    ["Outsourced expenses (testing)", false],
    ["Travel Costs", false]
  ];
  var DEV_MACHINES = [
    "Big Climate Chamber",
    "Small Climate Chamber (EU only)",
    "Solar (EU only)",
    "Salt Spray",
    "Climatized Durability Shaker (Z)",
    "Climatized 6DOF Shaker (EU only)",
    "Noise",
    "S&R",
    "Water Testing",
    "Strength",
    "Ambient (CN only)",
    "Durability Controller (CN only)",
    "CAE Engineering_Machine (CN only)"
  ];
  var WEIGHT_CLASSES = [
    "Glass",
    "Motors",
    "Electronic Components",
    "Wiring Harnesses",
    "Mechanisms",
    "Sunshades / Rollo's",
    "Guides / Aluminium Extrusions",
    "Metal Formed Parts",
    "Drive Cables",
    "Plastic Parts",
    "Felt / Tapes / Gaskets",
    "Glue, Grease / Oil",
    "Rubber Formed Parts, Rubber Seals, Side Covers",
    "Machined Parts, Fasteners, Springs, Gassprings"
  ];

  function devBag(total, directYear, firstHours) {
    return {
      sampleTotal: total,
      roles: DEV_ROLES.map(function (r, i) {
        return { code: r[0], name: r[1], hours: i === 0 && total !== "—" ? "120" : "—", cost: i === 0 && total !== "—" ? "1.20" : "—" };
      }),
      direct: DEV_DIRECT.map(function (row, i) {
        return { name: row[0], calc: !!row[1], year: i === 0 ? (directYear || {}) : {} };
      }),
      locations: DEV_LOCS.map(function (name, i) {
        return { name: name, hours: i === 0 && firstHours ? firstHours : {} };
      }),
      machines: DEV_MACHINES.map(function (name, i) {
        return { name: name, year: i === 0 && total !== "—" ? { 2027: "16" } : {} };
      }),
      matInv: {},
      extTest: {}
    };
  }
  function fawDev() {
    var hours = { 0: { 2027: "80", 2028: "40" }, 1: { 2027: "120" } };
    var bag = devBag("5.70", { 2027: "12", 2028: "6" }, hours);
    bag.direct.forEach(function (row) {
      if (row.name === "Sample cost - saleable") row.year = { 2027: "3" };
      if (row.name === "FuSa engineering cost") row.year = { 2027: "1.5" };
    });
    bag.matInv = { 2027: "2" };
    bag.extTest = { 2027: "1" };
    if (bag.machines[2]) bag.machines[2].year = { 2027: "4" };
    return bag;
  }
  function doneDev(total) { return devBag(total, { 2027: "4" }, { 0: { 2027: "20" } }); }
  function emptyDev() { return devBag("—", {}, null); }

  var CATS = [
    "Supplier Tooling",
    "Rest of Supplier investment",
    "Development (PM,R&D)",
    "Outbound & In-house Racks",
    "Pre-Launch Costs",
    "Specific equipment/investment",
    "Generic(incl reuse) equipment/investment"
  ];
  function reimbBag(total, filled, opts) {
    opts = opts || {};
    var years = opts.years && opts.years.length ? opts.years.slice() : [2027];
    var piecesStr = filled ? String(opts.pieces != null ? opts.pieces : "676000") : "";
    var bag = {
      sampleTotal: total,
      cats: CATS.map(function (name, i) {
        return {
          name: name,
          totalCost: filled ? ["120", "40", "80", "15", "20", "60", "10"][i] : "—",
          type: filled ? "件价" : "",
          pieces: piecesStr,
          cashRo: "—",
          pieceRo: filled ? "0.10" : "—",
          notReimb: "—",
          totalReimb: filled ? "100" : "—",
          covered: "—"
        };
      }),
      cash: CATS.map(function () { return {}; }),
      qsCust: {},
      qsSup: {},
      vave: {},
      vaveYearRo: {},
      vaveCarryRo: {},
      q1: filled ? "No" : "",
      q2: filled ? "No" : ""
    };
    if (filled) fillReimbYears(bag, years);
    return bag;
  }

  function preAccounts(filled) {
    return [
      { name: "70030 - Direct Labor", lump: filled ? "12000" : "—", capex: "—", pnl: filled ? "12000" : "—" },
      { name: "70010 - Material / Scrap", lump: filled ? "8000" : "—", capex: "—", pnl: filled ? "8000" : "—" },
      { name: "70020 - Freight", lump: filled ? "240" : "—", capex: "—", pnl: filled ? "240" : "—" },
      { name: "Travel - Service Engineer", lump: filled ? "6000" : "—", capex: filled ? "6000" : "—", pnl: "—" },
      { name: "70010 - Rework at Customer", lump: filled ? "4000" : "—", capex: "—", pnl: filled ? "4000" : "—" },
      { name: "Travel - External Training", lump: filled ? "3000" : "—", capex: "—", pnl: filled ? "3000" : "—" },
      { name: "Total Lump Sum Launch Budget in CNY", lump: filled ? "33240" : "—", capex: filled ? "6000" : "—", pnl: filled ? "27240" : "—" }
    ];
  }
  function preBag(total, filled) {
    return {
      sampleTotal: total,
      launchClass: filled ? "A" : "",
      revDate: filled ? "01/03/2026" : "",
      trainMonths: filled ? "2" : "",
      comments: "",
      prePpap: filled ? "20" : "",
      ppapBom: filled ? "1" : "",
      ppap: filled ? "40" : "",
      freightPct: filled ? "3" : "",
      serviceEng: filled ? "1" : "",
      rework: filled ? "0.40" : "",
      extTrain: filled ? "1" : "",
      travel: filled ? "0.80" : "",
      typeClass: filled ? "Direct" : "",
      operators: filled ? "12" : "",
      accounts: preAccounts(filled),
      sentences: [
        "Pre-PPAP: 20 roofs @ BOM pre-PPAP multiplier x BOM serial price",
        "PPAP: 40 roofs @ serial price"
      ]
    };
  }

  function consItem(o) {
    var row = Object.assign({ code: "", name: "", local: "", qty: "", uom: "", desc: "", price: "", supplier: "", supplierCode: "", lineTotal: "—" }, o || {});
    if ((row.lineTotal == null || row.lineTotal === "" || row.lineTotal === "—") && row.qty !== "" && row.qty != null && row.price !== "" && row.price != null) {
      var q = parseFloat(row.qty);
      var p = parseFloat(row.price);
      if (!isNaN(q) && !isNaN(p)) row.lineTotal = (Math.round(q * p * 100) / 100).toFixed(2);
    }
    return row;
  }
  function fawCons() {
    return {
      sampleTotal: "0.35",
      rows: [
        consItem({ code: "CLN-01", name: "Cleaner", local: "清洁剂", qty: "0.01", uom: "L", desc: "cleaner", price: "18", supplier: "本地化工", supplierCode: "S-11", lineTotal: "0.18" }),
        consItem({ code: "CLH-02", name: "Cloth and tube", local: "擦布与软管", qty: "0.02", uom: "pcs", desc: "cloth and tube", price: "6", supplier: "本地", supplierCode: "S-12", lineTotal: "0.12" }),
        consItem({ code: "TIS-03", name: "Tissues", local: "纸巾", qty: "0.05", uom: "pcs", desc: "tissues", price: "1", supplier: "本地", supplierCode: "S-13", lineTotal: "0.05" })
      ]
    };
  }
  function doneCons(total) {
    return { sampleTotal: total, rows: [consItem({ code: "CLN-01", name: "Cleaner", local: "清洁剂", qty: "0.01", uom: "L", desc: "cleaner", price: "18", supplier: "本地", supplierCode: "S-11", lineTotal: "0.18" })] };
  }
  function emptyCons() { return { sampleTotal: "—", rows: [] }; }

  /* 角色名单保留 Responsibilities 11 个 + Access 图的 CE；旧键可写入 crew()。 */
  var ROLE_IDS = ["pm", "bd", "finance", "quality", "sdt", "purchase", "scm", "tooling", "engineering", "operations", "ame", "ce"];
  var ROLE_ALIAS = { sales: "bd", buy: "purchase", rd: "engineering", ops: "operations" };
  function crew(o) {
    o = o || {};
    Object.keys(ROLE_ALIAS).forEach(function (old) {
      var neu = ROLE_ALIAS[old];
      if (o[neu] == null && o[old] != null) o[neu] = o[old];
    });
    var base = {};
    ROLE_IDS.forEach(function (k) {
      if (o[k] == null || o[k] === "") base[k] = [];
      else if (Array.isArray(o[k])) base[k] = o[k].filter(Boolean);
      else base[k] = [o[k]];
    });
    return base;
  }
  function flags(on) {
    return { info: !!on, volc: !!on, voli: !!on, price: !!on, draw: !!on };
  }
  function pm2(on) {
    var o = {};
    ["material", "labor", "capex", "dev", "reimb", "pre", "cons", "ship"].forEach(function (id) { o[id] = !!on; });
    return o;
  }
  function quoteNum(n) {
    return (Math.round(Number(n) * 100) / 100).toFixed(2);
  }
  function sopYear(s) {
    var m = String(s || "").match(/(\d{4})\s*$/);
    return m ? Number(m[1]) : 0;
  }
  function yearsFromPrep(prep, vol) {
    prep = prep || {};
    var a = sopYear(prep.sop);
    var b = sopYear(prep.eop);
    var out = [];
    var y;
    if (a && b && b >= a && b - a <= 40) {
      for (y = a; y <= b; y++) out.push(y);
      return out;
    }
    return ((vol && vol.years) || []).map(function (item) { return Number(item); }).filter(function (item) { return item; });
  }
  function parseSopParts(sop) {
    var m = String(sop || "").trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (!m) return null;
    var day = Number(m[1]);
    var month = Number(m[2]);
    if (day > 12) month = Number(m[2]);
    else if (month > 12) month = day;
    if (month < 1 || month > 12) return null;
    return { y: Number(m[3]), m: month };
  }
  function shiftMonthKey(y, m, delta) {
    var idx = y * 12 + (m - 1) + delta;
    var yy = Math.floor(idx / 12);
    var mm = idx % 12;
    if (mm < 0) { mm += 12; yy -= 1; }
    var mm1 = mm + 1;
    return yy + "-" + (mm1 < 10 ? "0" : "") + mm1;
  }
  function sopMonthList(sop) {
    var parts = parseSopParts(sop);
    if (!parts) return [];
    var cols = [];
    var i;
    for (i = -12; i <= 6; i++) cols.push(shiftMonthKey(parts.y, parts.m, i));
    return cols;
  }
  function declineMap(years, start, ratio) {
    var o = {};
    if (!(start > 0) && !(start < 0)) return o;
    (years || []).forEach(function (y, i) {
      var v = start * Math.pow(ratio, i);
      if (!(Math.abs(v) > 0.004)) return;
      o[y] = quoteNum(v);
    });
    return o;
  }
  function yearMapHas(map) {
    if (!map) return false;
    return Object.keys(map).some(function (k) {
      return map[k] != null && String(map[k]).trim() !== "";
    });
  }
  function sumPart(rows, key) {
    var n = 0;
    var any = false;
    (rows || []).forEach(function (r) {
      if (!r || r[key] == null || String(r[key]).trim() === "") return;
      var v = parseFloat(r[key]);
      if (isNaN(v)) return;
      n += v;
      any = true;
    });
    return any ? quoteNum(n) : "";
  }
  function investRowsFor(rows) {
    var toolC = sumPart(rows, "toolCash");
    var toolN = parseFloat(toolC);
    var base = toolN > 0 ? toolN : 8;
    function pick(sum, fallback) { return sum === "" ? quoteNum(fallback) : sum; }
    return [
      { name: "Tooling", cash: pick(toolC, base), amort: pick(sumPart(rows, "toolAmt"), 0.12) },
      { name: "Supplier Gage", cash: pick(sumPart(rows, "gageCash"), base * 0.15), amort: pick(sumPart(rows, "gageAmt"), 0.02) },
      { name: "Packaging", cash: pick(sumPart(rows, "packCash"), base * 0.08), amort: pick(sumPart(rows, "packAmt"), 0.01) },
      { name: "Test", cash: pick(sumPart(rows, "testCash"), base * 0.1), amort: pick(sumPart(rows, "testAmt"), 0.02) },
      { name: "Other Costs", cash: pick(sumPart(rows, "otherCash"), base * 0.05), amort: pick(sumPart(rows, "otherAmt"), 0.01) }
    ];
  }
  function consPiece(cons) {
    var rows = (cons && cons.rows) || [];
    var s = 0;
    var hit = false;
    rows.forEach(function (r) {
      if (!r) return;
      if (r.lineTotal != null && String(r.lineTotal).trim() !== "" && r.lineTotal !== "—") {
        var t = parseFloat(r.lineTotal);
        if (!isNaN(t)) { s += t; hit = true; return; }
      }
      if (r.qty == null || String(r.qty).trim() === "" || r.price == null || String(r.price).trim() === "") return;
      var q = parseFloat(r.qty);
      var p = parseFloat(r.price);
      if (isNaN(q) || isNaN(p)) return;
      s += q * p;
      hit = true;
    });
    return hit ? Math.round(s * 100) / 100 : null;
  }
  function fillCons(cons) {
    if (!cons || !cons.rows) return;
    cons.rows.forEach(function (r) {
      if (!r) return;
      if (r.lineTotal != null && String(r.lineTotal).trim() !== "" && r.lineTotal !== "—") return;
      if (r.qty == null || String(r.qty).trim() === "" || r.price == null || String(r.price).trim() === "") return;
      var q = parseFloat(r.qty);
      var p = parseFloat(r.price);
      if (isNaN(q) || isNaN(p)) return;
      r.lineTotal = quoteNum(q * p);
    });
  }
  function materialFilled(mat) {
    return !!(mat && mat.sampleTotal && mat.sampleTotal !== "—" && mat.rows && mat.rows.length);
  }
  function fillMaterial(mat, years, volYears, cons) {
    if (!materialFilled(mat) || !years.length) return;
    var total = parseFloat(mat.sampleTotal);
    if (!(total > 0)) total = 20;
    var piece = consPiece(cons);
    var consVal = piece == null ? 0.18 : piece;
    var consumables = {};
    (volYears || []).forEach(function (y) { consumables[y] = quoteNum(consVal); });
    mat.purchaseByYear = {
      consumables: consumables,
      engineering: declineMap(years, total * 0.22, 0.985),
      purchased: declineMap(years, total * 0.56, 0.985),
      manufactured: declineMap(years, total * 0.15, 0.985)
    };
    var freight = sumPart(mat.rows, "freight");
    var inboundStart = freight === "" ? Math.max(0.35, total * 0.035) : parseFloat(freight) * 0.92;
    mat.inboundByYear = declineMap(years, inboundStart, 0.99);
    mat.investRows = investRowsFor(mat.rows);
  }
  function laborFilled(labor) {
    if (!labor || !labor.sampleTotal || labor.sampleTotal === "—") return false;
    return (labor.ops || []).some(function (op) { return op && op.name; });
  }
  function fillLabor(labor, years) {
    if (!laborFilled(labor) || !years.length) return;
    var total = parseFloat(labor.sampleTotal);
    if (!(total > 0)) total = 6;
    var named = [];
    (labor.ops || []).forEach(function (op) { if (op && op.name) named.push(op); });
    named.forEach(function (op, i) {
      if (yearMapHas(op.year)) return;
      var share = 0.72 - i * 0.12;
      if (share < 0.18) share = 0.18;
      op.year = declineMap(years, total * share, 0.985);
    });
    var upliftPct = total >= 12 ? 15 : (total < 8 ? 10 : 12);
    var outStart = Math.max(0.3, total * 0.08);
    var takt0 = 48;
    named.forEach(function (op) {
      var sec = parseFloat(op.seconds);
      if (!isNaN(sec) && sec + 6 > takt0) takt0 = sec + 6;
    });
    var netto = {};
    var uplift = {};
    var bol = {};
    var outP = {};
    var totalA = {};
    var takt = {};
    years.forEach(function (y, i) {
      var s = 0;
      var any = false;
      named.forEach(function (op) {
        var raw = op.year && op.year[y];
        if (raw == null || String(raw).trim() === "") return;
        var v = parseFloat(raw);
        if (isNaN(v)) return;
        s += v;
        any = true;
      });
      if (!any) return;
      var net = quoteNum(s);
      var b = quoteNum(parseFloat(net) * (1 + upliftPct / 100));
      var out = quoteNum(outStart * Math.pow(0.97, i));
      netto[y] = net;
      uplift[y] = quoteNum(upliftPct);
      bol[y] = b;
      outP[y] = out;
      totalA[y] = quoteNum(parseFloat(b) + parseFloat(out));
      var tk = takt0 - i * 0.4;
      if (tk < 30) tk = 30;
      takt[y] = quoteNum(tk);
    });
    labor.sumNetto = netto;
    labor.uplift = uplift;
    labor.bolUplift = bol;
    labor.outsourcePiece = outP;
    labor.totalAssembly = totalA;
    labor.takt = takt;
  }
  function capexFilled(capex) {
    if (!capex || !capex.sampleTotal || capex.sampleTotal === "—") return false;
    var groups = capex.groups || {};
    return Object.keys(groups).some(function (id) {
      return (groups[id] || []).some(function (eq) { return eq && eq.desc; });
    });
  }
  function spreadCapexAmount(amount, years) {
    var n = Math.min(4, years.length);
    var o = {};
    if (!n || !(amount > 0)) return o;
    var weights = [];
    var wsum = 0;
    var i;
    for (i = 0; i < n; i++) { weights.push(n - i); wsum += n - i; }
    var acc = 0;
    for (i = 0; i < n; i++) {
      var v = i === n - 1 ? Math.round((amount - acc) * 100) / 100 : Math.round(amount * weights[i] / wsum * 100) / 100;
      acc = Math.round((acc + v) * 100) / 100;
      if (v !== 0) o[years[i]] = quoteNum(v);
    }
    return o;
  }
  function fillCapex(capex, years) {
    if (!capexFilled(capex) || !years.length) return;
    var groups = capex.groups || {};
    Object.keys(groups).forEach(function (gid) {
      if (gid === "reuse") return;
      (groups[gid] || []).forEach(function (eq) {
        if (!eq) return;
        var src = eq.years || {};
        var keys = Object.keys(src).filter(function (k) {
          return src[k] != null && String(src[k]).trim() !== "";
        });
        if (keys.length !== 1) return;
        var amount = parseFloat(src[keys[0]]);
        if (!(amount > 0)) return;
        eq.years = spreadCapexAmount(amount, years);
      });
    });
  }
  function devFilled(dev) {
    return !!(dev && dev.sampleTotal && dev.sampleTotal !== "—" && dev.roles && dev.roles.length);
  }
  function devScale(total) {
    var n = parseFloat(total);
    if (!(n > 0)) n = 4;
    var s = n / 5.7;
    if (s < 0.45) s = 0.45;
    if (s > 1.6) s = 1.6;
    return s;
  }
  function mergeYearCosts(years, existing, start, ratio) {
    var ex = {};
    existing = existing || {};
    Object.keys(existing).forEach(function (k) {
      if (existing[k] == null || String(existing[k]).trim() === "") return;
      var n = parseFloat(existing[k]);
      if (isNaN(n)) return;
      ex[Number(k)] = String(existing[k]);
    });
    var o = {};
    var prev = null;
    (years || []).forEach(function (y) {
      if (ex[y] != null) {
        o[y] = ex[y];
        prev = parseFloat(ex[y]);
        return;
      }
      var v = prev == null ? start : prev * ratio;
      if (!(Math.abs(v) > 0.004)) return;
      o[y] = quoteNum(v);
      prev = parseFloat(o[y]);
    });
    return o;
  }
  function hourMap(years, start, ratio) {
    var o = {};
    (years || []).forEach(function (y, i) {
      var h = Math.round(start * Math.pow(ratio, i));
      if (h < 1) return;
      o[y] = String(h);
    });
    return o;
  }
  var ROLE_HOUR0 = [72, 110, 36, 54, 32, 22, 28, 24, 18, 30, 14];
  var DIRECT_COST0 = {
    "Prototype - Internal Tools": 12,
    "Prototype - Internal Parts": 4.8,
    "Sample cost - saleable": 3,
    "Sample cost - non-saleable": 1.8,
    "Testing - Materials": 2.4,
    "Testing Machine cost": 6,
    "FuSa engineering cost": 1.5,
    "Electrical Materials": 1.2,
    "Electric Development supplier": 2.6,
    "Outsourced expenses (testing)": 1.8,
    "Travel Costs": 0.9
  };
  var DIRECT_HOUR0 = {
    "Prototype - Internal Tools": 140,
    "Prototype - Internal Parts": 80,
    "Sample cost - saleable": 36,
    "Sample cost - non-saleable": 24,
    "Testing - Materials": 32,
    "FuSa engineering cost": 20,
    "Electrical Materials": 16,
    "Electric Development supplier": 48,
    "Outsourced expenses (testing)": 28,
    "Travel Costs": 12
  };
  function fillDev(dev, years) {
    if (!devFilled(dev) || !years.length) return;
    var scale = devScale(dev.sampleTotal);
    var hoursByRole = {};
    var costByRole = {};
    (dev.roles || []).forEach(function (role, i) {
      if (!role || !role.name) return;
      var h = {};
      var c = {};
      var h0 = (ROLE_HOUR0[i] == null ? 20 : ROLE_HOUR0[i]) * scale;
      years.forEach(function (y, yi) {
        var hours = Math.round(h0 * Math.pow(0.78, yi));
        if (hours < 1) return;
        h[y] = String(hours);
        c[y] = quoteNum(hours * 0.012);
      });
      hoursByRole[role.name] = h;
      costByRole[role.name] = c;
    });
    dev.hoursByRole = hoursByRole;
    dev.costByRole = costByRole;
    var directHours = {};
    (dev.direct || []).forEach(function (row) {
      if (!row || !row.name) return;
      var cost0 = (DIRECT_COST0[row.name] == null ? 1 : DIRECT_COST0[row.name]) * scale;
      row.year = mergeYearCosts(years, row.year, cost0, 0.72);
      if (row.name === "Testing Machine cost") directHours[row.name] = {};
      else directHours[row.name] = hourMap(years, (DIRECT_HOUR0[row.name] == null ? 16 : DIRECT_HOUR0[row.name]) * scale, 0.78);
    });
    dev.directHours = directHours;
    dev.rdSupportCost = declineMap(years, 1.2 * scale, 0.8);
  }
  function fillReimbYears(bag, years) {
    if (!bag || !years || !years.length) return;
    var bases = [12, 5, 8, 3, 4, 7, 2];
    bag.cash = bases.map(function (base) {
      var o = {};
      years.forEach(function (y, i) {
        o[y] = String(Math.max(1, Math.round(base * Math.pow(0.8, i))));
      });
      return o;
    });
    bag.qsCust = declineMap(years, -1, 0.8);
    bag.qsSup = declineMap(years, 1, 0.8);
    bag.vave = declineMap(years, 2, 0.75);
    bag.vaveCarryRo = declineMap(years, 0.6, 0.8);
    bag.vaveYearRo = {};
  }
  function reimbFilled(reimb) {
    return !!(reimb && reimb.cats && reimb.cats[0] && reimb.cats[0].totalCost && reimb.cats[0].totalCost !== "—");
  }
  function preFilled(pre) {
    return !!(pre && pre.sampleTotal && pre.sampleTotal !== "—" && pre.launchClass);
  }
  function fillPre(pre, sop) {
    if (!preFilled(pre)) return;
    var months = sopMonthList(sop);
    if (!months.length) return;
    var k = parseFloat(pre.sampleTotal);
    if (!(k > 0)) k = 1;
    k = Math.max(0.55, Math.min(2.2, k / 1.1));
    var map = {};
    months.forEach(function (key, i) {
      var dist = Math.abs(i - 12);
      var cap = Math.round((980 - dist * 42 + (i < 12 ? 180 : 40)) * k);
      var pnl = Math.round((640 + (12 - dist) * 36 + (i >= 12 ? 80 : 0)) * k);
      if (cap < 60) cap = 60;
      if (pnl < 60) pnl = 60;
      map[key] = { capex: String(cap), pnl: String(pnl) };
    });
    pre.months = map;
  }
  function shipFilled(ship) {
    if (!ship || !ship.sampleTotal || ship.sampleTotal === "—") return false;
    return (ship.lines || []).some(function (l) {
      if (!l || l.value == null || String(l.value).trim() === "") return false;
      return !isNaN(parseFloat(l.value));
    });
  }
  function fillShip(ship, years) {
    if (!shipFilled(ship) || !years.length) return;
    function lineVal(name) {
      var hit = null;
      (ship.lines || []).forEach(function (l) { if (l && l.name === name) hit = l; });
      if (!hit || hit.value == null || String(hit.value).trim() === "") return null;
      var n = parseFloat(hit.value);
      return isNaN(n) ? null : n;
    }
    function startFrom(v, fallback) {
      if (v == null) return fallback;
      return Math.round(v * 92) / 100;
    }
    var inbound0 = lineVal("进项运费");
    var out0 = lineVal("出项运费");
    var pack0 = lineVal("包装");
    var rack0 = lineVal("料架");
    var anchor = out0 != null ? out0 : (inbound0 != null ? inbound0 : 2);
    function front(factor, ratio) {
      var n = Math.min(4, years.length);
      var o = {};
      var i;
      for (i = 0; i < n; i++) {
        var v = anchor * factor * Math.pow(ratio, i);
        if (v < 0.05) continue;
        o[years[i]] = quoteNum(v);
      }
      return o;
    }
    ship.scm = {
      inbound: declineMap(years, Math.max(0.2, startFrom(inbound0, 0.8)), 0.99),
      outbound: declineMap(years, Math.max(0.2, startFrom(out0, 1.6)), 0.99),
      repack: declineMap(years, Math.max(0.12, startFrom(pack0, 0.4)), 0.99),
      warehouse: declineMap(years, pack0 == null ? 0.35 : Math.max(0.12, pack0 * 0.45), 0.99),
      rackAmort: declineMap(years, Math.max(0.1, startFrom(rack0, 0.22)), 0.99),
      capex: {
        "Outbound Racks": front(4.2, 0.62),
        "Reused Racks for outbound": {},
        "In-House Racks": front(2.4, 0.62),
        "Reused Racks for In-house": {},
        "DOLLY": front(1.1, 0.7),
        "EPPs": front(0.8, 0.7),
        "EPP mold": front(0.55, 0.7),
        "Other Capex": {}
      }
    };
  }
  function internalMap(vol) {
    var o = {};
    if (!vol) return o;
    var sample = vol.sample || {};
    (vol.years || []).forEach(function (y) {
      var raw = sample.internal && sample.internal[y];
      if (raw != null && String(raw).trim() !== "" && raw !== "—" && raw !== "样例") {
        var n = parseFloat(raw);
        if (!isNaN(n) && n > 0) o[Number(y)] = n;
        return;
      }
      var cust = parseFloat(vol.customer && vol.customer[y]);
      if (!(cust > 0)) return;
      var pctRaw = vol.internalPct && vol.internalPct[y];
      var pct = parseFloat(pctRaw);
      if (isNaN(pct)) pct = parseFloat(vol.internalPctDefault);
      if (isNaN(pct)) pct = 94;
      var v = Math.round(cust * pct / 100);
      if (v > 0) o[Number(y)] = v;
    });
    return o;
  }
  function hasPriceVolume(vol) {
    if (!vol || vol.basePrice == null || String(vol.basePrice).trim() === "" || vol.basePrice === "—") return false;
    if (!(parseFloat(vol.basePrice) > 0)) return false;
    var cust = vol.customer || {};
    return Object.keys(cust).some(function (y) {
      var n = parseFloat(cust[y]);
      return String(cust[y]).trim() !== "" && !isNaN(n) && n > 0;
    });
  }
  var AMORT_KEYS = ["tooling", "rest", "engineering", "racks", "prelaunch", "specific", "generic"];
  var AMORT_START = { tooling: 0.36, rest: 0.08, engineering: 0.15, racks: 0.05, prelaunch: 0.09, specific: 0.11, generic: 0.04 };
  function fillVolumeAmort(vol, sopYears) {
    if (!hasPriceVolume(vol)) return;
    var inn = internalMap(vol);
    var years = (sopYears || []).filter(function (y) { return inn[y] > 0; });
    if (!years.length) return;
    var scale = parseFloat(vol.basePrice) / 100;
    if (scale < 0.55) scale = 0.55;
    if (scale > 2) scale = 2;
    var amort = {};
    var amortRevenue = {};
    AMORT_KEYS.forEach(function (key) {
      amort[key] = {};
      amortRevenue[key] = {};
      years.forEach(function (y, i) {
        var text = quoteNum(AMORT_START[key] * scale * Math.pow(0.97, i));
        amort[key][y] = text;
        amortRevenue[key][y] = quoteNum(parseFloat(text) * inn[y]);
      });
    });
    vol.amort = amort;
    vol.amortRevenue = amortRevenue;
    if (!vol.sample) vol.sample = {};
    vol.sample.tto = {};
  }
  function applyResultSamples(spec) {
    if (!spec) return;
    var years = yearsFromPrep(spec.prep, spec.volume);
    fillCons(spec.cons);
    var inn = internalMap(spec.volume);
    var volYears = years.filter(function (y) { return inn[y] > 0; });
    fillMaterial(spec.material, years, volYears, spec.cons);
    fillLabor(spec.labor, years);
    fillCapex(spec.capex, years);
    fillDev(spec.dev, years);
    if (reimbFilled(spec.reimb) && years.length) fillReimbYears(spec.reimb, years);
    fillPre(spec.pre, spec.prep && spec.prep.sop);
    fillShip(spec.ship, years);
    fillVolumeAmort(spec.volume, years);
  }
  function forms(spec) {
    applyResultSamples(spec);
    return {
      prep: spec.prep,
      assign: crew(spec.assign),
      volume: spec.volume,
      pm1: Object.assign(flags(false), spec.pm1 || {}),
      pm2: Object.assign(pm2(false), spec.pm2 || {}),
      material: spec.material,
      labor: spec.labor,
      capex: spec.capex,
      dev: spec.dev,
      reimb: spec.reimb,
      pre: spec.pre,
      cons: spec.cons,
      ship: spec.ship
    };
  }

  var fawVol = volumeDone(FAW_Y, {
    customer: [104, 110, 114, 108, 96, 72, 48, 24],
    basePrice: "98.60",
    ltaBase: { 2028: "1.2", 2029: "1.2", 2030: "1.2" },
    ltaNet: { 2028: "1.0", 2029: "1.0" },
    sample: {
      customerTotal: "676", internalTotal: "636", maxTotal: "960", ebit: "8.3", roce: "14.2",
      internal: mapArr(FAW_Y, [98, 104, 108, 102, 90, 68, 44, 22]),
      cumulative: mapArr(FAW_Y, [98, 202, 310, 412, 502, 570, 614, 636]),
      maxCap: mapArr(FAW_Y, [120, 120, 120, 120, 120, 120, 120, 120]),
      net: mapArr(FAW_Y, [98.6, 97.4, 96.2, 95.0, 93.8, 92.6, 91.4, 90.6]),
      revenue: mapArr(FAW_Y, [10254, 10714, 10967, 10260, 9005, 6667, 4387, 2174]),
      tto: mapArr(FAW_Y, ["样例", "样例", "样例", "样例", "样例", "样例", "样例", "样例"])
    }
  });
  var bhmcVol = volumeDone(FAW_Y, {
    customer: [70, 78, 80, 72, 60, 40, 28, 12],
    basePrice: "128.00",
    sample: {
      customerTotal: "440", internalTotal: "414", maxTotal: "960", ebit: "11.4", roce: "16.0",
      internal: mapArr(FAW_Y, [66, 74, 76, 68, 56, 38, 26, 10]),
      cumulative: mapArr(FAW_Y, [66, 140, 216, 284, 340, 378, 404, 414]),
      maxCap: mapArr(FAW_Y, [120, 120, 120, 120, 120, 120, 120, 120]),
      net: mapArr(FAW_Y, [128, 126, 124, 122, 120, 118, 116, 114]),
      revenue: mapArr(FAW_Y, ["样例", "样例", "样例", "样例", "样例", "样例", "样例", "样例"]),
      tto: mapArr(FAW_Y, ["样例", "样例", "样例", "样例", "样例", "样例", "样例", "样例"])
    }
  });

  var fawMatLines = [L("外购件", "25.90", "BOM"), L("进口外购件", "8.96", "BOM"), L("辅助材料", "6.97", "辅料"), L("一次性包材", "4.48", "包材"), L("材料损耗", "3.49", "损耗")];
  var fawLaborLines = [L("直接工时", "6.20", "分钟折成元/件"), L("设备操作", "2.40", "上线操作"), L("质检", "1.20", "在线检验"), L("间接人工", "0.80", "班组间接")];
  var fawShipLines = [L("进项运费", "2.10", "入厂"), L("出项运费", "3.80", "出厂"), L("包装", "1.40", "一次性包装"), L("料架", "0.50", "循环料架摊销")];
  var fawRdLines = [L("开发费", "3.20", "摊到单件的样例"), L("测试", "1.60", "试验"), L("样件", "0.90", "手工样")];
  var fawCapLines = [L("产线", "2.40", "专用设备摊入"), L("检具", "0.80", "检具摊入")];
  var fawPreLines = [L("爬坡", "0.70", "爬坡损失"), L("试产", "0.40", "试产费用")];
  var fawReimbLines = [L("客户补偿", "0.60", "补偿摊入"), L("Quick Saving", "0.20", "节约，样例")];
  var fawConsLines = [L("Cleaner", "0.18", "1 片天窗"), L("Cloth and tube", "0.12", "1 片天窗"), L("Tissues", "0.05", "1 片天窗")];
  var fawPriceLines = [L("净报价", "94.50", "全周期均值，元/件"), L("年降幅度", "3.0", "百分点，不计入合计", false)];

  function mods(packMap) {
    var out = {};
    Object.keys(packMap).forEach(function (k) { out[k] = packMap[k]; });
    return out;
  }
  function fawPack(factor, priceLines) {
    return mods({
      material: pack(factor ? bump(fawMatLines, factor) : fawMatLines),
      labor: pack(factor ? bump(fawLaborLines, factor) : fawLaborLines),
      ship: pack(factor ? bump(fawShipLines, factor) : fawShipLines),
      capex: pack(factor ? bump(fawCapLines, factor) : fawCapLines),
      dev: pack(factor ? bump(fawRdLines, factor) : fawRdLines),
      reimb: pack(factor ? bump(fawReimbLines, factor) : fawReimbLines),
      pre: pack(factor ? bump(fawPreLines, factor) : fawPreLines),
      cons: pack(fawConsLines),
      price: pack(priceLines || fawPriceLines)
    });
  }

  var bhmcMat = [L("外购件", "38.00", "撑杆本体"), L("进口件", "14.50", "电机"), L("辅料与损耗", "8.50", "摊入")];
  var bhmcLabor = [L("直接工时", "9.10", "装配"), L("质检", "3.20", "终检"), L("间接人工", "1.90", "班组")];
  var bhmcShip = [L("进项运费", "2.80", "入厂"), L("出项运费", "4.40", "出厂"), L("包装与料架", "1.90", "专用箱")];
  var bhmcRd = [L("开发费", "4.20", "结构"), L("测试", "2.10", "耐久"), L("样件", "1.20", "装车")];
  var bhmcCap = [L("产线", "4.60", "压装"), L("检具", "2.20", "专用检具")];
  var bhmcPre = [L("爬坡", "1.40", "爬坡"), L("试产", "1.00", "试产")];
  var bhmcReimb = [L("客户补偿", "1.10", "工装补偿"), L("其他", "0.40", "杂项")];
  var bhmcCons = [L("Cleaner", "0.22", "1 片天窗")];
  function bhmcPack(factor, priceLines) {
    return mods({
      material: pack(factor ? bump(bhmcMat, factor) : bhmcMat),
      labor: pack(factor ? bump(bhmcLabor, factor) : bhmcLabor),
      ship: pack(factor ? bump(bhmcShip, factor) : bhmcShip),
      capex: pack(factor ? bump(bhmcCap, factor) : bhmcCap),
      dev: pack(factor ? bump(bhmcRd, factor) : bhmcRd),
      reimb: pack(factor ? bump(bhmcReimb, factor) : bhmcReimb),
      pre: pack(factor ? bump(bhmcPre, factor) : bhmcPre),
      cons: pack(bhmcCons),
      price: pack(priceLines)
    });
  }

  function scaleFawYears(src, opt) {
    var pkF = opt.profitK != null ? opt.profitK : 1;
    var ebitF = opt.ebit != null ? opt.ebit : 1;
    var cmF = opt.cm != null ? opt.cm : 1;
    var costF = opt.cost != null ? opt.cost : 1;
    var priceF = opt.price != null ? opt.price : 1;
    return src.map(function (r) {
      var price = Math.round(r.price * priceF * 10) / 10;
      var std = Math.round(r.std * costF * 10) / 10;
      var mat = Math.round(r.mat * costF * 10) / 10;
      var labor = Math.round(r.labor * costF * 10) / 10;
      var vari = Math.round(r.vari * costF * 10) / 10;
      var cm = Math.round(r.cm * cmF * 10) / 10;
      var ebit = Math.round(r.ebit * ebitF * 10) / 10;
      return {
        y: r.y, vol: r.vol, price: price, std: std, mat: mat, labor: labor, vari: vari,
        cm: cm, cmPct: price ? Math.round((cm / price) * 1000) / 10 : 0,
        da: r.da, oh: r.oh, war: r.war,
        ebit: ebit, ebitPct: price ? Math.round((ebit / price) * 1000) / 10 : 0,
        profitK: Math.round(r.profitK * pkF)
      };
    });
  }
  function scaleFawWf(src, opt) {
    var upF = opt.up != null ? opt.up : 1;
    var dropF = opt.drop != null ? opt.drop : 1;
    var cmF = opt.cm != null ? opt.cm : 1;
    var ebitF = opt.ebit != null ? opt.ebit : 1;
    return src.map(function (row) {
      var f = row.kind === "up" ? upF : row.kind === "cm" ? cmF : row.kind === "ebit" ? ebitF : dropF;
      return { name: row.name, v: Math.round(row.v * f * 10) / 10, kind: row.kind };
    });
  }
  var fawYears = [
    { y: 2027, vol: 104, price: 98.6, std: 74.9, mat: 52.4, labor: 12.5, vari: 10.0, cm: 23.7, cmPct: 24.0, da: 4.2, oh: 5.4, war: 1.9, ebit: 12.2, ebitPct: 12.4, profitK: 1269 },
    { y: 2028, vol: 110, price: 97.4, std: 75.3, mat: 52.7, labor: 12.6, vari: 10.0, cm: 22.1, cmPct: 22.7, da: 4.2, oh: 5.4, war: 1.9, ebit: 10.6, ebitPct: 10.9, profitK: 1166 },
    { y: 2029, vol: 114, price: 96.2, std: 75.6, mat: 53.0, labor: 12.6, vari: 10.0, cm: 20.6, cmPct: 21.4, da: 4.2, oh: 5.4, war: 1.9, ebit: 9.1, ebitPct: 9.5, profitK: 1037 },
    { y: 2030, vol: 108, price: 95.0, std: 76.0, mat: 53.3, labor: 12.7, vari: 10.0, cm: 19.0, cmPct: 20.0, da: 4.2, oh: 5.4, war: 1.9, ebit: 7.5, ebitPct: 7.9, profitK: 810 },
    { y: 2031, vol: 96, price: 93.8, std: 76.5, mat: 53.7, labor: 12.8, vari: 10.0, cm: 17.3, cmPct: 18.4, da: 4.2, oh: 5.4, war: 1.9, ebit: 5.8, ebitPct: 6.2, profitK: 557 },
    { y: 2032, vol: 72, price: 92.6, std: 77.0, mat: 54.1, labor: 12.9, vari: 10.0, cm: 15.6, cmPct: 16.8, da: 4.2, oh: 5.4, war: 1.9, ebit: 4.1, ebitPct: 4.4, profitK: 295 },
    { y: 2033, vol: 48, price: 91.4, std: 86.0, mat: 60.0, labor: 14.0, vari: 12.0, cm: 5.4, cmPct: 5.9, da: 4.2, oh: 5.4, war: 1.9, ebit: -6.1, ebitPct: -6.7, profitK: -293 },
    { y: 2034, vol: 24, price: 90.6, std: 88.5, mat: 62.0, labor: 14.5, vari: 12.0, cm: 2.1, cmPct: 2.3, da: 4.2, oh: 5.4, war: 1.9, ebit: -9.4, ebitPct: -10.4, profitK: -226 }
  ];
  var fawYearsV1 = scaleFawYears(fawYears, { profitK: 0.72, ebit: 0.74, cm: 0.82, cost: 1.06, price: 0.994 });
  var fawYearsV3 = scaleFawYears(fawYears, { profitK: 1.22, ebit: 1.26, cm: 1.14, cost: 0.94, price: 1.012 });
  var bhmcYears = [
    { y: 2027, vol: 70, price: 128, std: 96, mat: 61, labor: 14.2, vari: 20.8, cm: 32, cmPct: 25.0, da: 6, oh: 8, war: 4, ebit: 14.0, ebitPct: 10.9, profitK: 980 },
    { y: 2028, vol: 78, price: 126, std: 97, mat: 62, labor: 14.4, vari: 20.6, cm: 29, cmPct: 23.0, da: 6, oh: 8, war: 4, ebit: 11.0, ebitPct: 8.7, profitK: 858 },
    { y: 2029, vol: 80, price: 124, std: 98, mat: 63, labor: 14.6, vari: 20.4, cm: 26, cmPct: 21.0, da: 6, oh: 8, war: 4, ebit: 8.0, ebitPct: 6.5, profitK: 640 },
    { y: 2030, vol: 72, price: 122, std: 99, mat: 64, labor: 14.8, vari: 20.2, cm: 23, cmPct: 18.9, da: 6, oh: 8, war: 4, ebit: 5.0, ebitPct: 4.1, profitK: 360 },
    { y: 2031, vol: 60, price: 120, std: 100, mat: 65, labor: 15.0, vari: 20.0, cm: 20, cmPct: 16.7, da: 6, oh: 8, war: 4, ebit: 2.0, ebitPct: 1.7, profitK: 120 },
    { y: 2032, vol: 40, price: 118, std: 101, mat: 66, labor: 15.2, vari: 19.8, cm: 17, cmPct: 14.4, da: 6, oh: 8, war: 4, ebit: -1.0, ebitPct: -0.8, profitK: -40 },
    { y: 2033, vol: 28, price: 116, std: 102, mat: 67, labor: 15.4, vari: 19.6, cm: 14, cmPct: 12.1, da: 6, oh: 8, war: 4, ebit: -4.0, ebitPct: -3.4, profitK: -112 },
    { y: 2034, vol: 12, price: 114, std: 103, mat: 68, labor: 15.6, vari: 19.4, cm: 11, cmPct: 9.6, da: 6, oh: 8, war: 4, ebit: -7.0, ebitPct: -6.1, profitK: -84 }
  ];
  function profit(cm, ebit, npv, irr, pb, bep, warn, years, waterfall) {
    return { floor: 11, profitFrom: 2027, cm: cm, ebit: ebit, npv: npv, irr: irr, pb: pb, bep: bep, ebitWarn: !!warn, years: years, waterfall: waterfall };
  }
  var fawWf = [
    { name: "净报价", v: 98.6, kind: "up" },
    { name: "材料", v: -49.8, kind: "drop" },
    { name: "直接人工", v: -10.6, kind: "drop" },
    { name: "其他变动", v: -14.5, kind: "drop" },
    { name: "边际贡献", v: 23.7, kind: "cm" },
    { name: "折旧摊销", v: -4.2, kind: "drop" },
    { name: "间接费用", v: -5.4, kind: "drop" },
    { name: "质保等", v: -1.9, kind: "drop" },
    { name: "EBIT", v: 12.2, kind: "ebit" }
  ];
  var fawWfV1 = scaleFawWf(fawWf, { up: 0.994, drop: 1.06, cm: 0.82, ebit: 0.74 });
  var fawWfV3 = scaleFawWf(fawWf, { up: 1.012, drop: 0.94, cm: 1.14, ebit: 1.26 });
  var bhmcWf = [
    { name: "净报价", v: 128, kind: "up" },
    { name: "材料", v: -61, kind: "drop" },
    { name: "直接人工", v: -14.2, kind: "drop" },
    { name: "其他变动", v: -20.8, kind: "drop" },
    { name: "边际贡献", v: 32, kind: "cm" },
    { name: "折旧摊销", v: -6, kind: "drop" },
    { name: "间接费用", v: -8, kind: "drop" },
    { name: "质保等", v: -4, kind: "drop" },
    { name: "EBIT", v: 14, kind: "ebit" }
  ];
  var fawProfit = profit("20.3", "8.3", "1,389", "24.1", "2.6", "67", true, fawYears, fawWf);
  var fawProfitV1 = profit("18.4", "6.1", "980", "18.2", "3.4", "74", true, fawYearsV1, fawWfV1);
  var fawProfitV3 = profit("22.8", "10.5", "1,690", "29.5", "2.1", "58", false, fawYearsV3, fawWfV3);
  var bhmcProfit = profit("22.1", "11.4", "860", "27.0", "2.2", "58", false, bhmcYears, bhmcWf);
  var bhmcProfitV1 = profit("19.0", "8.8", "640", "21.0", "2.9", "63", true, bhmcYears, bhmcWf);
  var bbYears = [
    { y: 2027, vol: 60, price: 86, std: 64.2, mat: 37.7, labor: 6.5, vari: 8.2, cm: 22.0, cmPct: 25.6, da: 3.1, oh: 4.0, war: 1.4, ebit: 13.5, ebitPct: 15.7, profitK: 810 },
    { y: 2028, vol: 90, price: 84.5, std: 64.6, mat: 37.9, labor: 6.6, vari: 8.2, cm: 19.9, cmPct: 23.6, da: 3.1, oh: 4.0, war: 1.4, ebit: 11.4, ebitPct: 13.5, profitK: 1026 },
    { y: 2029, vol: 90, price: 83, std: 65.0, mat: 38.1, labor: 6.6, vari: 8.2, cm: 18.0, cmPct: 21.7, da: 3.1, oh: 4.0, war: 1.4, ebit: 9.5, ebitPct: 11.4, profitK: 855 },
    { y: 2030, vol: 70, price: 81.5, std: 65.4, mat: 38.4, labor: 6.7, vari: 8.2, cm: 16.1, cmPct: 19.8, da: 3.1, oh: 4.0, war: 1.4, ebit: 7.6, ebitPct: 9.3, profitK: 532 }
  ];
  var bbWf = [
    { name: "净报价", v: 86, kind: "up" },
    { name: "材料", v: -37.7, kind: "drop" },
    { name: "直接人工", v: -6.5, kind: "drop" },
    { name: "其他变动", v: -12.4, kind: "drop" },
    { name: "边际贡献", v: 29.4, kind: "cm" },
    { name: "折旧摊销", v: -3.1, kind: "drop" },
    { name: "间接费用", v: -4.0, kind: "drop" },
    { name: "质保等", v: -1.4, kind: "drop" },
    { name: "EBIT", v: 20.9, kind: "ebit" }
  ];
  var bbProfit = profit("23.2", "12.6", "420", "19.4", "2.8", "61", false, bbYears, bbWf);
  var bbPack = mods({
    material: pack([L("帘布总成", "22.40", "BOM"), L("电机", "11.20", "外购")]),
    labor: pack([L("缝制与装配", "6.50", "样例")]),
    ship: pack([L("进项运费", "1.20", "入厂"), L("出项运费", "3.20", "出厂"), L("料架", "0.40", "循环料架")]),
    capex: pack([L("产线", "1.80", "样例摊入")]),
    dev: pack([L("开发费", "2.40", "样例摊入")]),
    reimb: pack([L("客户补偿", "0.60", "样例")]),
    pre: pack([L("爬坡", "0.90", "样例")]),
    cons: pack([L("辅料", "0.18", "1 片天窗")]),
    price: pack([L("净报价", "86.00", "样例均值"), L("年降幅度", "1.8", "百分点，不计入合计", false)])
  });

  var fullCrew = crew({
    pm: "zhulin", bd: "zhangmin", finance: "caiwu", quality: "zhiliang", sdt: "sdtliu",
    purchase: "wangmin", scm: "scmzhou", tooling: "toolchen", engineering: "chenxiao",
    operations: "wanglei", ame: "machao", ce: "chengben"
  });
  var emptyMods = {
    material: emptyMaterial(), labor: laborBag("—", [], ""), capex: emptyCapex(), dev: emptyDev(),
    reimb: reimbBag("—", false), pre: preBag("—", false), cons: emptyCons(), ship: shipBag("—", shipLines("", "", "", ""))
  };

  var projects = [
    {
      id: "faw", code: "FAW-RMQ-0838", short: "一汽大众", name: "一汽-大众 · 天窗导轨总成", due: "2026-11-28", currentStage: 6,
      versions: [
        { id: "v3", label: "V3", latest: true, hasProfit: true, metrics: { vol: 676, price: 96.0, cm: 22.8, ebit: 10.5, npv: 1690, pb: 2.1, bep: 58, irr: 29.5 }, modules: fawPack(0.94, [L("净报价", "96.00", "优化报价均值"), L("年降幅度", "2.8", "百分点，不计入合计", false)]), profit: fawProfitV3 },
        { id: "v2", label: "V2", latest: false, hasProfit: true, metrics: { vol: 676, price: 94.5, cm: 20.3, ebit: 8.3, npv: 1389, pb: 2.6, bep: 67, irr: 24.1 }, modules: fawPack(0), profit: fawProfit },
        { id: "v1", label: "V1", latest: false, hasProfit: true, metrics: { vol: 676, price: 98.0, cm: 18.4, ebit: 6.1, npv: 980, pb: 3.4, bep: 74, irr: 18.2 }, modules: fawPack(1.08, [L("净报价", "98.00", "上一版均值"), L("年降幅度", "2.4", "百分点，不计入合计", false)]), profit: fawProfitV1 }
      ],
      forms: forms({
        prep: prepDone({
          customerName: "FAW-Volkswagen", irs: "FAW-RMQ-0838", vehicle: "天窗导轨总成", modelYear: "2027",
          quoteNo: "Q-0838", contact: "李工", email: "li@example.com", roof: "Panorama",
          director: "张敏", rfqDate: "04/11/2026", kickoff: "11/11/2026", quoteDue: "28/11/2026",
          nomination: "15/01/2027", proto: "01/06/2026", tooled: "01/11/2026", ppap: "01/02/2027",
          sop: "01/03/2027", eop: "31/12/2034", desc: "天窗导轨总成", life: "8 years",
          plant: "Foshan", sequenced: "Yes", incoterms: "DAP", packDev: "Inalfa", duty: "Customer",
          cplant1: "Changchun", encap: "No", rollo: "No", rmDate: "Mar. 2026", toolDemand: "No"
        }),
        assign: crew({ sales: "zhangmin", pm: ["zhulin", "xiaoli"], buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "zhaoqian" }),
        volume: fawVol, pm1: flags(true), pm2: pm2(true),
        material: fawMaterial(), labor: fawLabor(), capex: fawCapex(), dev: fawDev(),
        reimb: reimbBag("0.80", true, { years: FAW_Y, pieces: "636000" }), pre: preBag("1.10", true), cons: fawCons(),
        ship: shipBag("7.80", shipLines("2.10", "3.80", "1.40", "0.50"))
      })
    },
    {
      id: "bhmc", code: "BHMC-RMQ-0835", short: "北京现代", name: "北京现代 · 智能尾门撑杆", due: "2026-11-24", currentStage: 7,
      versions: [
        { id: "v2", label: "V2", latest: true, hasProfit: true, metrics: { vol: 440, price: 128, cm: 22.1, ebit: 11.4, npv: 860, pb: 2.2, bep: 58, irr: 27 }, modules: bhmcPack(0, [L("净报价", "128.00", "当前版均值"), L("年降幅度", "2.5", "百分点，不计入合计", false)]), profit: bhmcProfit },
        { id: "v1", label: "V1", latest: false, hasProfit: true, metrics: { vol: 440, price: 132, cm: 19.0, ebit: 8.8, npv: 640, pb: 2.9, bep: 63, irr: 21 }, modules: bhmcPack(1.08, [L("净报价", "132.00", "上一版均值"), L("年降幅度", "2.0", "百分点，不计入合计", false)]), profit: bhmcProfitV1 }
      ],
      forms: forms({
        prep: prepDone({
          customerName: "Beijing Hyundai", irs: "BHMC-RMQ-0835", vehicle: "智能尾门撑杆", modelYear: "2027",
          roof: "Tailgate", life: "8 years", plant: "Cangzhou", sop: "01/06/2027", eop: "30/06/2034",
          cplant1: "Cangzhou"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "lixue", rd: "chenchen", ame: "machao", ops: "wanglei" }),
        volume: bhmcVol, pm1: flags(true), pm2: pm2(true),
        material: doneMaterial("61.00", { pn: "P-2001", desc: "撑杆本体", qty: "2", quote: "38.00", toolCash: "30" }, "Machined Parts, Fasteners, Springs, Gassprings"),
        labor: doneLabor("14.20"), capex: doneCapex("6.80"), dev: doneDev("7.50"),
        reimb: reimbBag("1.50", true, { years: FAW_Y, pieces: "414000" }), pre: preBag("2.40", true), cons: doneCons("0.22"),
        ship: shipBag("9.10", shipLines("2.80", "4.40", "1.20", "0.70"))
      })
    },
    {
      id: "bmw", code: "QWS-2026-0002", short: "宝马", name: "宝马 BMW I3 · 天窗框架", due: "2026-11-30", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "BMW", irs: "QWS-2026-0002", vehicle: "I3 天窗框架", modelYear: "2028", roof: "Frame", plant: "Shenyang", sop: "01/01/2028", eop: "31/01/2035", life: "8 years" }),
        assign: fullCrew,
        volume: volumeDone(BMW_Y, {
          customer: [40, 70, 80, 60],
          basePrice: "186.00",
          ltaBase: { 2029: "1.5" },
          ltaNet: { 2029: "1.0" }
        }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "fot", code: "FOT-RMQ-0857", short: "福田", name: "福田戴姆勒 · 车顶骨架总成", due: "2026-12-12", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "Foton Daimler", irs: "FOT-RMQ-0857", vehicle: "车顶骨架总成", plant: "Zhucheng", sop: "01/09/2027", eop: "30/09/2033", life: "6 years" }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "lixue", rd: "", ame: "", ops: "wanglei" }),
        volume: volumeBag([2027, 2028], { customer: [20, 36] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "bb", code: "BB223-IRS-2027", short: "北京奔驰", name: "北京奔驰 · 全景天窗遮阳帘", due: "2026-12-05", currentStage: 4,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: false,
        metrics: { vol: 310, price: 86, cm: 23.2, ebit: 12.6, npv: 420, pb: 2.8, bep: 61, irr: 19.4 },
        modules: bbPack,
        profit: bbProfit
      }],
      forms: forms({
        prep: prepDone({ customerName: "Beijing Benz", irs: "BB223-IRS-2027", vehicle: "全景天窗遮阳帘", plant: "Yizhuang", sop: "01/04/2027", eop: "30/04/2034", life: "8 years", roof: "Rollo" }),
        assign: fullCrew,
        volume: volumeDone(BB_Y, { customer: [60, 90, 90, 70], basePrice: "86.00" }),
        pm1: flags(true),
        material: {
          sampleTotal: "37.70",
          rows: [
            part({ pn: "P-3001", desc: "帘布总成", qty: "1", weight: "0.60", supplier: "本地", quote: "22.40", pack: "箱", toolCash: "12", toolType: "件价", toolAmt: "0.20", commodity: "Sunshades / Rollo's" }),
            part({ pn: "P-3003", desc: "电机", qty: "1", weight: "0.30", supplier: "外购", quote: "11.20", pack: "箱", toolCash: "", toolType: "", toolAmt: "", commodity: "Motors" })
          ]
        },
        labor: bbLabor(),
        capex: capexBag("3.40", {
          reuse: [equip({ flow: "OP10", category: "Assembly", desc: "遮阳帘装配夹具改造", qty: "1", piece: "180", totalRo: "180", reuse: "180", brand: "本地" })],
          generic: [equip({ flow: "OP30", category: "Test", desc: "静音检测台架（部分）", qty: "1", piece: "", totalRo: "—" })],
          specific: [],
          idle: []
        }, "复用亦庄既有总装线，新增部分检测工装（待补充）"),
        dev: devBag("2.80", { 2027: "6", 2028: "" }, { 0: { 2027: "24" }, 2: { 2027: "16" } }),
        reimb: reimbBag("0.60", true, { years: BB_Y, pieces: "291000" }),
        pre: preBag("0.90", true),
        cons: { sampleTotal: "0.14", rows: [consItem({ code: "MRO-108", name: "无尘擦拭布", local: "擦拭布", qty: "0.5", uom: "片", desc: "帘布清洁", price: "0.28", supplier: "本地", supplierCode: "S-BB", lineTotal: "0.14" })] },
        ship: shipBag("4.20", shipLines("1.20", "3.20", "", "0.40"))
      })
    },
    {
      id: "gwm", code: "GWM-RMQ-0849", short: "长城", name: "长城汽车 · 天窗导轨总成", due: "2026-12-08", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "Great Wall", irs: "GWM-RMQ-0849", vehicle: "天窗导轨", plant: "Baoding", sop: "01/08/2027", eop: "31/08/2034", life: "8 years" }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "chenchen", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone(GWM_Y, { customer: [50, 80, 80], basePrice: "90.00" }),
        pm1: { info: true, volc: true, voli: true, price: true, draw: false }
      }, emptyMods))
    },
    {
      id: "caf", code: "CAF-RMQ-0861", short: "长安福特", name: "长安福特 · 后视镜支架总成", due: "2026-12-19", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepBag({
          customerName: "Changan Ford", vehicle: "后视镜支架", modelYear: "2028",
          kickoff: "01/12/2026", nomination: "01/02/2027", sop: "01/03/2028", panels: "1", life: "—"
        }),
        assign: crew({ pm: "wanglei" }),
        volume: volumeBag([2028], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "chery", code: "CHERY-RMQ-0870", short: "奇瑞", name: "奇瑞 · 全景天窗总成", due: "2026-12-22", currentStage: 5,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Chery", irs: "CHERY-RMQ-0870", vehicle: "全景天窗总成", modelYear: "2027",
          roof: "Panorama", plant: "Wuhu", sop: "01/05/2027", eop: "30/04/2034", life: "8 years"
        }),
        assign: fullCrew,
        volume: volumeDone([2027, 2028, 2029], { customer: [40, 60, 55], basePrice: "110.00" }),
        pm1: flags(true),
        pm2: { material: true, labor: true, capex: true, dev: false, reimb: true, pre: true, cons: true, ship: true },
        material: doneMaterial("42.00", { pn: "P-4001", desc: "玻璃总成", qty: "1", quote: "42.00", pack: "箱", toolCash: "10", toolType: "件价", toolAmt: "0.20" }, "Glass"),
        labor: doneLabor("8.00"),
        capex: doneCapex("2.60"),
        reimb: reimbBag("0.45", true, { years: [2027, 2028, 2029], pieces: "146000" }),
        pre: preBag("0.70", true),
        cons: doneCons("0.12"),
        ship: shipBag("3.10", shipLines("0.90", "1.70", "0.30", "0.20"))
      }))
    },
    {
      id: "byd", code: "BYD-RMQ-0874", short: "比亚迪", name: "比亚迪 · 天幕骨架", due: "2026-12-18", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepBag({
          customerName: "BYD", vehicle: "天幕骨架", modelYear: "2028",
          kickoff: "02/12/2026", nomination: "01/03/2027", sop: "01/06/2028", eop: "31/05/2034",
          panels: "1", currency: "CNY", plant: "Shenzhen"
        }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli" }),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }))
    },
    {
      id: "nio", code: "NIO-RMQ-0881", short: "蔚来", name: "蔚来 · 全景天幕", due: "2026-12-06", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({ customerName: "NIO", irs: "NIO-RMQ-0881", vehicle: "全景天幕", modelYear: "2027", roof: "Panorama", plant: "Hefei", sop: "01/09/2027", eop: "31/08/2033", life: "6 years" }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [30, 48, 42], basePrice: "142.00", ltaBase: { 2028: "1.0" } }),
        pm1: flags(false)
      }))
    },
    {
      id: "honda", code: "GHAC-RMQ-0866", short: "广本", name: "广汽本田 · 天窗框架", due: "2026-12-10", currentStage: 4,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({ customerName: "GAC Honda", irs: "GHAC-RMQ-0866", vehicle: "天窗框架", modelYear: "2027", roof: "Frame", plant: "Guangzhou", sop: "01/07/2027", eop: "30/06/2034", life: "7 years" }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli", buy: "lixue", rd: "chenxiao", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029, 2030], { customer: [36, 52, 48, 30], basePrice: "118.00" }),
        pm1: flags(true),
        material: doneMaterial("28.40", { pn: "P-5001", desc: "框架焊接", qty: "1", quote: "28.40", pack: "箱", toolCash: "8", toolType: "件价", toolAmt: "0.15" }, "Metal Formed Parts"),
        labor: doneLabor("9.20"),
        capex: capexBag("4.10", {
          reuse: [equip({ flow: "OP10", category: "Welding", desc: "焊接机器人复用夹具", qty: "2", piece: "120", totalRo: "240", reuse: "240", brand: "FANUC" })],
          generic: [],
          specific: [equip({ flow: "OP40", category: "Fixture", desc: "天窗框架专用检具", qty: "1", piece: "", totalRo: "—" })],
          idle: []
        }, "广州工厂现有焊接线改造，专用检具待核价"),
        dev: devBag("3.10", { 2027: "5" }, { 0: { 2027: "18" }, 1: { 2027: "12" } }),
        reimb: reimbBag("0.75", true, { years: [2027, 2028, 2029, 2030], pieces: "156000" }),
        pre: preBag("1.20", true),
        cons: { sampleTotal: "0.16", rows: [consItem({ code: "MRO-205", name: "焊接防飞溅剂", local: "防飞溅剂", qty: "0.2", uom: "ml", desc: "框架焊接防护", price: "0.80", supplier: "本地", supplierCode: "S-GH", lineTotal: "0.16" })] },
        ship: shipBag("3.60", shipLines("1.10", "2.20", "0.30", ""))
      }))
    },
    {
      id: "geely", code: "GEELY-RMQ-0877", short: "吉利", name: "吉利 · 侧窗导轨", due: "2026-12-26", currentStage: 5,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({ customerName: "Geely", irs: "GEELY-RMQ-0877", vehicle: "侧窗导轨", modelYear: "2027", roof: "Guide", plant: "Ningbo", sop: "01/04/2027", eop: "31/03/2034", life: "7 years" }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin", rd: "chenchen" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [22, 40, 36], basePrice: "64.00" }),
        pm1: flags(true),
        pm2: { material: true, labor: false, capex: false, dev: true, reimb: true, pre: true, cons: true, ship: true },
        material: doneMaterial("18.60", { pn: "P-6001", desc: "导轨", qty: "2", quote: "9.30", pack: "箱", toolCash: "6", toolType: "件价", toolAmt: "0.08" }, "Guides / Aluminium Extrusions"),
        labor: doneLabor("6.40"),
        dev: doneDev("2.20"),
        reimb: reimbBag("0.35", true, { years: [2027, 2028, 2029], pieces: "92000" }),
        pre: preBag("0.55", true),
        cons: doneCons("0.10"),
        ship: shipBag("2.40", shipLines("0.70", "1.30", "0.20", "0.20"))
      }))
    },
    {
      id: "saic", code: "SAIC-RMQ-0890", short: "上汽", name: "上汽乘用车 · 天窗电机支架", due: "2026-11-18", currentStage: 7,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 180, price: 76, cm: 19, ebit: 9.2, npv: 210, pb: 3.1, bep: 70, irr: 16 },
        profit: profit("19.0", "9.2", "210", "16.0", "3.1", "70", false, [
          { y: 2027, vol: 40, price: 76, std: 58, mat: 32, labor: 8, vari: 6, cm: 30, cmPct: 19, da: 3, oh: 4, war: 1, ebit: 9.2, ebitPct: 12.1, profitK: 368 },
          { y: 2028, vol: 70, price: 74.5, std: 58.4, mat: 32.2, labor: 8.1, vari: 6, cm: 28.2, cmPct: 18, da: 3, oh: 4, war: 1, ebit: 7.2, ebitPct: 9.7, profitK: 504 },
          { y: 2029, vol: 70, price: 73, std: 58.8, mat: 32.4, labor: 8.2, vari: 6, cm: 26.4, cmPct: 17, da: 3, oh: 4, war: 1, ebit: 5.4, ebitPct: 7.4, profitK: 378 }
        ], [
          { name: "净报价", v: 76, kind: "up" },
          { name: "材料", v: -32, kind: "drop" },
          { name: "直接人工", v: -8, kind: "drop" },
          { name: "其他变动", v: -6, kind: "drop" },
          { name: "边际贡献", v: 30, kind: "cm" },
          { name: "折旧摊销", v: -3, kind: "drop" },
          { name: "间接费用", v: -4, kind: "drop" },
          { name: "质保等", v: -1, kind: "drop" },
          { name: "EBIT", v: 9.2, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({ customerName: "SAIC Motor", irs: "SAIC-RMQ-0890", vehicle: "天窗电机支架", modelYear: "2027", roof: "Bracket", plant: "Shanghai", sop: "01/05/2027", eop: "30/04/2032", life: "5 years" }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [40, 70, 70], basePrice: "76.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("32.00", { pn: "P-7001", desc: "支架", qty: "1", quote: "32.00", pack: "箱", toolCash: "4", toolType: "现金", toolAmt: "0" }, "Metal Formed Parts"),
        labor: doneLabor("8.00"),
        capex: doneCapex("3.20"),
        dev: doneDev("2.80"),
        reimb: reimbBag("0.55", true, { years: [2027, 2028, 2029], pieces: "169000" }),
        pre: preBag("0.85", true),
        cons: doneCons("0.14"),
        ship: shipBag("3.40", shipLines("1.00", "1.80", "0.40", "0.20"))
      }))
    },
    {
      id: "dfm", code: "DFM-RMQ-0888", short: "东风", name: "东风日产 · 天窗导轨", due: "2026-12-15", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "Dongfeng Nissan", irs: "DFM-RMQ-0888", vehicle: "天窗导轨", plant: "Guangzhou", sop: "01/10/2027", eop: "30/09/2033", life: "6 years" }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli", buy: "wangmin", rd: "", ame: "", ops: "zhaoqian" }),
        volume: volumeBag([2027, 2028, 2029], { customer: [28, 44] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "lixiang", code: "LI-RMQ-0892", short: "理想", name: "理想汽车 · 全景天幕骨架", due: "2026-12-09", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "Li Auto", irs: "LI-RMQ-0892", vehicle: "全景天幕骨架", modelYear: "2027", roof: "Panorama", plant: "Changzhou", sop: "01/08/2027", eop: "31/07/2034", life: "7 years" }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [35, 55, 50], basePrice: "156.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "xpeng", code: "XPENG-RMQ-0895", short: "小鹏", name: "小鹏汽车 · 天窗卷帘", due: "2026-12-14", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({ customerName: "XPeng", irs: "XPENG-RMQ-0895", vehicle: "天窗卷帘", modelYear: "2027", roof: "Rollo", plant: "Zhaoqing", sop: "01/11/2027", eop: "31/10/2033", life: "6 years" }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli", buy: "wangmin", rd: "chenchen", ame: "machao", ops: "" }),
        volume: volumeDone([2027, 2028], { customer: [24, 38], basePrice: "72.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "hongqi", code: "HQ-RMQ-0901", short: "红旗", name: "一汽红旗 · 天窗框架总成", due: "2026-11-26", currentStage: 6,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 220, price: 108, cm: 21.5, ebit: 10.1, npv: 380, pb: 2.7, bep: 64, irr: 20.5 },
        profit: profit("21.5", "10.1", "380", "20.5", "2.7", "64", false, [
          { y: 2027, vol: 50, price: 108, std: 78, mat: 44, labor: 11, vari: 9, cm: 44, cmPct: 22.2, da: 4, oh: 5, war: 2, ebit: 10.1, ebitPct: 12.8, profitK: 505 },
          { y: 2028, vol: 90, price: 106, std: 78.5, mat: 44.3, labor: 11.1, vari: 9, cm: 41.5, cmPct: 20.8, da: 4, oh: 5, war: 2, ebit: 8.5, ebitPct: 10.7, profitK: 765 },
          { y: 2029, vol: 80, price: 104, std: 79, mat: 44.6, labor: 11.2, vari: 9, cm: 39, cmPct: 19.5, da: 4, oh: 5, war: 2, ebit: 6.9, ebitPct: 9.0, profitK: 552 }
        ], [
          { name: "净报价", v: 108, kind: "up" },
          { name: "材料", v: -44, kind: "drop" },
          { name: "直接人工", v: -11, kind: "drop" },
          { name: "其他变动", v: -9, kind: "drop" },
          { name: "边际贡献", v: 44, kind: "cm" },
          { name: "折旧摊销", v: -4, kind: "drop" },
          { name: "间接费用", v: -5, kind: "drop" },
          { name: "质保等", v: -2, kind: "drop" },
          { name: "EBIT", v: 10.1, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({ customerName: "FAW Hongqi", irs: "HQ-RMQ-0901", vehicle: "天窗框架总成", modelYear: "2027", roof: "Frame", plant: "Changchun", sop: "01/06/2027", eop: "31/05/2033", life: "6 years" }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [50, 90, 80], basePrice: "108.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("44.00", { pn: "P-8001", desc: "框架焊接", qty: "1", quote: "44.00", pack: "箱", toolCash: "12", toolType: "件价", toolAmt: "0.18" }, "Metal Formed Parts"),
        labor: doneLabor("11.00"),
        capex: doneCapex("3.80"),
        dev: doneDev("3.40"),
        reimb: reimbBag("0.70", true, { years: [2027, 2028, 2029], pieces: "207000" }),
        pre: preBag("1.00", true),
        cons: doneCons("0.16"),
        ship: shipBag("4.00", shipLines("1.20", "2.10", "0.40", "0.30"))
      }))
    },
    {
      id: "jac", code: "JAC-RMQ-0912", short: "江淮", name: "江淮汽车 · 天窗导轨总成", due: "2027-01-15", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "JAC Motors", irs: "JAC-RMQ-0912", vehicle: "天窗导轨总成", modelYear: "2028",
          roof: "Rail", plant: "Hefei", sop: "01/07/2028", eop: "30/06/2034", life: "6 years",
          kickoff: "20/12/2026", quoteDue: "15/01/2027"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli" }),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "seres", code: "SERES-RMQ-0918", short: "赛力斯", name: "赛力斯 · 全景天幕骨架", due: "2027-01-28", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Seres", irs: "SERES-RMQ-0918", vehicle: "全景天幕骨架", modelYear: "2028",
          roof: "Panorama", plant: "Chongqing", sop: "01/09/2028", eop: "31/08/2035", life: "7 years",
          kickoff: "05/01/2027", quoteDue: "28/01/2027"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "wangmin", rd: "", ame: "", ops: "wanglei" }),
        volume: volumeBag([2028, 2029, 2030], { customer: [25, 40] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "leap", code: "LEAP-RMQ-0920", short: "零跑", name: "零跑汽车 · 遮阳帘总成", due: "2027-02-10", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Leapmotor", irs: "LEAP-RMQ-0920", vehicle: "遮阳帘总成", modelYear: "2028",
          roof: "Rollo", plant: "Jinhua", sop: "01/10/2028", eop: "30/09/2034", life: "6 years",
          kickoff: "12/01/2027", quoteDue: "10/02/2027"
        }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli" }),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "zeekr", code: "ZEEKR-RMQ-0924", short: "极氪", name: "极氪 · 智能尾门撑杆", due: "2027-02-20", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Zeekr", irs: "ZEEKR-RMQ-0924", vehicle: "智能尾门撑杆", modelYear: "2029",
          roof: "Tailgate", plant: "Ningbo", sop: "01/03/2029", eop: "28/02/2036", life: "7 years",
          kickoff: "18/01/2027", quoteDue: "20/02/2027"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "", ops: "zhaoqian" }),
        volume: volumeDone([2029, 2030, 2031], { customer: [20, 36, 32], basePrice: "120.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    /* Extra light demo cards so each board column has ~3–4 projects */
    {
      id: "aion", code: "AION-RMQ-0930", short: "埃安", name: "广汽埃安 · 天窗导轨", due: "2027-01-08", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "GAC Aion", irs: "AION-RMQ-0930", vehicle: "天窗导轨", modelYear: "2028",
          roof: "Rail", plant: "Guangzhou", sop: "01/08/2028", eop: "31/07/2034", life: "6 years",
          kickoff: "28/12/2026", quoteDue: "08/01/2027"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "", ame: "", ops: "wanglei" }),
        volume: volumeBag([2028, 2029], { customer: [30, 48] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "voyah", code: "VOYAH-RMQ-0932", short: "岚图", name: "岚图汽车 · 全景天幕", due: "2026-12-28", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Voyah", irs: "VOYAH-RMQ-0932", vehicle: "全景天幕", modelYear: "2027",
          roof: "Panorama", plant: "Wuhan", sop: "01/10/2027", eop: "30/09/2033", life: "6 years"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenchen", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [28, 45, 40], basePrice: "138.00" }),
        pm1: { info: true, volc: true, voli: true, price: false, draw: false }
      }, emptyMods))
    },
    {
      id: "gac", code: "GAC-RMQ-0935", short: "广汽", name: "广汽乘用车 · 天窗框架", due: "2026-12-16", currentStage: 4,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "GAC Motor", irs: "GAC-RMQ-0935", vehicle: "天窗框架", modelYear: "2027",
          roof: "Frame", plant: "Guangzhou", sop: "01/09/2027", eop: "31/08/2033", life: "6 years"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [32, 50, 46], basePrice: "102.00" }),
        pm1: flags(true),
        material: doneMaterial("26.80", { pn: "P-9101", desc: "框架型材", qty: "1", quote: "26.80", pack: "箱", toolCash: "7", toolType: "件价", toolAmt: "0.12" }, "Metal Formed Parts"),
        labor: doneLabor("7.60"),
        capex: doneCapex("2.90"),
        ship: shipBag("2.80", shipLines("0.80", "1.50", "0.30", "0.20"))
      }))
    },
    {
      id: "tank", code: "TANK-RMQ-0938", short: "坦克", name: "坦克品牌 · 侧窗导轨", due: "2026-12-30", currentStage: 5,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Tank", irs: "TANK-RMQ-0938", vehicle: "侧窗导轨", modelYear: "2027",
          roof: "Guide", plant: "Baoding", sop: "01/06/2027", eop: "31/05/2034", life: "7 years"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenchen" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [18, 34, 30], basePrice: "58.00" }),
        pm1: flags(true),
        pm2: { material: true, labor: true, capex: false, dev: true, reimb: true, pre: true, cons: true, ship: false },
        material: doneMaterial("16.20", { pn: "P-9201", desc: "侧窗导轨", qty: "2", quote: "8.10", pack: "箱", toolCash: "5", toolType: "件价", toolAmt: "0.06" }, "Guides / Aluminium Extrusions"),
        labor: doneLabor("5.80"),
        dev: doneDev("1.90"),
        reimb: reimbBag("0.30", true, { years: [2027, 2028, 2029], pieces: "78000" }),
        pre: preBag("0.48", true),
        cons: doneCons("0.09")
      }))
    },
    {
      id: "avatr", code: "AVATR-RMQ-0941", short: "阿维塔", name: "阿维塔 · 全景天窗总成", due: "2026-12-04", currentStage: 6,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 160, price: 124, cm: 20.4, ebit: 9.6, npv: 290, pb: 2.9, bep: 68, irr: 17.8 },
        profit: profit("20.4", "9.6", "290", "17.8", "2.9", "68", false, [
          { y: 2027, vol: 35, price: 124, std: 92, mat: 52, labor: 12, vari: 8, cm: 40, cmPct: 20.4, da: 4, oh: 5, war: 2, ebit: 9.6, ebitPct: 11.2, profitK: 336 },
          { y: 2028, vol: 65, price: 121, std: 92.5, mat: 52.3, labor: 12.1, vari: 8, cm: 36.5, cmPct: 19.1, da: 4, oh: 5, war: 2, ebit: 7.5, ebitPct: 9.0, profitK: 488 },
          { y: 2029, vol: 60, price: 118, std: 93, mat: 52.6, labor: 12.2, vari: 8, cm: 33.4, cmPct: 17.9, da: 4, oh: 5, war: 2, ebit: 5.8, ebitPct: 7.3, profitK: 348 }
        ], [
          { name: "净报价", v: 124, kind: "up" },
          { name: "材料", v: -52, kind: "drop" },
          { name: "直接人工", v: -12, kind: "drop" },
          { name: "其他变动", v: -8, kind: "drop" },
          { name: "边际贡献", v: 40, kind: "cm" },
          { name: "折旧摊销", v: -4, kind: "drop" },
          { name: "间接费用", v: -5, kind: "drop" },
          { name: "质保等", v: -2, kind: "drop" },
          { name: "EBIT", v: 9.6, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Avatr", irs: "AVATR-RMQ-0941", vehicle: "全景天窗总成", modelYear: "2027",
          roof: "Panorama", plant: "Chongqing", sop: "01/07/2027", eop: "30/06/2033", life: "6 years"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [35, 65, 60], basePrice: "124.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("52.00", { pn: "P-9301", desc: "天窗总成", qty: "1", quote: "52.00", pack: "箱", toolCash: "14", toolType: "件价", toolAmt: "0.22" }, "Glass"),
        labor: doneLabor("12.00"),
        capex: doneCapex("3.50"),
        dev: doneDev("3.10"),
        reimb: reimbBag("0.65", true, { years: [2027, 2028, 2029], pieces: "151000" }),
        pre: preBag("0.95", true),
        cons: doneCons("0.15"),
        ship: shipBag("3.80", shipLines("1.10", "2.00", "0.40", "0.30"))
      }))
    },
    {
      id: "denza", code: "DENZA-RMQ-0944", short: "腾势", name: "腾势 · 天幕骨架总成", due: "2026-11-22", currentStage: 7,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 140, price: 98, cm: 18.6, ebit: 8.4, npv: 175, pb: 3.2, bep: 72, irr: 15.2 },
        profit: profit("18.6", "8.4", "175", "15.2", "3.2", "72", false, [
          { y: 2027, vol: 30, price: 98, std: 74, mat: 40, labor: 10, vari: 7, cm: 31, cmPct: 18.6, da: 3, oh: 4, war: 1.5, ebit: 8.4, ebitPct: 10.7, profitK: 252 },
          { y: 2028, vol: 55, price: 96, std: 74.4, mat: 40.2, labor: 10.1, vari: 7, cm: 28.6, cmPct: 17.6, da: 3, oh: 4, war: 1.5, ebit: 6.6, ebitPct: 8.8, profitK: 363 },
          { y: 2029, vol: 55, price: 94, std: 74.8, mat: 40.4, labor: 10.2, vari: 7, cm: 26.2, cmPct: 16.6, da: 3, oh: 4, war: 1.5, ebit: 4.9, ebitPct: 6.8, profitK: 270 }
        ], [
          { name: "净报价", v: 98, kind: "up" },
          { name: "材料", v: -40, kind: "drop" },
          { name: "直接人工", v: -10, kind: "drop" },
          { name: "其他变动", v: -7, kind: "drop" },
          { name: "边际贡献", v: 31, kind: "cm" },
          { name: "折旧摊销", v: -3, kind: "drop" },
          { name: "间接费用", v: -4, kind: "drop" },
          { name: "质保等", v: -1.5, kind: "drop" },
          { name: "EBIT", v: 8.4, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Denza", irs: "DENZA-RMQ-0944", vehicle: "天幕骨架总成", modelYear: "2027",
          roof: "Frame", plant: "Shenzhen", sop: "01/05/2027", eop: "30/04/2032", life: "5 years"
        }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli", buy: "lixue", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [30, 55, 55], basePrice: "98.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("40.00", { pn: "P-9401", desc: "骨架焊接", qty: "1", quote: "40.00", pack: "箱", toolCash: "9", toolType: "件价", toolAmt: "0.16" }, "Metal Formed Parts"),
        labor: doneLabor("10.00"),
        capex: doneCapex("3.00"),
        dev: doneDev("2.60"),
        reimb: reimbBag("0.50", true, { years: [2027, 2028, 2029], pieces: "132000" }),
        pre: preBag("0.80", true),
        cons: doneCons("0.13"),
        ship: shipBag("3.20", shipLines("0.90", "1.70", "0.35", "0.25"))
      }))
    }
  ];

  var fxCols = ["USD", "EUR", "CNY", "JPY", "KRW", "INR", "MXN"];
  var fxRows = [
    ["USD", ["1", "0.92", "0.14", "149", "1350", "83", "17.2"]],
    ["EUR", ["1.09", "1", "0.15", "162", "1460", "90", "18.7"]],
    ["CNY", ["7.12", "7.70", "1", "0.048", "0.0052", "0.085", "0.42"]],
    ["JPY", ["0.0067", "0.0062", "0.048", "1", "9.1", "0.56", "0.12"]],
    ["KRW", ["0.00074", "0.00068", "0.0052", "0.11", "1", "0.062", "0.013"]],
    ["INR", ["0.012", "0.011", "0.085", "1.8", "16.2", "1", "0.21"]],
    ["MXN", ["0.058", "0.053", "0.42", "8.7", "78", "4.8", "1"]]
  ];

  root.QWS = {
    stages: [
      { id: "prep", name: "报价准备", short: "准备" },
      { id: "start", name: "报价启动", short: "启动" },
      { id: "s1", name: "一阶段输入", short: "一阶段输入" },
      { id: "pm1", name: "PM 确认 ①", short: "PM 确认 ①" },
      { id: "s2", name: "二阶段输入", short: "二阶段输入" },
      { id: "pm2", name: "PM 确认 ②", short: "PM 确认 ②" },
      { id: "profit", name: "项目表现", short: "项目表现" },
      { id: "approve", name: "审批与报价", short: "审批与报价" }
    ],
    roles: [
      { id: "pm", name: "项目经理", dept: "PM" },
      { id: "bd", name: "业务开发", dept: "BD" },
      { id: "finance", name: "财务", dept: "Finance" },
      { id: "quality", name: "质量", dept: "Quality" },
      { id: "sdt", name: "销售设计", dept: "SDT" },
      { id: "purchase", name: "采购", dept: "Purchase" },
      { id: "scm", name: "供应链", dept: "SCM" },
      { id: "tooling", name: "工装", dept: "Tooling" },
      { id: "engineering", name: "研发", dept: "Engineering" },
      { id: "operations", name: "运营", dept: "Operations" },
      { id: "ame", name: "制造工程", dept: "AME" },
      { id: "ce", name: "成本工程", dept: "CE" }
    ],
    roleIds: ROLE_IDS,
    roleAlias: ROLE_ALIAS,
    people: [
      { id: "zhulin", name: "周琳", dept: "PM" },
      { id: "xiaoli", name: "小李", dept: "PM" },
      { id: "zhangmin", name: "张敏", dept: "BD" },
      { id: "lilei", name: "李雷", dept: "BD" },
      { id: "caiwu", name: "蔡雯", dept: "Finance" },
      { id: "zhiliang", name: "支良", dept: "Quality" },
      { id: "sdtliu", name: "刘设", dept: "SDT" },
      { id: "wangmin", name: "王敏", dept: "Purchase" },
      { id: "lixue", name: "李雪", dept: "Purchase" },
      { id: "scmzhou", name: "周链", dept: "SCM" },
      { id: "toolchen", name: "陈工", dept: "Tooling" },
      { id: "chenxiao", name: "陈晓", dept: "Engineering" },
      { id: "chenchen", name: "陈晨", dept: "Engineering" },
      { id: "wanglei", name: "王磊", dept: "Operations" },
      { id: "zhaoqian", name: "赵倩", dept: "Operations" },
      { id: "machao", name: "马超", dept: "AME" },
      { id: "chengben", name: "程本", dept: "CE" }
    ],
    pm1Items: [
      { id: "info", name: "项目信息" },
      { id: "volc", name: "客户量纲" },
      { id: "voli", name: "内部量纲" },
      { id: "price", name: "定价与年降" },
      { id: "draw", name: "图纸" }
    ],
    /* 页签可见：按 Access Standard 矩阵 x；SDT/Tooling/Operations 不在图上故无成本页签。辅料按 Material 列。 */
    costModules: [
      { id: "material", name: "材料", en: "Material", role: "purchase", roles: ["pm", "bd", "finance", "ame", "engineering", "purchase", "scm", "ce"], dept: "采购" },
      { id: "labor", name: "人工", en: "Labor_and_Onsite_Service", role: "ame", roles: ["pm", "bd", "finance", "ame", "quality"], dept: "AME" },
      { id: "capex", name: "CAPEX", en: "CAPEX (Production&QA)", role: "ame", roles: ["pm", "bd", "finance", "ame", "ce", "quality"], dept: "AME" },
      { id: "dev", name: "研发", en: "Development (PM,R&D)", role: "engineering", roles: ["pm", "bd", "finance", "engineering", "ce"], dept: "工程" },
      { id: "reimb", name: "补偿", en: "Cost & Reimbursement", role: "bd", roles: ["pm", "bd", "finance"], dept: "BD" },
      { id: "pre", name: "投产前", en: "Pre-Launch Costs", role: "ame", roles: ["pm", "bd", "finance", "ame"], dept: "AME" },
      { id: "cons", name: "辅料", en: "Manufacturing consumables", role: "purchase", roles: ["pm", "bd", "finance", "ame", "engineering", "purchase", "scm", "ce"], dept: "采购" },
      { id: "ship", name: "物流", en: "Logistics & Packaging", role: "scm", roles: ["pm", "bd", "finance", "purchase", "scm"], dept: "SCM" }
    ],
    prepSchema: prepSchema,
    fx: { caption: "样例常量 · Forward FX rates Mar. 2026。CNY 对 USD 为 7.12。", cols: fxCols, rows: fxRows },
    capexGroups: [
      { id: "reuse", name: "Reuse assets" },
      { id: "generic", name: "Program Generic capex" },
      { id: "specific", name: "Program Specific capex" },
      { id: "idle", name: "Idle equipment/investment" }
    ],
    blanks: {
      part: function () { return part({}); },
      op: function () { return op({}); },
      equip: function () { return equip({}); },
      cons: function () { return consItem({}); }
    },
    weightClasses: WEIGHT_CLASSES,
    devDirect: DEV_DIRECT,
    devMachines: DEV_MACHINES,
    projects: projects
  };
})(typeof window !== "undefined" ? window : globalThis);
