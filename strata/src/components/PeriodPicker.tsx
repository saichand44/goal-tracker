// Chooses the period a chunk is scheduled for: the kind (week, month or
// quarter), then which one.
import type { PeriodKind } from "../types/model";
import { CURRENT_PERIOD, PERIOD_CATALOG, PERIOD_KINDS, PERIOD_KIND_LABEL, periodOfKey, type Period } from "../lib/periods";

export function PeriodPicker({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const offeredPeriods = PERIOD_CATALOG[period.kind];
  const periods = offeredPeriods.some((offered) => offered.key === period.key) ? offeredPeriods : [period, ...offeredPeriods];
  return (
    <span className="period-picker">
      <select aria-label="Period kind" value={period.kind}
        onChange={(event) => onChange(CURRENT_PERIOD[event.target.value as PeriodKind])}>
        {PERIOD_KINDS.map((kind) => <option key={kind} value={kind}>{PERIOD_KIND_LABEL[kind]}</option>)}
      </select>
      <select aria-label="Period" value={period.key}
        onChange={(event) => { const picked = periodOfKey(event.target.value); if (picked) onChange(picked); }}>
        {periods.map((offered) => <option key={offered.key} value={offered.key}>{offered.label}</option>)}
      </select>
    </span>
  );
}
