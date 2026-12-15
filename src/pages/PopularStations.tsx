import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { POPULAR_STOPS } from '../data/popular';
import { stationByName } from '../data/stations';

export default function PopularStations() {
  const nav = useNavigate();
  return (
    <div>
      <PageHeader title="🚉 Popular stations" subtitle="Tap one to get train routes there, plus top sights and food nearby" />
      <div className="space-y-5 px-4 pb-6">
        {POPULAR_STOPS.map((g) => (
          <section key={g.area}>
            <h2 className="mb-2 text-lg font-bold">{g.area}</h2>
            <div className="space-y-2">
              {g.stops.map((p) => {
                const s = stationByName(p.station);
                if (!s) return null;
                return (
                  <button
                    key={p.station}
                    onClick={() => nav(`/go?to=${encodeURIComponent(s.en)}`)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-washi-200 bg-white px-3 py-2.5 text-left active:scale-[0.98] dark:border-sumi-600 dark:bg-sumi-800"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-tight">
                        {s.en}
                        <span className="ml-1.5 font-jp text-sm font-normal opacity-60">{s.ja}</span>
                      </span>
                      <span className="block text-xs opacity-70">{p.why}</span>
                    </span>
                    {s.code && <span className="shrink-0 rounded-md bg-washi-100 px-1.5 py-0.5 text-[11px] font-bold dark:bg-sumi-700">{s.code}</span>}
                    <span className="shrink-0 text-hinomaru">›</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
