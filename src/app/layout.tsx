import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/ToastProvider';

const ibmPlexSans = IBM_Plex_Sans({
  variable: '--font-ibm-plex-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta-sans',
  subsets: ['latin'],
  weight: ['600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['500', '700'],
});

export const metadata: Metadata = {
  title: {
    default: 'RiderSaib | The Only App You Need',
    template: '%s | RiderSaib',
  },
  description:
    'Live Bengaluru pickup wait times, unpaid wait tracking, multi-app order math, and dark-store shift dispatch.',
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: 'RiderSaib | The Only App You Need',
    description:
      'Live Bengaluru pickup wait times, unpaid wait tracking, multi-app order math, and dark-store shift dispatch.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#C2410C',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f6f5f2] text-[#1c1917] flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
