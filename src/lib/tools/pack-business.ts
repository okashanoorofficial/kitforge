import { num, sel, textTool, txt, tool } from "./helpers";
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
];
