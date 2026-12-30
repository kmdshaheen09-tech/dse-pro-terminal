import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, RefreshCw, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { Panel } from './ui';

interface GroundedInfo {
  priceSource?: string | null;
  sessionDate?: string | null;
  quoteUpdatedAt?: number | null;
  realDailyBars?: number;
  modelledWarmup?: number;
  lastBarDate?: string | null;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'ai';
  text: string;
  mode?: string;
  groundedOn?: GroundedInfo;
  disclaimer?: string;
  at: number;
}

interface Props {
  symbol: string;
}

const QUICK = [
  'এখন কি কেনা যাবে? দাম কমবে কিনা?',
  'আগামী কয়দিন বাড়তে পারে? টার্গেট কত?',
  'সার্কিট/মোমেন্টাম পরিস্থিতি কী?',
  'ঝুঁকি ও ইনভ্যালিডেশন লেভেল কী?',
];

export default function AiCommentPanel({ symbol }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [context, setContext] = useState<GroundedInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const symRef = useRef(symbol);
  const reqRef = useRef(0);

  useEffect(() => { symRef.current = symbol; }, [symbol]);

  const loadContext = useCallback(async () => {
    const sym = symbol;
    const req = ++reqRef.current;
    try {
      const r = await fetch(`/api/ai/context?symbol=${encodeURIComponent(sym)}`, { cache: 'no-store' });
      const j = await r.json();
      if (req !== reqRef.current || sym !== symRef.current) return;
      if (j.ok) setContext({
        priceSource: j.packet?.source?.priceSource,
        sessionDate: j.packet?.source?.session?.date,
        quoteUpdatedAt: j.packet?.quote?.updatedAt,
        realDailyBars: j.packet?.realHistory?.bars,
        modelledWarmup: j.packet?.realHistory?.modelledWarmup,
        lastBarDate: j.packet?.lastBar?.time,
      });
      else setContext(null);
    } catch { /* context badge is optional */ }
  }, [symbol]);

  useEffect(() => {
    setContext(null);
    setMessages([]);
    setErr(null);
    setBusy(false);
    setInput('');
    void loadContext();
  }, [loadContext]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, busy]);

  const ask = async (question: string) => {
    const sym = symbol;
    const text = question.trim();
    if (!text || busy) return;
    setErr(null);
    setMessages((m) => [...m, { id: Date.now(), role: 'user', text, at: Date.now() }]);
    setInput('');
    setBusy(true);
    try {
      const r = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ symbol: sym, question: text }),
      });
      const j = await r.json();
      if (sym !== symRef.current) return; // symbol changed mid-request; ignore stale answer
      if (!j.ok) throw new Error(j.error || 'AI উত্তর পাওয়া যায়নি');
      setMessages((m) => [...m, {
        id: Date.now() + 1, role: 'ai', text: j.answer,
        mode: j.mode, groundedOn: j.groundedOn, disclaimer: j.disclaimer, at: Date.now(),
      }]);
      setContext(j.groundedOn ?? null);
    } catch (e) {
      if (sym !== symRef.current) return;
      setErr(e instanceof Error ? e.message : 'AI উত্তর ব্যর্থ হয়েছে');
    } finally {
      if (sym === symRef.current) setBusy(false);
    }
  };

  return (
    <Panel
      title="AI লাইভ কমেন্ট — কারেন্ট ডাটা-ভিত্তিক"
      subtitle={`${symbol} · প্রতিটি উত্তরের আগে সার্ভার তখনকার লাইভ দাম, আসল দৈনিক বার, ফোরকাস্ট ও সার্কিট স্ট্যাটাস নিয়ে ভিত্তি তৈরি করে`}
      icon={<Bot className="h-3.5 w-3.5" />}
      action={
        <button onClick={loadContext} className="flex items-center gap-1 rounded border border-white/10 px-2 py-1 text-[10px] text-slate-400 hover:text-accent" title="লাইভ ভিত্তি রিফ্রেশ">
          <RefreshCw className="h-3 w-3" /> ভিত্তি রিফ্রেশ
        </button>
      }
    >
      <div className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/20 bg-accent/[.06] px-2.5 py-2 text-[10px] text-slate-300">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>
            <b>লাইভ ভিত্তি:</b> {context?.priceSource ?? '—'} · সেশন {context?.sessionDate ?? '—'} ·
            আসল দৈনিক বার <b>{context?.realDailyBars ?? '—'}</b>
            {context?.modelledWarmup ? ` · সিমুলেটেড ওয়ার্ম-আপ ${context.modelledWarmup}` : ''} · শেষ বার {context?.lastBarDate ?? '—'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK.map((q) => (
            <button
              key={q}
              disabled={busy}
              onClick={() => ask(q)}
              className="rounded border border-white/10 bg-base-900/70 px-2 py-1 text-[10px] text-slate-400 hover:border-accent/40 hover:text-accent disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="max-h-[460px] min-h-[180px] space-y-2 overflow-y-auto rounded-lg border border-white/5 bg-base-900/60 p-3">
          {messages.length === 0 && !busy && (
            <div className="py-8 text-center text-[11px] text-slate-500">
              {symbol} সম্পর্কে লাইভ কমেন্ট বা প্রশ্ন লিখুন। উত্তর শুধু বর্তমান DSE ডাটার ভিত্তিতে আসবে।
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div className={`max-w-[92%] rounded-lg px-3 py-2 text-[11px] leading-relaxed whitespace-pre-wrap ${m.role === 'user' ? 'bg-accent/15 text-slate-100' : 'border border-white/5 bg-base-950/80 text-slate-200'}`}>
                {m.role === 'ai' && m.mode && (
                  <div className="mb-1.5 flex items-center gap-1 text-[9px] uppercase tracking-wide text-slate-500">
                    <ShieldCheck className="h-3 w-3 text-accent" /> {m.mode}
                  </div>
                )}
                {m.text}
                {m.disclaimer && <div className="mt-2 border-t border-white/5 pt-1.5 text-[9px] text-amber-400/90">{m.disclaimer}</div>}
              </div>
            </div>
          ))}
          {busy && <div className="text-[11px] text-slate-500">লাইভ ডাটা পড়ে ভিত্তি তৈরি হচ্ছে…</div>}
          <div ref={endRef} />
        </div>

        {err && <div className="text-[11px] text-down">{err}</div>}

        <form
          onSubmit={(e) => { e.preventDefault(); ask(input); }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`${symbol} সম্পর্কে লাইভ প্রশ্ন বা কমেন্ট লিখুন…`}
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-base-950 px-3 py-2 text-[11px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-accent/50"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-[11px] font-semibold text-base-950 hover:opacity-90 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" /> পাঠান
          </button>
        </form>
      </div>
    </Panel>
  );
}
