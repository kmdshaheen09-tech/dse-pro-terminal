import { useEffect, useState } from 'react';
import { Check, Info, RotateCcw, Save } from 'lucide-react';
import { Panel } from './ui';

const STORAGE_KEY = 'dsepro_info_note_v1';

export const DEFAULT_NOTE =
  'এই অ্যাপে স্টকের দাম সরাসরি DSE (dsebd.org) থেকে আসে এবং প্রতি ১০ সেকেন্ডে নতুন হয়। চার্টের পুরনো ক্যান্ডেল হিসাব করে বানানো, কিন্তু সবশেষ দাম বাস্তব। DSEX চার্টের পয়েন্টগুলোও DSE থেকেই আসে। এখানের র্যাঙ্ক, স্কোর আর ফোরকাস্ট শুধু প্রযুক্তিগত নজরদারির জন্য—কেনা-বেচার পরামর্শ নয়। নিজের খোঁজ নিয়ে, নিজের ঝুঁকি বুঝে সিদ্ধান্ত নিন।';

export default function InfoNote() {
  const [text, setText] = useState(DEFAULT_NOTE);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setText(stored);
    } catch {
      /* localStorage blocked — default note stays */
    }
  }, []);

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, text);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch {
      setSaved(false);
    }
  };

  const reset = () => {
    setText(DEFAULT_NOTE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <Panel
      title="তথ্য ও নির্দেশনা"
      subtitle="সহজ ভাষায় · আপনি সম্পাদনা ও সংরক্ষণ করতে পারেন"
      icon={<Info className="h-3.5 w-3.5" />}
      action={
        <div className="flex items-center gap-1">
          <button onClick={reset} className="flex items-center gap-1 rounded border border-white/10 px-1.5 py-1 text-[9px] text-slate-500 hover:text-slate-200">
            <RotateCcw className="h-2.5 w-2.5" /> Default
          </button>
          <button onClick={save} className="flex items-center gap-1 rounded border border-accent/30 bg-accent/10 px-1.5 py-1 text-[9px] font-semibold text-accent hover:bg-accent/20">
            {saved ? <Check className="h-2.5 w-2.5" /> : <Save className="h-2.5 w-2.5" />}
            {saved ? 'সংরক্ষিত' : 'আপডেট করুন'}
          </button>
        </div>
      }
    >
      <div className="p-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-md border border-white/10 bg-base-900 p-2.5 text-[11px] leading-relaxed text-slate-300 outline-none focus:border-accent/50"
          placeholder="আপনার নোটি লিখুন…"
        />
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[9px] text-slate-600">
          <span>এই নোট শুধু আপনার ব্রাউজারে সংরক্ষিত হয়—অন্য ডিভাইসে দেখা যাবে না।</span>
          <span className="ml-auto">অক্ষর: {text.length}</span>
        </div>
      </div>
    </Panel>
  );
}
