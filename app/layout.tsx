import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LedgerBill — GST Tax Invoice Maker',
  description:
    'Create, finalize, save, and print Indian GST Tax Invoices with automatic CGST/SGST calculations, rounding, and amount in words.',
  openGraph: {
    title: 'LedgerBill — GST Tax Invoice Maker',
    description:
      'Create, finalize, save, and print Indian GST Tax Invoices with automatic CGST/SGST calculations, rounding, and amount in words.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LedgerBill — GST Tax Invoice Maker',
    description:
      'Create, finalize, save, and print Indian GST Tax Invoices with automatic CGST/SGST calculations, rounding, and amount in words.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#F4F5F7] text-[#111827] selection:bg-[#0F4C5C]/15 selection:text-[#0F4C5C]"
      >
        {children}
      </body>
    </html>
  );
}
