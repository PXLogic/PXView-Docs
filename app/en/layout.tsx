import { Provider } from '@/components/provider';
import { source } from '@/lib/source';
import '@/app/global.css';
import type { ReactNode } from 'react';
export default function Layout({ children }: { children: ReactNode }) {
 const englishPaths = source.getPages('en').map(page => page.url.replace(/^\/en(?=\/|$)/, ''));
 return <html lang="en" suppressHydrationWarning><body className="flex flex-col min-h-screen font-sans"><Provider locale="en" englishPaths={englishPaths}>{children}</Provider></body></html>;
}
