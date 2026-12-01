'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * THE MENU ON THE PUBLIC PAGES. A few links along the top on a wide screen,
 * and one "Menu" button that opens the whole site, grouped, on any screen.
 * "Courses" in the top links is a button too: it opens the courses, a page
 * each. Both open on a press, never on hover, and close when a page is
 * chosen, when Escape is pressed, or on a press anywhere else.
 *
 * The lists come from the server (src/content/public-site.ts) as `groups`.
 * The open menu starts with "Members' sign-in": the way to the members'
 * portal, which is another website. (On a wider screen the same link is a
 * button in the bar itself.)
 */

type Group = { title: string; items: { href: string; text: string }[] };

const TOP = [
  { href: '/the-flight', text: 'The flight' },
  { href: '/courses', text: 'Courses', sub: 'Courses' },
  { href: '/learn-to-glide', text: 'Learn to glide' },
  { href: '/membership', text: 'Membership' },
  // Only on the widest screens: with "Members" in the bar there is no room for it at 1280, and it is in the Menu on every screen.
  { href: '/visiting-pilots', text: 'Visiting pilots', wide: true },
];

export function FlyMenu({ groups, membersUrl }: { groups: Group[]; /** the members' portal's sign-in page: another website */ membersUrl?: string }) {
  const [open, setOpen] = useState(false);
  // Which of the top links' own short lists is open (the group's title), if any.
  const [sub, setSub] = useState<string | null>(null);
  // How much of the screen is left under the bar, so the open menu never runs off the bottom.
  const [room, setRoom] = useState<number | null>(null);
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // A page was chosen: shut the menu.
  useEffect(() => {
    setOpen(false);
    setSub(null);
  }, [path]);

  useEffect(() => {
    if (!open && !sub) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (open) button.current?.focus();
        setOpen(false);
        setSub(null);
      }
    };
    const press = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false);
        setSub(null);
      }
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', press);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', press);
    };
  }, [open, sub]);

  const here = (href: string) => path === href;

  return (
    <div ref={box} className="flex items-center gap-1">
      <ul className="hidden items-center xl:flex">
        {TOP.map((l) => {
          const list = 'sub' in l ? groups.find((g) => g.title === l.sub) : undefined;
          if (!list) {
            return (
              <li key={l.href} className={'wide' in l && l.wide ? 'hidden 2xl:block' : undefined}>
                <Link
                  href={l.href}
                  aria-current={here(l.href) ? 'page' : undefined}
                  className={`tap rounded-lg px-3 text-white/90 hover:bg-white/10 hover:text-white ${here(l.href) ? 'underline decoration-windsock decoration-2 underline-offset-8' : ''}`}
                >
                  {l.text}
                </Link>
              </li>
            );
          }
          const shown = sub === list.title;
          const inside = list.items.some((i) => here(i.href));
          return (
            <li key={l.href} className="relative">
              <button
                type="button"
                aria-expanded={shown}
                aria-controls={`top-${list.title}`}
                onClick={() => {
                  setOpen(false);
                  setSub(shown ? null : list.title);
                }}
                className={`tap gap-1.5 rounded-lg px-3 text-white/90 hover:bg-white/10 hover:text-white ${inside ? 'underline decoration-windsock decoration-2 underline-offset-8' : ''}`}
              >
                {l.text}
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className={`transition-transform ${shown ? 'rotate-180' : ''}`}>
                  <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <ul id={`top-${list.title}`} hidden={!shown} className="absolute left-0 top-full z-50 mt-2 w-72 rounded-card border border-white/15 bg-deep p-2 shadow-lift">
                {list.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} aria-current={here(i.href) ? 'page' : undefined} className={`tap w-full rounded-lg px-3 text-white hover:bg-white/10 ${here(i.href) ? 'font-semibold underline decoration-windsock decoration-2 underline-offset-4' : ''}`}>
                      {i.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="fly-menu"
        onClick={() => {
          const bar = box.current?.closest('header');
          if (bar) setRoom(Math.max(240, window.innerHeight - bar.getBoundingClientRect().bottom));
          setSub(null);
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
        {membersUrl && (
          <p className="mx-auto max-w-6xl px-4 pt-5">
            <a href={membersUrl} className="pill-ghost w-full justify-center sm:w-auto" data-members-menu>
              Members’ sign-in
            </a>
          </p>
        )}
        <nav aria-label="All pages" className="mx-auto grid max-w-6xl gap-x-8 gap-y-6 px-4 py-7 sm:grid-cols-2 lg:grid-cols-5">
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
