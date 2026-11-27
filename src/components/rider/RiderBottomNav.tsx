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
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 safe-area-pb">
      <div className="max-w-lg mx-auto grid grid-cols-5 h-16">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/rider' ? pathname === '/rider' : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                isActive ? 'text-orange-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {href === '/rider/shifts' && pendingInvites > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {pendingInvites}
                  </span>
                )}
              </div>
              <span>{label}</span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-orange-600" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
