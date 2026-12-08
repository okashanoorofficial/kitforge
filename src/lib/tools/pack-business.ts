import { genTool, num, sel, textTool, tool, txt } from "./helpers";
import type { Tool } from "./types";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const businessTools: Tool[] = [
  textTool("profit-margin", "Profit Margin Calculator", "business", {
    tagline: "Margin, markup and profit from cost and price.",
    summary: "Calculate gross profit, margin and markup from a cost and a selling price.",
    keywords: ["profit margin", "markup", "gross profit"],
    worksWith: ["none"],
    options: [num("cost", "Cost", 40), num("price", "Selling price", 100)],
    run: (_, o) => {
      const cost = Number(o.cost), price = Number(o.price);
      const profit = price - cost;
      return `Profit        ${money(profit)}\nMargin        ${price ? ((profit / price) * 100).toFixed(2) : "—"}%\nMarkup        ${cost ? ((profit / cost) * 100).toFixed(2) : "—"}%\nCost          ${money(cost)}\nPrice         ${money(price)}`;
    },
  }),

  textTool("markup-calculator", "Markup Calculator", "business", {
    tagline: "Selling price from cost and markup.",
    summary: "Work out a selling price from cost and desired markup, and see the resulting margin.",
    keywords: ["markup calculator", "selling price"],
    worksWith: ["none"],
    options: [num("cost", "Cost", 40), num("markup", "Markup %", 150)],
    run: (_, o) => {
      const cost = Number(o.cost);
      const price = cost * (1 + Number(o.markup) / 100);
      const profit = price - cost;
      return `Selling price  ${money(price)}\nProfit         ${money(profit)}\nMargin         ${price ? ((profit / price) * 100).toFixed(2) : "—"}%`;
    },
  }),

  textTool("break-even", "Break-even Calculator", "business", {
    tagline: "Units and revenue needed to cover costs.",
    summary: "Calculate break-even units and revenue from fixed costs, price and variable cost per unit.",
    keywords: ["break even", "break-even point"],
    worksWith: ["none"],
    options: [num("fixed", "Fixed costs", 10000), num("price", "Price per unit", 50), num("variable", "Variable cost per unit", 20)],
    run: (_, o) => {
      const cm = Number(o.price) - Number(o.variable);
      if (cm <= 0) return "Price must be higher than the variable cost per unit.";
      const units = Number(o.fixed) / cm;
      return `Contribution margin  ${money(cm)}\nBreak-even units     ${Math.ceil(units).toLocaleString()}\nBreak-even revenue   ${money(Math.ceil(units) * Number(o.price))}`;
    },
  }),

  textTool("roi-calculator", "ROI Calculator", "business", {
    tagline: "Return on investment, with annualised rate.",
    summary: "Calculate return on investment and the annualised return over a holding period.",
    keywords: ["roi", "return on investment"],
    worksWith: ["none"],
    options: [num("cost", "Investment", 10000), num("value", "Final value", 15000), num("years", "Years held", 3)],
    run: (_, o) => {
      const cost = Number(o.cost), value = Number(o.value), years = Math.max(0.01, Number(o.years));
      const roi = ((value - cost) / cost) * 100;
      const annual = (Math.pow(value / cost, 1 / years) - 1) * 100;
      return `Profit           ${money(value - cost)}\nROI              ${roi.toFixed(2)}%\nAnnualised ROI   ${annual.toFixed(2)}%\nMultiple         ${(value / cost).toFixed(2)}×`;
    },
  }),

  textTool("commission-calculator", "Commission Calculator", "business", {
    tagline: "Sales commission and net payout.",
    summary: "Calculate commission from a sale amount and rate, plus an optional base salary.",
    keywords: ["commission", "sales commission"],
    worksWith: ["none"],
    options: [num("sale", "Sale amount", 5000), num("rate", "Commission %", 10), num("base", "Base pay (optional)", 0)],
    run: (_, o) => {
      const commission = Number(o.sale) * (Number(o.rate) / 100);
      return `Commission   ${money(commission)}\nBase pay     ${money(Number(o.base))}\nTotal payout ${money(commission + Number(o.base))}`;
    },
  }),

  tool("invoice-generator", "Invoice Generator", "business", {
    tagline: "A clean invoice you can print or save as PDF.",
    summary: "Fill in your business details, line items, tax and notes, then print or save the invoice as a PDF.",
    keywords: ["invoice generator", "invoice template", "bill"],
    worksWith: ["none"],
    kind: "custom",
    ui: "doc",
    options: [
      txt("business", "Your business", "Northfield Studio"),
      txt("address", "Address", "12 Market Street, Lahore"),
      txt("client", "Client", "Acme Ltd"),
      txt("clientAddress", "Client address", "88 Harbour Road, Karachi"),
      txt("number", "Invoice number", "INV-001"),
      txt("date", "Date", new Date().toISOString().slice(0, 10)),
      txt("items", "Items (name | qty | price, one per line)", "Website design | 1 | 2400\nCare plan | 3 | 120"),
      num("tax", "Tax %", 0),
      txt("notes", "Notes", "Payment due within 14 days."),
      sel("currency", "Currency", "USD", [["USD", "$ USD"], ["PKR", "₨ PKR"], ["EUR", "€ EUR"], ["GBP", "£ GBP"], ["INR", "₹ INR"]]),
    ],
  }),

  tool("receipt-generator", "Receipt Generator", "business", {
    tagline: "A payment receipt, ready to print.",
    summary: "Create a simple payment receipt with items, tax and a paid stamp, then print or save it as a PDF.",
    keywords: ["receipt generator", "payment receipt"],
    worksWith: ["none"],
    kind: "custom",
    ui: "doc",
    options: [
      txt("business", "Business name", "Kitforge Coffee"),
      txt("address", "Address", "5 Bridge Lane"),
      txt("client", "Customer", "Walk-in"),
      txt("clientAddress", "Customer address", ""),
      txt("number", "Receipt number", "RCPT-001"),
      txt("date", "Date", new Date().toISOString().slice(0, 10)),
      txt("items", "Items (name | qty | price, one per line)", "Flat white | 2 | 4.50\nCroissant | 1 | 3.20"),
      num("tax", "Tax %", 5),
      txt("notes", "Notes", "Paid in full."),
      sel("currency", "Currency", "USD", [["USD", "$ USD"], ["PKR", "₨ PKR"], ["EUR", "€ EUR"], ["GBP", "£ GBP"], ["INR", "₹ INR"]]),
    ],
  }),

  tool("quote-generator", "Quote Generator", "business", {
    tagline: "An estimate your client can sign off.",
    summary: "Build a quote or estimate with line items, tax and validity, then print or save it as a PDF.",
    keywords: ["quote generator", "estimate", "proposal"],
    worksWith: ["none"],
    kind: "custom",
    ui: "doc",
    options: [
      txt("business", "Your business", "Northfield Studio"),
      txt("address", "Address", "12 Market Street, Lahore"),
      txt("client", "Client", "Acme Ltd"),
      txt("clientAddress", "Client address", "88 Harbour Road, Karachi"),
      txt("number", "Quote number", "QT-001"),
      txt("date", "Date", new Date().toISOString().slice(0, 10)),
      txt("items", "Items (name | qty | price, one per line)", "Discovery workshop | 2 | 450\nDesign sprint | 1 | 1800"),
      num("tax", "Tax %", 0),
      txt("notes", "Notes", "Valid for 30 days."),
      sel("currency", "Currency", "USD", [["USD", "$ USD"], ["PKR", "₨ PKR"], ["EUR", "€ EUR"], ["GBP", "£ GBP"], ["INR", "₹ INR"]]),
    ],
  }),

  textTool("depreciation-calculator", "Depreciation Calculator", "business", {
    tagline: "Straight-line and double-declining schedules.",
    summary: "Schedule an asset's depreciation year by year, straight-line or double-declining balance, down to its salvage value.",
    keywords: ["depreciation", "straight line depreciation", "book value"],
    worksWith: ["none"],
    options: [
      num("cost", "Asset cost", 24000),
      num("salvage", "Salvage value", 2000),
      num("years", "Useful life (years)", 8),
      sel("method", "Method", "straight", [["straight", "Straight line"], ["declining", "Double-declining balance"]]),
    ],
    run: (_, o) => {
      const cost = Number(o.cost);
      const salvage = Math.min(Number(o.salvage), cost);
      const life = Math.max(1, Math.round(Number(o.years)));
      const rows: string[] = ["Year   Depreciation   Accumulated   Book value"];
      let book = cost;
      let acc = 0;
      for (let y = 1; y <= life; y++) {
        const dep = o.method === "declining"
          ? Math.min(book - salvage, book * (2 / life))
          : (cost - salvage) / life;
        const d = Math.max(0, dep);
        acc += d;
        book -= d;
        rows.push(`${String(y).padEnd(6)} ${money(d).padStart(13)}  ${money(acc).padStart(12)}  ${money(book)}`);
      }
      return rows.join("\n");
    },
  }),

  textTool("unit-economics-calculator", "Unit Economics Calculator", "business", {
    tagline: "LTV, CAC payback and the LTV:CAC ratio.", 
    summary: "Work out customer lifetime value, how the LTV:CAC ratio looks, and how many months to earn back acquisition cost.",
    keywords: ["unit economics", "ltv cac", "customer lifetime value"],
    worksWith: ["none"],
    options: [
      num("revenue", "Monthly revenue per customer", 49),
      num("margin", "Gross margin %", 70),
      num("lifetime", "Average lifetime (months)", 24),
      num("cac", "CAC (acquisition cost)", 120),
    ],
    run: (_, o) => {
      const monthlyGross = Number(o.revenue) * (Number(o.margin) / 100);
      const ltv = monthlyGross * Number(o.lifetime);
      const cac = Number(o.cac);
      const ratio = cac > 0 ? ltv / cac : 0;
      const payback = monthlyGross > 0 ? cac / monthlyGross : 0;
      return `Gross LTV        ${money(ltv)}\nLTV : CAC        ${ratio ? ratio.toFixed(2) + " : 1" : "—"}${ratio >= 3 ? "  (healthy is roughly 3:1 or better)" : ratio > 0 && ratio < 1 ? "  (below 1 — losing money per customer)" : ""}\nCAC payback      ${payback ? payback.toFixed(1) + " months" : "—"}\nMonthly gross    ${money(monthlyGross)} per customer`;
    },
  }),

  textTool("freelance-rate-calculator", "Freelance Rate Calculator", "business", {
    tagline: "The day rate your target salary actually needs.", 
    summary: "Work backwards from a target salary: add expenses, gross up for tax, and divide by billable days to get your day and hourly rates.",
    keywords: ["freelance rate", "freelance day rate", "hourly rate freelancer"],
    worksWith: ["none"],
    options: [
      num("salary", "Target annual salary", 60000),
      num("expenses", "Annual expenses", 6000),
      num("tax", "Tax set-aside %", 25),
      num("days", "Billable days/year", 200),
      num("hours", "Billable hours/day", 7),
    ],
    run: (_, o) => {
      const tax = Number(o.tax);
      if (tax >= 100) return "Tax set-aside must be under 100%.";
      const needed = (Number(o.salary) + Number(o.expenses)) / (1 - tax / 100);
      const days = Math.max(1, Number(o.days));
      const dayRate = needed / days;
      const hourly = dayRate / Math.max(1, Number(o.hours));
      return `You need to bill     ${money(needed)} / year\nDay rate             ${money(dayRate)}\nHourly rate          ${money(hourly)}\nMonthly target       ${money(needed / 12)} (before ${o.tax}% tax set-aside)`;
    },
  }),

  tool("payslip-generator", "Payslip Generator", "business", {
    tagline: "A payslip with earnings, deductions and net pay.",
    summary: "Create a payslip listing earnings lines and a deductions percentage, then print or save it as a PDF.",
    keywords: ["payslip generator", "salary slip", "pay stub"],
    worksWith: ["none"],
    kind: "custom",
    ui: "doc",
    options: [
      txt("business", "Company", "Northfield Studio"),
      txt("address", "Company address", "12 Market Street, Lahore"),
      txt("client", "Employee name", "Ayesha Khan"),
      txt("clientAddress", "Employee ID / department", "EMP-014 · Design"),
      txt("number", "Payslip number", "PS-2026-001"),
      txt("date", "Month ending", new Date().toISOString().slice(0, 10)),
      txt("items", "Earnings (name | qty | amount, one per line)", "Basic salary | 1 | 3200\nHouse allowance | 1 | 800\nFuel allowance | 1 | 200"),
      num("tax", "Deductions %", 10),
      txt("notes", "Notes", "Net pay credited to bank account ending 4821."),
      sel("currency", "Currency", "USD", [["USD", "$ USD"], ["PKR", "₨ PKR"], ["EUR", "€ EUR"], ["GBP", "£ GBP"], ["INR", "₹ INR"]]),
    ],
  }),


  genTool("break-even-calculator", "Break-Even Calculator", "business", {
    tagline: "How many units to cover costs?",
    summary: "Calculate the break-even point from fixed costs, price and variable cost per unit.",
    keywords: ["break even", "break-even", "business calculator", "units"],
    worksWith: ["text"],
    options: [num("fixed", "Fixed costs", 10000, { min: 0 }), num("price", "Price per unit", 50, { min: 0 }), num("variable", "Variable cost per unit", 20, { min: 0 })],
    generate: (o) => {
      const fixed = Number(o.fixed) || 0;
      const price = Number(o.price) || 0;
      const variable = Number(o.variable) || 0;
      const margin = price - variable;
      if (margin <= 0) return "Price must be greater than variable cost.";
      const units = Math.ceil(fixed / margin);
      const revenue = units * price;
      return [`Break-even units   ${units}`, `Break-even revenue ${revenue.toFixed(2)}`, `Contribution/unit  ${margin.toFixed(2)}`].join("\n");
    },
  }),

  genTool("cpc-calculator", "CPC Calculator", "business", {
    tagline: "Cost per click.",
    summary: "Calculate cost per click from total cost and clicks.",
    keywords: ["cpc", "cost per click", "ads", "marketing"],
    worksWith: ["text"],
    options: [num("cost", "Total cost", 500, { min: 0 }), num("clicks", "Clicks", 1000, { min: 0 })],
    generate: (o) => {
      const cost = Number(o.cost) || 0;
      const clicks = Number(o.clicks) || 0;
      return `CPC: ${clicks ? (cost / clicks).toFixed(4) : "n/a"}`;
    },
  }),

  genTool("cpm-calculator", "CPM Calculator", "business", {
    tagline: "Cost per thousand impressions.",
    summary: "Calculate CPM from cost and impressions.",
    keywords: ["cpm", "cost per mille", "ads", "marketing"],
    worksWith: ["text"],
    options: [num("cost", "Total cost", 500, { min: 0 }), num("impressions", "Impressions", 100000, { min: 0 })],
    generate: (o) => {
      const cost = Number(o.cost) || 0;
      const imp = Number(o.impressions) || 0;
      return `CPM: ${imp ? ((cost / imp) * 1000).toFixed(4) : "n/a"}`;
    },
  }),

  genTool("ctr-calculator", "CTR Calculator", "business", {
    tagline: "Click-through rate.",
    summary: "Calculate CTR from clicks and impressions.",
    keywords: ["ctr", "click through rate", "ads", "marketing"],
    worksWith: ["text"],
    options: [num("clicks", "Clicks", 250, { min: 0 }), num("impressions", "Impressions", 10000, { min: 0 })],
    generate: (o) => {
      const clicks = Number(o.clicks) || 0;
      const imp = Number(o.impressions) || 0;
      return `CTR: ${imp ? ((clicks / imp) * 100).toFixed(4) : "n/a"}%`;
    },
  }),
];
