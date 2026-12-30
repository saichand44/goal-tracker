// Quarter lens: the chunks scheduled for a quarter, then each of its months
// with that month's monthly and weekly chunks. Pages across the offered quarters.
import type { Category, Ops } from "../../types/model";
import { chunksInPeriod, weeklyChunksInMonth } from "../../lib/lenses";
import { CURRENT_PERIOD, PERIOD_CATALOG, monthsOfQuarter, periodOfKey } from "../../lib/periods";
import { ChunkSection } from "./pieces";

interface QuarterLensProps {
  fcats: Category[];
  ops: Ops;
  quarterKey: string;
  setQuarterKey: (quarterKey: string) => void;
}

export function QuarterLens({ fcats, ops, quarterKey, setQuarterKey }: QuarterLensProps) {
  const quarters = PERIOD_CATALOG.quarter;
  const quarter = periodOfKey(quarterKey) ?? CURRENT_PERIOD.quarter;
  const quarterIndex = quarters.findIndex((offered) => offered.key === quarter.key);
  const step = (offset: number) => { const target = quarters[quarterIndex + offset]; if (target) setQuarterKey(target.key); };

  const quarterlyChunks = chunksInPeriod(fcats, quarter);
  const monthSections = monthsOfQuarter(quarter).map((month) => ({
    month,
    chunks: [...chunksInPeriod(fcats, month), ...weeklyChunksInMonth(fcats, month)],
  }));
  const isEmpty = quarterlyChunks.length === 0 && monthSections.every((section) => section.chunks.length === 0);

  return (
    <div>
      <div className="month-nav">
        <button className="mstep" disabled={quarterIndex <= 0} onClick={() => step(-1)} aria-label="Previous quarter">‹</button>
        <div className="month-nav-mid">
          <div className="month-nav-head">
            <span className="month-nav-title">{quarter.label}</span>
            {quarter.key === CURRENT_PERIOD.quarter.key ? <span className="month-now-chip">This quarter</span>
              : quarter.key < CURRENT_PERIOD.quarter.key ? <span className="month-past-chip">History</span>
              : <span className="month-future-chip">Upcoming</span>}
          </div>
        </div>
        <button className="mstep" disabled={quarterIndex < 0 || quarterIndex >= quarters.length - 1} onClick={() => step(1)} aria-label="Next quarter">›</button>
      </div>
      {isEmpty && <div className="month-empty">Nothing scheduled in {quarter.label}.</div>}
      <ChunkSection title="Quarter" chunks={quarterlyChunks} ops={ops} />
      {monthSections.map((section) => (
        <ChunkSection key={section.month.key} title={section.month.label} chunks={section.chunks} ops={ops} />
      ))}
    </div>
  );
}
