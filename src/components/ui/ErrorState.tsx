import { AlertCircle } from 'lucide-react';

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3 text-rose-950">
      <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
      <div className="flex-1 text-sm">
        <p className="font-semibold">Could not load this section</p>
        <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 min-h-[44px] px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 transition cursor-pointer"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
