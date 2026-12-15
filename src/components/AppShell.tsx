"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Home, Users, Scissors, Box, Settings } from "lucide-react";
import { Brand } from "./Brand";
import { usePrefs } from "@/lib/store";

const NAV = [
  { href: "/app", label: "Workshop", short: "Workshop", icon: Home },
  { href: "/app/clients", label: "Clients", short: "Clients", icon: Users },
  { href: "/app/pattern", label: "Pattern drafting", short: "Draft", icon: Scissors },
  { href: "/app/studio", label: "3D studio", short: "Studio", icon: Box },
  { href: "/app/settings", label: "Settings", short: "Settings", icon: Settings },
];

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  if (href === "/app/clients") return pathname.startsWith("/app/client");
  return pathname.startsWith(href);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const prefs = usePrefs();

  return (
    <div className="app">
      <aside className="sidebar" aria-label="Main">
        <Link href="/" aria-label="Obioma home">
          <Brand />
        </Link>
        <nav className="nav">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(pathname, href) ? "page" : undefined}>
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={online ? "net" : "net off"}>{online ? "Online" : "Offline, saving on this device"}</span>
          <span className="mono">{prefs.credits} cloud credits left</span>
        </div>
      </aside>
      <main id="main" className="main">
        {children}
      </main>
      <nav className="tabbar" aria-label="Main">
        {NAV.map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={isActive(pathname, href) ? "page" : undefined}>
            <Icon size={20} strokeWidth={1.5} />
            {short}
          </Link>
        ))}
      </nav>
    </div>
  );
}
