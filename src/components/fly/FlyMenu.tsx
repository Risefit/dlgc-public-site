'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * THE MENU ON THE PUBLIC PAGES. A few links along the top on a wide screen,
 * and one "Menu" button that opens the whole site, grouped, on any screen.
 * It opens on a press, never on hover (rule 1), and closes when a page is
 * chosen, when Escape is pressed, or on a press anywhere else.
 *
 * The lists come from the server (src/content/public-site.ts) as `groups`.
 */

type Group = { title: string; items: { href: string; text: string }[] };

const TOP = [
  { href: '/the-flight', text: 'The flight' },
  { href: '/glide-with-us', text: 'Learn to glide' },
  { href: '/membership', text: 'Membership' },
  { href: '/courses', text: 'Courses' },
  { href: '/visiting-pilots', text: 'Visiting pilots' },
];

export function FlyMenu({ groups }: { groups: Group[] }) {
  const [open, setOpen] = useState(false);
  // How much of the screen is left under the bar, so the open menu never runs off the bottom.
  const [room, setRoom] = useState<number | null>(null);
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // A page was chosen: shut the menu.
  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const press = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', press);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', press);
    };
  }, [open]);

  const here = (href: string) => path === href;

  return (
    <div ref={box} className="flex items-center gap-1">
      <ul className="hidden items-center xl:flex">
        {TOP.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={here(l.href) ? 'page' : undefined}
              className={`tap rounded-lg px-3 text-white/90 hover:bg-white/10 hover:text-white ${here(l.href) ? 'underline decoration-windsock decoration-2 underline-offset-8' : ''}`}
            >
              {l.text}
            </Link>
          </li>
        ))}
      </ul>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="fly-menu"
        onClick={() => {
          const bar = box.current?.closest('header');
          if (bar) setRoom(Math.max(240, window.innerHeight - bar.getBoundingClientRect().bottom));
          setOpen((o) => !o);
        }}
        className="tap gap-2 rounded-lg px-3 font-semibold text-white hover:bg-white/10"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </svg>
        {open ? 'Close' : 'Menu'}
      </button>
      <div
        id="fly-menu"
        hidden={!open}
        style={room ? { maxHeight: room } : undefined}
        className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-5rem)] overflow-y-auto overscroll-contain border-t border-white/15 bg-deep shadow-lift"
      >
        <nav aria-label="All pages" className="mx-auto grid max-w-6xl gap-x-8 gap-y-6 px-4 py-7 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-windsock">{g.title}</p>
              <ul className="mt-2">
                {g.items.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={here(l.href) ? 'page' : undefined}
                      className={`tap w-full rounded-lg px-2 text-white hover:bg-white/10 ${here(l.href) ? 'font-semibold underline decoration-windsock decoration-2 underline-offset-4' : ''}`}
                    >
                      {l.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
