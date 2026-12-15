"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Home, Users, ClipboardList, Scissors, Box, Settings, Cloud, CloudOff, LogIn, LogOut } from "lucide-react";
import { Brand } from "./Brand";
import MasterCutter from "./MasterCutter";
import { authClient } from "@/lib/auth-client";
import { setAuthSyncEnabled, usePrefs, useSyncStatus } from "@/lib/store";

const DESKTOP_NAV = [
  { href: "/app", label: "Workshop", icon: Home },
  { href: "/app/clients", label: "Clients", icon: Users },
  { href: "/app/orders", label: "Orders", icon: ClipboardList },
  { href: "/app/pattern", label: "Pattern drafting", icon: Scissors },
  { href: "/app/studio", label: "3D studio", icon: Box },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV = [
  { href: "/app", short: "Workshop", icon: Home },
  { href: "/app/clients", short: "Clients", icon: Users },
  { href: "/app/orders", short: "Orders", icon: ClipboardList },
  { href: "/app/pattern", short: "Draft", icon: Scissors },
  { href: "/app/settings", short: "Settings", icon: Settings },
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
  const router = useRouter();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const prefs = usePrefs();
  const { status: syncStatus } = useSyncStatus();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user as
    | { id: string; name?: string; email?: string; workshopName?: string; city?: string; phone?: string }
    | undefined;

  useEffect(() => {
    if (isPending) return;
    if (user?.id) {
      setAuthSyncEnabled(true, {
        workshopName: user.workshopName,
        city: user.city,
        phone: user.phone,
      });
    } else {
      setAuthSyncEnabled(false);
    }
  }, [isPending, user?.id, user?.workshopName, user?.city, user?.phone]);

  const handleSignOut = async () => {
    await authClient.signOut();
    setAuthSyncEnabled(false);
    router.refresh();
  };

  return (
    <div className="app">
      <aside className="sidebar" aria-label="Main">
        <Link href="/" aria-label="Obioma home">
          <Brand />
        </Link>
        {(prefs.workshopName || user?.name) && (
          <div style={{ padding: "0 8px", marginTop: -12, marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {prefs.workshopName || user?.name}
            </div>
            {prefs.city && <div style={{ fontSize: 12, color: "var(--text-3)" }}>{prefs.city}</div>}
          </div>
        )}
        <nav className="nav">
          {DESKTOP_NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(pathname, href) ? "page" : undefined}>
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          {user ? (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span className="net" style={{ color: "var(--text-2)" }}>
                  {!online
                    ? "Offline (local)"
                    : syncStatus === "syncing"
                      ? "Syncing…"
                      : syncStatus === "error"
                        ? "Sync paused"
                        : "Cloud synced"}
                </span>
                {online ? <Cloud size={14} strokeWidth={1.5} /> : <CloudOff size={14} strokeWidth={1.5} />}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn btn-ghost btn-sm"
                  style={{ height: 26, padding: "0 6px" }}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={13} strokeWidth={1.5} />
                </button>
              </div>
            </>
          ) : (
            <>
              <span className={online ? "net" : "net off"}>{online ? "Local only" : "Offline, saving locally"}</span>
              <Link href="/sign-in" className="btn btn-secondary btn-sm" style={{ width: "100%" }}>
                <LogIn size={14} strokeWidth={1.5} />
                Sign in to sync
              </Link>
            </>
          )}
        </div>
      </aside>

      <main id="main" className="main">
        {children}
      </main>

      <MasterCutter signedIn={Boolean(user)} />

      <nav className="tabbar" aria-label="Main">
        {MOBILE_NAV.map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={isActive(pathname, href) ? "page" : undefined}>
            <Icon size={20} strokeWidth={1.5} />
            {short}
          </Link>
        ))}
      </nav>
    </div>
  );
}
