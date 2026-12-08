import { chk, num, sel, textTool, genTool, txt } from "./helpers";
import type { Tool } from "./types";

type UnitTable = { base: string; units: Record<string, number> };
type Unit = [string, number];
const tbl = (units: Unit[]): UnitTable => ({ base: units[0][0], units: Object.fromEntries(units) });

const FACTORIES: Record<string, { name: string; description: string; table: UnitTable }> = {
  length: { name: "Length", description: "millimetres to miles, with every common unit.", table: tbl([["m", 1], ["mm", 0.001], ["cm", 0.01], ["km", 1000], ["in", 0.0254], ["ft", 0.3048], ["yd", 0.9144], ["mi", 1609.344], ["nmi", 1852]]) },
  weight: { name: "Weight", description: "milligrams to tonnes.", table: tbl([["kg", 1], ["mg", 0.000001], ["g", 0.001], ["t", 1000], ["oz", 0.0283495], ["lb", 0.45359237], ["st", 6.35029318]]) },
  speed: { name: "Speed", description: "km/h, mph, knots and metres per second.", table: tbl([["m/s", 1], ["km/h", 0.2777778], ["mph", 0.44704], ["knot", 0.5144444], ["ft/s", 0.3048]]) },
  area: { name: "Area", description: "square metres, feet, acres and hectares.", table: tbl([["m²", 1], ["mm²", 0.000001], ["cm²", 0.0001], ["km²", 1000000], ["ha", 10000], ["acre", 4046.856], ["ft²", 0.092903], ["in²", 0.00064516], ["yd²", 0.836127]]) },
  volume: { name: "Volume", description: "millilitres, cups, pints and gallons.", table: tbl([["L", 1], ["ml", 0.001], ["m³", 1000], ["tsp", 0.00492892], ["tbsp", 0.0147868], ["cup", 0.24], ["pint", 0.473176], ["quart", 0.946353], ["gal", 3.785412], ["fl oz", 0.0295735]]) },
  time: { name: "Time", description: "milliseconds to years.", table: tbl([["s", 1], ["ms", 0.001], ["min", 60], ["h", 3600], ["day", 86400], ["week", 604800], ["month", 2629800], ["year", 31557600]]) },
  data: { name: "Data", description: "bytes, kilobytes, megabytes and binary units.", table: tbl([["B", 1], ["KB", 1000], ["MB", 1e6], ["GB", 1e9], ["TB", 1e12], ["KiB", 1024], ["MiB", 1048576], ["GiB", 1073741824]]) },
  pressure: { name: "Pressure", description: "pascals, bar, psi and atmospheres.", table: tbl([["Pa", 1], ["kPa", 1000], ["bar", 100000], ["atm", 101325], ["psi", 6894.757], ["mmHg", 133.322]]) },
  energy: { name: "Energy", description: "joules, calories, watt-hours and BTU.", table: tbl([["J", 1], ["kJ", 1000], ["cal", 4.184], ["kcal", 4184], ["Wh", 3600], ["kWh", 3600000], ["BTU", 1055.056]]) },
  angle: { name: "Angle", description: "degrees, radians, gradians and turns.", table: tbl([["deg", 1], ["rad", 57.29578], ["grad", 0.9], ["turn", 360]]) },
};

const converter = (key: string): Tool => {
  const f = FACTORIES[key];
  const units = Object.keys(f.table.units);
  return textTool(`${key}-converter`, `${f.name} Converter`, "utilities", {
    tagline: `Convert ${f.description}`,
    summary: `Convert between ${units.join(", ")} instantly, with every value shown at once.`,
    keywords: [`${key} converter`, `convert ${key}`],
    worksWith: ["none"],
    options: [
      num("value", "Value", 1, { step: 0.0001 }),
      sel("unit", "Unit", units[0], units.map((u) => [u, u])),
    ],
    run: (_, o) => {
      const v = Number(o.value);
      if (!Number.isFinite(v)) return "Enter a number.";
      const inBase = v * f.table.units[o.unit];
      return units.map((u) => {
        const out = inBase / f.table.units[u];
        const pretty = Math.abs(out) >= 1e15 || (Math.abs(out) < 1e-6 && out !== 0) ? out.toExponential(6) : Number(out.toPrecision(10)).toLocaleString("en-US", { maximumFractionDigits: 10 });
        return `${u.padEnd(6)} ${pretty}`;
      }).join("\n");
    },
  });
};

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const utilityTools: Tool[] = [
  ...Object.keys(FACTORIES).map(converter),

  textTool("temperature-converter", "Temperature Converter", "utilities", {
    tagline: "Celsius, Fahrenheit, Kelvin and Rankine.",
    summary: "Convert temperatures between Celsius, Fahrenheit, Kelvin and Rankine.",
    keywords: ["temperature converter", "celsius to fahrenheit"],
    worksWith: ["none"],
    options: [num("value", "Value", 20), sel("unit", "From", "C", [["C", "Celsius"], ["F", "Fahrenheit"], ["K", "Kelvin"], ["R", "Rankine"]])],
    run: (_, o) => {
      const v = Number(o.value);
      const c = o.unit === "F" ? (v - 32) * (5 / 9) : o.unit === "K" ? v - 273.15 : o.unit === "R" ? (v - 491.67) * (5 / 9) : v;
      return [
        `Celsius     ${c.toFixed(2)} °C`,
        `Fahrenheit  ${(c * 9 / 5 + 32).toFixed(2)} °F`,
        `Kelvin      ${(c + 273.15).toFixed(2)} K`,
        `Rankine     ${((c + 273.15) * 9 / 5).toFixed(2)} °R`,
      ].join("\n");
    },
  }),

  textTool("base-converter", "Number Base Converter", "utilities", {
    tagline: "Decimal, binary, octal and hexadecimal.",
    summary: "Convert numbers between decimal, binary, octal and hexadecimal bases.",
    keywords: ["base converter", "binary to decimal", "hex converter"],
    worksWith: ["none"],
    options: [txt("value", "Number", "255"), sel("from", "From base", "10", [["10", "Decimal (10)"], ["2", "Binary (2)"], ["8", "Octal (8)"], ["16", "Hexadecimal (16)"]])],
    run: (_, o) => {
      const n = parseInt(String(o.value).replace(/^0[xob]/i, ""), Number(o.from));
      if (!Number.isFinite(n)) return "Enter a valid number for that base.";
      return `Decimal       ${n}\nBinary        ${n.toString(2)}\nOctal         ${n.toString(8)}\nHex           ${n.toString(16).toUpperCase()}\nBase 36       ${n.toString(36).toUpperCase()}`;
    },
  }),

  textTool("percentage-calculator", "Percentage Calculator", "utilities", {
    tagline: "X% of Y, increase, decrease and change.",
    summary: "Work out a percentage of a number, percentage increase or decrease, and percent change between two values.",
    keywords: ["percentage calculator", "percent of", "percent change"],
    worksWith: ["none"],
    options: [num("a", "Value A", 25), num("b", "Value B", 200)],
    run: (_, o) => {
      const a = Number(o.a), b = Number(o.b);
      return [
        `${a}% of ${b}            ${((a / 100) * b).toFixed(4).replace(/\.?0+$/, "")}`,
        `${b} increased by ${a}%    ${(b * (1 + a / 100)).toFixed(4).replace(/\.?0+$/, "")}`,
        `${b} decreased by ${a}%    ${(b * (1 - a / 100)).toFixed(4).replace(/\.?0+$/, "")}`,
        `${a} is what % of ${b}     ${b === 0 ? "—" : ((a / b) * 100).toFixed(4).replace(/\.?0+$/, "")}%`,
        `Change ${a} → ${b}        ${a === 0 ? "—" : (((b - a) / Math.abs(a)) * 100).toFixed(2)}%`,
      ].join("\n");
    },
  }),

  textTool("aspect-ratio", "Aspect Ratio Calculator", "utilities", {
    tagline: "Scale dimensions without breaking the ratio.",
    summary: "Calculate the missing width or height for an aspect ratio, with a preset list.",
    keywords: ["aspect ratio", "resize dimensions"],
    worksWith: ["none"],
    options: [num("w", "Width", 1920), num("h", "Height", 1080), num("newW", "New width", 1280), sel("preset", "Or use a preset", "custom", [["custom", "Custom"], ["16:9", "16:9"], ["4:3", "4:3"], ["1:1", "1:1"], ["9:16", "9:16"], ["21:9", "21:9"], ["3:2", "3:2"], ["2:3", "2:3"]])],
    run: (_, o) => {
      let w = Number(o.w), h = Number(o.h);
      if (o.preset !== "custom") { const [a, b] = o.preset.split(":").map(Number); w = a; h = b; }
      const ratio = w / h;
      return `Ratio          ${w}:${h}  (${ratio.toFixed(4)})\nNew height     ${Math.round(Number(o.newW) / ratio)} px\nNew width      ${Math.round(Number(o.newW))} px\nAt 2× width    ${Math.round(Number(o.newW) * 2)} × ${Math.round((Number(o.newW) * 2) / ratio)} px\nDecimal ratio  ${ratio.toFixed(6)}`;
    },
  }),

  textTool("compound-interest", "Compound Interest", "utilities", {
    tagline: "Growth with monthly contributions, year by year.",
    summary: "Project compound interest growth with optional monthly contributions, shown year by year.",
    keywords: ["compound interest", "investment growth"],
    worksWith: ["none"],
    options: [num("principal", "Starting amount", 1000), num("rate", "Annual rate %", 7), num("years", "Years", 10), num("monthly", "Monthly contribution", 100)],
    run: (_, o) => {
      let bal = Number(o.principal);
      const r = Number(o.rate) / 100 / 12;
      const rows = ["Year   Balance     Contributed   Interest"];
      let contributed = 0;
      for (let y = 1; y <= Number(o.years); y++) {
        for (let m = 0; m < 12; m++) { bal = bal * (1 + r) + Number(o.monthly); contributed += Number(o.monthly); }
        rows.push(`${String(y).padEnd(6)} ${money(bal).padEnd(12)} ${money(contributed).padEnd(13)} ${money(bal - Number(o.principal) - contributed)}`);
      }
      return rows.join("\n");
    },
  }),

  textTool("loan-calculator", "Loan Calculator", "utilities", {
    tagline: "Monthly payment and total interest.",
    summary: "Calculate the monthly payment, total paid and total interest for a fixed-rate loan.",
    keywords: ["loan calculator", "mortgage payment"],
    worksWith: ["none"],
    options: [num("principal", "Loan amount", 250000), num("rate", "Annual rate %", 6.5), num("years", "Term (years)", 30)],
    run: (_, o) => {
      const p = Number(o.principal), r = Number(o.rate) / 100 / 12, n = Number(o.years) * 12;
      const m = r === 0 ? p / n : (p * r) / (1 - Math.pow(1 + r, -n));
      return `Monthly payment   ${money(m)}\nTotal paid        ${money(m * n)}\nTotal interest    ${money(m * n - p)}\nPayments          ${n}`;
    },
  }),

  textTool("tip-calculator", "Tip Calculator", "utilities", {
    tagline: "Split a bill and the tip fairly.",
    summary: "Work out the tip, total and amount per person for any bill.",
    keywords: ["tip calculator", "split bill"],
    worksWith: ["none"],
    options: [num("bill", "Bill", 60), num("tip", "Tip %", 15), num("people", "People", 2)],
    run: (_, o) => {
      const tip = Number(o.bill) * (Number(o.tip) / 100);
      const total = Number(o.bill) + tip;
      const each = total / Math.max(1, Number(o.people));
      return `Tip          ${money(tip)}\nTotal        ${money(total)}\nPer person   ${money(each)}  (${o.people} people)`;
    },
  }),

  textTool("discount-calculator", "Discount Calculator", "utilities", {
    tagline: "Sale price and how much you save.",
    summary: "Calculate the final price after a discount and how much you save.",
    keywords: ["discount calculator", "sale price"],
    worksWith: ["none"],
    options: [num("price", "Original price", 120), num("discount", "Discount %", 25), num("tax", "Tax % (optional)", 0)],
    run: (_, o) => {
      const off = Number(o.price) * (Number(o.discount) / 100);
      const after = Number(o.price) - off;
      const tax = after * (Number(o.tax) / 100);
      return `You save     ${money(off)}\nSale price   ${money(after)}\nWith tax     ${money(after + tax)}\nFinal total  ${money(after + tax)}`;
    },
  }),

  textTool("gst-calculator", "GST / VAT Calculator", "utilities", {
    tagline: "Add or remove tax from an amount.",
    summary: "Add GST or VAT to a price, or extract the tax from a tax-inclusive amount.",
    keywords: ["gst calculator", "vat calculator", "sales tax"],
    worksWith: ["none"],
    options: [num("amount", "Amount", 100), num("rate", "Rate %", 18), sel("mode", "Mode", "add", [["add", "Add tax"], ["remove", "Remove tax (amount includes tax)"]])],
    run: (_, o) => {
      const a = Number(o.amount), r = Number(o.rate) / 100;
      if (o.mode === "add") return `Net          ${money(a)}\nTax (${o.rate}%)   ${money(a * r)}\nGross        ${money(a * (1 + r))}`;
      return `Gross        ${money(a)}\nTax (${o.rate}%)   ${money(a - a / (1 + r))}\nNet          ${money(a / (1 + r))}`;
    },
  }),

  textTool("bmi-calculator", "BMI Calculator", "utilities", {
    tagline: "Body mass index with a plain-language range.",
    summary: "Calculate body mass index from weight and height and see which range it falls in.",
    keywords: ["bmi", "body mass index"],
    worksWith: ["none"],
    options: [num("weight", "Weight (kg)", 70), num("height", "Height (cm)", 175)],
    run: (_, o) => {
      const h = Number(o.height) / 100;
      const bmi = Number(o.weight) / (h * h);
      const band = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy range" : bmi < 30 ? "Overweight" : "Obese";
      return `BMI          ${bmi.toFixed(1)}\nRange        ${band}\nHealthy BMI  18.5 – 24.9`;
    },
  }),

  textTool("age-calculator", "Age Calculator", "utilities", {
    tagline: "Exact age in years, months and days.",
    summary: "Calculate exact age from a birth date in years, months and days, plus next birthday.",
    keywords: ["age calculator", "date of birth"],
    worksWith: ["none"],
    options: [txt("dob", "Date of birth (YYYY-MM-DD)", "2000-01-01")],
    run: (_, o) => {
      const dob = new Date(o.dob);
      if (isNaN(dob.getTime())) return "Enter a date like 2000-01-01.";
      const now = new Date();
      let y = now.getFullYear() - dob.getFullYear();
      let m = now.getMonth() - dob.getMonth();
      let d = now.getDate() - dob.getDate();
      if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      const days = Math.floor((now.getTime() - dob.getTime()) / 86400000);
      const next = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
      if (next < now) next.setFullYear(now.getFullYear() + 1);
      const toNext = Math.ceil((next.getTime() - now.getTime()) / 86400000);
      return `Age          ${y} years, ${m} months, ${d} days\nTotal days   ${days.toLocaleString()}\nTotal weeks  ${Math.floor(days / 7).toLocaleString()}\nNext birthday in ${toNext} days`;
    },
  }),

  textTool("date-difference", "Date Difference", "utilities", {
    tagline: "Days, weeks and months between two dates.",
    summary: "Calculate the difference between two dates in days, weeks, months and years.",
    keywords: ["date difference", "days between dates"],
    worksWith: ["none"],
    options: [txt("from", "From (YYYY-MM-DD)", "2026-01-01"), txt("to", "To (YYYY-MM-DD)", "2026-12-31")],
    run: (_, o) => {
      const a = new Date(o.from), b = new Date(o.to);
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return "Use dates like 2026-01-01.";
      const days = Math.round((b.getTime() - a.getTime()) / 86400000);
      return `Days        ${days}\nWeeks       ${(days / 7).toFixed(1)}\nMonths      ${(days / 30.4375).toFixed(1)}\nYears       ${(days / 365.25).toFixed(2)}\nWeekdays    ${Math.max(0, Math.round(days * 5 / 7))}`;
    },
  }),

  genTool("random-number", "Random Number Generator", "utilities", {
    tagline: "Random integers or decimals in a range.",
    summary: "Generate random numbers in a range, with optional unique values and decimals.",
    keywords: ["random number", "number generator"],
    worksWith: ["none"],
    options: [num("min", "Minimum", 1), num("max", "Maximum", 100), num("count", "How many", 1, { min: 1, max: 100 }), chk("unique", "Unique values", false), chk("decimal", "Allow decimals", false)],
    generate: (o) => {
      const lo = Number(o.min), hi = Number(o.max);
      const out: string[] = [];
      const seen = new Set<string>();
      let guard = 0;
      while (out.length < o.count && guard++ < 100000) {
        const n = o.decimal ? lo + Math.random() * (hi - lo) : Math.floor(lo + Math.random() * (hi - lo + 1));
        const v = o.decimal ? n.toFixed(2) : String(n);
        if (o.unique) { if (seen.has(v)) continue; seen.add(v); }
        out.push(v);
      }
      return out.join("\n");
    },
  }),

  genTool("dice-roller", "Dice Roller", "utilities", {
    tagline: "Roll any number of dice.",
    summary: "Roll virtual dice with any number of sides and see the total.",
    keywords: ["dice roller", "dnd dice"],
    worksWith: ["none"],
    options: [num("count", "Dice", 2, { min: 1, max: 100 }), num("sides", "Sides", 6, { min: 2, max: 1000 })],
    generate: (o) => {
      const rolls = Array.from({ length: o.count }, () => 1 + Math.floor(Math.random() * o.sides));
      return `${rolls.join(" + ")}${rolls.length > 1 ? " = " + rolls.reduce((a, b) => a + b, 0) : ""}`;
    },
  }),

  genTool("coin-flip", "Coin Flip", "utilities", {
    tagline: "Heads or tails, any number of flips.",
    summary: "Flip a virtual coin any number of times and see the heads and tails totals.",
    keywords: ["coin flip", "heads or tails"],
    worksWith: ["none"],
    options: [num("count", "Flips", 10, { min: 1, max: 1000 })],
    generate: (o) => {
      const r = Array.from({ length: o.count }, () => (Math.random() < 0.5 ? "Heads" : "Tails"));
      const h = r.filter((x) => x === "Heads").length;
      return `${r.join(", ")}\n\nHeads ${h}  ·  Tails ${o.count - h}`;
    },
  }),

  textTool("fuel-cost", "Fuel Cost Calculator", "utilities", {
    tagline: "Trip cost from distance and mileage.",
    summary: "Estimate the fuel needed and cost for a trip from distance, consumption and fuel price.",
    keywords: ["fuel cost", "trip cost", "petrol calculator"],
    worksWith: ["none"],
    options: [num("distance", "Distance (km)", 300), num("consumption", "Consumption (L/100km)", 7), num("price", "Fuel price per litre", 1.5)],
    run: (_, o) => {
      const litres = (Number(o.distance) / 100) * Number(o.consumption);
      return `Fuel needed   ${litres.toFixed(2)} L\nTrip cost     ${money(litres * Number(o.price))}\nCost per km   ${money((litres * Number(o.price)) / Math.max(1, Number(o.distance)))}`;
    },
  }),

  textTool("electricity-cost", "Electricity Cost", "utilities", {
    tagline: "What an appliance costs to run.",
    summary: "Calculate the electricity a device uses and what it costs over a chosen period.",
    keywords: ["electricity cost", "kwh calculator"],
    worksWith: ["none"],
    options: [num("watts", "Power (watts)", 1000), num("hours", "Hours per day", 2), num("days", "Days", 30), num("rate", "Price per kWh", 0.15)],
    run: (_, o) => {
      const kwh = (Number(o.watts) / 1000) * Number(o.hours) * Number(o.days);
      return `Energy        ${kwh.toFixed(2)} kWh\nCost          ${money(kwh * Number(o.rate))}\nFor a year    ${money(kwh * Number(o.rate) * (365 / Math.max(1, Number(o.days))))}`;
    },
  }),

  textTool("hourly-rate", "Hourly Rate Calculator", "utilities", {
    tagline: "Turn a salary into an hourly rate.",
    summary: "Convert an annual salary into an hourly, daily and monthly rate based on your working hours.",
    keywords: ["hourly rate", "salary to hourly"],
    worksWith: ["none"],
    options: [num("salary", "Annual salary", 60000), num("hours", "Hours per week", 40), num("weeks", "Paid weeks per year", 48)],
    run: (_, o) => {
      const total = Number(o.hours) * Number(o.weeks);
      return `Hourly     ${money(Number(o.salary) / Math.max(1, total))}\nDaily      ${money((Number(o.salary) / Math.max(1, total)) * (Number(o.hours) / 5))}\nWeekly     ${money(Number(o.salary) / Math.max(1, Number(o.weeks)))}\nMonthly    ${money(Number(o.salary) / 12)}`;
    },
  }),
];
