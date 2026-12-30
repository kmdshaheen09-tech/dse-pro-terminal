import { useRef, useState } from 'react';
import { CheckCircle2, Database, FolderInput, Loader2, Upload, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { SourceInfo } from '../types';
import { Panel } from './ui';

interface Props {
  source?: SourceInfo | null;
  /** Called after a successful import so the chart/indicators refetch. */
  onImported?: () => void;
}

type Msg = { kind: 'ok' | 'err'; text: string } | null;

function fmtRange(from?: string | null, to?: string | null) {
  if (!from || !to) return '—';
  return `${from} → ${to}`;
}

/**
 * Real DSE history controls.
 *
 * - Daily CSV upload (one file = one trading day, or one file = many days).
 * - Optional server-side folder path import for large archives.
 * Live 5-minute intraday recording is automatic and only needs a status readout.
 */
export default function RealDataPanel({ source, onImported }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [clear, setClear] = useState(false);
  const [folder, setFolder] = useState('');
  const [live, setLive] = useState<SourceInfo | null>(source ?? null);
  const fileRef = useRef<HTMLInputElement>(null);

  const status = (live ?? source)?.realHistory;
  const daily = status?.daily;
  const intraday = status?.intraday;

  const refreshStatus = async () => {
    try {
      const s = await api.historyStatus();
      setLive(s.source);
    } catch {
      /* keep the last known status */
    }
  };

  const finish = async (text: string, kind: 'ok' | 'err') => {
    setMsg({ kind, text });
    await refreshStatus();
    onImported?.();
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length || busy) return;
    setBusy(true);
    setMsg(null);
    let imported = 0;
    let skipped = 0;
    const failures: string[] = [];
    let cleared = false;

    for (const file of Array.from(files)) {
      try {
        const csv = await file.text();
        const res = await api.importHistory({
          csv,
          filename: file.name,
          // Only the first file may wipe the store, otherwise every file
          // would erase the previous one.
          clear: clear && !cleared,
        });
        cleared = true;
        imported += res.imported ?? 0;
        skipped += res.skipped ?? 0;
      } catch (e) {
        failures.push(`${file.name}: ${(e as Error).message}`);
      }
    }

    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';

    if (!imported && failures.length) {
      await finish(`ইমপোর্ট ব্যর্থ — ${failures.slice(0, 3).join(' · ')}`, 'err');
      return;
    }
    const parts = [
      `${imported.toLocaleString()} বার ইমপোর্ট হয়েছে`,
      skipped ? `${skipped.toLocaleString()} সারি বাদ` : '',
      `${files.length} ফাইল`,
      failures.length ? `${failures.length} ফাইলে সমস্যা` : '',
    ].filter(Boolean);
    await finish(parts.join(' · '), failures.length ? 'err' : 'ok');
  };

  const importFolder = async () => {
    const path = folder.trim();
    if (!path || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.importHistory({ folder: path, clear });
      const parts = [
        `${(res.imported ?? 0).toLocaleString()} বার ইমপোর্ট হয়েছে`,
        res.symbols ? `${res.symbols} সিম্বল` : '',
        res.from && res.to ? fmtRange(res.from, res.to) : '',
        res.files ? `${res.files} ফাইল` : '',
        res.fileErrors ? `${res.fileErrors} ফাইলে সমস্যা` : '',
      ].filter(Boolean);
      await finish(parts.join(' · '), res.fileErrors ? 'err' : 'ok');
    } catch (e) {
      await finish(`ইমপোর্ট ব্যর্থ — ${(e as Error).message}`, 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="আসল (Real) ইতিহাস"
      subtitle="লাইভ DSE স্ন্যাপশট থেকে daily + 5m স্বয়ংক্রিয় রেকর্ডিং · পুরোনো দিনের CSV ঐচ্ছিক"
      icon={<Database className="h-3.5 w-3.5" />}
      action={
        <span className="text-[9px] text-slate-500">
          {daily?.bars ? `Daily ${daily.bars.toLocaleString()} বার` : 'Daily নেই'}
          {' · '}
          {intraday?.bars ? `Intraday ${intraday.bars.toLocaleString()} বার` : 'Intraday নেই'}
        </span>
      }
    >
      <div className="space-y-3 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-white/10 bg-white/[.02] px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-300">
              <Database className="h-3 w-3 text-accent" /> Daily (1D · 1W · 2W · 1M)
            </div>
            <div className="mt-1 text-[10px] text-slate-500">
              {daily?.bars
                ? `${daily.symbols} সিম্বল · ${daily.bars.toLocaleString()} বার · ${fmtRange(daily.from, daily.to)}`
                : 'লাইভ স্ন্যাপশট এলে প্রতিটি সেশনের official daily OHLC স্বয়ংক্রিয়ভাবে জমা হবে।'}
            </div>
          </div>
          <div className="rounded-md border border-white/10 bg-white/[.02] px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-300">
              <Database className="h-3 w-3 text-up" /> Intraday (5m · 15m · 30m · 1h · 4h)
            </div>
            <div className="mt-1 text-[10px] text-slate-500">
              {intraday?.bars
                ? `${intraday.symbols} সিম্বল · ${intraday.bars.toLocaleString()} বার · ${fmtRange(intraday.from, intraday.to)}`
                : 'রেকর্ডিং চালু হয়েছে; পরবর্তী ট্রেডিং সেশন খুললেই 5m ক্যান্ডেল জমা হবে। পুরোনো intraday ফিরে পাওয়া যাবে না।'}
            </div>
          </div>
        </div>

        <div className="rounded-md border border-white/10 bg-base-900/60 p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 rounded bg-accent/15 px-2.5 py-1.5 text-[10px] font-semibold text-accent ring-1 ring-accent/30 transition hover:bg-accent/25">
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              Daily CSV আপলোড
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                multiple
                disabled={busy}
                onChange={(e) => void uploadFiles(e.target.files)}
                className="hidden"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[10px] text-slate-500">
              <input
                type="checkbox"
                checked={clear}
                onChange={(e) => setClear(e.target.checked)}
                className="h-3 w-3 accent-red-500"
              />
              আগের daily ডাটা মুছে নতুন করে
            </label>
            <span className="text-[9px] text-slate-600">
              এক ফাইলে একদিনের সব সিম্বল, বা এক সিম্বলের বহু দিন — দুটোই চলবে।
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <FolderInput className="h-3 w-3 text-slate-500" />
            <input
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              placeholder="সার্ভারে থাকা CSV ফোল্ডারের path (ঐচ্ছিক)…"
              className="min-w-[220px] flex-1 rounded border border-white/10 bg-base-950 px-2 py-1 font-mono text-[10px] text-slate-200 outline-none placeholder:text-slate-600"
            />
            <button
              onClick={() => void importFolder()}
              disabled={busy || !folder.trim()}
              className="rounded bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
            >
              ফোল্ডার ইমপোর্ট
            </button>
          </div>

          {msg && (
            <div
              className={`mt-2 flex items-start gap-1.5 text-[10px] ${
                msg.kind === 'ok' ? 'text-up' : 'text-down'
              }`}
            >
              {msg.kind === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-3 w-3 shrink-0" />
              )}
              <span>{msg.text}</span>
            </div>
          )}
        </div>

        <p className="text-[9px] leading-relaxed text-slate-600">
          <span className="text-slate-400">লাইভ ডাটা নিজে থেকেই জমা হয়:</span> DSE স্ন্যাপশট থেকে প্রতিটি সেশনের official
          daily OHLC এবং সেশন চলাকালে প্রতি ৫ মিনিটের বার — কিছু আপলোড করতে হয় না। CSV শুধু সেশনের আগের পুরোনো দিনগুলো
          (৩–৪ মাস) যোগ করতে দরকার। ফরম্যাট: <span className="font-mono">symbol,date,open,high,low,close,volume</span> অথবা DSE day-end
          <span className="font-mono"> TRADING CODE, LTP, HIGH, LOW, OPENP, CLOSEP, YCP, TRADE, VALUE, VOLUME</span>
          (ফাইলের নামে তারিখ থাকলে ব্যবহার হবে)। Intraday রেকর্ডিং DSE সেশন খোলা থাকলে (১০:০০–১৪:২০) স্বয়ংক্রিয়ভাবে চলে।
        </p>
      </div>
    </Panel>
  );
}
