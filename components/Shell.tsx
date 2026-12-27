"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Props = { who: string; links: { href: string; label: string }[]; children: ReactNode };

export function Shell({ who, links, children }: Props) {
  const path = usePathname();
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-8 px-5 md:px-8">
          <Link href="/" className="py-4 text-lg font-bold text-accent">TM Health</Link>
          <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:gap-7 md:border-0 md:p-0">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                className="grid h-16 flex-1 place-items-center border-t-3 border-transparent text-center font-semibold whitespace-nowrap text-soft aria-[current]:border-accent aria-[current]:text-accent md:border-t-0 md:border-b-3"
              >
                {label}
              </Link>
            ))}
          </nav>
          <p className="ml-auto text-right text-sm leading-snug text-soft">
            {who}
            <Link href="/" className="ml-3 inline-block py-2 font-semibold text-accent underline underline-offset-4">Switch</Link>
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pt-7 pb-28 md:px-8 md:pt-9 md:pb-16">{children}</main>
    </>
  );
}
