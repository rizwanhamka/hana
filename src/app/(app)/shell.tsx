"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  Archive,
  Brain,
  CalendarDays,
  FolderOpen,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const NAV = [
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/files", label: "Berkas", icon: FolderOpen },
  { href: "/spending", label: "Pengeluaran", icon: Wallet },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

const MORE_NAV = [
  { href: "/archive", label: "Arsip", icon: Archive },
  { href: "/schedule", label: "Jadwal", icon: CalendarDays },
];

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [cari, setCari] = useState("");

  const { data: obrolan } = useQuery({
    queryKey: ["conversations"],
    queryFn: async (): Promise<Conversation[]> => {
      const r = await fetch("/api/conversations");
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 30_000,
  });

  const tampilObrolan = (obrolan ?? [])
    .filter((c) => c.title.toLowerCase().includes(cari.trim().toLowerCase()))
    .slice(0, 50);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const item = (href: string, label: string, Icon: typeof Archive) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-10 items-center gap-3 rounded-md border px-3 b3 transition-colors duration-200",
          active
            ? "border-primary-200 bg-primary-10 font-semibold text-ink"
            : "border-transparent text-ink-muted hover:bg-primary-10 hover:text-ink"
        )}
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <Link href="/chat" onClick={onNavigate} className="flex items-center gap-2 px-1">
        <span aria-hidden className="text-2xl">
          🌸
        </span>
        <span className="h4 text-ink">Hana</span>
      </Link>

      <Button className="w-full" onClick={() => router.push("/chat")}>
        <Plus className="size-4" aria-hidden /> Obrolan baru
      </Button>

      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
        />
        <Input
          type="search"
          placeholder="Cari obrolan…"
          aria-label="Cari obrolan"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        <p className="b5 px-1 text-ink-muted uppercase">Obrolan</p>
        {tampilObrolan.length === 0 ? (
          <p className="b4 rounded-md bg-surface-alt px-3 py-4 text-center text-ink-muted">
            {cari ? "Tidak ketemu. Coba kata lain." : "Belum ada obrolan."}
          </p>
        ) : (
          tampilObrolan.map((c) => {
            const aktif = pathname === `/chat/${c.id}`;
            return (
              <Link
                key={c.id}
                href={`/chat/${c.id}`}
                onClick={onNavigate}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "rounded-md border px-3 py-2 transition-colors duration-200",
                  aktif
                    ? "border-primary-200 bg-primary-10"
                    : "border-transparent hover:bg-primary-10"
                )}
              >
                <p className="b3 truncate font-medium text-ink">{c.title}</p>
                <p className="b4 text-ink-muted">
                  {new Date(c.updated_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                  })}
                </p>
              </Link>
            );
          })
        )}

        <details className="mt-2">
          <summary className="b5 cursor-pointer px-1 text-ink-muted uppercase">
            Arsip
          </summary>
          <div className="mt-1 flex flex-col gap-1">
            {item("/archive", "Arsip", Archive)}
          </div>
        </details>

        <p className="b5 mt-2 px-1 text-ink-muted uppercase">Menu</p>
        {NAV.map((n) => item(n.href, n.label, n.icon))}
        {MORE_NAV.filter((n) => n.href !== "/archive").map((n) =>
          item(n.href, n.label, n.icon)
        )}
      </div>

      <Button variant="ghost" className="w-full justify-start" onClick={logout}>
        <LogOut className="size-4" aria-hidden /> Keluar
      </Button>
    </div>
  );
}

function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="flex">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-0.5 rounded-md py-2 b5",
                active ? "text-primary-600" : "text-ink-muted"
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
              {active && (
                <span aria-hidden className="absolute top-0 size-1 rounded-full bg-primary-500" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
    <div className="min-h-dvh bg-surface lg:flex">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-70 shrink-0 border-r border-line lg:block">
        <Suspense fallback={null}>
          <SidebarBody />
        </Suspense>
      </aside>

      {/* Drawer mobile */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
            onClick={() => setDrawer(false)}
          />
          <aside className="absolute top-0 left-0 h-full w-70 bg-surface shadow-lift">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDrawer(false)}
              aria-label="Tutup menu"
              className="absolute top-3 right-3"
            >
              <X className="size-4" aria-hidden />
            </Button>
            <Suspense fallback={null}>
              <SidebarBody onNavigate={() => setDrawer(false)} />
            </Suspense>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar mobile */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface px-4 lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setDrawer(true)} aria-label="Buka menu">
            <Menu className="size-5" aria-hidden />
          </Button>
          <span aria-hidden className="text-xl">
            🌸
          </span>
          <span className="h5 text-ink">Hana</span>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 lg:px-6 lg:pt-6 lg:pb-6">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>

        {/* Bottom nav mobile */}
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      </div>
    </div>
    </QueryClientProvider>
  );
}
