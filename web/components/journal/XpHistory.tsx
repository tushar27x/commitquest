import { buttonClass } from "@/components/ui/pixel-button";
import type { XpDay } from "@/lib/api/types";
import { longDate } from "@/lib/journal";
import { useHeroEvents } from "@/lib/queries";
import { xpBreakdown } from "@/lib/xp-feedback";

function DayHeading({ day }: { day: XpDay }) {
  return (
    <>
      <time dateTime={day.on_date} className="text-bone">{longDate(day.on_date)}</time>
      <span className="ml-auto font-display text-[9px] text-gold md:text-[10px]">{day.xp > 0 ? "+" : ""}{day.xp} XP</span>
    </>
  );
}

const row = "flex min-h-11 items-center gap-3 px-3 text-lg leading-tight md:px-4 md:text-xl";

function XpHistoryRow({ day }: { day: XpDay }) {
  if (!day.parts) return <div className={row}><DayHeading day={day} /></div>;
  return (
    <details className="group">
      <summary className={`${row} cursor-pointer list-none hover:bg-stone-lit focus-visible:outline-offset-[-2px] [&::-webkit-details-marker]:hidden`}>
        <DayHeading day={day} />
        <span aria-hidden className="text-bone group-open:rotate-90">›</span>
      </summary>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 bg-night/50 px-3 py-2 text-lg leading-tight text-muted md:px-4">
        {xpBreakdown(day.parts).map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-2">
            <dt>{label}</dt>
            <dd className="text-bone">{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function XpHistory() {
  const query = useHeroEvents();
  const days = query.data?.xp_days.slice().sort((a, b) => b.on_date.localeCompare(a.on_date)) ?? [];

  return (
    <section aria-labelledby="xp-history-title" className="flex flex-col gap-2.5 bg-stone p-3 shadow-btn-flat md:p-5">
      <h2 id="xp-history-title" className="font-display text-[9px] text-bone md:text-[11px]">RECENT XP</h2>
      {query.isPending && <p className="text-lg text-muted">Loading XP history…</p>}
      {query.isError && query.error.status !== 401 && (
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <p className="text-lg text-muted">XP history couldn’t refresh.</p>
          <button
            type="button"
            className={buttonClass("ghost", "min-h-11 px-2 text-[8px]")}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? "RETRYING…" : "RETRY"}
          </button>
        </div>
      )}
      {query.isSuccess && days.length === 0 && <p className="text-lg text-muted">No settled days yet.</p>}
      {days.length > 0 && (
        <ul className="max-h-96 divide-y divide-stone-lit overflow-y-auto overscroll-contain bg-night/40">
          {days.map((day) => <li key={day.on_date}><XpHistoryRow day={day} /></li>)}
        </ul>
      )}
    </section>
  );
}
