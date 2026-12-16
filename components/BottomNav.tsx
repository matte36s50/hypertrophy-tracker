"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAppData } from "@/components/DataProvider";
import {
  IconToday,
  IconProgress,
  IconHistory,
  IconLibrary,
  IconMoon,
  IconSki,
} from "@/components/icons";
import { sessionDue } from "@/lib/snore/program";

// Phone-style bottom tab bar. Active tab = accent icon + label. Sits in normal
// flow at the bottom of the AppShell (not position: fixed, which drifts on iOS
// while scrolling) and respects the home indicator via safe-area padding.
const TABS = [
  { href: "/", label: "Today", icon: IconToday },
  { href: "/progression", label: "Progress", icon: IconProgress },
  { href: "/ski", label: "Ski", icon: IconSki },
  { href: "/snore", label: "Snore", icon: IconMoon },
  { href: "/history", label: "History", icon: IconHistory },
  { href: "/library", label: "Library", icon: IconLibrary },
];

export function BottomNav() {
  const pathname = usePathname();
  const { data } = useAppData();
  // A dot on the Snore tab when a session is due (past a reminder time).
  // Re-checked each minute and on every navigation.
  const [minute, setMinute] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setMinute((m) => m + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  const [snoreDue, setSnoreDue] = useState(false);
  useEffect(() => {
    setSnoreDue(Boolean(data.snore && sessionDue(data.snore, new Date())));
  }, [data.snore, pathname, minute]);

  return (
    <nav
      className="z-40 shrink-0 border-t border-border bg-surface"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex w-full max-w-md items-stretch justify-around">
        {TABS.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={`flex flex-col items-center gap-[3px] pb-1.5 pt-2.5 text-[11px] font-bold transition-colors ${
                  active ? "text-accent-text" : "text-text-3"
                }`}
              >
                <span className="relative">
                  <Icon s={24} active={active} />
                  {tab.href === "/snore" && snoreDue && (
                    <span
                      className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-streak"
                      aria-label="Session due"
                    />
                  )}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
