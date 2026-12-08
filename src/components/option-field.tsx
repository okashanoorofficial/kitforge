"use client";

import type { Option } from "@/lib/tools/types";

export function OptionField({
  option,
  value,
  onChange,
}: {
  option: Option;
  value: any;
  onChange: (v: any) => void;
}) {
  const label = <span className="label mb-1.5 block">{option.label}</span>;

  if (option.type === "select") {
    return (
      <label className="min-w-[130px] flex-1 sm:flex-none">
        {label}
        <select value={value} onChange={(e) => onChange(e.target.value)} className="field h-9 px-2 text-[13px]">
          {option.choices.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (option.type === "number") {
    return (
      <label className="w-[110px]">
        {label}
        <input
          type="number"
          value={value}
          min={option.min}
          max={option.max}
          step={option.step ?? 1}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          className="field h-9 px-2 font-mono text-[13px]"
        />
      </label>
    );
  }
  if (option.type === "checkbox") {
    return (
      <label className="flex h-9 cursor-pointer items-center gap-2 text-[13px]">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 accent-[var(--accent)]"
        />
        {option.label}
      </label>
    );
  }
  if (option.type === "color") {
    return (
      <label>
        {label}
        <span className="flex h-9 items-center gap-2 rounded-md border border-line bg-bg-2 px-1.5">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          <span className="mono pr-1 text-[11.5px] uppercase">{value}</span>
        </span>
      </label>
    );
  }
  if (option.type === "textarea") {
    return (
      <label className="w-full">
        {label}
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={option.placeholder}
          className="field min-h-[64px] p-2 text-[13px]"
        />
      </label>
    );
  }
  return (
    <label className="min-w-[140px] flex-1">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={option.placeholder}
        className="field h-9 px-2 text-[13px]"
      />
    </label>
  );
}

export function OptionsBar({
  options,
  values,
  onChange,
}: {
  options?: Option[];
  values: Record<string, any>;
  onChange: (key: string, v: any) => void;
}) {
  if (!options?.length) return null;
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-line bg-bg-2/50 px-4 py-3">
      {options.map((o) => (
        <OptionField key={o.key} option={o} value={values[o.key]} onChange={(v) => onChange(o.key, v)} />
      ))}
    </div>
  );
}
