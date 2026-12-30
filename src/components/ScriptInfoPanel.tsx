import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Clock, ExternalLink, Layers, Target } from 'lucide-react';
import { INDICATORS } from '../lib/indicatorEngine';
import { SCRIPT_DOCS, scriptUrl } from '../lib/indicatorDocs';
import { GROUP_BY_ID, GROUP_INFO, GROUP_ORDER, GUIDE_BY_ID } from '../lib/indicatorGuides';
import { Panel } from './ui';

interface InfoRow {
  id: string;
  short: string;
  name: string;
  source: string;
  doc?: (typeof SCRIPT_DOCS)[number];
  guide?: (typeof GUIDE_BY_ID)[string];
}

const ROWS: InfoRow[] = INDICATORS.map((meta) => ({
  id: meta.id,
  short: meta.short,
  name: meta.name,
  source: meta.source,
  doc: SCRIPT_DOCS.find((d) => d.id === meta.id),
  guide: GUIDE_BY_ID[meta.id],
}));

const GROUPS = GROUP_ORDER.map((g) => ({
  group: g,
  rows: ROWS.filter((r) => GROUP_BY_ID[r.id] === g),
}));

export default function ScriptInfoPanel({ activeId }: { activeId?: string }) {
  const initial = ROWS.some((r) => r.id === activeId) ? String(activeId) : ROWS[0].id;
  const [selected, setSelected] = useState(initial);
  // "সব" shows the short Bengali guide for every indicator; "বিস্তারিত" shows
  // the selected indicator plus the full original script description.
  const [showAll, setShowAll] = useState(true);

  useEffect(() => {
    if (activeId && ROWS.some((r) => r.id === activeId)) setSelected(activeId);
  }, [activeId]);

  const current = ROWS.find((r) => r.id === selected) ?? ROWS[0];
  const visible = showAll ? ROWS : [current];

  return (
    <Panel
      title="স্ক্রিপ্ট তথ্য — মূল বিবরণ"
      subtitle="মূল বিষয় · উপযুক্ত টাইমফ্রেম · ব্যবহার ও সতর্কতা — বাংলায় সারসংক্ষেপ"
      icon={<BookOpen className="h-3.5 w-3.5" />}
      action={
        <button
          onClick={() => setShowAll((v) => !v)}
          className={`rounded px-2 py-1 text-[10px] font-semibold transition ${
            showAll ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'bg-white/5 text-slate-500'
          }`}
        >
          {showAll ? 'একটি করে দেখুন' : 'সব দেখুন'}
        </button>
      }
    >
      <div className="space-y-2 border-b border-white/5 p-2">
        {GROUPS.map(({ group, rows }) => (
          <div key={group} className="flex flex-wrap items-center gap-1">
            <span className="mr-1 rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent">
              {GROUP_INFO[group].step}. {group}
            </span>
            {rows.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  setSelected(r.id);
                  if (showAll) setShowAll(false);
                }}
                className={`max-w-[170px] truncate rounded px-2 py-1 text-left text-[10px] transition ${
                  selected === r.id
                    ? 'bg-accent/15 text-accent ring-1 ring-accent/30'
                    : 'bg-white/[.03] text-slate-500 hover:text-slate-300'
                }`}
                title={r.name}
              >
                {r.short}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className={`space-y-3 p-3 ${showAll ? 'max-h-[680px] overflow-y-auto pr-1' : ''}`}>
        {showAll && (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {GROUPS.map(({ group, rows }) => (
              <div key={group} className="rounded-md border border-white/5 bg-white/[.02] px-2 py-1.5">
                <div className="text-[10px] font-semibold text-slate-200">
                  {GROUP_INFO[group].step}. {group}{' '}
                  <span className="font-normal text-slate-500">· {rows.length}টি</span>
                </div>
                <div className="text-[9px] text-slate-400">{GROUP_INFO[group].use}</div>
              </div>
            ))}
          </div>
        )}
        {visible.map((r) => {
          const guide = r.guide;
          return (
            <article
              key={r.id}
              className={`rounded-lg border bg-base-900/50 p-3 ${
                r.id === activeId || (!showAll && r.id === selected)
                  ? 'border-accent/40 ring-1 ring-accent/20'
                  : 'border-white/5'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <h3 className="text-[11px] font-bold text-slate-200">{r.name}</h3>
                {guide && (
                  <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent ring-1 ring-accent/20">
                    {guide.family}
                  </span>
                )}
                {r.doc || r.source ? (
                  <a
                    href={scriptUrl(r.id, r.source, r.doc?.url) ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto flex items-center gap-1 text-[9px] text-accent hover:underline"
                  >
                    Original <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                ) : (
                  <span className="ml-auto text-[9px] text-slate-600">মূল লিংক নেই</span>
                )}
              </div>

              {guide ? (
                <div className="space-y-2 text-[10px] leading-relaxed">
                  <p className="text-slate-300">
                    <span className="font-semibold text-slate-400">মূল বিষয়:</span> {guide.subject}
                  </p>
                  <p className="flex items-start gap-1.5 text-slate-400">
                    <Clock className="mt-[1px] h-3 w-3 shrink-0 text-accent/80" />
                    <span>
                      <span className="font-semibold text-slate-400">টাইমফ্রেম:</span> {guide.timeframes}
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5 text-slate-400">
                    <Target className="mt-[1px] h-3 w-3 shrink-0 text-emerald-400/80" />
                    <span>
                      <span className="font-semibold text-slate-400">কোথায় ব্যবহার:</span> {guide.use}
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5 text-amber-300/80">
                    <AlertTriangle className="mt-[1px] h-3 w-3 shrink-0" />
                    <span>
                      <span className="font-semibold">সতর্কতা:</span> {guide.caution}
                    </span>
                  </p>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500">এই ইনডিকেটরের বাংলা সারসংক্ষেপ এখনো যোগ করা হয়নি।</p>
              )}

              {!showAll && r.doc && (
                <>
                  <div className="mb-1 mt-3 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                    <Layers className="h-2.5 w-2.5" /> Original script description
                  </div>
                  <pre className="max-h-[320px] overflow-y-auto whitespace-pre-wrap rounded bg-black/20 p-2 font-sans text-[10px] leading-relaxed text-slate-400">
                    {r.doc.description}
                  </pre>
                </>
              )}
            </article>
          );
        })}
      </div>
      <p className="border-t border-white/5 px-3 py-2 text-[9px] text-slate-600">
        {showAll
          ? 'সব ইনডিকেটরের মূল বিষয় ও টাইমফ্রেম একসাথে দেখা হচ্ছে। যেকোনো নামে চাপ দিলে তার বিস্তারিত বিবরণ খুলবে।'
          : 'বিস্তারিত মোডে মূল স্ক্রিপ্ট পেইজের ইংরেজি বিবরণও দেখানো হচ্ছে। এগুলো বিনিয়োগ পরামর্শ নয়; সিদ্ধান্ত আপনার নিজের।'}
      </p>
    </Panel>
  );
}
