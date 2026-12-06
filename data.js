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
      specific: [equip({ flow: "10", category: "Specific", desc: "样例设备", qty: "1", piece: "100", totalRo: total, brand: "样例", supplier: "本地", lead: "12 周" })],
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
    var cashBases = [12, 5, 8, 3, 4, 7, 2];
    function decliningYears(base) {
      var o = {};
      years.forEach(function (y, i) {
        o[y] = String(Math.max(1, Math.round(base * Math.pow(0.8, i))));
      });
      return o;
    }
    function spanYears(values) {
      var o = {};
      var n = Math.min(values.length, years.length);
      for (var i = 0; i < n; i++) o[years[i]] = String(values[i]);
      return o;
    }
    function sampleYears() {
      var o = {};
      years.forEach(function (y, i) { o[y] = i < 3 && filled ? "样例" : "—"; });
      return o;
    }
    return {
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
      cash: CATS.map(function (_n, i) { return filled ? decliningYears(cashBases[i]) : {}; }),
      qsCust: filled ? spanYears(["-1.0", "-0.8", "-0.5"]) : {},
      qsSup: filled ? spanYears(["1.0", "0.8", "0.5"]) : {},
      vave: filled ? spanYears(["2", "1.5", "1"]) : {},
      vaveYearRo: sampleYears(),
      vaveCarryRo: sampleYears(),
      q1: filled ? "No" : "",
      q2: filled ? "No" : ""
    };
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
    return Object.assign({ code: "", name: "", local: "", qty: "", uom: "", desc: "", price: "", supplier: "", supplierCode: "", lineTotal: "—" }, o || {});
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

  function crew(o) {
    var base = { sales: [], pm: [], buy: [], rd: [], ame: [], ops: [] };
    o = o || {};
    Object.keys(base).forEach(function (k) {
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
  function forms(spec) {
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

  var fullCrew = crew({ sales: "zhangmin", pm: "zhulin", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "wanglei" });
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
    /* Archive shells — project on file, no quotation round yet */
    {
      id: "jac", code: "JAC-RMQ-0912", short: "江淮", name: "江淮汽车 · 天窗导轨总成", due: "2027-01-15", currentStage: 0,
      versions: [],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "JAC Motors", irs: "JAC-RMQ-0912", vehicle: "天窗导轨总成", modelYear: "2028",
          roof: "Rail", plant: "Hefei", sop: "01/07/2028", eop: "30/06/2034", life: "6 years",
          kickoff: "20/12/2026", quoteDue: "15/01/2027"
        }),
        assign: crew({}),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "seres", code: "SERES-RMQ-0918", short: "赛力斯", name: "赛力斯 · 全景天幕骨架", due: "2027-01-28", currentStage: 0,
      versions: [],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Seres", irs: "SERES-RMQ-0918", vehicle: "全景天幕骨架", modelYear: "2028",
          roof: "Panorama", plant: "Chongqing", sop: "01/09/2028", eop: "31/08/2035", life: "7 years",
          kickoff: "05/01/2027", quoteDue: "28/01/2027"
        }),
        assign: crew({}),
        volume: volumeBag([2028, 2029, 2030], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "leap", code: "LEAP-RMQ-0920", short: "零跑", name: "零跑汽车 · 遮阳帘总成", due: "2027-02-10", currentStage: 0,
      versions: [],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Leapmotor", irs: "LEAP-RMQ-0920", vehicle: "遮阳帘总成", modelYear: "2028",
          roof: "Rollo", plant: "Jinhua", sop: "01/10/2028", eop: "30/09/2034", life: "6 years",
          kickoff: "12/01/2027", quoteDue: "10/02/2027"
        }),
        assign: crew({}),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "zeekr", code: "ZEEKR-RMQ-0924", short: "极氪", name: "极氪 · 智能尾门撑杆", due: "2027-02-20", currentStage: 0,
      versions: [],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Zeekr", irs: "ZEEKR-RMQ-0924", vehicle: "智能尾门撑杆", modelYear: "2029",
          roof: "Tailgate", plant: "Ningbo", sop: "01/03/2029", eop: "28/02/2036", life: "7 years",
          kickoff: "18/01/2027", quoteDue: "20/02/2027"
        }),
        assign: crew({}),
        volume: volumeBag([2029, 2030], {}),
        pm1: flags(false)
      }, emptyMods))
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
      { id: "s1", name: "一阶段输入", short: "一阶段" },
      { id: "pm1", name: "PM 确认 1", short: "PM 1" },
      { id: "s2", name: "二阶段成本", short: "二阶段" },
      { id: "pm2", name: "PM 确认 2", short: "PM 2" },
      { id: "profit", name: "盈利分析", short: "盈利" },
      { id: "approve", name: "审批与报价", short: "报价" }
    ],
    roles: [
      { id: "pm", name: "PM", dept: "PM" },
      { id: "sales", name: "销售", dept: "销售" },
      { id: "buy", name: "采购", dept: "采购" },
      { id: "rd", name: "研发", dept: "研发" },
      { id: "ame", name: "AME/质量", dept: "AME/质量" },
      { id: "ops", name: "运营", dept: "运营" }
    ],
    people: [
      { id: "zhangmin", name: "张敏", dept: "销售" },
      { id: "lilei", name: "李雷", dept: "销售" },
      { id: "zhulin", name: "周琳", dept: "PM" },
      { id: "xiaoli", name: "小李", dept: "PM" },
      { id: "wangmin", name: "王敏", dept: "采购" },
      { id: "lixue", name: "李雪", dept: "采购" },
      { id: "chenxiao", name: "陈晓", dept: "研发" },
      { id: "chenchen", name: "陈晨", dept: "研发" },
      { id: "machao", name: "马超", dept: "AME/质量" },
      { id: "wanglei", name: "王磊", dept: "运营" },
      { id: "zhaoqian", name: "赵倩", dept: "运营" }
    ],
    pm1Items: [
      { id: "info", name: "项目信息" },
      { id: "volc", name: "客户量纲" },
      { id: "voli", name: "内部量纲" },
      { id: "price", name: "定价与年降" },
      { id: "draw", name: "图纸" }
    ],
    costModules: [
      { id: "material", name: "材料", en: "Material", role: "buy", dept: "采购" },
      { id: "labor", name: "人工", en: "Labor_and_Onsite_Service", role: "ops", dept: "运营" },
      { id: "capex", name: "CAPEX", en: "CAPEX (Production&QA)", role: "ame", dept: "AME/质量" },
      { id: "dev", name: "研发", en: "Development (PM,R&D)", role: "rd", dept: "研发" },
      { id: "reimb", name: "补偿", en: "Cost & Reimbursement", role: "sales", dept: "销售" },
      { id: "pre", name: "投产前", en: "Pre-Launch Costs", role: "pm", dept: "PM" },
      { id: "cons", name: "辅料", en: "Manufacturing consumables", role: "ops", dept: "运营" },
      { id: "ship", name: "物流", en: "Logistics & Packaging", role: "ops", dept: "运营" }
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
