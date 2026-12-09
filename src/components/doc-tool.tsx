"use client";

import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import type { Option } from "@/lib/tools/types";
import { OptionsBar } from "./option-field";

const SYMBOL: Record<string, string> = { USD: "$", PKR: "₨", EUR: "€", GBP: "£", INR: "₹" };

type Row = { name: string; qty: number; price: number };

function parseItems(raw: string): Row[] {
  return String(raw ?? "")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p[0])
    .map((p) => ({ name: p[0], qty: Number(p[1]) || 1, price: Number(p[2]) || 0 }));
}

const money = (n: number, c: string) =>
  `${SYMBOL[c] ?? ""}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function DocTool({
  slug,
  name,
  options,
}: {
  slug: string;
  name: string;
  options?: Option[];
}) {
  const [opts, setOpts] = useState<Record<string, any>>(() =>
    Object.fromEntries((options ?? []).map((o) => [o.key, o.value])),
  );

  const rows = useMemo(() => parseItems(opts.items), [opts.items]);
  const subtotal = rows.reduce((n, r) => n + r.qty * r.price, 0);
  const tax = subtotal * (Number(opts.tax) / 100);
  const total = subtotal + tax;
  const currency = String(opts.currency ?? "USD");
  const isPayslip = slug === "payslip-generator";
  const title = isPayslip ? "Payslip" : slug === "invoice-generator" ? "Invoice" : slug === "receipt-generator" ? "Receipt" : "Quote";
  const label = isPayslip ? "Payslip no." : slug === "receipt-generator" ? "Receipt no." : slug === "quote-generator" ? "Quote no." : "Invoice no.";
  const partyLabel = isPayslip ? "Employee" : "Billed to";
  const taxLabel = isPayslip ? "Deductions" : "Tax";
  const totalLabel = isPayslip ? "Net pay" : "Total";

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="flex items-center justify-between border-b border-line bg-bg-2/50 px-4 py-2.5">
        <span className="label">Details</span>
        <button onClick={() => window.print()} className="btn btn-accent btn-sm">
          <Printer className="size-3.5" /> Print / Save PDF
        </button>
      </div>

      <OptionsBar options={options} values={opts} onChange={(k, v) => setOpts((s) => ({ ...s, [k]: v }))} />

      <div className="p-4 sm:p-6">
        <div className="print-area mx-auto max-w-[760px] rounded-lg border border-line bg-white p-8 text-[#141414] shadow-sm sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-6">
            <div>
              <h2 className="display text-[30px] leading-none text-black">{opts.business}</h2>
              <p className="mt-2 max-w-[220px] whitespace-pre-line text-[12px] leading-relaxed text-black/55">
                {opts.address}
              </p>
            </div>
            <div className="text-right">
              <p className="mono text-[11px] uppercase tracking-[0.2em] text-black/45">{title}</p>
              <p className="mono mt-1 text-[13px] text-black/70">{opts.number}</p>
              <p className="mono mt-1 text-[12px] text-black/45">{opts.date}</p>
            </div>
          </div>

          <div className="mt-6">
            <p className="mono text-[10px] uppercase tracking-[0.16em] text-black/40">{partyLabel}</p>
            <p className="mt-1 text-[14px] font-semibold text-black">{opts.client || "—"}</p>
            <p className="mt-0.5 max-w-[260px] whitespace-pre-line text-[12px] text-black/55">{opts.clientAddress}</p>
          </div>

          <table className="mt-7 w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-black/15 text-left">
                <th className="pb-2 font-medium text-black/45">Description</th>
                <th className="pb-2 text-right font-medium text-black/45">Qty</th>
                <th className="pb-2 text-right font-medium text-black/45">Rate</th>
                <th className="pb-2 text-right font-medium text-black/45">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-black/5">
                  <td className="py-2.5 pr-3 text-black/85">{r.name}</td>
                  <td className="py-2.5 text-right tabular-nums text-black/60">{r.qty}</td>
                  <td className="py-2.5 text-right tabular-nums text-black/60">{money(r.price, currency)}</td>
                  <td className="py-2.5 text-right tabular-nums text-black/85">{money(r.qty * r.price, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 ml-auto max-w-[240px] space-y-1.5 text-[13px]">
            <div className="flex justify-between text-black/55">
              <span>Subtotal</span>
              <span className="tabular-nums">{money(subtotal, currency)}</span>
            </div>
            {Number(opts.tax) > 0 && (
              <div className="flex justify-between text-black/55">
                <span>{taxLabel} ({opts.tax}%)</span>
                <span className="tabular-nums">{money(tax, currency)}</span>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-black/15 pt-2 text-[15px] font-semibold text-black">
              <span>{totalLabel}</span>
              <span className="tabular-nums">{money(total, currency)}</span>
            </div>
          </div>

          {opts.notes && (
            <p className="mt-8 border-t border-black/10 pt-4 text-[12px] leading-relaxed text-black/55">{opts.notes}</p>
          )}

          <p className="mono mt-8 text-[10px] uppercase tracking-[0.14em] text-black/30">
            {title} {opts.number} · {name} · made with kitforge
          </p>
        </div>
      </div>
    </div>
  );
}
