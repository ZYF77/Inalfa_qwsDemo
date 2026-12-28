/* QWS demo seed. Profit figures stay on each version and are never written by inputs. */
(function (root) {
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
      pn: "", desc: "", type: "", qty: "", weight: "", supplier: "", currency: "CNY", quote: "",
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
          should: "12.40", freight: "0.50", dutyPct: "2",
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
          should: "18.20", freight: "0.60", dutyPct: "3",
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
      sampleTotal: total, oee: oee == null ? "" : oee, ops: ops || [], rate: "", upliftPct: "",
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
  /* ---- QWS workbook calculation, shared by seed calibration and the app ---- */
  var AMORT_KEYS = ["tooling", "rest", "engineering", "racks", "prelaunch", "specific", "generic"];
  var INVEST_KEYS = [["tool", "Tooling"], ["gage", "Supplier Gage"], ["pack", "Packaging"], ["test", "Test"], ["other", "Other Costs"]];
  var SCM_CAPEX = ["Outbound Racks", "Reused Racks for outbound", "In-House Racks", "Reused Racks for In-house", "DOLLY", "EPPs", "EPP mold", "Other Capex"];
  var REIMB_TYPES = ["cash", "piece price increase", "cash and piece price", "not reimbursed"];
  var DEV_RATE = 0.45;
  var MACHINE_RATE = 0.3;
  var LABOR_RATE = 150;

  function has(v) {
    if (v == null) return false;
    var s = String(v).trim();
    return s !== "" && s !== "—" && !isNaN(parseFloat(s));
  }
  function n0(v) { return has(v) ? parseFloat(v) : 0; }
  function r2(v) { var x = Math.round(v * 100) / 100; return x === 0 ? 0 : x; }
  function at(map, y) { return map ? map[y] : undefined; }
  function filledMap(map) {
    return !!map && Object.keys(map).some(function (k) { return has(map[k]); });
  }
  function pickMap(years, map) {
    var o = {};
    years.forEach(function (y) { if (has(at(map, y))) o[y] = r2(n0(map[y])); });
    return o;
  }
  function sumMaps(years, maps) {
    var o = {};
    years.forEach(function (y) {
      var s = 0;
      var hit = false;
      maps.forEach(function (m) {
        if (m && m[y] != null) { s += m[y]; hit = true; }
      });
      if (hit) o[y] = r2(s);
    });
    return o;
  }
  function totalOf(map) {
    var s = 0;
    Object.keys(map || {}).forEach(function (k) { s += map[k]; });
    return r2(s);
  }
  function wavg(years, map, weight) {
    var acc = 0;
    var w = 0;
    var plain = 0;
    var cnt = 0;
    years.forEach(function (y) {
      var wt = weight[y] || 0;
      if (wt > 0) w += wt;
      if (!map || map[y] == null) return;
      plain += map[y];
      cnt += 1;
      if (wt > 0) acc += map[y] * wt;
    });
    if (!cnt) return null;
    return r2(w > 0 ? acc / w : plain / cnt);
  }
  function reimbType(t) {
    var s = String(t == null ? "" : t).trim().toLowerCase();
    if (!s) return "";
    if (REIMB_TYPES.indexOf(s) >= 0) return s;
    if (s.indexOf("件价") >= 0 || s.indexOf("piece") >= 0) return s.indexOf("cash") >= 0 || s.indexOf("现金") >= 0 ? "cash and piece price" : "piece price increase";
    if (s.indexOf("现金") >= 0) return "cash";
    if (s.indexOf("not") >= 0 || s.indexOf("不") >= 0) return "not reimbursed";
    return "";
  }
  function isReuse(gid, eq) {
    if (gid === "reuse") return true;
    var s = String(eq.reuse == null ? "" : eq.reuse).trim().toLowerCase();
    return s === "yes" || s === "y" || s === "是" || n0(s) > 0;
  }
  function partType(r) {
    return /manuf|自制/i.test(String(r.type || "")) ? "Manufactured" : "Purchased";
  }
  function partCost(r) {
    var ext = n0(r.qty) * n0(r.quote);
    var freight = n0(r.freight);
    var duty = (ext + freight) * n0(r.dutyPct) / 100;
    return { ext: r2(ext), freight: r2(freight), duty: r2(duty), landed: r2(r2(ext) + r2(freight) + r2(duty)) };
  }
  function equipCost(eq) {
    if (!has(eq.qty) || !has(eq.piece)) return null;
    return r2(n0(eq.qty) * n0(eq.piece));
  }

  function calcVolume(v, years) {
    v = v || {};
    var o = { customer: {}, internal: {}, cumulative: {}, maxCap: {}, pct: {}, customerTotal: 0, internalTotal: 0, maxTotal: 0 };
    var run = 0;
    years.forEach(function (y) {
      var cust = n0(at(v.customer, y));
      var pct = has(at(v.internalPct, y)) ? n0(v.internalPct[y]) : n0(v.internalPctDefault);
      var inn = Math.round(cust * pct / 100);
      var cap = has(at(v.capWeek, y)) ? n0(v.capWeek[y]) : n0(v.capWeekDefault);
      var wk = has(at(v.weeks, y)) ? n0(v.weeks[y]) : n0(v.weeksDefault);
      var mx = Math.round(cap * wk / 1000);
      run += inn;
      o.customer[y] = cust;
      o.pct[y] = pct;
      o.internal[y] = inn;
      o.cumulative[y] = run;
      o.maxCap[y] = mx;
      o.customerTotal += cust;
      o.internalTotal += inn;
      o.maxTotal += mx;
    });
    return o;
  }

  function calcPrice(v, years, vol, amort) {
    v = v || {};
    var o = { base: {}, ltaBase: {}, effect: {}, piece: {}, net: {}, ltaNet: {}, revenue: {}, baseRev: {}, ltaRev: {}, effectRev: {}, amortRev: {}, amort: {} };
    AMORT_KEYS.forEach(function (k) {
      o.amort[k] = (amort && amort[k]) || {};
      o.amortRev[k] = {};
    });
    var start = n0(v.basePrice);
    var prevBase = start;
    var prevNet = 0;
    var carry = 0;
    var started = false;
    years.forEach(function (y) {
      var inn = vol.internal[y] || 0;
      if (!inn) return;
      var cutB = started ? r2(-prevBase * n0(at(v.ltaBase, y)) / 100) : 0;
      var base = started ? r2(prevBase + cutB) : r2(start);
      var piece = 0;
      AMORT_KEYS.forEach(function (k) {
        var a = o.amort[k][y];
        if (a != null) { piece += a; o.amortRev[k][y] = r2(a * inn); }
      });
      piece = r2(piece);
      var cutN = started ? r2(-prevNet * n0(at(v.ltaNet, y)) / 100) : 0;
      carry = r2(carry + cutN);
      var net = r2(base + piece + carry);
      o.base[y] = base;
      o.ltaBase[y] = cutB;
      o.effect[y] = carry;
      o.piece[y] = piece;
      o.net[y] = net;
      o.ltaNet[y] = cutN;
      o.revenue[y] = Math.round(net * inn);
      o.baseRev[y] = r2(base * inn);
      o.ltaRev[y] = r2(cutB * inn);
      o.effectRev[y] = r2(carry * inn);
      prevBase = base;
      prevNet = net;
      started = true;
    });
    return o;
  }

  function calcModel(b) {
    b = b || {};
    var prep = b.prep || {};
    var years = yearsFromPrep(prep, b.volume);
    var vol = calcVolume(b.volume, years);
    var live = years.filter(function (y) { return vol.internal[y] > 0; });
    var span = live.length ? live : years;
    var life = vol.internalTotal;
    function perUnit(total) { return life > 0 ? r2(total / life) : null; }
    function avg(map) { return wavg(span, map, vol.internal); }
    var M = { years: years, span: span, vol: vol, life: life };

    /* Manufacturing consumables */
    var consRows = ((b.cons && b.cons.rows) || []).map(function (r, i) {
      var ok = has(r.qty) || has(r.price);
      return { i: i, r: r, total: ok ? r2(n0(r.qty) * n0(r.price)) : null };
    });
    var consOk = consRows.some(function (x) { return x.total != null; });
    var consTotal = r2(consRows.reduce(function (s, x) { return s + (x.total || 0); }, 0));
    M.cons = { ok: consOk, rows: consRows, total: consTotal, card: consOk ? consTotal : null };

    /* Material */
    var matRows = ((b.material && b.material.rows) || []).map(function (r, i) {
      var c = partCost(r);
      var ok = has(r.qty) || has(r.quote);
      var buy = {};
      var inb = {};
      var gb = n0(r.giveback) / 100;
      span.forEach(function (y, k) {
        if (ok) buy[y] = r2(c.ext * Math.pow(1 - gb, k));
        var fy = at(r.yearFreight, y);
        if (has(fy)) inb[y] = r2(n0(fy));
        else if (has(r.freight) || has(r.dutyPct)) inb[y] = r2(c.freight + c.duty);
      });
      return { i: i, r: r, ok: ok, type: partType(r), cost: c, buy: buy, inb: inb };
    });
    var matOk = matRows.some(function (x) { return x.ok; });
    var eng = sumMaps(span, matRows.map(function (x) { return x.buy; }));
    var consY = {};
    if (matOk && consOk) span.forEach(function (y) { consY[y] = consTotal; });
    var purchase = sumMaps(span, [consY, eng]);
    var inbound = sumMaps(span, matRows.map(function (x) { return x.inb; }));
    var invest = INVEST_KEYS.map(function (pair) {
      var cash = 0;
      var am = 0;
      matRows.forEach(function (x) { cash += n0(x.r[pair[0] + "Cash"]); am += n0(x.r[pair[0] + "Amt"]); });
      return { key: pair[0], name: pair[1], cash: r2(cash), amort: r2(am) };
    });
    M.material = {
      ok: matOk, rows: matRows, cons: consY, eng: eng, purchase: purchase, inbound: inbound, invest: invest,
      purchased: sumMaps(span, matRows.filter(function (x) { return x.type === "Purchased"; }).map(function (x) { return x.buy; })),
      manufactured: sumMaps(span, matRows.filter(function (x) { return x.type === "Manufactured"; }).map(function (x) { return x.buy; })),
      card: matOk ? avg(purchase) : null
    };

    /* Labor_and_Onsite_Service */
    var lab = b.labor || {};
    var rate = has(lab.rate) ? n0(lab.rate) : LABOR_RATE;
    var uplift = has(lab.upliftPct) ? n0(lab.upliftPct) : 12;
    var oee = n0(lab.oee) > 0 ? n0(lab.oee) : 85;
    var effRun = {};
    var effAcc = 1;
    span.forEach(function (y) { effAcc *= 1 - n0(at(lab.eff, y)) / 100; effRun[y] = effAcc; });
    var ops = (lab.ops || []).map(function (o, i) {
      var ok = has(o.operators) && has(o.seconds);
      var m = {};
      if (ok) span.forEach(function (y) { m[y] = r2(n0(o.operators) * n0(o.seconds) * effRun[y] * rate / 3600); });
      return { i: i, o: o, ok: ok, map: m, minutes: ok ? n0(o.operators) * n0(o.seconds) / 60 : null };
    });
    var labOk = ops.some(function (x) { return x.ok; });
    var netto = sumMaps(span, ops.map(function (x) { return x.map; }));
    var bol = {};
    var out = {};
    var takt = {};
    var onsite = {};
    var shifts = n0(lab.shifts) > 0 ? n0(lab.shifts) : 2;
    span.forEach(function (y) {
      var inn = vol.internal[y] || 0;
      if (netto[y] != null) {
        bol[y] = r2(netto[y] * (1 + uplift / 100) / (oee / 100));
        if (has(at(lab.outsource, y))) out[y] = r2(n0(lab.outsource[y]));
        if (inn > 0) takt[y] = r2(450 * 60 * shifts * 240 / (inn * 1000));
      }
      if (inn > 0 && (has(at(lab.factor, y)) || has(at(lab.fte, y)))) onsite[y] = r2(n0(at(lab.factor, y)) * n0(at(lab.fte, y)) / (inn * 1000));
    });
    var assembly = sumMaps(span, [bol, out]);
    M.labor = {
      ok: labOk, ops: ops, rate: rate, uplift: uplift, oee: oee, eff: pickMap(span, lab.eff),
      netto: netto, bol: bol, out: out, total: assembly, takt: takt, onsite: onsite,
      card: labOk ? avg(assembly) : null
    };

    /* CAPEX */
    var cap = b.capex || {};
    var groups = {};
    ["reuse", "generic", "specific", "idle"].forEach(function (gid) {
      var list = ((cap.groups && cap.groups[gid]) || []).map(function (eq, i) {
        var total = equipCost(eq);
        var reuse = isReuse(gid, eq);
        var m = {};
        if (total != null && !reuse) {
          m = pickMap(years, eq.years);
          if (!Object.keys(m).length && years.length && total) m[years[0]] = total;
        }
        return { i: i, gid: gid, eq: eq, total: total, reuse: reuse, map: m };
      });
      groups[gid] = list;
    });
    function capSum(list) {
      var total = 0;
      var reuse = 0;
      list.forEach(function (x) {
        if (x.total == null) return;
        total += x.total;
        if (x.reuse) reuse += x.total;
      });
      return { list: list, total: r2(total), reuse: r2(reuse), map: sumMaps(years, list.map(function (x) { return x.map; })) };
    }
    var capG = capSum(groups.reuse.concat(groups.generic));
    var capS = capSum(groups.specific);
    var capI = capSum(groups.idle);
    var capAll = capSum(capG.list.concat(capS.list, capI.list));
    var capOk = capAll.list.some(function (x) { return x.total != null; });
    M.capex = { ok: capOk, groups: groups, generic: capG, specific: capS, idle: capI, all: capAll, total: capAll.total, card: capOk ? perUnit(capAll.total) : null };

    /* Development */
    var dev = b.dev || {};
    var devRate = has(dev.rate) ? n0(dev.rate) : DEV_RATE;
    var locs = dev.locations || [];
    var after = {};
    var roles = (dev.roles || []).map(function (role, ri) {
      var hours = {};
      locs.forEach(function (loc) {
        var src = (loc.hours && loc.hours[ri]) || {};
        years.forEach(function (y) {
          if (!has(src[y])) return;
          if (loc.name === "RD support after SOP") after[y] = r2((after[y] || 0) + n0(src[y]) * devRate);
          else hours[y] = (hours[y] || 0) + n0(src[y]);
        });
      });
      var cost = {};
      Object.keys(hours).forEach(function (y) { cost[y] = r2(hours[y] * devRate); });
      return { name: role.name, code: role.code, hours: hours, cost: cost };
    });
    var machineCost = {};
    years.forEach(function (y) {
      var h = 0;
      var hit = false;
      (dev.machines || []).forEach(function (mc) { if (has(at(mc.year, y))) { h += n0(mc.year[y]); hit = true; } });
      var extra = 0;
      [dev.matInv, dev.extTest].forEach(function (m) { if (has(at(m, y))) { extra += n0(m[y]); hit = true; } });
      if (hit) machineCost[y] = r2(h * MACHINE_RATE + extra);
    });
    var direct = (dev.direct || []).map(function (row) {
      var cost = row.calc ? machineCost : pickMap(years, row.year);
      var hours = {};
      if (!row.calc) Object.keys(cost).forEach(function (y) { hours[y] = Math.round(cost[y] / devRate); });
      return { name: row.name, calc: !!row.calc, cost: cost, hours: hours };
    });
    var devAll = roles.concat(direct);
    var devCost = sumMaps(years, devAll.map(function (x) { return x.cost; }));
    var devHours = sumMaps(years, devAll.map(function (x) { return x.hours; }));
    var devOk = Object.keys(devCost).length > 0;
    var devTotal = totalOf(devCost);
    M.dev = { ok: devOk, roles: roles, direct: direct, cost: devCost, hours: devHours, machine: machineCost, after: after, total: devTotal, card: devOk ? perUnit(devTotal) : null };

    /* Pre-Launch Costs */
    var pre = b.pre || {};
    var preOk = !!(pre.launchClass && String(pre.launchClass).trim());
    var k = has(pre.scale) ? n0(pre.scale) : 1;
    var bom = matOk ? (avg(eng) || 0) : 20;
    var scrap = (n0(pre.prePpap) * (has(pre.ppapBom) ? n0(pre.ppapBom) : 1) + n0(pre.ppap)) * bom / 10;
    var raw = [
      n0(pre.operators) * (has(pre.trainMonths) ? n0(pre.trainMonths) : 1) * 4,
      scrap,
      scrap * n0(pre.freightPct) / 100,
      n0(pre.serviceEng) * 40,
      n0(pre.rework) * 80,
      n0(pre.extTrain) * 20 + n0(pre.travel) * 15
    ];
    var months = sopMonthList(prep.sop);
    var preYears = [];
    months.forEach(function (m) { var y = Number(m.slice(0, 4)); if (preYears.indexOf(y) < 0) preYears.push(y); });
    var capShare = [0.8, 0.7, 0.7, 1, 0, 0.6];
    var monthCap = {};
    var monthPnl = {};
    var accounts = (pre.accounts || []).filter(function (a) { return !/total/i.test(a.name); }).map(function (a, i) {
      var lump = preOk ? r2((raw[i] || 0) * k) : 0;
      var cx = r2(lump * (capShare[i] || 0));
      var pl = r2(lump - cx);
      var ym = {};
      function spread(amount, from, to, sink) {
        if (!amount || !months.length) return;
        var ws = [];
        var wsum = 0;
        var j;
        for (j = from; j < to; j++) { var w = 1 + (from === 0 ? j : to - j); ws.push(w); wsum += w; }
        var acc = 0;
        for (j = from; j < to; j++) {
          var val = j === to - 1 ? r2(amount - acc) : r2(amount * ws[j - from] / wsum);
          acc = r2(acc + val);
          sink[months[j]] = r2((sink[months[j]] || 0) + val);
          var yy = Number(months[j].slice(0, 4));
          ym[yy] = r2((ym[yy] || 0) + val);
        }
      }
      spread(cx, 0, 12, monthCap);
      spread(pl, 12, months.length, monthPnl);
      return { name: a.name, lump: lump, capex: cx, pnl: pl, map: ym };
    });
    var preTotal = r2(accounts.reduce(function (s, a) { return s + a.lump; }, 0));
    M.pre = {
      ok: preOk && preTotal > 0, accounts: accounts, total: preTotal, years: preYears, months: months, monthCap: monthCap, monthPnl: monthPnl,
      capex: r2(accounts.reduce(function (s, a) { return s + a.capex; }, 0)),
      pnl: r2(accounts.reduce(function (s, a) { return s + a.pnl; }, 0)),
      map: sumMaps(preYears, accounts.map(function (a) { return a.map; })),
      card: preOk && preTotal > 0 ? perUnit(preTotal) : null
    };

    /* SCM inputs */
    var scm = (b.ship && b.ship.scm) || {};
    var outbound = pickMap(span, scm.outbound);
    var repack = pickMap(span, scm.repack);
    var warehouse = pickMap(span, scm.warehouse);
    var scmCap = SCM_CAPEX.map(function (name) { return { name: name, map: pickMap(years, scm.capex && scm.capex[name]) }; });
    var scmCapMap = sumMaps(years, scmCap.map(function (x) { return x.map; }));
    var scmCapTotal = totalOf(scmCapMap);
    var shipOk = filledMap(scm.outbound) || filledMap(scm.repack) || filledMap(scm.warehouse) || scmCapTotal > 0;

    /* Cost & Reimbursement */
    var rb = b.reimb || {};
    var rbOk = (rb.cats || []).some(function (c) { return reimbType(c.type); });
    var sources = [
      invest[0].cash + invest[0].amort,
      invest.slice(1).reduce(function (s, x) { return s + x.cash + x.amort; }, 0),
      devTotal,
      scmCapTotal,
      preTotal,
      capS.total,
      capAll.total - capS.total
    ];
    var lifePcs = life * 1000;
    var amort = {};
    var cats = CATS.map(function (name, i) {
      var c = (rb.cats || [])[i] || {};
      var type = reimbType(c.type);
      var cost = r2(sources[i]);
      var cashMap = pickMap(years, (rb.cash || [])[i]);
      var cash = type === "cash" || type === "cash and piece price" ? Math.abs(totalOf(cashMap)) : 0;
      var pieces = n0(c.pieces);
      var piece = 0;
      if ((type === "piece price increase" || type === "cash and piece price") && pieces > 0) piece = r2(Math.max(0, cost - cash) * 1000 / pieces);
      var total = r2(cash + piece * pieces / 1000);
      var am = {};
      if (piece > 0) {
        var used = 0;
        span.forEach(function (y) {
          var inn = (vol.internal[y] || 0) * 1000;
          var covered = Math.max(0, Math.min(inn, pieces - used));
          used += inn;
          am[y] = inn > 0 ? r2(piece * covered / inn) : 0;
        });
      }
      amort[AMORT_KEYS[i]] = am;
      return { name: c.name || name, type: type, raw: c.type || "", cost: cost, cash: r2(cash), cashMap: cashMap, piece: piece, pieces: pieces, notReimb: Math.max(0, lifePcs - pieces), total: total, covered: r2(total - cost) };
    });
    var rbTotal = r2(cats.reduce(function (s, c) { return s + c.total; }, 0));

    /* Volume & Price */
    var v = b.volume || {};
    var price = calcPrice(v, years, vol, amort);
    var priceOk = n0(v.basePrice) > 0;
    M.price = price;
    M.price.ok = priceOk;
    M.price.card = priceOk ? (avg(price.net) != null ? avg(price.net) : r2(n0(v.basePrice))) : null;

    var vaveUnit = {};
    var vaveYear = {};
    var vaveCarry = {};
    var vaveRun = 0;
    span.forEach(function (y) {
      var inn = vol.internal[y] || 0;
      if (has(at(rb.vave, y))) {
        vaveUnit[y] = n0(rb.vave[y]) / 100 * (price.net[y] || 0);
        vaveYear[y] = r2(vaveUnit[y] * inn);
      }
      vaveRun += vaveUnit[y] || 0;
      if (vaveRun) vaveCarry[y] = r2(vaveRun * inn);
    });
    var qsCust = pickMap(years, rb.qsCust);
    var qsSup = pickMap(years, rb.qsSup);
    M.reimb = {
      ok: rbOk, cats: cats, total: rbTotal, cost: r2(cats.reduce(function (s, c) { return s + c.cost; }, 0)),
      qsCust: qsCust, qsSup: qsSup, vave: pickMap(years, rb.vave), vaveYear: vaveYear, vaveCarry: vaveCarry,
      summary: sumMaps(years, [qsCust, qsSup, vaveCarry]),
      card: rbOk ? perUnit(rbTotal) : null
    };
    M.price.tto = sumMaps(years, [price.revenue].concat(cats.slice(0, 6).map(function (c) { return c.cashMap; })));

    /* SCM */
    var outYear = sumMaps(span, [outbound, repack, warehouse]);
    var rack = amort.racks;
    var markup = n0(scm.markup) / 100;
    var qaf = {};
    span.forEach(function (y) {
      if (outYear[y] == null && rack[y] == null) return;
      qaf[y] = r2((outYear[y] || 0) * (1 + markup) + (rack[y] || 0));
    });
    var freight = sumMaps(span, [inbound, outYear]);
    M.ship = {
      ok: shipOk, inbound: inbound, outYear: outYear, outbound: outbound, repack: repack, warehouse: warehouse, rack: rack, qaf: qaf,
      capex: scmCap, capexMap: scmCapMap, capexTotal: scmCapTotal, freight: freight,
      card: shipOk ? avg(freight) : null
    };
    M.avg = avg;
    M.totalOf = totalOf;
    return M;
  }

  function lifeOf(vol) {
    var years = (vol && vol.years) || [];
    return calcVolume(vol, years).internalTotal || 100;
  }
  function spreadMap(amount, years, count) {
    var n = Math.min(count || 3, years.length);
    var o = {};
    if (!n || !(amount > 0)) return o;
    var wsum = n * (n + 1) / 2;
    var acc = 0;
    for (var i = 0; i < n; i++) {
      var v = i === n - 1 ? r2(amount - acc) : r2(amount * (n - i) / wsum);
      acc = r2(acc + v);
      o[years[i]] = quoteNum(v);
    }
    return o;
  }
  function scaleMap(map, f) {
    var o = {};
    Object.keys(map || {}).forEach(function (y) { if (has(map[y])) o[y] = quoteNum(n0(map[y]) * f); });
    return o;
  }
  function target(f, fallback) {
    var n = parseFloat(f && f.sampleTotal);
    return n > 0 ? n : fallback;
  }

  function fillCons(cons) {
    if (!cons || !cons.rows) return;
    if (cons.rows.length === 1 && has(cons.sampleTotal)) {
      var r = cons.rows[0];
      r.price = quoteNum(n0(cons.sampleTotal) / n0(r.qty));
      r.lineTotal = quoteNum(n0(r.qty) * n0(r.price));
    }
  }
  function fillMaterial(mat, life, inboundHint) {
    if (!mat || !has(mat.sampleTotal) || !mat.rows.length) return;
    var parts = mat.rows;
    var ext = parts.reduce(function (s, r) { return s + n0(r.qty) * n0(r.quote); }, 0) || 1;
    parts.forEach(function (r, i) {
      r.type = i === 0 && parts.length > 1 ? "Manufactured" : "Purchased";
      r.year = {};
      r.yearCash = {};
      r.yearAmort = {};
      r.yearFreight = {};
      r.giveback = r.giveback && n0(r.giveback) ? r.giveback : (i % 2 ? "1.0" : "1.5");
      if (!has(r.should)) r.should = r.quote;
      if (!has(r.freight)) r.freight = quoteNum((inboundHint || ext * 0.035) * (n0(r.qty) * n0(r.quote)) / ext);
      if (!has(r.dutyPct)) r.dutyPct = "0";
      var share = (n0(r.qty) * n0(r.quote)) / ext;
      var tool = life * 0.42 * share;
      r.toolCash = quoteNum(tool * 0.4);
      r.toolType = "piece price increase";
      r.toolAmt = quoteNum(tool * 0.6);
      [["gage", 0.06], ["pack", 0.03], ["test", 0.03], ["other", 0.01]].forEach(function (pair, j) {
        var amt = life * pair[1] * share;
        r[pair[0] + "Cash"] = quoteNum(j % 2 ? amt : amt * 0.5);
        r[pair[0] + "Type"] = j % 2 ? "cash" : "piece price increase";
        r[pair[0] + "Amt"] = j % 2 ? "0" : quoteNum(amt * 0.5);
      });
    });
  }
  function fillLabor(labor, years) {
    if (!labor || !has(labor.sampleTotal) || !years.length) return;
    var total = target(labor, 6);
    var secs = 0;
    (labor.ops || []).forEach(function (o) { o.year = {}; secs += n0(o.operators) * n0(o.seconds); });
    if (!secs) return;
    if (!has(labor.oee)) labor.oee = "85";
    if (!has(labor.shifts)) labor.shifts = "2";
    labor.upliftPct = total >= 12 ? "15" : (total < 8 ? "10" : "12");
    var out0 = Math.max(0.3, total * 0.08);
    var netto0 = (total - out0) * n0(labor.oee) / 100 / (1 + n0(labor.upliftPct) / 100);
    if (netto0 * 3600 / secs > 240) {
      var f = netto0 * 3600 / secs / 200;
      labor.ops.forEach(function (o) { o.seconds = String(Math.round(n0(o.seconds) * f)); });
      secs = labor.ops.reduce(function (s, o) { return s + n0(o.operators) * n0(o.seconds); }, 0);
    }
    labor.rate = quoteNum(netto0 * 3600 / secs);
    labor.eff = {};
    years.forEach(function (y, i) { if (i > 0 && i < 4) labor.eff[y] = "1"; });
    labor.outsource = declineMap(years, out0, 0.98);
    labor.onsiteRo = {};
  }
  function fillCapex(capex, years, life) {
    if (!capex || !has(capex.sampleTotal) || !years.length) return;
    var list = [];
    ["reuse", "generic", "specific", "idle"].forEach(function (gid) {
      (capex.groups[gid] || []).forEach(function (eq) { list.push({ gid: gid, eq: eq }); });
    });
    if (!list.length) return;
    var want = target(capex, 3) * life;
    var weights = list.map(function (x) { return x.gid === "reuse" ? 1 : (x.gid === "specific" ? 3 : 1.5); });
    var wsum = weights.reduce(function (s, w) { return s + w; }, 0);
    list.forEach(function (x, i) {
      var eq = x.eq;
      var q = n0(eq.qty) || 1;
      eq.qty = String(q);
      eq.piece = quoteNum(want * weights[i] / wsum / q);
      var total = equipCost(eq);
      eq.totalRo = quoteNum(total);
      var reuse = x.gid === "reuse";
      eq.reuse = reuse ? "yes" : "no";
      eq.years = reuse ? {} : spreadMap(total, years, 3);
    });
  }
  var ROLE_HOUR0 = [72, 110, 36, 54, 32, 22, 28, 24, 18, 30, 14];
  var DIRECT_COST0 = [12, 4.8, 3, 1.8, 2.4, 0, 1.5, 1.2, 2.6, 1.8, 0.9];
  function fillDev(dev, years, life) {
    if (!dev || !has(dev.sampleTotal) || !years.length) return;
    var want = target(dev, 4) * life;
    var first = dev.locations[0];
    var after = dev.locations[dev.locations.length - 1];
    dev.locations.forEach(function (l) { l.hours = {}; });
    var roleShare = want * 0.7;
    var hw = ROLE_HOUR0.reduce(function (s, h) { return s + h; }, 0);
    var span = years.slice(0, 3);
    var sw = span.reduce(function (s, y, i) { return s + Math.pow(0.6, i); }, 0);
    dev.rate = String(DEV_RATE);
    ROLE_HOUR0.forEach(function (h, ri) {
      var m = {};
      span.forEach(function (y, i) {
        var hrs = Math.round(roleShare * h / hw * Math.pow(0.6, i) / sw / DEV_RATE);
        if (hrs > 0) m[y] = String(hrs);
      });
      first.hours[ri] = m;
    });
    after.hours[3] = {};
    years.slice(1, 3).forEach(function (y) { after.hours[3][y] = String(Math.max(8, Math.round(want * 0.02 / DEV_RATE))); });
    var dw = DIRECT_COST0.reduce(function (s, d) { return s + d; }, 0);
    dev.direct.forEach(function (row, i) {
      row.year = row.calc ? {} : spreadMap(want * 0.26 * DIRECT_COST0[i] / dw, years, 2);
    });
    dev.machines.forEach(function (mc) { mc.year = {}; });
    var test = want * 0.04;
    dev.machines[0].year[years[0]] = String(Math.max(4, Math.round(test * 0.6 / MACHINE_RATE)));
    dev.machines[10].year[years[0]] = String(Math.max(2, Math.round(test * 0.2 / MACHINE_RATE)));
    dev.matInv = {};
    dev.extTest = {};
    dev.matInv[years[0]] = quoteNum(test * 0.1);
    dev.extTest[years[0]] = quoteNum(test * 0.1);
  }
  function fillShip(ship, years, life) {
    var lines = ship.lines || [];
    function lineVal(name) {
      var hit = lines.filter(function (l) { return l.name === name; })[0];
      return hit && has(hit.value) ? n0(hit.value) : null;
    }
    var scm = { outbound: {}, repack: {}, warehouse: {}, markup: "0", capex: {} };
    SCM_CAPEX.forEach(function (n) { scm.capex[n] = {}; });
    if (has(ship.sampleTotal) && years.length) {
      var out0 = lineVal("出项运费") || 1.5;
      var pack0 = lineVal("包装");
      var rack0 = lineVal("料架") || 0.2;
      scm.outbound = declineMap(years, out0, 0.99);
      scm.repack = declineMap(years, pack0 == null ? out0 * 0.15 : pack0 * 0.7, 0.99);
      scm.warehouse = declineMap(years, pack0 == null ? out0 * 0.08 : pack0 * 0.3, 0.99);
      var capTotal = life * Math.max(0.12, rack0 * 0.6);
      scm.capex["Outbound Racks"] = spreadMap(capTotal * 0.5, years, 2);
      scm.capex["In-House Racks"] = spreadMap(capTotal * 0.25, years, 2);
      scm.capex["DOLLY"] = spreadMap(capTotal * 0.12, years, 1);
      scm.capex["EPPs"] = spreadMap(capTotal * 0.08, years, 2);
      scm.capex["EPP mold"] = spreadMap(capTotal * 0.05, years, 1);
    }
    ship.scm = scm;
    delete ship.lines;
  }
  function fillPre(spec, life) {
    var pre = spec.pre;
    if (!pre || !has(pre.sampleTotal) || !pre.launchClass) return;
    pre.scale = "1";
    var base = calcModel(spec).pre.total;
    if (base > 0) pre.scale = String(Math.round(target(pre, 1) * life / base * 1000) / 1000);
  }
  function fillReimb(spec, years, life) {
    var rb = spec.reimb;
    if (!rb || !has(rb.sampleTotal) || !years.length) return;
    var want = target(rb, 0.6) * life;
    rb.cash = CATS.map(function () { return {}; });
    rb.cats.forEach(function (c) { c.type = "not reimbursed"; c.pieces = String(life * 1000); });
    var m = calcModel(spec).reimb.cats;
    var left = want;
    [0, 3, 1, 4, 2, 5, 6].forEach(function (i) {
      var cost = m[i].cost;
      if (!(cost > 0) || left < want * 0.05) return;
      var c = rb.cats[i];
      var take = Math.min(cost, left);
      left -= take;
      if (take >= cost * 0.95 && i === 0) {
        c.type = "cash and piece price";
        rb.cash[i] = spreadMap(cost * 0.3, years, 2);
      } else if (take >= cost * 0.95 && (i === 3 || i === 1)) {
        c.type = "piece price increase";
      } else {
        c.type = "cash";
        rb.cash[i] = spreadMap(take, years, 2);
      }
    });
    rb.qsCust = {};
    rb.qsSup = {};
    rb.qsCust[years[0]] = quoteNum(-life * 0.2);
    rb.qsSup[years[0]] = quoteNum(life * 0.15);
    rb.vave = {};
    years.slice(1, 4).forEach(function (y) { rb.vave[y] = "0.5"; });
  }
  function applyResultSamples(spec) {
    if (!spec) return;
    var years = yearsFromPrep(spec.prep, spec.volume);
    var life = lifeOf(spec.volume);
    var vol = calcVolume(spec.volume, years);
    var live = years.filter(function (y) { return vol.internal[y] > 0; });
    var span = live.length ? live : years;
    var inLine = ((spec.ship && spec.ship.lines) || []).filter(function (l) { return l.name === "进项运费"; })[0];
    fillCons(spec.cons);
    fillMaterial(spec.material, life, inLine && has(inLine.value) ? n0(inLine.value) : 0);
    fillLabor(spec.labor, span);
    fillCapex(spec.capex, years, life);
    fillDev(spec.dev, years, life);
    if (spec.ship) fillShip(spec.ship, span, life);
    fillPre(spec, life);
    fillReimb(spec, span, life);
  }
  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }
  function forms(spec) {
    spec = copyOf(spec);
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
        { id: "v3", label: "V3", latest: true, hasProfit: true, metrics: { vol: 676, price: 96.0, cm: 22.8, ebit: 10.5, npv: 1690, pb: 2.1, bep: 58, irr: 29.5 }, profit: fawProfitV3 },
        { id: "v2", label: "V2", latest: false, hasProfit: true, metrics: { vol: 676, price: 94.5, cm: 20.3, ebit: 8.3, npv: 1389, pb: 2.6, bep: 67, irr: 24.1 }, profit: fawProfit },
        { id: "v1", label: "V1", latest: false, hasProfit: true, metrics: { vol: 676, price: 98.0, cm: 18.4, ebit: 6.1, npv: 980, pb: 3.4, bep: 74, irr: 18.2 }, profit: fawProfitV1 }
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
        { id: "v2", label: "V2", latest: true, hasProfit: true, metrics: { vol: 440, price: 128, cm: 22.1, ebit: 11.4, npv: 860, pb: 2.2, bep: 58, irr: 27 }, profit: bhmcProfit },
        { id: "v1", label: "V1", latest: false, hasProfit: true, metrics: { vol: 440, price: 132, cm: 19.0, ebit: 8.8, npv: 640, pb: 2.9, bep: 63, irr: 21 }, profit: bhmcProfitV1 }
      ],
      forms: forms({
        prep: prepDone({
          customerName: "Beijing Hyundai", irs: "BHMC-RMQ-0835", vehicle: "智能尾门撑杆", modelYear: "2027",
          roof: "Tailgate", life: "8 years", plant: "Cangzhou", sop: "01/06/2027", eop: "30/06/2034",
          cplant1: "Cangzhou"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "lixue", rd: "chenchen", ame: "machao", ops: "wanglei" }),
        volume: bhmcVol, pm1: flags(true), pm2: pm2(true),
        material: doneMaterial("61.00", { pn: "P-2001", desc: "撑杆本体", qty: "2", quote: "31.00", toolCash: "30" }, "Machined Parts, Fasteners, Springs, Gassprings"),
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
    },
    /* Extra light demo projects for customer concentration & stage/risk charts */
    {
      id: "byd-seal", code: "BYD-RMQ-0951", short: "比亚迪海豹", name: "比亚迪 · 海豹全景天幕", due: "2026-12-09", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "BYD", irs: "BYD-RMQ-0951", vehicle: "海豹全景天幕", modelYear: "2028",
          roof: "Panorama", plant: "Shenzhen", sop: "01/06/2028", eop: "31/05/2034", life: "6 years",
          kickoff: "20/11/2026", quoteDue: "09/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "xiaoli" }),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "geely-e5", code: "GEELY-RMQ-0952", short: "吉利银河E5", name: "吉利 · 银河E5遮阳帘", due: "2027-01-18", currentStage: 0,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Geely", irs: "GEELY-RMQ-0952", vehicle: "银河E5遮阳帘", modelYear: "2028",
          roof: "Rollo", plant: "Ningbo", sop: "01/08/2028", eop: "31/07/2034", life: "6 years",
          kickoff: "22/12/2026", quoteDue: "18/01/2027"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli" }),
        volume: volumeBag([2028, 2029], {}),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "faw-id6", code: "FAW-RMQ-0953", short: "一汽ID.6", name: "一汽-大众 · ID.6天窗框架", due: "2026-12-10", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "FAW-Volkswagen", irs: "FAW-RMQ-0953", vehicle: "ID.6天窗框架", modelYear: "2027",
          roof: "Frame", plant: "Foshan", sop: "01/10/2027", eop: "30/09/2034", life: "7 years",
          kickoff: "18/11/2026", quoteDue: "10/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "wangmin", rd: "", ame: "", ops: "wanglei" }),
        volume: volumeBag([2027, 2028, 2029], { customer: [40, 68] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "byd-song", code: "BYD-RMQ-0954", short: "比亚迪宋L", name: "比亚迪 · 宋L天窗导轨", due: "2027-01-22", currentStage: 1,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "BYD", irs: "BYD-RMQ-0954", vehicle: "宋L天窗导轨", modelYear: "2028",
          roof: "Rail", plant: "Hefei", sop: "01/09/2028", eop: "31/08/2034", life: "6 years",
          kickoff: "26/12/2026", quoteDue: "22/01/2027"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "lixue", rd: "", ame: "", ops: "zhaoqian" }),
        volume: volumeBag([2028, 2029], { customer: [55, 80] }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "bmw-ix3", code: "BMW-RMQ-0955", short: "宝马iX3", name: "宝马 · iX3全景天窗", due: "2026-12-01", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "BMW", irs: "BMW-RMQ-0955", vehicle: "iX3全景天窗", modelYear: "2027",
          roof: "Panorama", plant: "Shenyang", sop: "01/07/2027", eop: "30/06/2034", life: "7 years",
          kickoff: "05/11/2026", quoteDue: "01/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [32, 52, 48], basePrice: "156.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "chery-t9", code: "CHERY-RMQ-0956", short: "奇瑞风云T9", name: "奇瑞 · 风云T9天幕骨架", due: "2026-12-28", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Chery", irs: "CHERY-RMQ-0956", vehicle: "风云T9天幕骨架", modelYear: "2028",
          roof: "Frame", plant: "Wuhu", sop: "01/03/2028", eop: "28/02/2034", life: "6 years",
          kickoff: "01/12/2026", quoteDue: "28/12/2026"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "chenchen", ame: "", ops: "zhaoqian" }),
        volume: volumeDone([2028, 2029, 2030], { customer: [45, 72, 66], basePrice: "92.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "geely-l7", code: "GEELY-RMQ-0957", short: "吉利银河L7", name: "吉利 · 银河L7尾门撑杆", due: "2027-01-12", currentStage: 2,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "Geely", irs: "GEELY-RMQ-0957", vehicle: "银河L7尾门撑杆", modelYear: "2028",
          roof: "Tailgate", plant: "Ningbo", sop: "01/05/2028", eop: "30/04/2034", life: "6 years",
          kickoff: "10/12/2026", quoteDue: "12/01/2027"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "", ops: "wanglei" }),
        volume: volumeDone([2028, 2029, 2030], { customer: [30, 54, 50], basePrice: "108.00" }),
        pm1: flags(false)
      }, emptyMods))
    },
    {
      id: "byd-han", code: "BYD-RMQ-0958", short: "比亚迪汉EV", name: "比亚迪 · 汉EV全景天窗", due: "2026-12-08", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "BYD", irs: "BYD-RMQ-0958", vehicle: "汉EV全景天窗", modelYear: "2027",
          roof: "Panorama", plant: "Shenzhen", sop: "01/09/2027", eop: "31/08/2033", life: "6 years",
          kickoff: "12/11/2026", quoteDue: "08/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenchen", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [42, 70, 62], basePrice: "132.00" }),
        pm1: { info: true, volc: true, voli: true, price: false, draw: false }
      }, emptyMods))
    },
    {
      id: "faw-mag", code: "FAW-RMQ-0959", short: "一汽迈腾", name: "一汽-大众 · 迈腾天窗总成", due: "2026-12-25", currentStage: 3,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({
        prep: prepDone({
          customerName: "FAW-Volkswagen", irs: "FAW-RMQ-0959", vehicle: "迈腾天窗总成", modelYear: "2027",
          roof: "Panorama", plant: "Changchun", sop: "01/11/2027", eop: "31/10/2034", life: "7 years",
          kickoff: "25/11/2026", quoteDue: "25/12/2026"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [36, 58, 52], basePrice: "145.00" }),
        pm1: { info: true, volc: true, voli: false, price: true, draw: false }
      }, emptyMods))
    },
    {
      id: "benz-glc", code: "BB-RMQ-0960", short: "奔驰GLC", name: "北京奔驰 · GLC遮阳帘总成", due: "2026-12-02", currentStage: 4,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Beijing Benz", irs: "BB-RMQ-0960", vehicle: "GLC遮阳帘总成", modelYear: "2027",
          roof: "Rollo", plant: "Yizhuang", sop: "01/08/2027", eop: "31/07/2034", life: "7 years",
          kickoff: "04/11/2026", quoteDue: "02/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [28, 46, 44], basePrice: "118.00" }),
        pm1: flags(true),
        material: doneMaterial("31.40", { pn: "P-9601", desc: "遮阳帘布料", qty: "1", quote: "31.40", pack: "箱", toolCash: "8", toolType: "件价", toolAmt: "0.14" }, "Textiles"),
        labor: doneLabor("8.20"),
        capex: doneCapex("3.10"),
        ship: shipBag("2.90", shipLines("0.85", "1.55", "0.30", "0.20"))
      }))
    },
    {
      id: "nio-et5", code: "NIO-RMQ-0961", short: "蔚来ET5T", name: "蔚来 · ET5T全景天幕", due: "2026-12-20", currentStage: 4,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "NIO", irs: "NIO-RMQ-0961", vehicle: "ET5T全景天幕", modelYear: "2027",
          roof: "Panorama", plant: "Hefei", sop: "01/10/2027", eop: "30/09/2033", life: "6 years",
          kickoff: "18/11/2026", quoteDue: "20/12/2026"
        }),
        assign: crew({ sales: "lilei", pm: "xiaoli", buy: "wangmin", rd: "chenchen", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [24, 42, 38], basePrice: "148.00" }),
        pm1: flags(true),
        material: doneMaterial("46.50", { pn: "P-9611", desc: "天幕玻璃", qty: "1", quote: "46.50", pack: "箱", toolCash: "10", toolType: "件价", toolAmt: "0.18" }, "Glass"),
        labor: doneLabor("9.80"),
        capex: doneCapex("3.40"),
        ship: shipBag("3.50", shipLines("1.00", "1.80", "0.40", "0.30"))
      }))
    },
    {
      id: "geely-m9", code: "GEELY-RMQ-0962", short: "吉利星越L", name: "吉利 · 星越L天窗导轨", due: "2026-12-07", currentStage: 5,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "Geely", irs: "GEELY-RMQ-0962", vehicle: "星越L天窗导轨", modelYear: "2027",
          roof: "Rail", plant: "Ningbo", sop: "01/06/2027", eop: "31/05/2033", life: "6 years",
          kickoff: "10/11/2026", quoteDue: "07/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenchen" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [36, 60, 54], basePrice: "72.00" }),
        pm1: flags(true),
        pm2: { material: true, labor: true, capex: true, dev: true, reimb: true, pre: false, cons: true, ship: false },
        material: doneMaterial("22.40", { pn: "P-9621", desc: "铝导轨", qty: "2", quote: "11.20", pack: "箱", toolCash: "6", toolType: "件价", toolAmt: "0.08" }, "Guides / Aluminium Extrusions"),
        labor: doneLabor("6.90"),
        capex: doneCapex("2.40"),
        dev: doneDev("2.10"),
        reimb: reimbBag("0.35", true, { years: [2027, 2028, 2029], pieces: "135000" }),
        pre: preBag("0.55", true),
        cons: doneCons("0.10")
      }))
    },
    {
      id: "bmw-x5", code: "BMW-RMQ-0963", short: "宝马X5", name: "宝马 · X5全景天窗框架", due: "2026-12-11", currentStage: 5,
      versions: [{ id: "v1", label: "V1", latest: true, hasProfit: false }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "BMW", irs: "BMW-RMQ-0963", vehicle: "X5全景天窗框架", modelYear: "2027",
          roof: "Frame", plant: "Shenyang", sop: "01/07/2027", eop: "30/06/2034", life: "7 years",
          kickoff: "14/11/2026", quoteDue: "11/12/2026"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin", rd: "chenxiao" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [22, 38, 36], basePrice: "162.00" }),
        pm1: flags(true),
        pm2: { material: true, labor: true, capex: false, dev: true, reimb: true, pre: true, cons: true, ship: false },
        material: doneMaterial("58.00", { pn: "P-9631", desc: "压铸框架", qty: "1", quote: "58.00", pack: "箱", toolCash: "15", toolType: "件价", toolAmt: "0.24" }, "Metal Formed Parts"),
        labor: doneLabor("13.20"),
        dev: doneDev("3.40"),
        reimb: reimbBag("0.70", true, { years: [2027, 2028, 2029], pieces: "92000" }),
        pre: preBag("1.02", true),
        cons: doneCons("0.16")
      }))
    },
    {
      id: "byd-yuan", code: "BYD-RMQ-0964", short: "比亚迪元UP", name: "比亚迪 · 元UP天窗总成", due: "2026-11-29", currentStage: 6,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 190, price: 112, cm: 19.2, ebit: 8.8, npv: 245, pb: 3.1, bep: 71, irr: 16.4 },
        profit: profit("19.2", "8.8", "245", "16.4", "3.1", "71", false, [
          { y: 2027, vol: 50, price: 112, std: 86, mat: 48, labor: 11, vari: 7.5, cm: 35.5, cmPct: 19.2, da: 3.8, oh: 4.6, war: 1.8, ebit: 8.8, ebitPct: 10.6, profitK: 440 },
          { y: 2028, vol: 75, price: 109, std: 86.5, mat: 48.3, labor: 11.1, vari: 7.5, cm: 32.1, cmPct: 18.0, da: 3.8, oh: 4.6, war: 1.8, ebit: 6.9, ebitPct: 8.5, profitK: 518 },
          { y: 2029, vol: 65, price: 107, std: 87, mat: 48.6, labor: 11.2, vari: 7.5, cm: 29.7, cmPct: 17.1, da: 3.8, oh: 4.6, war: 1.8, ebit: 5.5, ebitPct: 7.0, profitK: 358 }
        ], [
          { name: "净报价", v: 112, kind: "up" },
          { name: "材料", v: -48, kind: "drop" },
          { name: "直接人工", v: -11, kind: "drop" },
          { name: "其他变动", v: -7.5, kind: "drop" },
          { name: "边际贡献", v: 35.5, kind: "cm" },
          { name: "折旧摊销", v: -3.8, kind: "drop" },
          { name: "间接费用", v: -4.6, kind: "drop" },
          { name: "质保等", v: -1.8, kind: "drop" },
          { name: "EBIT", v: 8.8, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "BYD", irs: "BYD-RMQ-0964", vehicle: "元UP天窗总成", modelYear: "2027",
          roof: "Panorama", plant: "Shenzhen", sop: "01/05/2027", eop: "30/04/2033", life: "6 years",
          kickoff: "02/11/2026", quoteDue: "29/11/2026"
        }),
        assign: crew({ sales: "lilei", pm: "zhulin", buy: "wangmin", rd: "chenxiao", ame: "machao", ops: "zhaoqian" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [50, 75, 65], basePrice: "112.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("48.00", { pn: "P-9641", desc: "天窗总成", qty: "1", quote: "48.00", pack: "箱", toolCash: "12", toolType: "件价", toolAmt: "0.20" }, "Glass"),
        labor: doneLabor("11.00"),
        capex: doneCapex("3.20"),
        dev: doneDev("2.80"),
        reimb: reimbBag("0.60", true, { years: [2027, 2028, 2029], pieces: "180000" }),
        pre: preBag("0.88", true),
        cons: doneCons("0.14"),
        ship: shipBag("3.40", shipLines("1.00", "1.80", "0.35", "0.25"))
      }))
    },
    {
      id: "faw-tay", code: "FAW-RMQ-0965", short: "一汽探岳L", name: "一汽-大众 · 探岳L全景天窗", due: "2026-12-18", currentStage: 6,
      versions: [{
        id: "v1", label: "V1", latest: true, hasProfit: true,
        metrics: { vol: 175, price: 138, cm: 22.8, ebit: 11.8, npv: 365, pb: 2.6, bep: 62, irr: 20.1 },
        profit: profit("22.8", "11.8", "365", "20.1", "2.6", "62", false, [
          { y: 2027, vol: 45, price: 138, std: 98, mat: 55, labor: 13, vari: 8.2, cm: 46.8, cmPct: 22.8, da: 4.2, oh: 5.2, war: 2.0, ebit: 11.8, ebitPct: 12.6, profitK: 531 },
          { y: 2028, vol: 70, price: 135, std: 98.5, mat: 55.3, labor: 13.1, vari: 8.2, cm: 43.4, cmPct: 21.6, da: 4.2, oh: 5.2, war: 2.0, ebit: 10.1, ebitPct: 10.9, profitK: 707 },
          { y: 2029, vol: 60, price: 132, std: 99, mat: 55.6, labor: 13.2, vari: 8.2, cm: 40.0, cmPct: 20.4, da: 4.2, oh: 5.2, war: 2.0, ebit: 8.4, ebitPct: 9.2, profitK: 504 }
        ], [
          { name: "净报价", v: 138, kind: "up" },
          { name: "材料", v: -55, kind: "drop" },
          { name: "直接人工", v: -13, kind: "drop" },
          { name: "其他变动", v: -8.2, kind: "drop" },
          { name: "边际贡献", v: 46.8, kind: "cm" },
          { name: "折旧摊销", v: -4.2, kind: "drop" },
          { name: "间接费用", v: -5.2, kind: "drop" },
          { name: "质保等", v: -2.0, kind: "drop" },
          { name: "EBIT", v: 11.8, kind: "ebit" }
        ])
      }],
      forms: forms(Object.assign({}, emptyMods, {
        prep: prepDone({
          customerName: "FAW-Volkswagen", irs: "FAW-RMQ-0965", vehicle: "探岳L全景天窗", modelYear: "2027",
          roof: "Panorama", plant: "Changchun", sop: "01/08/2027", eop: "31/07/2034", life: "7 years",
          kickoff: "20/11/2026", quoteDue: "18/12/2026"
        }),
        assign: crew({ sales: "zhangmin", pm: "zhulin", buy: "lixue", rd: "chenxiao", ame: "machao", ops: "wanglei" }),
        volume: volumeDone([2027, 2028, 2029], { customer: [45, 70, 60], basePrice: "138.00" }),
        pm1: flags(true),
        pm2: pm2(true),
        material: doneMaterial("55.00", { pn: "P-9651", desc: "天窗总成", qty: "1", quote: "55.00", pack: "箱", toolCash: "14", toolType: "件价", toolAmt: "0.22" }, "Glass"),
        labor: doneLabor("13.00"),
        capex: doneCapex("3.60"),
        dev: doneDev("3.20"),
        reimb: reimbBag("0.68", true, { years: [2027, 2028, 2029], pieces: "165000" }),
        pre: preBag("0.98", true),
        cons: doneCons("0.15"),
        ship: shipBag("3.90", shipLines("1.15", "2.05", "0.40", "0.30"))
      }))
    }
  ];

  function calibratePrice(b, want) {
    var v = b.volume;
    for (var i = 0; i < 6; i++) {
      var got = calcModel(b).price.card;
      if (got == null || Math.abs(got - want) < 0.005) break;
      v.basePrice = quoteNum(n0(v.basePrice) + (want - got));
    }
    var got2 = calcModel(b).price.card;
    if (got2 != null && Math.abs(got2 - want) >= 0.005) {
      var base = n0(v.basePrice);
      for (var d = -5; d <= 5; d++) {
        v.basePrice = quoteNum(base + d / 100);
        if (Math.abs(calcModel(b).price.card - want) < 0.005) break;
      }
    }
  }
  function bump(v, f) { return quoteNum(n0(v) * f); }
  function olderVersion(src, f) {
    var b = copyOf(src);
    var rows = b.material.rows;
    if (rows[0]) { rows[0].quote = bump(rows[0].quote, 1 + (f - 1) * 1.6); rows[0].freight = bump(rows[0].freight, f); }
    if (rows[1]) rows[1].giveback = "0.5";
    var ops = b.labor.ops;
    if (ops[0]) ops[0].seconds = String(Math.round(n0(ops[0].seconds) * (1 + (f - 1) * 1.5)));
    b.labor.outsource = scaleMap(b.labor.outsource, f);
    b.ship.scm.outbound = scaleMap(b.ship.scm.outbound, f);
    b.ship.scm.capex["Outbound Racks"] = scaleMap(b.ship.scm.capex["Outbound Racks"], f);
    var eq = (b.capex.groups.specific[0]) || b.capex.groups.generic[0];
    if (eq) { eq.piece = bump(eq.piece, 1 + (f - 1) * 1.5); eq.years = scaleMap(eq.years, 1 + (f - 1) * 1.5); }
    var loc = b.dev.locations[0];
    [0, 1, 3].forEach(function (ri) {
      var m = loc.hours[ri] || {};
      Object.keys(m).forEach(function (y) { m[y] = String(Math.round(n0(m[y]) * (1 + (f - 1) * 2))); });
    });
    b.dev.direct[0].year = scaleMap(b.dev.direct[0].year, f);
    b.pre.operators = String(Math.round(n0(b.pre.operators) * (1 + (f - 1) * 3)));
    b.pre.prePpap = String(Math.round(n0(b.pre.prePpap) * (1 + (f - 1) * 3)));
    if (b.cons.rows[0]) b.cons.rows[0].price = bump(b.cons.rows[0].price, 1 + (f - 1) * 2);
    b.reimb.qsCust = scaleMap(b.reimb.qsCust, f);
    b.reimb.cash = b.reimb.cash.map(function (m) { return scaleMap(m, f); });
    if (rows[0]) rows[0].toolAmt = bump(rows[0].toolAmt, 1 + (f - 1) * 2);
    return b;
  }
  var OLDER = { faw: { v2: 1.06, v1: 1.14 }, bhmc: { v1: 1.08 } };
  projects.forEach(function (p) {
    p.verForms = {};
    (p.versions || []).forEach(function (v) {
      var f = OLDER[p.id] && OLDER[p.id][v.id];
      var b = f ? olderVersion(p.forms, f) : p.forms;
      if (f) p.verForms[v.id] = b;
      if (v.metrics && v.metrics.price != null && has(b.volume.basePrice)) calibratePrice(b, v.metrics.price);
    });
  });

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
      { id: "profit", name: "盈利分析", short: "盈利分析" },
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
    calcModel: calcModel,
    calcVolume: calcVolume,
    calcPrice: calcPrice,
    partCost: partCost,
    reimbTypes: REIMB_TYPES,
    weightClasses: WEIGHT_CLASSES,
    devDirect: DEV_DIRECT,
    devMachines: DEV_MACHINES,
    projects: projects
  };
})(typeof window !== "undefined" ? window : globalThis);
