import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/figtree';
import '@/styles/globals.css';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: { default: 'LOVORIA — Every Memory Deserves a Story', template: '%s · LOVORIA' },
  description: 'Crie um presente digital único com as suas fotografias, vídeos, cartas e surpresas, e partilhe-o num link exclusivo.',
  icons: { icon: '/favicon.svg' },
};
export const viewport: Viewport = { themeColor: '#FFFBF8', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Saltar para o conteúdo</a>
        <ToastProvider><AuthProvider>{children}</AuthProvider></ToastProvider>
      </body>
    </html>
  );
}
