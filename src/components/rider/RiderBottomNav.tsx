'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Timer, ListOrdered, Briefcase, User } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/rider', label: 'Pulse', icon: MapPin },
  { href: '/rider/timer', label: 'Wait', icon: Timer },
  { href: '/rider/orders', label: 'Orders', icon: ListOrdered },
  { href: '/rider/shifts', label: 'Shifts', icon: Briefcase },
  { href: '/rider/profile', label: 'Profile', icon: User },
] as const;

export function RiderBottomNav({ pendingInvites = 0 }: { pendingInvites?: number }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Rider navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e2dfd7]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 h-[68px]">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = href === '/rider' ? pathname === '/rider' : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 text-xs font-semibold transition ${
                isActive ? 'text-[#c2410c]' : 'text-[#57534e] hover:text-[#1c1917]'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {href === '/rider/shifts' && pendingInvites > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#c2410c] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {pendingInvites}
                  </span>
                )}
              </div>
              <span>{label}</span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-[#c2410c]" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
