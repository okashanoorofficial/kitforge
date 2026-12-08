import { area, chk, num, sel, textTool, genTool, txt } from "./helpers";
import { formatTimeInZone, zonedWallTimeToDate } from "./str";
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
  frequency: { name: "Frequency", description: "hertz to terahertz.", table: tbl([["Hz", 1], ["kHz", 1e3], ["MHz", 1e6], ["GHz", 1e9], ["THz", 1e12]]) },
  power: { name: "Power", description: "watts, horsepower and BTU per hour.", table: tbl([["W", 1], ["kW", 1000], ["MW", 1e6], ["hp", 745.6999], ["BTU/h", 0.293071]]) },
  torque: { name: "Torque", description: "newton-metres and pound-feet.", table: tbl([["Nm", 1], ["lbf·ft", 1.35582], ["lbf·in", 0.112985], ["kgf·m", 9.80665]]) },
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

  textTool("fuel-economy-converter", "Fuel Economy Converter", "utilities", {
    tagline: "MPG, litres per 100 km and km per litre, both ways.",
    summary: "Convert fuel economy between US MPG, UK MPG, litres per 100 km and kilometres per litre.",
    keywords: ["fuel economy", "mpg to liters", "l/100km converter"],
    worksWith: ["none"],
    options: [num("value", "Value", 30), sel("unit", "Unit", "mpgUS", [["mpgUS", "Miles / US gallon"], ["mpgUK", "Miles / UK gallon"], ["l100", "Litres / 100 km"], ["kmL", "km / litre"]])],
    run: (_, o) => {
      const v = Number(o.value);
      if (!v || v <= 0) return "Enter a positive value.";
      const l100 = o.unit === "l100" ? v : o.unit === "mpgUS" ? 235.215 / v : o.unit === "mpgUK" ? 282.481 / v : 100 / v;
      const mpgUS = 235.215 / l100;
      const mpgUK = mpgUS * 1.20095;
      const kmL = 100 / l100;
      const f = (n: number) => Number(n.toPrecision(6)).toLocaleString("en-US", { maximumFractionDigits: 4 });
      return [`US MPG        ${f(mpgUS)}`, `UK MPG        ${f(mpgUK)}`, `Litres/100km  ${f(l100)}`, `km per litre  ${f(kmL)}`].join("\n");
    },
  }),

  textTool("shoe-size-converter", "Shoe Size Converter", "utilities", {
    tagline: "US, UK, EU and centimetres — approximately.",
    summary: "Convert a shoe size between US, UK, EU and foot length in centimetres. Sizes vary by brand, so treat this as a guide.",
    keywords: ["shoe size converter", "us to eu shoe size"],
    worksWith: ["none"],
    options: [num("size", "US size", 10, { step: 0.5 }), sel("kind", "For", "men", [["men", "Men"], ["women", "Women"]])],
    run: (_, o) => {
      const us = Number(o.size);
      const uk = o.kind === "men" ? us - 0.5 : us - 2.5;
      const eu = o.kind === "men" ? us + 33.5 + (us % 1 === 0.5 ? 0.5 : 0) : us + 31 + (us % 1 === 0.5 ? 0.5 : 0);
      const cm = o.kind === "men" ? 20.4 + us * 0.67 : 19.4 + us * 0.67;
      const half = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
      return `UK size      ${half(uk)}\nEU size      ${half(eu)}\nFoot length  ≈ ${cm.toFixed(1)} cm`;
    },
  }),

  textTool("simple-interest", "Simple Interest Calculator", "utilities", {
    tagline: "Interest without compounding, plus the yearly breakdown.",
    summary: "Calculate simple interest from principal, rate and years, with a year-by-year table.",
    keywords: ["simple interest", "interest calculator"],
    worksWith: ["none"],
    options: [num("principal", "Principal", 12000), num("rate", "Annual rate %", 5.5), num("years", "Years", 5)],
    run: (_, o) => {
      const p = Number(o.principal);
      const r = Number(o.rate) / 100;
      const y = Number(o.years);
      const rows = ["Year   Interest accrued   Total"];
      for (let i = 1; i <= y; i++) rows.push(`${String(i).padEnd(6)} ${money(p * r * i).padStart(14)}   ${money(p + p * r * i)}`);
      return `Interest earned  ${money(p * r * y)}\nFinal amount     ${money(p + p * r * y)}\n\n${rows.join("\n")}`;
    },
  }),

  textTool("unit-price-calculator", "Unit Price Calculator", "utilities", {
    tagline: "Which pack is actually cheaper?", 
    summary: "Compare two products by price per gram, kilogram, millilitre, litre, ounce or pound and see which is the better deal.",
    keywords: ["unit price", "price per gram", "compare prices"],
    worksWith: ["none"],
    options: [
      num("priceA", "Price A", 12),
      num("sizeA", "Size A", 500),
      num("priceB", "Price B", 20),
      num("sizeB", "Size B", 1000),
      sel("unit", "Unit", "g", [["g", "grams"], ["kg", "kilograms"], ["ml", "millilitres"], ["L", "litres"], ["oz", "ounces"], ["lb", "pounds"], ["pcs", "pieces"]]),
    ],
    run: (_, o) => {
      const a = Number(o.priceA) / Math.max(0.0001, Number(o.sizeA));
      const b = Number(o.priceB) / Math.max(0.0001, Number(o.sizeB));
      const cheaper = a < b ? "A" : b < a ? "B" : "equal";
      const diff = Math.min(a, b) > 0 ? (Math.abs(a - b) / Math.min(a, b)) * 100 : 0;
      return `Price A  ${money(Number(o.priceA))} / ${o.sizeA} ${o.unit} = ${money(a)} per ${o.unit}\nPrice B  ${money(Number(o.priceB))} / ${o.sizeB} ${o.unit} = ${money(b)} per ${o.unit}\n\n${cheaper === "equal" ? "Both are the same price per unit." : `${cheaper} is cheaper by ${diff.toFixed(1)}% per ${o.unit}.`}`;
    },
  }),

  textTool("ratio-simplifier", "Ratio Simplifier", "utilities", {
    tagline: "Reduce ratios like 16:9 to their simplest form.",
    summary: "Simplify ratios written like 16:9 or 24:36 by dividing through by the greatest common divisor.",
    keywords: ["ratio simplifier", "reduce ratio", "simplify ratio"],
    worksWith: ["none"],
    placeholder: "1920:1080",
    run: (s) => {
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      const f = (n: number) => Number(n.toPrecision(8)).toLocaleString("en-US", { maximumFractionDigits: 6 });
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const parts = l.trim().split(/[:/]/).map(Number);
          if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n) || n <= 0)) return `${l.trim()}  →  enter a ratio like 16:9`;
          const [a, b] = parts;
          const g = gcd(Math.round(a), Math.round(b)) || 1;
          const simpleA = Math.round(a) / g;
          const simpleB = Math.round(b) / g;
          return `${l.trim()}  →  ${f(simpleA)}:${f(simpleB)}   (decimal ${f(a / b)}, ${f((a / (a + b)) * 100)}% of the total)`;
        })
        .join("\n");
    },
  }),

  textTool("fraction-converter", "Fraction Converter", "utilities", {
    tagline: "Decimal to fraction and back, with mixed numbers.",
    summary: "Convert decimals to the nearest fraction (with a tolerance) and fraction strings like 3/4 or 1 1/2 back to decimals.",
    keywords: ["decimal to fraction", "fraction converter"],
    worksWith: ["none"],
    options: [sel("mode", "Direction", "toFraction", [["toFraction", "Decimal → Fraction"], ["toDecimal", "Fraction → Decimal"]]), num("value", "Decimal", 0.375, { step: 0.0001 })],
    run: (s, o) => {
      const numFmt = (n: number) => Number(n.toPrecision(10)).toLocaleString("en-US", { maximumFractionDigits: 10 });
      if (o.mode === "toDecimal") {
        return s
          .split("\n")
          .filter((l) => l.trim())
          .map((l) => {
            const t = l.trim();
            const m = t.match(/^(-?\d+(?:\s+\d+)?)\s*\/\s*(\d+)$/);
            if (!m) return `${t}  →  use a fraction like 3/4 or 1 1/2`;
            const parts = m[1].split(/\s+/).map(Number);
            const den = Number(m[2]);
            if (!den) return `${t}  →  denominator cannot be zero`;
            const val = parts.length === 2 ? (parts[0] < 0 ? -1 : 1) * (Math.abs(parts[0]) + parts[1] / den) : parts[0] / den;
            return `${t}  =  ${numFmt(val)}`;
          })
          .join("\n");
      }
      const x = Number(o.value);
      if (!Number.isFinite(x)) return "Enter a number.";
      const sign = x < 0 ? "-" : "";
      const target = Math.abs(x);
      let n1 = 0;
      let d1 = 1;
      let n2 = 1;
      let d2 = 0;
      let num = target;
      // Continued-fraction convergents.
      for (let i = 0; i < 64; i++) {
        const a = Math.floor(num);
        const n = a * n2 + n1;
        const d = a * d2 + d1;
        n1 = n2; d1 = d2; n2 = n; d2 = d;
        if (d2 > 1000 || Math.abs(target - n2 / d2) < 1e-9) break;
        num = 1 / (num - a);
      }
      if (!d2) return `${x.toLocaleString()}`;
      const whole = Math.floor(n2 / d2);
      const rem = n2 % d2;
      const frac = whole > 0 && rem > 0 ? `${whole} ${rem}/${d2}` : `${n2}/${d2}`;
      return `${numFmt(x)}  =  ${sign}${frac}     (${n2}/${d2} ≈ ${numFmt(target)})`;
    },
  }),

  textTool("fraction-calculator", "Fraction Calculator", "utilities", {
    tagline: "Add, subtract, multiply and divide fractions.",
    summary: "Do arithmetic on fractions like 3/4 and 1 1/2, with the reduced result and its decimal value.",
    keywords: ["fraction calculator", "add fractions"],
    worksWith: ["none"],
    options: [txt("a", "First fraction", "3/4"), sel("op", "Operation", "+", [["+", "Add"], ["-", "Subtract"], ["*", "Multiply"], ["/", "Divide"]]), txt("b", "Second fraction", "1/2")],
    run: (_, o) => {
      const parse = (raw: string): [number, number] | null => {
        const m = String(raw).trim().match(/^(-?\d+)(?:\s+(\d+))?\s*(?:\/\s*(\d+))?$/);
        if (!m) return null;
        const whole = Number(m[1]);
        const numPart = m[2] ? Number(m[2]) : 0;
        const den = m[3] ? Number(m[3]) : 1;
        if (!den) return null;
        const num = m[2] ? (whole < 0 ? -1 : 1) * (Math.abs(whole) * den + numPart) : whole;
        return [num, den];
      };
      const A = parse(o.a);
      const B = parse(o.b);
      if (!A || !B) return "Use fractions like 3/4, 1 1/2 or whole numbers like 5.";
      let n: number;
      let d: number;
      if (o.op === "+") { n = A[0] * B[1] + B[0] * A[1]; d = A[1] * B[1]; }
      else if (o.op === "-") { n = A[0] * B[1] - B[0] * A[1]; d = A[1] * B[1]; }
      else if (o.op === "*") { n = A[0] * B[0]; d = A[1] * B[1]; }
      else {
        if (B[0] === 0) return "Cannot divide by a fraction of zero.";
        n = A[0] * B[1];
        d = A[1] * B[0];
      }
      const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
      const div = g(Math.abs(n), Math.abs(d)) || 1;
      n /= div;
      d /= div;
      if (d < 0) { n = -n; d = -d; }
      const whole = Math.trunc(n / d);
      const rem = Math.abs(n % d);
      const mixed = whole !== 0 && rem ? `${whole} ${rem}/${d}` : `${n}/${d}`;
      return `${o.a} ${o.op} ${o.b} = ${n}/${d}\nMixed form: ${mixed}\nDecimal:    ${Number((n / d).toPrecision(10))}`;
    },
  }),

  textTool("scientific-notation", "Scientific Notation Converter", "utilities", {
    tagline: "Plain numbers to m × 10^e and back.", 
    summary: "Convert numbers into scientific and engineering notation, and parse answers like 1.5e9 back to plain form.",
    keywords: ["scientific notation", "exponential form", "e notation"],
    worksWith: ["none"],
    options: [sel("mode", "Direction", "toSci", [["toSci", "Number → Scientific"], ["fromSci", "Scientific → Number"]])],
    placeholder: "299792458",
    run: (s, o) => {
      const plain = (n: number): string => {
        if (n === 0) return "0";
        if (Math.abs(n) >= 1e21 || Math.abs(n) < 1e-7) return n.toExponential(10).replace(/\.?0+e/, "e");
        return n.toLocaleString("en-US", { maximumFractionDigits: 10, useGrouping: false });
      };
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          if (o.mode === "fromSci") {
            const n = Number(t.replace(/×10\^/, "e").replace(/\s/g, ""));
            if (!Number.isFinite(n)) return `${t}  →  not a number`;
            return `${t}  =  ${plain(n)}`;
          }
          const n = Number(t.replace(/,/g, ""));
          if (!Number.isFinite(n)) return `${t}  →  not a number`;
          if (n === 0) return `${t}  →  0`;
          const exp = Math.floor(Math.log10(Math.abs(n)));
          const mantissa = n / Math.pow(10, exp);
          const engExp = Math.floor(exp / 3) * 3;
          const engMantissa = n / Math.pow(10, engExp);
          const trim = (v: number) => Number(v.toPrecision(8)).toString();
          return `${t}\n  Scientific:   ${trim(mantissa)} × 10^${exp}   (${n.toExponential(6)})${engExp !== exp ? `\n  Engineering:  ${trim(engMantissa)} × 10^${engExp}` : ""}`;
        })
        .join("\n");
    },
  }),

  textTool("work-hours", "Work Hours Calculator", "utilities", {
    tagline: "Start, end and break — how long did you work?", 
    summary: "Calculate worked hours from a start and end time minus a break, with overtime against an 8-hour day.",
    keywords: ["work hours", "timesheet calculator", "shift hours"],
    worksWith: ["none"],
    options: [txt("start", "Start (HH:MM)", "09:00"), txt("end", "End (HH:MM)", "17:30"), num("breakMins", "Break (minutes)", 30), num("target", "Target hours/day", 8, { step: 0.5 })],
    run: (_, o) => {
      const parse = (v: string): number | null => {
        const m = String(v).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
        if (!m) return null;
        return Number(m[1]) * 60 + Number(m[2]) + Number(m[3] ?? 0) / 60;
      };
      const a = parse(o.start);
      const b = parse(o.end);
      if (a === null || b === null) return "Use times like 09:00 and 17:30.";
      let mins = b - a - Number(o.breakMins ?? 0);
      if (mins < 0) mins += 24 * 60;
      const hrs = mins / 60;
      const over = hrs - Number(o.target ?? 8);
      return `Worked      ${Math.floor(hrs)}h ${String(Math.round(mins % 60)).padStart(2, "0")}m (${hrs.toFixed(2)} hours)\nBreak       ${o.breakMins} min\n${over >= 0 ? "Overtime" : "Short of target"}  ${Math.abs(over).toFixed(2)} hours vs ${o.target}h`;
    },
  }),

  textTool("date-calculator", "Date Calculator", "utilities", {
    tagline: "Add or subtract days, weeks, months and years from a date.", 
    summary: "Move a date forward or backward by days, weeks, months or years and see the resulting date.",
    keywords: ["date calculator", "add days", "date plus"],
    worksWith: ["none"],
    options: [txt("date", "Start date (YYYY-MM-DD)", "2026-12-08"), num("amount", "Amount", 30), sel("unit", "Unit", "days", [["days", "Days"], ["weeks", "Weeks"], ["months", "Months"], ["years", "Years"]])],
    run: (_, o) => {
      const d = new Date(`${o.date}T00:00:00Z`);
      if (isNaN(d.getTime())) return "Use a date like 2026-12-08.";
      const amt = Math.round(Number(o.amount ?? 0));
      if (o.unit === "days") d.setUTCDate(d.getUTCDate() + amt);
      else if (o.unit === "weeks") d.setUTCDate(d.getUTCDate() + amt * 7);
      else if (o.unit === "months") d.setUTCMonth(d.getUTCMonth() + amt);
      else d.setUTCFullYear(d.getUTCFullYear() + amt);
      return `${o.date} ${amt >= 0 ? "+" : "−"} ${Math.abs(amt)} ${o.unit}\n=  ${d.toISOString().slice(0, 10)} (${d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })})`;
    },
  }),

  textTool("week-number", "Week Number Calculator", "utilities", {
    tagline: "ISO week, weekday and day-of-year for any date.", 
    summary: "Work out the ISO 8601 week number, weekday name and day of the year for a date.",
    keywords: ["week number", "iso week", "day of year"],
    worksWith: ["none"],
    placeholder: "2026-12-08",
    run: (s) => {
      const isoWeek = (date: Date): number => {
        const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        const dayNum = (d.getUTCDay() + 6) % 7; // Mon=0
        d.setUTCDate(d.getUTCDate() - dayNum + 3); // Thursday of this week
        const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
        const fDay = (firstThu.getUTCDay() + 6) % 7;
        firstThu.setUTCDate(firstThu.getUTCDate() - fDay + 3);
        return 1 + Math.round((d.getTime() - firstThu.getTime()) / (7 * 86400000));
      };
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const d = new Date(`${l.trim()}T00:00:00Z`);
          if (isNaN(d.getTime())) return `${l.trim()}  →  use YYYY-MM-DD`;
          const start = Date.UTC(d.getUTCFullYear(), 0, 1);
          const doy = Math.floor((d.getTime() - start) / 86400000) + 1;
          return `${l.trim()}  →  ${d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })} · ISO week ${isoWeek(d)} of ${d.getUTCFullYear()} · day ${doy} of the year`;
        })
        .join("\n");
    },
  }),

  textTool("zodiac-sign", "Zodiac Sign Finder", "utilities", {
    tagline: "Your sign and element from a birth date.", 
    summary: "Find the zodiac sign for a birth date, with its element and the date range the sign covers.",
    keywords: ["zodiac sign", "astrology sign", "star sign"],
    worksWith: ["none"],
    placeholder: "YYYY-MM-DD",
    run: (s) => {
      const signs: [string, string, [number, number], [number, number]][] = [
        ["Capricorn", "Earth", [12, 22], [1, 19]],
        ["Aquarius", "Air", [1, 20], [2, 18]],
        ["Pisces", "Water", [2, 19], [3, 20]],
        ["Aries", "Fire", [3, 21], [4, 19]],
        ["Taurus", "Earth", [4, 20], [5, 20]],
        ["Gemini", "Air", [5, 21], [6, 20]],
        ["Cancer", "Water", [6, 21], [7, 22]],
        ["Leo", "Fire", [7, 23], [8, 22]],
        ["Virgo", "Earth", [8, 23], [9, 22]],
        ["Libra", "Air", [9, 23], [10, 22]],
        ["Scorpio", "Water", [10, 23], [11, 21]],
        ["Sagittarius", "Fire", [11, 22], [12, 21]],
      ];
      const fmt = ([m, d]: [number, number]) => new Date(2001, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const m = l.trim().match(/^\d{4}-(\d{1,2})-(\d{1,2})/) ?? l.trim().match(/^(\d{1,2})[-/](\d{1,2})$/);
          if (!m) return `${l.trim()}  →  use YYYY-MM-DD`;
          const month = l.trim().includes("-") && l.trim().length > 5 ? Number(m[1]) : Number(m[1]);
          const day = Number(m[2]);
          const md = month * 100 + day;
          for (const [name, el, [sm, sd], [em, ed]] of signs) {
            const startMd = sm * 100 + sd;
            const endMd = em * 100 + ed;
            const inRange = startMd <= endMd ? md >= startMd && md <= endMd : md >= startMd || md <= endMd;
            if (inRange) return `${l.trim()}  →  ${name} (${el}) · ${fmt([sm, sd])} – ${fmt([em, ed])}`;
          }
          return `${l.trim()}  →  could not determine`;
        })
        .join("\n");
    },
  }),

  textTool("screen-calculator", "Screen Calculator", "utilities", {
    tagline: "PPI, pixel size and physical dimensions for a display.", 
    summary: "Work out pixels per inch, pixel pitch and physical width/height from a diagonal and resolution.",
    keywords: ["ppi calculator", "screen size", "pixel density"],
    worksWith: ["none"],
    options: [num("diag", "Diagonal (inches)", 27), num("width", "Width (px)", 3840), num("height", "Height (px)", 2160)],
    run: (_, o) => {
      const diag = Number(o.diag);
      const w = Number(o.width);
      const h = Number(o.height);
      if (!(diag > 0) || !(w > 0) || !(h > 0)) return "Enter a diagonal and a resolution.";
      const ppi = Math.sqrt(w * w + h * h) / diag;
      const ratio = w / h;
      const physW = (diag * ratio) / Math.sqrt(ratio * ratio + 1);
      const physH = diag / Math.sqrt(ratio * ratio + 1);
      return `Pixel density   ${ppi.toFixed(1)} ppi\nPixel pitch     ${(25.4 / ppi).toFixed(3)} mm\nPhysical size   ${(physW * 2.54).toFixed(1)} × ${(physH * 2.54).toFixed(1)} cm  (${physW.toFixed(1)}" × ${physH.toFixed(1)}")\nAspect ratio    ${ratio.toFixed(3)} : 1`;
    },
  }),

  textTool("paint-calculator", "Paint Calculator", "utilities", {
    tagline: "How many litres of paint a room needs.", 
    summary: "Estimate paint needed from wall area, coats and coverage, with the cost at your price per litre.",
    keywords: ["paint calculator", "litres of paint", "room painting"],
    worksWith: ["none"],
    options: [num("area", "Wall area (m²)", 40), num("coats", "Coats", 2, { min: 1, max: 5 }), num("coverage", "Coverage per litre (m²)", 10), num("price", "Price per litre", 18)],
    run: (_, o) => {
      const litres = (Number(o.area) * Number(o.coats)) / Math.max(0.1, Number(o.coverage));
      const tins = Math.ceil(litres);
      return `Paint needed   ${litres.toFixed(2)} litres\nBuy            ${tins} litre${tins === 1 ? "" : "s"} (rounded up)\nEstimated cost ${money(tins * Number(o.price))} at ${money(Number(o.price))}/litre`;
    },
  }),

  textTool("tile-calculator", "Tile Calculator", "utilities", {
    tagline: "Tiles needed for a floor or wall, with waste.", 
    summary: "Calculate how many tiles a job needs from the area, tile size and a waste allowance, plus boxes.",
    keywords: ["tile calculator", "floor tiles", "how many tiles"],
    worksWith: ["none"],
    options: [num("area", "Area (m²)", 12), num("tileW", "Tile width (cm)", 60), num("tileH", "Tile height (cm)", 60), num("waste", "Waste allowance %", 10), num("perBox", "Tiles per box", 4)],
    run: (_, o) => {
      const area = Number(o.area);
      const tileArea = (Number(o.tileW) / 100) * (Number(o.tileH) / 100);
      if (!(area > 0) || !(tileArea > 0)) return "Enter an area and tile size.";
      const needed = Math.ceil((area / tileArea) * (1 + Number(o.waste ?? 0) / 100));
      const boxes = Math.ceil(needed / Math.max(1, Number(o.perBox ?? 1)));
      return `Tiles needed  ${needed} (including ${o.waste}% waste)\nBoxes         ${boxes} at ${o.perBox} tiles/box\nYou will have ${boxes * Number(o.perBox) - needed} spare tiles`;
    },
  }),

  textTool("gpa-calculator", "GPA Calculator", "utilities", {
    tagline: "Credit-weighted GPA from a list of courses.", 
    summary: "Calculate a credit-weighted GPA (4.0 scale) from lines like “Math | 3 | A”. A+ counts as 4.0, as most schools cap it.",
    keywords: ["gpa calculator", "grade point average"],
    worksWith: ["none"],
    placeholder: "Math | 3 | A\nHistory | 2 | B+",
    run: (s) => {
      const scale: Record<string, number> = { "A+": 4.0, A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "B-": 2.7, "C+": 2.3, C: 2.0, "C-": 1.7, "D+": 1.3, D: 1.0, "D-": 0.7, F: 0 };
      let credits = 0;
      let points = 0;
      const rows: string[] = [];
      for (const line of s.split("\n")) {
        if (!line.trim()) continue;
        const parts = line.split("|").map((x) => x.trim());
        if (parts.length < 3) { rows.push(`${line.trim()}  →  use Name | credits | grade`); continue; }
        const cr = Number(parts[1]);
        let grade = parts[2].toUpperCase();
        let val = scale[grade];
        if (val === undefined) {
          const n = Number(grade);
          if (Number.isFinite(n) && n >= 0 && n <= 4) val = n;
        }
        if (!Number.isFinite(cr) || cr <= 0 || val === undefined) { rows.push(`${line.trim()}  →  could not read grade or credits`); continue; }
        credits += cr;
        points += cr * val;
        rows.push(`${parts[0].padEnd(18)} ${cr}cr  ${grade}  (${val.toFixed(1)})`);
      }
      rows.push("", `Total credits  ${credits}`, `GPA            ${credits ? (points / credits).toFixed(2) : "—"} / 4.0`);
      return rows.join("\n");
    },
  }),

  textTool("grade-calculator", "Grade Calculator", "utilities", {
    tagline: "Marks to percentage, letter grade and pass/fail.", 
    summary: "Turn marks obtained and total marks into a percentage, letter grade and GPA, checked against your pass mark.",
    keywords: ["grade calculator", "percentage calculator", "marks calculator"],
    worksWith: ["none"],
    options: [num("obtained", "Marks obtained", 348), num("total", "Total marks", 400), num("pass", "Pass mark %", 40)],
    run: (_, o) => {
      const total = Number(o.total);
      if (!(total > 0)) return "Total marks must be above zero.";
      const pct = (Number(o.obtained) / total) * 100;
      const letter = pct >= 90 ? "A+" : pct >= 85 ? "A" : pct >= 80 ? "A-" : pct >= 75 ? "B+" : pct >= 70 ? "B" : pct >= 65 ? "B-" : pct >= 60 ? "C+" : pct >= 55 ? "C" : pct >= 50 ? "C-" : pct >= 45 ? "D" : pct >= 40 ? "E" : "F";
      const gpa = pct >= 90 ? 4.0 : pct >= 80 ? 3.7 : pct >= 70 ? 3.0 : pct >= 60 ? 2.7 : pct >= 50 ? 2.3 : pct >= 40 ? 2.0 : 1.0;
      return `Percentage   ${pct.toFixed(2)}%\nGrade        ${letter}\nGPA (4.0)    ${gpa}\nResult       ${pct >= Number(o.pass) ? "Pass" : "Fail"} (pass mark ${o.pass}%)\nMarks needed ${pct >= Number(o.pass) ? "—" : Math.ceil((Number(o.pass) / 100) * total - Number(o.obtained)) + " more marks to pass"}`;
    },
  }),

  textTool("pace-calculator", "Running Pace Calculator", "utilities", {
    tagline: "Find your time, pace or distance for a run.", 
    summary: "Calculate running pace per kilometre, finish time or distance from the other two, plus speed in km/h and mph.",
    keywords: ["pace calculator", "running pace", "finish time"],
    worksWith: ["none"],
    options: [
      sel("mode", "Find", "pace", [["pace", "Pace"], ["time", "Time"], ["distance", "Distance"]]),
      num("distance", "Distance (km)", 10),
      txt("time", "Time (H:MM:SS)", "52:30"),
      txt("pace", "Pace per km (M:SS)", "5:15"),
    ],
    run: (_, o) => {
      const parseT = (v: string): number | null => {
        const parts = String(v).trim().split(":").map(Number);
        if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        return null;
      };
      const fmtT = (sec: number): string => {
        const s = Math.round(sec);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
      };
      const dist = Number(o.distance);
      let paceSec = parseT(o.pace);
      let timeSec = parseT(o.time);
      if (o.mode === "pace") {
        if (!(dist > 0) || !timeSec) return "Enter a distance and a time like 52:30.";
        paceSec = timeSec / dist;
      } else if (o.mode === "time") {
        if (!(dist > 0) || !paceSec) return "Enter a distance and a pace like 5:15 per km.";
        timeSec = paceSec * dist;
      } else {
        if (!paceSec || !timeSec) return "Enter a pace and a time.";
        return `Distance  ${(timeSec / paceSec).toFixed(2)} km`;
      }
      const speedKmh = 3600 / paceSec;
      return `Pace      ${fmtT(paceSec)} /km\nTime      ${fmtT(timeSec)}\nDistance  ${dist} km\nSpeed     ${speedKmh.toFixed(2)} km/h · ${(speedKmh * 0.621371).toFixed(2)} mph`;
    },
  }),

  textTool("water-intake", "Water Intake Calculator", "utilities", {
    tagline: "Daily water target from body weight and activity.", 
    summary: "Estimate daily water intake from weight, exercise and climate, shown in litres and glasses.",
    keywords: ["water intake", "how much water", "daily hydration"],
    worksWith: ["none"],
    options: [num("weight", "Weight (kg)", 70), num("exercise", "Exercise (minutes/day)", 30), sel("climate", "Climate", "temperate", [["temperate", "Temperate"], ["hot", "Hot / humid"]])],
    run: (_, o) => {
      const w = Number(o.weight);
      if (!(w > 0)) return "Enter your weight in kilograms.";
      let ml = w * 35 + Math.max(0, Number(o.exercise)) * 12;
      if (o.climate === "hot") ml *= 1.15;
      return `Water target  ${Math.round(ml)} ml (${(ml / 1000).toFixed(2)} litres)\nThat's about   ${(ml / 250).toFixed(1)} glasses of 250 ml\n\nRule used: 35 ml per kg, +12 ml per exercise minute${o.climate === "hot" ? ", +15% for heat" : ""}.`;
    },
  }),

  textTool("sleep-calculator", "Sleep Calculator", "utilities", {
    tagline: "Bedtimes and wake times in 90-minute cycles.", 
    summary: "Given a wake-up time, see what bedtimes give whole sleep cycles — or work backwards from bedtime to wake-up times.",
    keywords: ["sleep calculator", "bedtime calculator", "sleep cycle"],
    worksWith: ["none"],
    options: [
      sel("mode", "You know your…", "wake", [["wake", "Wake-up time"], ["sleep", "Bedtime"]]),
      txt("time", "Time (HH:MM)", "07:00"),
      num("latency", "Time to fall asleep (min)", 14, { min: 0, max: 120 }),
    ],
    run: (_, o) => {
      const m = String(o.time).match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return "Use a 24-hour time like 07:00 or 23:30.";
      const base = Number(m[1]) * 60 + Number(m[2]);
      const latency = Number(o.latency ?? 14);
      const fmt = (mins: number): string => {
        const t = ((mins % 1440) + 1440) % 1440;
        const h24 = Math.floor(t / 60);
        const mm = t % 60;
        const ampm = h24 >= 12 ? "PM" : "AM";
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
      };
      const rows: string[] = [];
      for (let cycles = 6; cycles >= 3; cycles--) {
        const sleepMins = cycles * 90;
        if (o.mode === "wake") rows.push(`${String(cycles).padEnd(2)} cycles (${(sleepMins / 60).toFixed(1)}h sleep)  →  fall asleep ${fmt(base - sleepMins - latency)} · in bed ${fmt(base - sleepMins - latency - 0)}`.replace(" · in bed " + fmt(base - sleepMins - latency), ""));
        else rows.push(`${String(cycles).padEnd(2)} cycles (${(sleepMins / 60).toFixed(1)}h sleep)  →  wake at ${fmt(base + latency + sleepMins)}`);
      }
      const head = o.mode === "wake" ? `To wake at ${o.time}, get into bed (before falling asleep) at:` : `If you fall asleep at ${o.time}:`;
      return `${head}\n\n${rows.join("\n")}\n\nAssumes ${latency} minutes to fall asleep and 90-minute cycles.`;
    },
  }),

  textTool("gcd-lcm", "GCD & LCM Calculator", "utilities", {
    tagline: "Greatest common divisor and least common multiple.", 
    summary: "Find the GCD and LCM of pairs of numbers, one pair per line, with prime factorisations.",
    keywords: ["gcd calculator", "lcm calculator", "greatest common divisor"],
    worksWith: ["none"],
    placeholder: "24, 36",
    run: (s) => {
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      const factor = (n: number): string => {
        let v = Math.abs(n);
        if (v < 2) return String(n);
        const parts: string[] = [];
        for (let p = 2; p * p <= v; p++) {
          if (v % p === 0) {
            let c = 0;
            while (v % p === 0) { v /= p; c++; }
            parts.push(c > 1 ? `${p}^${c}` : String(p));
          }
        }
        if (v > 1) parts.push(String(v));
        return parts.join(" × ");
      };
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const nums = l.split(/[,\s]+/).filter(Boolean).map(Number);
          if (nums.length < 2 || nums.some((n) => !Number.isInteger(n))) return `${l.trim()}  →  enter two whole numbers like 24, 36`;
          const [a, b] = nums;
          const g = gcd(Math.abs(a), Math.abs(b));
          const lcm = g === 0 ? 0 : Math.abs(a * b) / g;
          return `${a} and ${b}\n  GCD ${g} (${factor(g)})\n  LCM ${lcm}\n  ${a} = ${factor(a)} · ${b} = ${factor(b)}`;
        })
        .join("\n\n");
    },
  }),

  textTool("prime-checker", "Prime Checker", "utilities", {
    tagline: "Is it prime? Full factorisation either way.", 
    summary: "Check whether numbers are prime and print their prime factorisation. Handles numbers up to about a quadrillion by trial division.",
    keywords: ["prime checker", "is prime", "prime factors"],
    worksWith: ["none"],
    placeholder: "17\n221",
    run: (s) => {
      const factorise = (n0: number): string => {
        let v = n0;
        const parts: string[] = [];
        for (let p = 2; p * p <= v; p += p === 2 ? 1 : 2) {
          if (v % p === 0) {
            let c = 0;
            while (v % p === 0) { v /= p; c++; }
            parts.push(c > 1 ? `${p}^${c}` : String(p));
          }
        }
        if (v > 1) parts.push(String(v));
        return parts.join(" × ");
      };
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const n = Number(l.trim());
          if (!Number.isInteger(n)) return `${l.trim()}  →  enter a whole number`;
          if (n < 2) return `${n}  →  neither prime nor composite`;
          if (n > 1e12) return `${n}  →  too large here (over 10^12)`;
          const f = factorise(n);
          return f.includes("×") || f.includes("^") ? `${n}  →  composite = ${f}` : `${n}  →  prime`;
        })
        .join("\n");
    },
  }),

  textTool("divisors-calculator", "Divisors Calculator", "utilities", {
    tagline: "Every divisor of a number, counted and listed.", 
    summary: "List all divisors of whole numbers, one per line, with the divisor count and whether the number is perfect or abundant.",
    keywords: ["divisors", "factors calculator", "divisor count"],
    worksWith: ["none"],
    placeholder: "28",
    run: (s) => {
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const n = Number(l.trim());
          if (!Number.isInteger(n) || n <= 0) return `${l.trim()}  →  enter a positive whole number`;
          const small: number[] = [];
          const large: number[] = [];
          for (let d = 1; d * d <= n; d++) {
            if (n % d === 0) {
              small.push(d);
              if (d * d !== n) large.push(n / d);
            }
          }
          const all = [...small, ...large.reverse()];
          const sumProper = all.slice(0, -1).reduce((a, b) => a + b, 0);
          const kind = sumProper === n ? "perfect" : sumProper > n ? "abundant" : "deficient";
          const shown = all.length > 60 ? `${all.slice(0, 60).join(", ")}, …` : all.join(", ");
          return `${n}  →  ${all.length} divisors: ${shown}\n  Sum of proper divisors ${sumProper} (${kind})`;
        })
        .join("\n");
    },
  }),

  genTool("fibonacci-generator", "Fibonacci Generator", "utilities", {
    tagline: "The Fibonacci sequence to any length.", 
    summary: "Generate the first N Fibonacci numbers, inline or one per line.",
    keywords: ["fibonacci", "fibonacci sequence"],
    worksWith: ["none"],
    options: [num("count", "How many", 20, { min: 1, max: 500 }), sel("sep", "Separator", "space", [["space", "Spaces"], ["newline", "New lines"], ["comma", "Commas"]])],
    generate: (o) => {
      const n = Number(o.count);
      const seq: bigint[] = [];
      let a = 0n;
      let b = 1n;
      for (let i = 0; i < n; i++) {
        seq.push(a);
        [a, b] = [b, a + b];
      }
      const sep = o.sep === "newline" ? "\n" : o.sep === "comma" ? ", " : " ";
      return seq.join(sep);
    },
  }),

  textTool("multiplication-table", "Multiplication Table", "utilities", {
    tagline: "Times tables for any number.", 
    summary: "Print a multiplication table for each number you enter, up to a chosen multiple.",
    keywords: ["multiplication table", "times table", "7 times table"],
    worksWith: ["none"],
    options: [num("upTo", "Up to", 12, { min: 1, max: 100 })],
    placeholder: "7",
    run: (s, o) => {
      const upto = Number(o.upTo || 12);
      return s
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
          const n = Number(l.trim());
          const headTitle = `${l.trim()} times table`;
          if (!Number.isFinite(n)) return `${headTitle}\n  →  enter a number`;
          const rows = Array.from({ length: upto }, (_, i) => `${n} × ${i + 1} = ${n * (i + 1)}`);
          return [headTitle, ...rows.map((r) => "  " + r)].join("\n");
        })
        .join("\n\n");
    },
  }),

  textTool("speed-distance-time", "Speed Distance Time Calculator", "utilities", {
    tagline: "Solve any corner of the famous triangle.", 
    summary: "Find speed, distance or time from the other two, with conversions between km/h and mph.",
    keywords: ["speed distance time", "distance calculator", "speed calculator"],
    worksWith: ["none"],
    options: [
      sel("find", "Find", "speed", [["speed", "Speed"], ["distance", "Distance"], ["time", "Time"]]),
      num("distance", "Distance (km)", 120),
      num("time", "Time (hours)", 2, { step: 0.1 }),
      num("speed", "Speed (km/h)", 60),
    ],
    run: (_, o) => {
      const d = Number(o.distance);
      const t = Number(o.time);
      const v = Number(o.speed);
      const f = (n: number) => Number(n.toPrecision(8)).toLocaleString("en-US", { maximumFractionDigits: 6 });
      if (o.find === "speed") {
        if (!(t > 0)) return "Time must be above zero.";
        const s = d / t;
        return `Speed  ${f(s)} km/h  (${f(s * 0.621371)} mph)\nIn m/s   ${f(s / 3.6)}`;
      }
      if (o.find === "distance") return `Distance  ${f(v * t)} km  (${f(v * t * 0.621371)} miles)`;
      if (!(v > 0)) return "Speed must be above zero.";
      const hrs = d / v;
      return `Time  ${f(hrs)} hours (${Math.floor(hrs)}h ${String(Math.round((hrs % 1) * 60)).padStart(2, "0")}m)`;
    },
  }),

  textTool("time-duration-calculator", "Time Duration Calculator", "utilities", {
    tagline: "Add or subtract two durations like 2:30:15.", 
    summary: "Add or subtract durations written as H:MM:SS, with the result in decimal hours and total minutes.",
    keywords: ["duration calculator", "add time", "time arithmetic"],
    worksWith: ["none"],
    options: [txt("a", "First duration", "2:30:00"), sel("op", "Operation", "+", [["+", "Add"], ["-", "Subtract"]]), txt("b", "Second duration", "1:15:30")],
    run: (_, o) => {
      const parse = (v: string): number | null => {
        const parts = String(v).trim().split(":").map(Number);
        if (parts.length < 1 || parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
        if (parts.length === 1) return parts[0] * 60;
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
      };
      const a = parse(o.a);
      const b = parse(o.b);
      if (a === null || b === null) return "Use durations like 2:30:00 or 45:30 (minutes:seconds).";
      const total = o.op === "+" ? a + b : a - b;
      if (total < 0) return "The result is negative — the first duration is smaller.";
      const h = Math.floor(total / 3600);
      const m = Math.floor((total % 3600) / 60);
      const sec = Math.round(total % 60);
      return `Result      ${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}\nDecimal     ${(total / 3600).toFixed(4)} hours\nTotal       ${Math.round(total / 60)} minutes (${Math.round(total)} seconds)`;
    },
  }),

  genTool("world-clock", "World Clock", "utilities", {
    tagline: "Current time in cities around the world.", 
    summary: "See the current local time and date in major cities across every time zone, generated fresh when you open it.",
    keywords: ["world clock", "time zones", "current time"],
    worksWith: ["none"],
    generate: () => {
      const zones: [string, string][] = [
        ["UTC", "UTC"], ["New York", "America/New_York"], ["Chicago", "America/Chicago"], ["Los Angeles", "America/Los_Angeles"],
        ["London", "Europe/London"], ["Berlin", "Europe/Berlin"], ["Lagos", "Africa/Lagos"], ["Dubai", "Asia/Dubai"],
        ["Karachi", "Asia/Karachi"], ["Kolkata", "Asia/Kolkata"], ["Dhaka", "Asia/Dhaka"], ["Bangkok", "Asia/Bangkok"],
        ["Singapore", "Asia/Singapore"], ["Shanghai", "Asia/Shanghai"], ["Tokyo", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"], ["Auckland", "Pacific/Auckland"],
      ];
      const now = new Date();
      return zones
        .map(([city, tz]) => `${city.padEnd(12)} ${formatTimeInZone(now, tz)}`)
        .join("\n");
    },
  }),

  genTool("timezone-converter", "Timezone Converter", "utilities", {
    tagline: "One wall-clock time, every major zone.", 
    summary: "Take a local date and time in one time zone and see that same moment across the world's main zones, DST handled.",
    keywords: ["timezone converter", "convert time zone", "time zone conversion"],
    worksWith: ["none"],
    options: [
      txt("when", "Date and time (YYYY-MM-DDTHH:mm)", "2026-12-08T10:00"),
      sel("from", "That time is in", "Asia/Karachi", [["Asia/Karachi", "Asia/Karachi"], ["UTC", "UTC"], ["America/New_York", "America/New_York"], ["America/Los_Angeles", "America/Los_Angeles"], ["Europe/London", "Europe/London"], ["Europe/Berlin", "Europe/Berlin"], ["Asia/Dubai", "Asia/Dubai"], ["Asia/Kolkata", "Asia/Kolkata"], ["Asia/Tokyo", "Asia/Tokyo"], ["Australia/Sydney", "Australia/Sydney"]]),
    ],
    generate: (o) => {
      let instant: Date;
      try {
        instant = zonedWallTimeToDate(String(o.when), String(o.from));
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
      const zones = ["UTC", "America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Africa/Lagos", "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata", "Asia/Dhaka", "Asia/Bangkok", "Asia/Singapore", "Asia/Shanghai", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland"];
      return (`${o.when} in ${o.from}  =  ${instant.toISOString()}\n\n` + zones.map((tz) => `${tz.padEnd(22)} ${formatTimeInZone(instant, tz)}`).join("\n"));
    },
  }),

  genTool("random-date-generator", "Random Date Generator", "utilities", {
    tagline: "Random dates inside a year range.", 
    summary: "Generate random valid dates between two years — handy for test data and quizzes.",
    keywords: ["random date", "date generator"],
    worksWith: ["none"],
    options: [num("fromYear", "From year", 2000), num("toYear", "To year", 2026), num("count", "How many", 10, { min: 1, max: 200 }), sel("format", "Format", "iso", [["iso", "YYYY-MM-DD"], ["long", "Weekday, D Month YYYY"]])],
    generate: (o) => {
      const lo = Math.min(Number(o.fromYear), Number(o.toYear));
      const hi = Math.max(Number(o.fromYear), Number(o.toYear));
      const start = Date.UTC(lo, 0, 1);
      const end = Date.UTC(hi, 11, 31);
      return Array.from({ length: Number(o.count) }, () => {
        const d = new Date(start + Math.random() * (end - start));
        return o.format === "long"
          ? d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
          : d.toISOString().slice(0, 10);
      }).join("\n");
    },
  }),

  textTool("budget-calculator", "Budget Calculator (50/30/20)", "utilities", {
    tagline: "Split your income the classic way — or your way.",
    summary: "Apply the 50/30/20 budget rule (needs, wants, savings) to a monthly income with your own percentages.",
    keywords: ["budget calculator", "50 30 20 rule", "monthly budget"],
    worksWith: ["none"],
    options: [
      num("income", "Monthly income", 3000),
      num("needs", "Needs %", 50),
      num("wants", "Wants %", 30),
      num("savings", "Savings %", 20),
    ],
    run: (_, o) => {
      const inc = Number(o.income);
      const n = Number(o.needs);
      const w = Number(o.wants);
      const s = Number(o.savings);
      const sum = n + w + s;
      const warn = sum === 100 ? "" : `\nNote: percentages add up to ${sum}%, not 100%.`;
      return `Needs    ${n}%  →  ${money((inc * n) / 100)}\nWants    ${w}%  →  ${money((inc * w) / 100)}\nSavings  ${s}%  →  ${money((inc * s) / 100)}${warn}`;
    },
  }),

  textTool("gas-mark-converter", "Gas Mark Converter", "utilities", {
    tagline: "Gas mark to °C and °F for baking.", 
    summary: "Convert oven temperatures between Gas Mark, Celsius and Fahrenheit, with the full standard table.",
    keywords: ["gas mark", "oven temperature converter", "gas to celsius"],
    worksWith: ["none"],
    options: [num("gas", "Gas mark", 4, { min: 0.25, max: 9, step: 0.25 })],
    run: (_, o) => {
      const table: [number, number, number][] = [
        [0.25, 110, 225], [0.5, 120, 250], [1, 140, 275], [2, 150, 300], [3, 165, 325],
        [4, 180, 350], [5, 190, 375], [6, 200, 400], [7, 220, 425], [8, 230, 450], [9, 240, 475],
      ];
      const g = Number(o.gas);
      const exact = table.find(([t]) => Math.abs(t - g) < 1e-9);
      const nearest = table.reduce((best, row) => (Math.abs(row[0] - g) < Math.abs(best[0] - g) ? row : best), table[0]);
      const row = exact ?? nearest;
      const note = exact ? "" : ` (nearest standard setting)`;
      const linesOut = table.map(([t, c, f]) => `Gas ${String(t).padEnd(5)} ${String(c + "°C").padEnd(8)} ${f}°F${Math.abs(t - row[0]) < 1e-9 ? "  ←" : ""}`);
      return `Gas mark ${g}  =  ${row[1]}°C / ${row[2]}°F${note}\n\n${linesOut.join("\n")}`;
    },
  }),

  genTool("paper-size", "Paper Size Reference", "utilities", {
    tagline: "A and B series dimensions in mm and inches.", 
    summary: "Look up ISO paper sizes — A, B and C series plus US Letter/Legal — in millimetres and inches, with areas.",
    keywords: ["paper sizes", "a4 dimensions", "paper size chart"],
    worksWith: ["none"],
    options: [txt("search", "Search (e.g. A4, B5, letter)", "")],
    generate: (o) => {
      const rows: [string, number, number][] = [
        ["A0", 841, 1189], ["A1", 594, 841], ["A2", 420, 594], ["A3", 297, 420], ["A4", 210, 297], ["A5", 148, 210],
        ["A6", 105, 148], ["A7", 74, 105], ["A8", 52, 74], ["A9", 37, 52], ["A10", 26, 37],
        ["B0", 1000, 1414], ["B1", 707, 1000], ["B2", 500, 707], ["B3", 353, 500], ["B4", 250, 353], ["B5", 176, 250],
        ["B6", 125, 176], ["B7", 88, 125], ["B8", 62, 88], ["B9", 44, 62], ["B10", 31, 44],
        ["C0", 917, 1297], ["C1", 648, 917], ["C2", 458, 648], ["C3", 324, 458], ["C4", 229, 324], ["C5", 162, 229],
        ["C6", 114, 162], ["C7", 81, 114], ["C8", 57, 81], ["C9", 40, 57], ["C10", 28, 40],
        ["Letter", 216, 279], ["Legal", 216, 356], ["Tabloid", 279, 432],
      ];
      const q = String(o.search ?? "").trim().toLowerCase();
      const hits = rows.filter(([n]) => !q || n.toLowerCase().includes(q));
      if (!hits.length) return "No paper sizes match that search.";
      return hits.map(([n, w, h]) => `${n.padEnd(8)} ${String(w).padStart(4)} × ${String(h).padEnd(4)} mm   ${(w / 25.4).toFixed(2)} × ${(h / 25.4).toFixed(2)} in   ${((w * h) / 1e6).toFixed(3)} m²`).join("\n");
    },
  }),

  textTool("dog-age-calculator", "Dog Age Calculator", "utilities", {
    tagline: "Human years to dog years, both ways.", 
    summary: "Convert between human and dog years with the common veterinary approximation (15 for year one, +9 for year two, +5 after).",
    keywords: ["dog age calculator", "human years to dog years"],
    worksWith: ["none"],
    options: [sel("mode", "Direction", "toDog", [["toDog", "Human years → Dog years"], ["toHuman", "Dog years → Human years"]]), num("years", "Years", 3, { step: 0.5 })],
    run: (_, o) => {
      const y = Number(o.years);
      if (!(y >= 0)) return "Enter a non-negative number of years.";
      const f = (n: number) => Number(n.toPrecision(6)).toString();
      if (o.mode === "toDog") {
        const dog = y <= 1 ? y * 15 : y <= 2 ? 15 + (y - 1) * 9 : 24 + (y - 2) * 5;
        return `${f(y)} human years ≈ ${f(dog)} dog years`;
      }
      const human = y <= 15 ? y / 15 : y <= 24 ? 1 + (y - 15) / 9 : 2 + (y - 24) / 5;
      return `${f(y)} dog years ≈ ${f(human)} human years`;
    },
  }),

  textTool("bmr-tdee-calculator", "BMR & TDEE Calculator", "utilities", {
    tagline: "Basal metabolic rate and daily calorie needs.", 
    summary: "Calculate basal metabolic rate with the Mifflin–St Jeor equation and total daily energy expenditure at five activity levels.",
    keywords: ["bmr calculator", "tdee calculator", "daily calories"],
    worksWith: ["none"],
    options: [
      sel("sex", "Sex", "male", [["male", "Male"], ["female", "Female"]]),
      num("weight", "Weight (kg)", 75),
      num("height", "Height (cm)", 178),
      num("age", "Age", 30),
    ],
    run: (_, o) => {
      const w = Number(o.weight);
      const h = Number(o.height);
      const a = Number(o.age);
      const bmr = 10 * w + 6.25 * h - 5 * a + (o.sex === "male" ? 5 : -161);
      if (!Number.isFinite(bmr) || bmr <= 0) return "Enter a sensible weight, height and age.";
      const levels: [string, number][] = [["Sedentary (little exercise)", 1.2], ["Light (1–3 days/week)", 1.375], ["Moderate (3–5 days/week)", 1.55], ["Very active (6–7 days/week)", 1.725], ["Extra active (athlete)", 1.9]];
      return `BMR (at rest)   ${Math.round(bmr)} kcal/day\n\n${levels.map(([n, m]) => `${n.padEnd(30)} ${Math.round(bmr * m)} kcal`).join("\n")}`;
    },
  }),

  textTool("body-fat-calculator", "Body Fat Calculator", "utilities", {
    tagline: "US Navy tape-test estimate from circumferences.", 
    summary: "Estimate body fat percentage with the US Navy circumference method from height, neck, waist (and hip for women) measurements.",
    keywords: ["body fat percentage", "body fat calculator", "navy method"],
    worksWith: ["none"],
    options: [
      sel("sex", "Sex", "male", [["male", "Male"], ["female", "Female"]]),
      num("height", "Height (cm)", 178),
      num("neck", "Neck (cm)", 38),
      num("waist", "Waist (cm)", 84),
      num("hip", "Hip (cm, women only)", 96),
    ],
    run: (_, o) => {
      const toIn = (cm: number) => cm / 2.54;
      const height = toIn(Number(o.height));
      const neck = toIn(Number(o.neck));
      const waist = toIn(Number(o.waist));
      const female = o.sex === "female";
      let bf: number;
      if (female) {
        const hip = toIn(Number(o.hip));
        const denom = waist + hip - neck;
        if (denom <= 0 || height <= 0) return "Check the hip, waist and neck measurements.";
        bf = 495 / (1.29579 - 0.35004 * Math.log10(denom) + 0.221 * Math.log10(height)) - 450;
      } else {
        const denom = waist - neck;
        if (denom <= 0 || height <= 0) return "Waist must be larger than neck for this formula.";
        bf = 495 / (1.0324 - 0.19077 * Math.log10(denom) + 0.15456 * Math.log10(height)) - 450;
      }
      const band = female
        ? bf < 10 ? "below essential range" : bf <= 13 ? "essential" : bf <= 20 ? "athletes" : bf <= 24 ? "fitness" : bf <= 31 ? "average" : "obese range"
        : bf < 2 ? "below essential range" : bf <= 5 ? "essential" : bf <= 13 ? "athletes" : bf <= 17 ? "fitness" : bf <= 24 ? "average" : "obese range";
      return `Body fat   ${bf.toFixed(1)}%\nCategory   ${band} (ACE ranges)\n\nEstimate from the US Navy tape method. Hydration and measurement placement shift the result, so treat it as a guide.`;
    },
  }),

  textTool("ideal-weight", "Ideal Weight Calculator", "utilities", {
    tagline: "Devine formula weight for your height.", 
    summary: "Estimate ideal body weight for a height using the Devine formula, with a ±10% healthy range.",
    keywords: ["ideal weight", "devine formula", "healthy weight calculator"],
    worksWith: ["none"],
    options: [sel("sex", "Sex", "male", [["male", "Male"], ["female", "Female"]]), num("height", "Height (cm)", 178)],
    run: (_, o) => {
      const inches = Number(o.height) / 2.54;
      const over = inches - 60;
      const base = o.sex === "male" ? 50 : 45.5;
      const kg = base + 2.3 * over;
      const bmiWeight = 21.7 * Math.pow(inches * 0.0254, 2);
      return `Devine ideal weight   ${kg.toFixed(1)} kg\nHealthy range (±10%)  ${(kg * 0.9).toFixed(1)} – ${(kg * 1.1).toFixed(1)} kg\nBMI 21.7 weight       ${bmiWeight.toFixed(1)} kg\n\nThe Devine formula came from drug dosing and is a rough guide, not a health verdict.`;
    },
  }),

  textTool("amortization-calculator", "Amortization Calculator", "utilities", {
    tagline: "Year-by-year principal vs interest on a loan.", 
    summary: "Build an amortization schedule for a fixed-rate loan: yearly principal and interest paid, with a running balance.",
    keywords: ["amortization", "amortization schedule", "loan schedule"],
    worksWith: ["none"],
    options: [
      num("principal", "Loan amount", 250000),
      num("rate", "Annual rate %", 6.5),
      num("years", "Term (years)", 30),
      num("extra", "Extra monthly payment", 0),
    ],
    run: (_, o) => {
      const P = Number(o.principal);
      const r = Number(o.rate) / 100 / 12;
      const n = Math.round(Number(o.years)) * 12;
      const extra = Math.max(0, Number(o.extra ?? 0));
      if (!(P > 0) || !(n > 0)) return "Enter a loan amount and term.";
      const base = r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
      const pay = base + extra;
      let bal = P;
      let totalInterest = 0;
      let months = 0;
      const rows: string[] = ["Year   Principal paid   Interest paid   Balance"];
      for (let y = 1; months < n && bal > 0.005 && y <= Math.round(Number(o.years)) + 1; y++) {
        let yPrin = 0;
        let yInt = 0;
        for (let m = 0; m < 12 && bal > 0.005 && months < n; m++) {
          const interest = bal * r;
          const prin = Math.min(bal, pay - interest);
          bal -= prin;
          yPrin += prin;
          yInt += interest;
          totalInterest += interest;
          months++;
        }
        rows.push(`${String(y).padEnd(6)} ${money(yPrin).padStart(15)}  ${money(yInt).padStart(13)}  ${money(Math.max(0, bal))}`);
        if (months >= n) break;
      }
      return `Monthly payment   ${money(base)}${extra ? ` + ${money(extra)} extra = ${money(pay)}` : ""}\nTotal interest    ${money(totalInterest)}\nTotal paid        ${money(P + totalInterest)}\nPaid off in       ${Math.ceil(months / 12)} years (${months} payments)\n\n${rows.join("\n")}`;
    },
  }),

  textTool("percentage-change", "Percentage Change", "utilities", {
    tagline: "How much bigger or smaller is one number?",
    summary: "Calculate the percentage change from a base value to a new value — up, down, or flat.",
    keywords: ["percentage change", "percent increase", "percent decrease", "growth rate"],
    worksWith: ["text"],
    options: [num("from", "From (old value)", 100), num("to", "To (new value)", 150)],
    run: (_s, o) => {
      const from = Number(o.from) || 0;
      const to = Number(o.to) || 0;
      const pct = from === 0 ? (to > 0 ? 100 : 0) : ((to - from) / from) * 100;
      const sign = pct > 0 ? "+" : "";
      return [
        `Change         ${sign}${pct.toFixed(2)}%`,
        `From           ${money(from)}`,
        `To             ${money(to)}`,
        `Difference    ${(to - from).toFixed(2)}`,
      ].join("\n");
    },
  }),

  textTool("percentile-calculator", "Percentile Calculator", "utilities", {
    tagline: "Where does a value rank in a list?",
    summary: "Find the percentile rank of a value inside a list of numbers you provide.",
    keywords: ["percentile", "percentile rank", "statistics", "data analysis"],
    worksWith: ["text"],
    options: [txt("values", "Values (comma separated)", "1,2,3,4,5"), txt("value", "Value to rank", "3"), num("p", "Percentile %", 50, { min: 0, max: 100 })],
    run: (s, o) => {
      const nums = s.split(/[\s,]+/).map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
      const target = Number(o.value) || 0;
      const below = nums.filter((n) => n < target).length;
      const rank = nums.length ? (below / nums.length) * 100 : 0;
      return [
        `Value         ${target}`,
        `Percentile    ${rank.toFixed(1)}th`,
        `Values        ${nums.join(", ")}`,
        `Below         ${below} of ${nums.length}`,
      ].join("\n");
    },
  }),

  textTool("standard-deviation", "Standard Deviation", "utilities", {
    tagline: "Spread of a data set in one number.",
    summary: "Calculate mean, standard deviation, variance and range for any comma-separated list of numbers.",
    keywords: ["standard deviation", "stdev", "statistics", "data set"],
    worksWith: ["text"],
    options: [txt("values", "Values (comma separated)", "2,4,4,4,5,5,7,9")],
    run: (s) => {
      const nums = s.split(/[\s,]+/).map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
      if (nums.length < 2) return "Enter at least two numbers.";
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const variance = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (nums.length - 1);
      const sd = Math.sqrt(variance);
      const sorted = [...nums].sort((a, b) => a - b);
      const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : 0;
      return [
        `Values        ${nums.join(", ")}`,
        `Count         ${nums.length}`,
        `Mean          ${mean.toFixed(4)}`,
        `Variance      ${variance.toFixed(4)}`,
        `Std dev       ${sd.toFixed(4)}`,
        `Median        ${median}`,
        `Range         ${sorted[sorted.length - 1] - sorted[0]}`,
      ].join("\n");
    },
  }),

  textTool("statistics-calculator", "Statistics Calculator", "utilities", {
    tagline: "Mean, median, mode, range and more.",
    summary: "Run a full descriptive-statistics pass over any list of numbers: count, sum, mean, median, mode, stdev and range.",
    keywords: ["statistics", "mean median mode", "descriptive stats", "data"],
    worksWith: ["text"],
    options: [txt("values", "Values (comma separated)", "4,8,15,16,23,42")],
    run: (s) => {
      const nums = s.split(/[\s,]+/).map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
      if (!nums.length) return "Enter at least one number.";
      const sorted = [...nums].sort((a, b) => a - b);
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : 0;
      const counts = new Map<string, number>();
      for (const n of nums) { const k = String(n); counts.set(k, (counts.get(k) ?? 0) + 1); }
      let best = 0; let bestKey = "";
      for (const [k, v] of counts) if (v > best) { best = v; bestKey = k; }
      const mode = best > 1 ? bestKey : "n/a";
      const variance = nums.length > 1 ? nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (nums.length - 1) : 0;
      return [
        `Count         ${nums.length}`,
        `Sum           ${sum}`,
        `Mean          ${mean.toFixed(4)}`,
        `Median        ${median}`,
        `Mode          ${mode}`,
        `Std dev       ${Math.sqrt(variance).toFixed(4)}`,
        `Min           ${sorted[0]}`,
        `Max           ${sorted[sorted.length - 1]}`,
        `Range         ${sorted[sorted.length - 1] - sorted[0]}`,
      ].join("\n");
    },
  }),

  textTool("weighted-average", "Weighted Average", "utilities", {
    tagline: "Average with real-world weights.",
    summary: "Compute a weighted mean from values and weights you provide.",
    keywords: ["weighted average", "weighted mean", "weighted average calculator"],
    worksWith: ["text"],
    options: [txt("items", "Items (value:weight, one per line)", "80:2\n90:3")],
    run: (s) => {
      const items = s.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
        const i = l.indexOf(":");
        const v = Number(i >= 0 ? l.slice(0, i) : l);
        const w = Number(i >= 0 ? l.slice(i + 1) : 1) || 1;
        return { v, w };
      }).filter((x) => !Number.isNaN(x.v));
      const totalW = items.reduce((a, b) => a + b.w, 0);
      if (!items.length || !totalW) return "Add items as value:weight, one per line.";
      const avg = items.reduce((a, b) => a + b.v * b.w, 0) / totalW;
      const rows = items.map((x, i) => `  ${i + 1}. ${x.v} x ${x.w}`);
      return [
        `Weighted avg  ${avg.toFixed(2)}`,
        `Items         ${items.length}`,
        `Weight total  ${totalW}`,
        ...rows,
      ].join("\n");
    },
  }),

  textTool("probability-calculator", "Probability Calculator", "utilities", {
    tagline: "Odds, chance and expected value.",
    summary: "Work out probability from counts, plus expected value from bets with payouts.",
    keywords: ["probability", "chance", "odds", "expected value", "statistics"],
    worksWith: ["text"],
    options: [num("successes", "Successes", 3, { min: 0 }), num("trials", "Trials", 10, { min: 1, max: 100000 }), num("payout", "Payout per win (net)", 50, { min: 0 }), num("stake", "Stake per trial", 1, { min: 0 })],
    run: (_s, o) => {
      const s = Number(o.successes);
      const n = Number(o.trials);
      const payout = Number(o.payout);
      const stake = Number(o.stake);
      const p = n ? s / n : 0;
      const expected = p * payout - stake;
      const pct = p * 100;
      return [
        `Probability   ${pct.toFixed(2)}%`,
        `Successes     ${s} of ${n}`,
        `Expected value ${expected.toFixed(2)} ${expected >= 0 ? "in your favour" : "against you"}`,
        `Fair payout   ${(stake / Math.max(0.0001, p)).toFixed(2)} for a ${pct.toFixed(2)}% shot`,
      ].join("\n");
    },
  }),

  textTool("mortgage-calculator", "Mortgage Calculator", "utilities", {
    tagline: "Monthly payment, interest and payoff schedule.",
    summary: "Estimate a fixed-rate mortgage payment, total interest and the year-by-year payoff schedule.",
    keywords: ["mortgage", "home loan", "monthly payment", "emi mortgage"],
    worksWith: ["text"],
    options: [num("principal", "Loan amount", 250000), num("rate", "Annual rate %", 6.5), num("years", "Term (years)", 30)],
    run: (_s, o) => {
      const P = Number(o.principal);
      const r = Number(o.rate) / 100 / 12;
      const n = Math.round(Number(o.years)) * 12;
      const pay = r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
      const rows: string[] = ["Year   Principal   Interest   Balance"];
      let bal = P;
      let months = 0;
      let totalInterest = 0;
      for (let y = 1; y <= Math.ceil(n / 12); y++) {
        let yP = 0;
        let yI = 0;
        for (let m = 0; m < 12 && months < n; m++) {
          const interest = bal * r;
          const prin = Math.min(bal, pay - interest);
          bal -= prin;
          yP += prin;
          yI += interest;
          totalInterest += interest;
          months++;
        }
        rows.push(`${String(y).padStart(4)}   ${money(yP)}   ${money(yI)}   ${money(Math.max(0, bal))}`);
      }
      return [
        `Monthly payment   ${money(pay)}`,
        `Total interest    ${money(totalInterest)}`,
        `Total paid        ${money(pay * n)}`,
        `Payoff           ${Math.ceil(n / 12)} years`,
        ``,
        rows.join("\n"),
      ].join("\n");
    },
  }),

  textTool("emi-calculator", "EMI Calculator", "utilities", {
    tagline: "Equated monthly instalment for any loan.",
    summary: "Compute the fixed monthly payment for a loan from principal, annual rate and term.",
    keywords: ["emi", "equated monthly installment", "loan payment", "monthly payment"],
    worksWith: ["text"],
    options: [num("principal", "Loan amount", 10000), num("rate", "Annual rate %", 12), num("years", "Term (years)", 2)],
    run: (_s, o) => {
      const P = Number(o.principal);
      const r = Number(o.rate) / 100 / 12;
      const n = Math.round(Number(o.years)) * 12;
      const pay = r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
      const total = pay * n;
      return [
        `EMI              ${money(pay)}`,
        `Total payable   ${money(total)}`,
        `Total interest  ${money(total - P)}`,
        `Tenure          ${Math.round(n)} months`,
      ].join("\n");
    },
  }),

  textTool("cagr-calculator", "CAGR Calculator", "utilities", {
    tagline: "Compound annual growth rate.",
    summary: "Work out the compound annual growth rate from start value, end value and period.",
    keywords: ["cagr", "compound annual growth", "growth rate", "finance"],
    worksWith: ["text"],
    options: [num("start", "Start value", 100), num("end", "End value", 200), num("years", "Years", 5)],
    run: (_s, o) => {
      const years = Number(o.years) || 1;
      const start = Number(o.start);
      const end = Number(o.end);
      const cagr = years === 0 ? 0 : Math.pow(end / start, 1 / years) - 1;
      const simple = years === 0 ? 0 : ((end - start) / start) / years;
      return [
        `CAGR            ${(cagr * 100).toFixed(2)}%`,
        `Simple growth   ${(simple * 100).toFixed(2)}%`,
        `Over ${years} years: ${start} → ${end}`,
      ].join("\n");
    },
  }),

  textTool("savings-goal", "Savings Goal Calculator", "utilities", {
    tagline: "How much to save each month.",
    summary: "Work out the monthly savings needed to hit a target future value, given current balance and return.",
    keywords: ["savings goal", "savings calculator", "future value", "retirement"],
    worksWith: ["text"],
    options: [num("target", "Target balance", 1000000), num("current", "Current balance", 0), num("rate", "Return % (annual)", 7, { min: -20, max: 20 }), num("years", "Years to go", 20, { min: 1, max: 60 })],
    run: (_s, o) => {
      const target = Number(o.target);
      const current = Number(o.current);
      const annual = Number(o.rate) / 100;
      const months = Number(o.years) * 12;
      const r = annual / 12;
      const fv = current * Math.pow(1 + r, months);
      const need = fv > 0 ? (target - fv) / (Math.pow(1 + r, months) - 1) / 12 : 0;
      return [
        `Monthly savings  ${money(need)}`,
        `Target           ${money(target)}`,
        `Projected value  ${money(fv)}`,
        `Gap              ${money(target - fv)}`,
      ].join("\n");
    },
  }),

  textTool("split-bill", "Split Bill", "utilities", {
    tagline: "Divide a total fairly between people.",
    summary: "Split a restaurant bill with an optional tip percentage across any number of people.",
    keywords: ["split bill", "split bill calculator", "divide bill", "fair split", "tip split"],
    worksWith: ["text"],
    options: [num("total", "Bill total", 120), num("tip", "Tip %", 18, { min: 0, max: 90 }), num("people", "People", 4, { min: 2, max: 50 })],
    run: (_s, o) => {
      const total = Number(o.total) || 0;
      const tipPct = Number(o.tip) || 0;
      const people = Math.max(2, Math.round(Number(o.people) || 2));
      const tip = (total * tipPct) / 100;
      const grand = total + tip;
      const each = grand / people;
      const cents = (n: number) => Math.round(n * 100) / 100;
      return [
        `Bill total       ${money(total)}`,
        `Tip (${tipPct}%)     ${money(tip)}`,
        `Grand total      ${money(grand)}`,
        `Per person        ${money(cents(each))} x ${people}`,
      ].join("\n");
    },
  }),

  textTool("calories-burned", "Calories Burned", "utilities", {
    tagline: "Kcal burned from activity, weight and duration.",
    summary: "Estimate calories burned with the MET formula: MET x body weight x hours.",
    keywords: ["calories burned", "calorie burn", "met", "exercise calories", "kcal"],
    worksWith: ["text"],
    options: [
      sel("activity", "Activity", "running", [["running", "Running (MET 9.8)"], ["walking", "Walking (MET 3.5)"], ["cycling", "Cycling (MET 7.5)"], ["swimming", "Swimming (MET 8.0)"], ["weight", "Weight lifting (MET 5.0)"], ["yoga", "Yoga (MET 2.5)"], ["hiit", "HIIT (MET 8.0)"], ["jump", "Jumping jacks (MET 7.3)"]]),
      num("weight", "Body weight (kg)", 70),
      num("minutes", "Duration (minutes)", 30, { min: 1, max: 600 }),
    ],
    run: (_s, o) => {
      const met = Math.max(0.5, parseFloat(String((o.activity ?? "running").replace("MET ", ""))) || 9.8);
      const weight = Number(o.weight) || 70;
      const hours = Math.max(0, Number(o.minutes) || 0) / 60;
      const kcal = met * weight * hours;
      const fat = kcal / 9;
      return [
        `Calories burned  ${kcal.toFixed(0)} kcal`,
        `Fat burned       ${fat.toFixed(1)} g`,
        `Activity         ${o.activity}`,
        `Duration         ${Number(o.minutes) || 0} min`,
        `Weight           ${weight} kg`,
      ].join("\n");
    },
  }),

  textTool("factorial-calculator", "Factorial Calculator", "utilities", {
    tagline: "n! for any non-negative integer.",
    summary: "Compute factorials and the trailing-zero count for any non-negative integer.",
    keywords: ["factorial", "n factorial", "math calculator", "combinatorics"],
    worksWith: ["text"],
    options: [num("n", "n", 5, { min: 0, max: 170 })],
    run: (_s, o) => {
      const n = Math.floor(Number(o.n) || 0);
      if (n < 0 || n > 170) return "Factorials above 170! overflow a double — stay within 0–170.";
      let f = 1;
      for (let i = 2; i <= n; i++) f *= i;
      const zeros = String(f).split("0").length - 1;
      return [
        `Factorial (${n}!)  ${f}`,
        `Digits           ${String(f).length}`,
        `Trailing zeros   ${String(f).split("0").length - 1}`,
      ].join("\n");
    },
  }),

  textTool("inflation-calculator", "Inflation Calculator", "utilities", {
    tagline: "What is money worth right now?",
    summary: "Shrink or inflate an amount across years using a yearly inflation rate, or find the rate between two values.",
    keywords: ["inflation", "inflation calculator", "cost of living", "deflation", "purchasing power"],
    worksWith: ["text"],
    options: [num("amount", "Amount", 1000), num("rate", "Inflation %", 3, { min: -5, max: 50 }), num("years", "Years", 10, { min: 1, max: 100 })],
    run: (_s, o) => {
      const amount = Number(o.amount);
      const rate = Number(o.rate) / 100;
      const years = Number(o.years);
      const value = amount * Math.pow(1 + rate, years);
      const real = amount / Math.pow(1 + rate, years);
      const cagr = years ? Math.pow(value / amount, 1 / years) - 1 : 0;
      return [
        `Future value      ${money(value)}`,
        `Real value now     ${money(real)}`,
        `Inflation rate    ${(rate * 100).toFixed(2)}% / yr`,
        `CAGR               ${(cagr * 100).toFixed(2)}%`,
      ].join("\n");
    },
  }),

  textTool("roas-calculator", "ROAS Calculator", "utilities", {
    tagline: "Return on ad spend.",
    summary: "Work out return on ad spend from revenue and ad spend, and the break-even ROAS.",
    keywords: ["roas", "return on ad spend", "marketing", "revenue"],
    worksWith: ["text"],
    options: [num("revenue", "Revenue", 10000), num("spend", "Ad spend", 2000)],
    run: (_s, o) => {
      const revenue = Number(o.revenue);
      const spend = Number(o.spend);
      const roas = spend ? revenue / spend : 0;
      const margin = revenue - spend;
      const breakEven = spend ? 1 / roas : 0;
      return [
        `ROAS              ${roas.toFixed(2)}x`,
        `Revenue           ${money(revenue)}`,
        `Ad spend          ${money(spend)}`,
        `Gross profit      ${money(margin)}`,
        `Break-even ROAS   ${breakEven.toFixed(2)}x`,
      ].join("\n");
    },
  }),

  textTool("revenue-calculator", "Revenue Calculator", "utilities", {
    tagline: "Forecast revenue from units, price and growth.",
    summary: "Project revenue over months from unit price, units sold, and growth rate.",
    keywords: ["revenue", "forecast", "sales", "income"],
    worksWith: ["text"],
    options: [num("price", "Unit price", 20), num("units", "Units sold", 100, { min: 0 }), num("growth", "Monthly growth %", 5, { min: -90, max: 900 }), num("months", "Months", 12, { min: 1, max: 120 })],
    run: (_s, o) => {
      const price = Number(o.price);
      const units = Number(o.units);
      const growth = Number(o.growth) / 100;
      const months = Number(o.months);
      let total = 0;
      let revenue = 0;
      let current = units;
      for (let i = 0; i < months; i++) {
        revenue += current * price;
        total += revenue;
        current = Math.round(current * (1 + growth));
      }
      return [
        `Revenue           ${money(total)}`,
        `Avg monthly       ${money(revenue / months)}`,
        `Price per unit    ${money(price)}`,
        `Units sold        ${units}`,
      ].join("\n");
    },
  }),

  textTool("sip-calculator", "SIP Calculator", "utilities", {
    tagline: "Retirement monthly investment planner.",
    summary: "Estimate the future value of monthly investments with a compounding annual return.",
    keywords: ["sip", "retirement", "investing", "future value", "compound"],
    worksWith: ["text"],
    options: [num("monthly", "Monthly investment", 2500), num("return", "Annual return %", 12, { min: 0, max: 30 }), num("years", "Years", 20, { min: 1, max: 60 })],
    run: (_s, o) => {
      const monthly = Number(o.monthly);
      const r = Number(o.return) / 100 / 12;
      const years = Number(o.years);
      const n = years * 12;
      const fv = monthly * (r === 0 ? n : (Math.pow(1 + r, n) - 1) / r);
      return [
        `Future value      ${money(fv)}`,
        `Monthly invest    ${money(monthly)}`,
        `Annual return     ${Number(o.return)}%`,
        `Years             ${years}`,
      ].join("\n");
    },
  }),

  textTool("average-calculator", "Average Calculator", "utilities", {
    tagline: "Mean, median, mode and range of numbers.",
    summary: "Compute average-style statistics over any list of numbers.",
    keywords: ["average", "mean", "median", "mode", "statistics"],
    worksWith: ["text"],
    options: [txt("values", "Values (comma separated)", "1,2,3,4,5")],
    run: (s) => {
      const nums = s.split(/[\s,]+/).map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
      if (!nums.length) return "No numbers found.";
      const sorted = [...nums].sort((a, b) => a - b);
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : 0;
      const mode = (() => {
        const counts = new Map<string, number>();
        for (const n of nums) { const k = String(n); counts.set(k, (counts.get(k) ?? 0) + 1); }
        let best = 0; let bestKey = "";
        for (const [k, v] of counts) if (v > best) { best = v; bestKey = k; }
        return best > 1 ? bestKey : "n/a";
      })();
      const variance = nums.length > 1 ? nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (nums.length - 1) : 0;
      return [
        `Count         ${nums.length}`,
        `Sum           ${sum}`,
        `Average       ${mean.toFixed(4)}`,
        `Median        ${median}`,
        `Mode          ${mode}`,
        `Std dev       ${Math.sqrt(variance).toFixed(4)}`,
        `Range         ${sorted[sorted.length - 1] - sorted[0]}`,
      ].join("\n");
    },
  }),

  textTool("exponent-calculator", "Exponent Calculator", "utilities", {
    tagline: "Powers, roots and squares of numbers.",
    summary: "Compute exponentiation, roots and squares for any base and exponent.",
    keywords: ["exponent", "power", "square", "root", "math"],
    worksWith: ["text"],
    options: [num("base", "Base", 2), num("exp", "Exponent", 10, { min: -10, max: 10 })],
    run: (_s, o) => {
      const base = Number(o.base);
      const exp = Number(o.exp);
      const pow = Math.pow(base, exp);
      const root = exp === 0 ? 1 : Math.pow(base, 1 / exp);
      return [
        `Result        ${pow}`,
        `Root (${exp === 0 ? 0 : exp} root)  ${root}`,
        `Square        ${base * base}`,
      ].join("\n");
    },
  }),

  textTool("logarithm-calculator", "Logarithm Calculator", "utilities", {
    tagline: "Natural and base-10 logs.",
    summary: "Compute natural log (ln) and base-10 log (log10) of any positive number.",
    keywords: ["logarithm", "ln", "log", "math", "natural log"],
    worksWith: ["text"],
    options: [num("value", "Value", Math.E)],
    run: (_s, o) => {
      const v = Number(o.value);
      if (!(v > 0)) return "Logarithms need a positive number.";
      return [
        `ln(${v})         ${Math.log(v)}`,
        `log10(${v})      ${Math.log10(v)}`,
        `log base e      ${Math.log(v)}`,
        `log base 10     ${Math.log10(v)}`,
      ].join("\n");
    },
  }),

  textTool("modulo-calculator", "Modulo Calculator", "utilities", {
    tagline: "Remainder of division.",
    summary: "Compute the remainder of dividing two numbers, plus the quotient.",
    keywords: ["modulo", "mod", "remainder", "division"],
    worksWith: ["text"],
    options: [num("a", "Dividend (A)", 17), num("b", "Divisor (B)", 5)],
    run: (_s, o) => {
      const a = Number(o.a);
      const b = Number(o.b);
      const q = b ? Math.floor(a / b) : 0;
      const r = b ? a % b : 0;
      return [
        `Quotient       ${q}`,
        `Remainder      ${r}`,
        `Modulo         ${a} % ${b} = ${r}`,
      ].join("\n");
    },
  }),

  textTool("calorie-calculator", "Calorie Calculator", "utilities", {
    tagline: "Maintenance calories from BMR.",
    summary: "Estimate daily calorie needs from BMR with activity multipliers.",
    keywords: ["calories", "calorie calculator", "bmr", "tdee", "diet"],
    worksWith: ["text"],
    options: [
      sel("sex", "Sex", "male", [["male", "Male"], ["female", "Female"]]),
      num("weight", "Weight (kg)", 70),
      num("height", "Height (cm)", 175),
      num("age", "Age", 25),
      sel("activity", "Activity", "sedentary", [["sedentary", "Sedentary (1.2)"], ["light", "Light (1.375)"], ["moderate", "Moderate (1.55)"], ["active", "Active (1.725)"], ["athlete", "Athlete (1.9)"]]),
    ],
    run: (_s, o) => {
      const weight = Number(o.weight);
      const height = Number(o.height);
      const age = Number(o.age);
      const bmr = 10 * weight + 6.25 * height - 5 * age + (o.sex === "male" ? 5 : -161);
      const mult = parseFloat(String(o.activity ?? "sedentary").replace("sedentary", "1.2").replace("light", "1.375").replace("moderate", "1.55").replace("active", "1.725").replace("athlete", "1.9")) || 1.2;
      const tdee = bmr * mult;
      return [
        `BMR            ${Math.round(bmr)} kcal`,
        `TDEE          ${Math.round(tdee)} kcal`,
        `Activity      ${o.activity}`,
        `Weight        ${weight} kg`,
        `Height        ${height} cm`,
        `Age           ${age}`,
      ].join("\n");
    },
  }),

  textTool("working-days", "Working Days Calculator", "utilities", {
    tagline: "Business days between two dates.",
    summary: "Count working days (Mon-Fri) between two dates, optionally skipping a holiday list.",
    keywords: ["working days", "business days", "working day", "weekdays"],
    worksWith: ["text"],
    options: [num("from", "From (unix seconds)", 1735689600, { min: 0 }), num("to", "To (unix seconds)", 1767225600, { min: 0 }), txt("holidays", "Holidays (comma separated dates, optional)", "")],
    run: (s, o) => {
      const from = new Date(Number(o.from) * 1000);
      const to = new Date(Number(o.to) * 1000);
      const holidays = String(o.holidays ?? "").split(",").map((h) => h.trim()).filter(Boolean);
      let count = 0;
      const cur = new Date(from);
      while (cur <= to) {
        const dow = cur.getDay();
        const hol = holidays.includes(cur.toDateString());
        if (dow >= 1 && dow <= 5 && !hol) count++;
        cur.setDate(cur.getDate() + 1);
      }
      return [
        `Working days  ${count}`,
        `From          ${from.toDateString()}`,
        `To            ${to.toDateString()}`,
        holidays.length ? `Holidays      ${holidays.join(", ")}` : "Holidays      none",
      ].join("\n");
    },
  }),

  textTool("relative-time", "Relative Time", "utilities", {
    tagline: "Dates in human terms.",
    summary: "Format a date as relative time from today — minutes, hours, days, months or years.",
    keywords: ["relative time", "human date", "time ago", "age"],
    worksWith: ["text"],
    options: [num("ts", "Timestamp (unix seconds)", Math.floor(Date.now() / 1000), { min: 0 })],
    run: (_s, o) => {
      const d = new Date(Number(o.ts) * 1000);
      const diff = Date.now() - d.getTime();
      const mins = Math.floor(diff / 60000);
      const hours = Math.floor(mins / 60);
      const days = Math.floor(hours / 24);
      const months = Math.floor(days / 30);
      const years = Math.floor(days / 365);
      const out = days < 1 ? `${Math.max(0, mins)} minutes ago` : days < 30 ? `${days} days ago` : months < 12 ? `${months} months ago` : `${years} years ago`;
      return [
        `Date          ${d.toISOString()}`,
        `Relative      ${out}`,
        `Days          ${days}`,
        `Hours         ${hours}`,
      ].join("\n");
    },
  }),

  genTool("iso-8601-formatter", "ISO 8601 Formatter", "utilities", {
    tagline: "Dates as clean ISO strings.",
    summary: "Format timestamps as ISO 8601 UTC strings with milliseconds or without.",
    keywords: ["iso 8601", "iso8601", "timestamp", "datetime", "utc"],
    worksWith: ["code", "none"],
    options: [num("ts", "Timestamp (unix seconds)", Math.floor(Date.now() / 1000), { min: 0 }), chk("ms", "Include milliseconds", false)],
    generate: (o) => {
      const d = new Date(Number(o.ts) * 1000);
      const iso = o.ms ? d.toISOString() : d.toISOString().replace(/\.\d{3}Z$/, "Z");
      return iso;
    },
  }),

  textTool("proportion-calculator", "Proportion Calculator", "utilities", {
    tagline: "Percentage part of a whole.",
    summary: "Work out what percentage one number is of another, and convert between percentages and fractions.",
    keywords: ["proportion", "percentage", "percent", "ratio", "math"],
    worksWith: ["text"],
    options: [num("part", "Part", 25, { min: 0, max: 100 }), num("whole", "Whole", 200, { min: 0, max: 100 })],
    run: (_s, o) => {
      const part = Number(o.part);
      const whole = Number(o.whole);
      const pct = whole ? (part / whole) * 100 : 0;
      const frac = whole ? part / whole : 0;
      return [
        `Percentage     ${pct.toFixed(2)}%`,
        `Fraction       ${frac.toFixed(4)}`,
        `Part           ${part}`,
        `Whole          ${whole}`,
        `In other words ${part} is ${pct.toFixed(2)}% of ${whole}`,
      ].join("\n");
    },
  }),


  genTool("ratio-calculator", "Ratio Calculator", "utilities", {
    tagline: "Simplify ratios and percentages.",
    summary: "Work out the simplest form of a ratio and the percentage it represents.",
    keywords: ["ratio", "ratio calculator", "proportion", "math", "percentage"],
    worksWith: ["text"],
    options: [num("a", "First number", 2, { min: 0 }), num("b", "Second number", 3, { min: 0 })],
    generate: (o) => {
      const a = Number(o.a) || 0;
      const b = Number(o.b) || 1;
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const gg = gcd(a, b) || 1;
      const simplified = `${a / gg}:${b / gg}`;
      const pct = (a / (a + b)) * 100;
      const pct2 = (b / (a + b)) * 100;
      return [
        `Ratio           ${a}:${b}`,
        `Simplified     ${simplified}`,
        `First share    ${pct.toFixed(2)}%`,
        `Second share   ${pct2.toFixed(2)}%`,
      ].join("\n");
    },
  }),

  genTool("quadratic-solver", "Quadratic Solver", "utilities", {
    tagline: "Solve ax squared plus bx plus c equals zero.",
    summary: "Find the real or complex roots of a quadratic equation.",
    keywords: ["quadratic", "quadratic solver", "math", "equation", "solver"],
    worksWith: ["text"],
    options: [num("a", "A (x squared)", 1), num("b", "B (x)", 0, { min: -100 }), num("c", "C", 0, { min: -100 })],
    generate: (o) => {
      const a = Number(o.a) || 0;
      const b = Number(o.b) || 0;
      const c = Number(o.c) || 0;
      if (!a) return "That is a linear equation, not a quadratic.";
      const disc = b * b - 4 * a * c;
      if (disc < 0) {
        const real = (-b / (2 * a)).toFixed(6);
        const imag = (Math.sqrt(-disc) / (2 * a)).toFixed(6);
        return [
          `Equation       ${a}x^2 + ${b}x + ${c} = 0`,
          `Discriminant   ${disc}`,
          `Root one       ${real} + ${imag}i`,
          `Root two       ${real} - ${imag}i`,
        ].join("\n");
      }
      const r1 = (-b + Math.sqrt(disc)) / (2 * a);
      const r2 = (-b - Math.sqrt(disc)) / (2 * a);
      return [
        `Equation       ${a}x^2 + ${b}x + ${c} = 0`,
        `Discriminant   ${disc}`,
        `Root one       ${r1}`,
        `Root two       ${r2}`,
      ].join("\n");
    },
  }),

  genTool("rule-of-72", "Rule of 72", "utilities", {
    tagline: "How fast does money double?",
    summary: "Estimate how many years it takes an investment to double at a given return.",
    keywords: ["rule of 72", "doubling time", "investment", "interest", "money"],
    worksWith: ["text"],
    options: [num("rate", "Annual return percent", 8, { min: 0, max: 90 })],
    generate: (o) => {
      const r = Number(o.rate) || 1;
      return `At ${r}% per year, money doubles in about ${(72 / r).toFixed(1)} years.`;
    },
  }),

  genTool("bytes-converter", "Bytes Converter", "utilities", {
    tagline: "B, KB, MB, GB, TB and beyond.",
    summary: "Convert between bytes and the standard binary or decimal units.",
    keywords: ["bytes", "byte converter", "b", "kb", "mb", "gb", "tb", "file size"],
    worksWith: ["text", "file"],
    options: [num("value", "Value", 1024, { min: 0 }), txt("from", "From (b, kb, mb, gb, tb)", "b"), txt("to", "To (b, kb, mb, gb, tb)", "kb")],
    generate: (o) => {
      const factors: Record<string, number> = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4, k: 1000, m: 1000 ** 2, g: 1000 ** 3 };
      const f = factors[String(o.from ?? "").trim().toLowerCase()] ?? 1;
      const t = factors[String(o.to ?? "").trim().toLowerCase()] ?? 1024;
      const v = Number(o.value) || 0;
      const outVal = (v * f) / t;
      return `${v} ${String(o.from)} = ${outVal} ${String(o.to)}`;
    },
  }),

  genTool("unit-converter", "Unit Converter", "utilities", {
    tagline: "Length, mass, volume and more in one place.",
    summary: "Convert between common units of measurement.",
    keywords: ["unit converter", "unit conversion", "length", "kg", "lb", "mile", "km"],
    worksWith: ["text"],
    options: [txt("from", "From unit", "mile"), txt("to", "To unit", "km"), txt("value", "Value", "5")],
    generate: (o) => {
      const pairs: Record<string, number> = { mile: 1609.344, km: 1000, meter: 1, m: 1, cm: 0.01, in: 0.0254, ft: 0.3048, yd: 0.9144, kg: 1, g: 0.001, lb: 0.453592, oz: 0.0283495, l: 1, ml: 0.001, gal: 3.78541, qt: 0.946353 };
      const f = pairs[String(o.from ?? "").trim().toLowerCase()];
      const t = pairs[String(o.to ?? "").trim().toLowerCase()];
      const v = Number(o.value) || 0;
      if (!f || !t) return `Unknown unit. Try: ${Object.keys(pairs).join(", ")}`;
      const outVal = (v * f) / t;
      return `${v} ${String(o.from)} = ${outVal} ${String(o.to)}`;
    },
  }),


  genTool("random-color", "Random Color Generator", "utilities", {
    tagline: "A fresh color on demand.",
    summary: "Generate random colors as hex, RGB and HSL values.",
    keywords: ["random color", "color generator", "random hex", "color"],
    worksWith: ["color", "none"],
    options: [num("count", "How many", 5, { min: 1, max: 50 })],
    generate: (o) => {
      const n = Math.max(1, Math.min(50, Number(o.count) || 5));
      const out: string[] = [];
      for (let i = 0; i < n; i++) {
        const hex = "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        out.push(`${hex}  rgb(${r}, ${g}, ${b})`);
      }
      return out.join("\n");
    },
  }),

  genTool("random-picker", "Random Picker", "utilities", {
    tagline: "Pick a winner from a list.",
    summary: "Pick one or more random items from a list you paste in.",
    keywords: ["random picker", "random choice", "picker", "raffle", "winner"],
    worksWith: ["text"],
    options: [txt("items", "Items (one per line or comma separated)", "Alice\nBob\nCharlie\nDina"), num("count", "How many to pick", 1, { min: 1, max: 20 })],
    generate: (o) => {
      const items = String(o.items ?? "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      if (!items.length) return "Add some items first.";
      const n = Math.max(1, Math.min(items.length, Number(o.count) || 1));
      const pool = [...items];
      const picks: string[] = [];
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        picks.push(pool.splice(idx, 1)[0]);
      }
      return picks.join("\n");
    },
  }),

  genTool("random-name", "Random Name Generator", "utilities", {
    tagline: "A name when you need one.",
    summary: "Generate random first/last name combinations for demos and placeholders.",
    keywords: ["random name", "name generator", "fake name", "placeholder name"],
    worksWith: ["text", "none"],
    options: [num("count", "How many", 5, { min: 1, max: 50 })],
    generate: (o) => {
      const first = ["Alex","Sam","Jordan","Taylor","Mina","Omar","Lina","Noor","Zara","Ali","Hassan","Sara","Leo","Maya","Iris","Eli","Nadia","Yusuf","Ava","Kai"];
      const last = ["Khan","Ali","Noor","Ahmed","Mirza","Shah","Raza","Malik","Hussain","Iqbal","Saeed","Aziz","Karim","Baig","Syed","Qureshi","Butt","Sheikh","Chaudhry","Dar"];
      const n = Math.max(1, Math.min(50, Number(o.count) || 5));
      const out: string[] = [];
      for (let i = 0; i < n; i++) out.push(`${first[Math.floor(Math.random()*first.length)]} ${last[Math.floor(Math.random()*last.length)]}`);
      return out.join("\n");
    },
  }),

  genTool("vat-calculator", "VAT Calculator", "utilities", {
    tagline: "Add or remove VAT from a price.",
    summary: "Calculate VAT amount and gross/net price at any rate.",
    keywords: ["vat", "vat calculator", "tax", "value added tax"],
    worksWith: ["text"],
    options: [num("amount", "Amount", 100, { min: 0 }), num("rate", "VAT rate (%)", 20, { min: 0, max: 100 }), sel("mode", "Mode", "add", [["add", "Add VAT (net → gross)"], ["remove", "Remove VAT (gross → net)"]])],
    generate: (o) => {
      const amount = Number(o.amount) || 0;
      const rate = Number(o.rate) || 0;
      if (o.mode === "remove") {
        const net = amount / (1 + rate / 100);
        const vat = amount - net;
        return [`Gross          ${amount.toFixed(2)}`, `VAT (${rate}%)    ${vat.toFixed(2)}`, `Net            ${net.toFixed(2)}`].join("\n");
      }
      const vat = amount * (rate / 100);
      return [`Net            ${amount.toFixed(2)}`, `VAT (${rate}%)    ${vat.toFixed(2)}`, `Gross          ${(amount + vat).toFixed(2)}`].join("\n");
    },
  }),

  genTool("unit-price-calculator", "Unit Price Calculator", "utilities", {
    tagline: "Which pack is actually cheaper?",
    summary: "Compare products by price per unit to find the best value.",
    keywords: ["unit price", "price per unit", "compare price", "value"],
    worksWith: ["text"],
    options: [num("priceA", "Price A", 5, { min: 0 }), num("qtyA", "Quantity A", 500, { min: 0.001 }), num("priceB", "Price B", 8, { min: 0 }), num("qtyB", "Quantity B", 1000, { min: 0.001 })],
    generate: (o) => {
      const a = Number(o.priceA) / Number(o.qtyA);
      const b = Number(o.priceB) / Number(o.qtyB);
      const better = a < b ? "A" : b < a ? "B" : "Tie";
      return [`A: ${a.toFixed(6)} per unit`, `B: ${b.toFixed(6)} per unit`, `Better value: ${better}`].join("\n");
    },
  }),

  genTool("salary-calculator", "Salary Calculator", "utilities", {
    tagline: "Break a salary into pay periods.",
    summary: "Convert annual salary to monthly, weekly, daily and hourly amounts.",
    keywords: ["salary calculator", "salary", "pay", "annual to monthly", "hourly"],
    worksWith: ["text"],
    options: [num("annual", "Annual salary", 60000, { min: 0 }), num("hours", "Hours per week", 40, { min: 1, max: 168 })],
    generate: (o) => {
      const a = Number(o.annual) || 0;
      const h = Number(o.hours) || 40;
      return [
        `Annual         ${a.toFixed(2)}`,
        `Monthly        ${(a / 12).toFixed(2)}`,
        `Weekly         ${(a / 52).toFixed(2)}`,
        `Daily (5d)     ${(a / 260).toFixed(2)}`,
        `Hourly         ${(a / 52 / h).toFixed(2)}`,
      ].join("\n");
    },
  }),

  genTool("electricity-cost-calculator", "Electricity Cost Calculator", "utilities", {
    tagline: "What does that appliance cost to run?",
    summary: "Estimate electricity cost from wattage, hours of use and your rate.",
    keywords: ["electricity cost", "power cost", "kwh", "energy calculator"],
    worksWith: ["text"],
    options: [num("watts", "Power (watts)", 1000, { min: 0 }), num("hours", "Hours per day", 2, { min: 0, max: 24 }), num("rate", "Rate per kWh", 0.15, { min: 0 }), num("days", "Days", 30, { min: 1, max: 365 })],
    generate: (o) => {
      const kwh = (Number(o.watts) / 1000) * Number(o.hours) * Number(o.days);
      const cost = kwh * Number(o.rate);
      return [`Energy         ${kwh.toFixed(2)} kWh`, `Cost           ${cost.toFixed(2)}`].join("\n");
    },
  }),

  genTool("fuel-cost-calculator", "Fuel Cost Calculator", "utilities", {
    tagline: "Trip fuel cost in seconds.",
    summary: "Estimate fuel needed and cost for a trip from distance, efficiency and price.",
    keywords: ["fuel cost", "fuel calculator", "trip cost", "gas cost", "mileage"],
    worksWith: ["text"],
    options: [num("distance", "Distance (km)", 100, { min: 0 }), num("efficiency", "Efficiency (km per litre)", 15, { min: 0.1 }), num("price", "Price per litre", 1.5, { min: 0 })],
    generate: (o) => {
      const fuel = Number(o.distance) / Number(o.efficiency);
      const cost = fuel * Number(o.price);
      return [`Fuel needed    ${fuel.toFixed(2)} L`, `Cost           ${cost.toFixed(2)}`].join("\n");
    },
  }),

  genTool("add-days-to-date", "Add Days to Date", "utilities", {
    tagline: "Move a date forward or back.",
    summary: "Add or subtract days from a date and get the result.",
    keywords: ["add days", "date calculator", "days from now", "date add"],
    worksWith: ["text"],
    options: [txt("date", "Start date (YYYY-MM-DD)", "2026-12-08"), num("days", "Days to add (negative to subtract)", 30)],
    generate: (o) => {
      const d = new Date(String(o.date) + "T00:00:00Z");
      if (isNaN(d.getTime())) return "Invalid date. Use YYYY-MM-DD.";
      d.setUTCDate(d.getUTCDate() + Number(o.days || 0));
      return d.toISOString().slice(0, 10);
    },
  }),

  genTool("duration-calculator", "Duration Calculator", "utilities", {
    tagline: "Time between two dates.",
    summary: "Calculate the duration between two dates in days, hours and minutes.",
    keywords: ["duration", "time between", "date difference", "days between"],
    worksWith: ["text"],
    options: [txt("from", "From (YYYY-MM-DD)", "2026-01-01"), txt("to", "To (YYYY-MM-DD)", "2026-12-08")],
    generate: (o) => {
      const a = new Date(String(o.from) + "T00:00:00Z");
      const b = new Date(String(o.to) + "T00:00:00Z");
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return "Invalid date. Use YYYY-MM-DD.";
      const ms = Math.abs(b.getTime() - a.getTime());
      const days = Math.floor(ms / 86400000);
      const hours = Math.floor(ms / 3600000);
      const mins = Math.floor(ms / 60000);
      return [`Days           ${days}`, `Hours          ${hours}`, `Minutes        ${mins}`].join("\n");
    },
  }),

  genTool("resolution-calculator", "Resolution Calculator", "utilities", {
    tagline: "Pixels, aspect ratio, megapixels.",
    summary: "Work out aspect ratio and megapixels from width and height.",
    keywords: ["resolution", "aspect ratio", "megapixels", "screen size"],
    worksWith: ["text"],
    options: [num("width", "Width (px)", 1920, { min: 1 }), num("height", "Height (px)", 1080, { min: 1 })],
    generate: (o) => {
      const w = Number(o.width) || 1;
      const h = Number(o.height) || 1;
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const g = gcd(w, h);
      const mp = (w * h) / 1_000_000;
      return [`Resolution     ${w} × ${h}`, `Aspect ratio   ${w / g}:${h / g}`, `Megapixels     ${mp.toFixed(2)} MP`, `Total pixels   ${(w * h).toLocaleString()}`].join("\n");
    },
  }),


  genTool("time-calculator", "Time Calculator", "utilities", {
    tagline: "Add and subtract hours and minutes.",
    summary: "Add or subtract two time durations (HH:MM:SS).",
    keywords: ["time calculator", "add time", "subtract time", "hours minutes"],
    worksWith: ["text"],
    options: [txt("a", "Time A (HH:MM:SS)", "01:30:00"), txt("b", "Time B (HH:MM:SS)", "00:45:30"), sel("op", "Operation", "add", [["add", "Add"], ["sub", "Subtract"]])],
    generate: (o) => {
      const parse = (t: string) => { const p = t.trim().split(":").map(Number); return (p[0]||0)*3600 + (p[1]||0)*60 + (p[2]||0); };
      const fmt = (s: number) => { const sign = s < 0 ? "-" : ""; s = Math.abs(s); const h = Math.floor(s/3600); const m = Math.floor((s%3600)/60); const sec = s%60; return `${sign}${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`; };
      const a = parse(String(o.a ?? "0"));
      const b = parse(String(o.b ?? "0"));
      const r = o.op === "sub" ? a - b : a + b;
      return fmt(r);
    },
  }),

  genTool("add-days", "Add Days Calculator", "utilities", {
    tagline: "Date plus N days.",
    summary: "Find the date N days from a start date.",
    keywords: ["add days", "date plus days", "days from date"],
    worksWith: ["text"],
    options: [txt("date", "Start date (YYYY-MM-DD)", "2026-12-08"), num("days", "Days", 90)],
    generate: (o) => {
      const d = new Date(String(o.date) + "T00:00:00Z");
      if (isNaN(d.getTime())) return "Invalid date. Use YYYY-MM-DD.";
      d.setUTCDate(d.getUTCDate() + Number(o.days || 0));
      return d.toISOString().slice(0, 10);
    },
  }),
];
