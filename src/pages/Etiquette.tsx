import { PageHeader } from '../components/ui';
import { ETIQUETTE } from '../data/guides';

export default function Etiquette() {
  return (
    <div>
      <PageHeader title="Culture & Etiquette" subtitle="Short, practical tips" />
      <div className="space-y-2 px-4">
        <p className="text-sm opacity-70">During a journey, the most relevant tip appears automatically on each step.</p>
        {ETIQUETTE.map((g) => (
          <details key={g.id} className="rounded-2xl bg-white dark:bg-sumi-800 border border-washi-200 dark:border-sumi-600 p-4">
            <summary className="cursor-pointer text-lg font-bold">
              {g.icon} {g.title}
            </summary>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              {g.body.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
