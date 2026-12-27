import type { Metadata } from 'next';
import { DM_Sans, IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Groundwork — AI Information Assistant',
  description:
    'A grounded AI information assistant that answers questions strictly from a verified knowledge sheet, explains when details are unavailable, and logs live Q&A test examples.',
  openGraph: {
    title: 'Groundwork — AI Information Assistant',
    description:
      'A grounded AI information assistant that answers questions strictly from a verified knowledge sheet, explains when details are unavailable, and logs live Q&A test examples.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Groundwork — AI Information Assistant',
    description:
      'A grounded AI information assistant that answers questions strictly from a verified knowledge sheet, explains when details are unavailable, and logs live Q&A test examples.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-zinc-50 text-zinc-900 font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
