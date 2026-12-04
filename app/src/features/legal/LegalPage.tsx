import { AppFooter } from '@/components/AppFooter';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BrandMark, BrandWordmark } from '@/components/brand/Brand';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL, supportMailto } from '@/lib/site';
import { cn } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** The date the current versions of the terms and privacy policy took effect. */
export const LEGAL_EFFECTIVE_DATE = 'December 3, 2026';

const HOME_URL = import.meta.env.BASE_URL;
const APP_URL = `${import.meta.env.BASE_URL}app/`;

/**
 * A section of a legal document. LegalPage lists every section in its table of contents.
 */
export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-brand mt-12 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A plain-language box that sums up a document before the full text. */
export function LegalSummary({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-8 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 sm:p-6 [&_ul]:mt-3">
      <p className="!mt-0 font-semibold text-emerald-900 dark:text-emerald-200">{title}</p>
      {children}
    </div>
  );
}

/** A link to the support address. */
export function SupportEmail({ subject }: { subject?: string }) {
  return <a href={supportMailto(subject)}>{SUPPORT_EMAIL}</a>;
}

/** Reads the table of contents from the rendered sections, so documents only need LegalSection. */
function useTableOfContents() {
  const ref = useRef<HTMLElement>(null);
  const [items, setItems] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    const sections = ref.current?.querySelectorAll<HTMLElement>('section[id]') ?? [];
    setItems(Array.from(sections, el => ({ id: el.id, title: el.querySelector('h2')?.textContent ?? el.id })));
  }, []);
  return { ref, items };
}

export function LegalPage({ doc, title, children }: { doc: 'terms' | 'privacy'; title: string; children: ReactNode }) {
  const { ref: articleRef, items: toc } = useTableOfContents();
  const other = doc === 'terms'
    ? { href: PRIVACY_URL, label: 'Privacy Policy' }
    : { href: TERMS_URL, label: 'Terms of Service' };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center gap-3">
          <a href={HOME_URL} className="flex items-center gap-2 min-w-0">
            <BrandMark className="w-8 h-8" />
            <span className="text-lg sm:text-xl truncate"><BrandWordmark /></span>
          </a>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <a href={APP_URL} className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 sm:px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 whitespace-nowrap">
              Open app
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-28">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">On this page</p>
            <ol className="mt-3 space-y-2 text-sm">
              {toc.map(item => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">{item.title}</a>
                </li>
              ))}
            </ol>
            <p className="mt-8 text-sm">
              <a href={other.href} className="font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300">{other.label} →</a>
            </p>
          </div>
        </nav>

        <article
          ref={articleRef}
          className={cn(
            'max-w-3xl text-base leading-relaxed',
            '[&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:pl-1',
            '[&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white',
            '[&_strong]:font-semibold [&_strong]:text-slate-900 dark:[&_strong]:text-white',
            '[&_a]:text-emerald-700 dark:[&_a]:text-emerald-400 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-emerald-800 dark:hover:[&_a]:text-emerald-300',
          )}
        >
          <p className="!mt-0 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Legal</p>
          <h1 className="font-brand mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="!mt-3 text-sm text-slate-500 dark:text-slate-400">Effective {LEGAL_EFFECTIVE_DATE}</p>

          {children}

          <div className="mt-16 pt-6 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
            <p className="!mt-0">
              Questions about this page? Email <SupportEmail subject={title} />. See also our{' '}
              <a href={other.href}>{other.label}</a>.
            </p>
          </div>
        </article>
      </main>

      <AppFooter />
    </div>
  );
}
