'use client';

import { Sparkles } from 'lucide-react';

export function DemoBanner() {
  return (
    <div className="bg-slate-900 text-slate-100 px-3 py-1.5 text-xs flex items-center justify-center gap-2 border-b border-slate-800">
      <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
      <span>
        <strong className="text-orange-400 font-semibold">Demo Mode:</strong> Mock OTP auth
        (code <code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300">1234</code>) &amp;
        simulated Bengaluru zone data. No real aggregator APIs or payments.
      </span>
    </div>
  );
}
