type Props<V extends string> = { options: { value: V; label: string }[]; value: V; onChange: (value: V) => void };

export function SegmentedTabs<V extends string>({ options, value, onChange }: Props<V>) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
      {options.map((tab) => (
        <button key={tab.label} type="button" onClick={() => onChange(tab.value)} aria-pressed={value === tab.value} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${value === tab.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>
      ))}
    </div>
  );
}
