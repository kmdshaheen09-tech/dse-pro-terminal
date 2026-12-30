import { useEffect, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'dsepro_install_dismissed_v1';

function flag(value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(DISMISS_KEY) === '1';
    if (value === '1') localStorage.setItem(DISMISS_KEY, '1');
    else localStorage.removeItem(DISMISS_KEY);
  } catch {
    /* private mode — ignore */
  }
  return false;
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone;
    if (standalone || flag()) {
      setHidden(true);
      return;
    }
    setHidden(false);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setHidden(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (hidden) return null;

  const install = async () => {
    if (!deferred) {
      setHelp((v) => !v);
      return;
    }
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === 'accepted') {
      setDeferred(null);
      setHidden(true);
    } else {
      flag('1');
      setHidden(true);
    }
  };

  const dismiss = () => {
    flag('1');
    setHidden(true);
  };

  return (
    <div className="fixed bottom-3 right-3 z-50 w-[min(320px,calc(100vw-24px))] rounded-xl border border-white/10 bg-base-900/95 p-3 shadow-2xl backdrop-blur">
      <div className="flex items-start gap-2">
        <div className="rounded-lg border border-accent/30 bg-accent/10 p-1.5">
          <Download className="h-4 w-4 text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold text-slate-100">DSE Pro-কে অ্যাপ বানান</div>
          <div className="mt-0.5 text-[10px] leading-snug text-slate-500">
            ইনস্টলে হোম স্ক্রিনে আইকন + ফুলস্ক্রিন অ্যাপ পাবেন।
          </div>
        </div>
        <button onClick={dismiss} className="rounded p-1 text-slate-600 hover:bg-white/5 hover:text-slate-300" title="বন্ধ করুন">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {help && (
        <div className="mt-2 rounded-lg border border-white/5 bg-base-950/70 p-2 text-[10px] leading-relaxed text-slate-400">
          <p className="flex items-start gap-1"><Share2 className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> <span><b>Chrome / Edge:</b> ঠিকানা বারের ইনস্টল আইকনে ক্লিক করুন অথবা ⋮ মেনু → “Install app”。</span></p>
          <p className="mt-1 flex items-start gap-1"><Share2 className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> <span><b>iPhone Safari:</b> Share বাটন → “Add to Home Screen”。</span></p>
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <button onClick={() => void install()} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[10px] font-semibold text-base-950 hover:brightness-110">
          <Download className="h-3 w-3" /> {deferred ? 'এখন ইনস্টল করুন' : 'কীভাবে ইনস্টল করবেন'}
        </button>
        {deferred && (
          <button onClick={dismiss} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] text-slate-500 hover:text-slate-200">
            পরে
          </button>
        )}
      </div>
    </div>
  );
}
