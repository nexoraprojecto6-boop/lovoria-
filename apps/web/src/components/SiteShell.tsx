import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export function SiteShell({ children }: { children: ReactNode }) {
  return (<><SiteHeader /><main id="conteudo">{children}</main><SiteFooter /></>);
}
