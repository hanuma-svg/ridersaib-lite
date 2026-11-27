import type { LucideIcon } from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#d6d3cd] bg-white p-6 text-center flex flex-col items-center">
      <div className="w-10 h-10 rounded-lg bg-[#f6f5f2] text-[#57534e] flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#1c1917]">{title}</h3>
      <p className="text-xs text-[#57534e] mt-1 max-w-xs leading-relaxed">{description}</p>
    </div>
  );
}
