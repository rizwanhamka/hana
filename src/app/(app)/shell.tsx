"use client";

import { Suspense, useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { SolarProvider } from "@solar-icons/react";
import {
  AddCircleIcon,
  ArchiveDownIcon,
  BrainIcon,
  CalendarDateIcon,
  ChatRoundDotsIcon,
  CloseIcon,
  FolderOpenIcon,
  HamburgerMenuIcon,
  Logout2Icon,
  MagnifierIcon,
  MinimizeSquare3Icon,
  SettingsMinimalisticIcon,
  TrashBinTrashIcon,
  Wallet2Icon,
  AltArrowRightIcon,
} from "@solar-icons/react/linear";
import { createClient } from "@/lib/supabase/client";
import { formatRp, formatRpPenuh } from "@/lib/format";
import type { Conversation, Schedule, Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/* ─────────────── Navigation data ─────────────── */
type NavIcon = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const NAV = [
  { href: "/chat", label: "Chat", icon: ChatRoundDotsIcon },
  { href: "/memory", label: "Memory", icon: BrainIcon },
  { href: "/files", label: "Berkas", icon: FolderOpenIcon },
  { href: "/spending", label: "Pengeluaran", icon: Wallet2Icon },
  { href: "/settings", label: "Pengaturan", icon: SettingsMinimalisticIcon },
];

const MORE_NAV = [
  { href: "/archive", label: "Arsip", icon: ArchiveDownIcon },
  { href: "/schedule", label: "Jadwal", icon: CalendarDateIcon },
];

/* ─────────────── Sidebar Body ─────────────── */
function SidebarBody({
  onNavigate,
  collapsed,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [cari, setCari] = useState("");
  const [hapusConfirm, setHapusConfirm] = useState<string | null>(null);

  const { data: obrolan, isLoading: loadingObrolan } = useQuery({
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

  async function hapusObrolan(id: string) {
    try {
      await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    } catch {
      await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: true }),
      });
    }
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    if (pathname === `/chat/${id}`) router.push("/chat");
    setHapusConfirm(null);
  }

  const navItem = (href: string, label: string, Icon: NavIcon) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        title={collapsed ? label : undefined}
        className={cn(
          "group flex items-center gap-2.5 rounded-lg px-2.5 b3 transition-all duration-150",
          collapsed ? "h-9 w-9 justify-center" : "h-9",
          active
            ? "bg-primary-100/60 font-semibold text-primary-700"
            : "text-ink-muted hover:bg-surface-alt hover:text-ink"
        )}
      >
        <Icon
          className={cn(
            "size-[17px] shrink-0",
            active ? "text-primary-600" : "text-ink-muted group-hover:text-ink"
          )}
          aria-hidden
        />
        {!collapsed && <span>{label}</span>}
      </Link>
    );
  };

  /* ── Collapsed sidebar: icon-only ── */
  if (collapsed) {
    return (
      <div className="flex h-full flex-col items-center gap-1 py-3">
        <Link
          href="/chat"
          onClick={onNavigate}
          className="mb-2 flex size-9 items-center justify-center rounded-xl bg-primary-10 text-lg transition-transform hover:scale-105 active:scale-95"
          title="Hana"
        >
          🌸
        </Link>
        <button
          onClick={() => router.push("/chat")}
          className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary-500 text-white transition-all hover:bg-primary-400 hover:-translate-y-px active:scale-95"
          title="Obrolan baru"
        >
          <AddCircleIcon className="size-[17px]" aria-hidden />
        </button>
        <div className="my-1 h-px w-5 bg-line" />
        {NAV.map((n) => navItem(n.href, n.label, n.icon))}
        {MORE_NAV.map((n) => navItem(n.href, n.label, n.icon))}
        <div className="flex-1" />
        <button
          onClick={onToggleCollapse}
          className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors"
          title="Perluas sidebar"
        >
          <AltArrowRightIcon className="size-[17px]" aria-hidden />
        </button>
        <button
          onClick={logout}
          className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors"
          title="Keluar"
        >
          <Logout2Icon className="size-[17px]" aria-hidden />
        </button>
      </div>
    );
  }

  /* ── Full sidebar ── */
  return (
    <div className="flex h-full flex-col rounded-2xl bg-surface border border-line/60 shadow-bento overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2.5">
        <Link href="/chat" onClick={onNavigate} className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-8 items-center justify-center rounded-xl bg-primary-10 text-lg transition-transform hover:scale-105 active:scale-95"
          >
            🌸
          </span>
          <div>
            <p className="h5 font-bold text-ink leading-none tracking-tight">Hana</p>
            <p className="b5 text-ink-muted mt-0.5">Asisten Pribadi</p>
          </div>
        </Link>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="flex size-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors"
            title="Kecilkan sidebar"
          >
            <MinimizeSquare3Icon className="size-[15px]" aria-hidden />
          </button>
        )}
      </div>

      {/* New chat button */}
      <div className="px-3 pb-2.5">
        <Button
          className="w-full active:scale-[0.98] transition-all"
          size="sm"
          onClick={() => {
            router.push("/chat");
            onNavigate?.();
          }}
        >
          <AddCircleIcon className="size-4 shrink-0" aria-hidden /> Obrolan baru
        </Button>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <MagnifierIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-muted"
          />
          <Input
            type="search"
            placeholder="Cari obrolan…"
            aria-label="Cari obrolan"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="h-8 pl-8 b4 text-ink"
          />
        </div>
      </div>

      {/* Conversation list — scrollable flex-1 */}
      <div className="flex min-h-0 flex-1 flex-col px-3 pb-2 gap-1">
        <p className="b5 px-0.5 font-semibold uppercase tracking-wider text-ink-muted/50">
          Obrolan
        </p>
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto bento-scroll">
          {loadingObrolan ? (
            <div className="flex flex-col gap-1.5 px-0.5 py-1 animate-smooth-in" aria-label="Memuat daftar obrolan…">
              {[80, 60, 75, 50, 65].map((w, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 h-9 px-2.5 rounded-lg bg-surface-alt/60 animate-pulse"
                >
                  <div className="size-2 rounded-full bg-line shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="h-3 rounded bg-line" style={{ width: `${w}%` }} />
                    <div className="h-2 w-12 rounded bg-line/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : tampilObrolan.length === 0 ? (
            <p className="b4 rounded-lg bg-surface-alt px-3 py-3 text-center text-ink-muted animate-smooth-in">
              {cari ? "Tidak ketemu." : "Belum ada obrolan."}
            </p>
          ) : (
            tampilObrolan.map((c) => {
              const aktif = pathname === `/chat/${c.id}`;
              return (
                <div
                  key={c.id}
                  className={cn(
                    "group relative flex items-center rounded-lg transition-all duration-150",
                    aktif ? "bg-primary-10 text-primary-700" : "hover:bg-surface-alt"
                  )}
                >
                  {aktif && (
                    <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-primary-500" />
                  )}
                  <Link
                    href={`/chat/${c.id}`}
                    onClick={onNavigate}
                    aria-current={aktif ? "page" : undefined}
                    className="min-w-0 flex-1 px-2.5 py-1.5"
                  >
                    <p className={cn("b3 truncate leading-snug", aktif ? "font-semibold text-primary-700" : "font-medium text-ink")}>{c.title}</p>
                    <p className="b5 text-ink-muted">
                      {new Date(c.updated_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </Link>
                  {hapusConfirm === c.id ? (
                    <div className="flex items-center gap-1 pr-1.5 animate-smooth-in">
                      <button
                        onClick={() => hapusObrolan(c.id)}
                        className="rounded-md bg-danger px-2 py-0.5 b5 text-white font-medium transition-colors hover:bg-danger/80"
                      >
                        Hapus
                      </button>
                      <button
                        onClick={() => setHapusConfirm(null)}
                        className="rounded-md px-2 py-0.5 b5 text-ink-muted transition-colors hover:bg-surface-alt"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setHapusConfirm(c.id)}
                      className="mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-0 transition-all group-hover:opacity-100 hover:bg-danger-soft hover:text-danger"
                      title="Hapus obrolan"
                    >
                      <TrashBinTrashIcon className="size-3" aria-hidden />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Nav section — pinned at bottom, no scroll */}
      <div className="border-t border-line/50 px-3 pt-2 pb-2.5 flex-none">
        <p className="b5 mb-1 px-0.5 font-semibold uppercase tracking-wider text-ink-muted/50">
          Menu
        </p>
        <div className="flex flex-col gap-0.5">
          {NAV.map((n) => navItem(n.href, n.label, n.icon))}
          {MORE_NAV.map((n) => navItem(n.href, n.label, n.icon))}
        </div>
        <div className="mt-1.5 border-t border-line/40 pt-1.5">
          <button
            onClick={logout}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 b3 text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Logout2Icon className="size-[17px] shrink-0" aria-hidden />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Right Panel Widgets ─────────────── */
function ScheduleWidget() {
  const { data } = useQuery({
    queryKey: ["schedules"],
    queryFn: async (): Promise<Schedule[]> => {
      const r = await fetch("/api/schedules");
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 60_000,
  });

  const hariIniIdx = new Date().getDay();
  const dayOfWeek = hariIniIdx === 0 ? 7 : hariIniIdx;
  const hariIniStr = new Date().toISOString().slice(0, 10);

  const jadwalHariIni = (data ?? [])
    .filter(
      (s) =>
        (s.type === "kuliah" && s.day_of_week === dayOfWeek) ||
        (s.type === "ujian" && s.event_date === hariIniStr)
    )
    .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));

  const ujianTerdekat = (data ?? [])
    .filter((s) => s.type === "ujian" && (s.event_date ?? "") >= hariIniStr)
    .sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? ""))
    .slice(0, 2);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Section header */}
      <div className="mb-2 flex items-center justify-between">
        <p className="b4 font-semibold text-ink-muted uppercase tracking-wider">Jadwal hari ini</p>
        <Link
          href="/schedule"
          className="b5 text-primary-500 hover:text-primary-600 transition-colors font-semibold"
        >
          Lihat semua →
        </Link>
      </div>

      {jadwalHariIni.length === 0 ? (
        <p className="b4 rounded-lg bg-surface-alt px-3 py-2.5 text-center text-ink-muted">
          Kosong hari ini 🎉
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto bento-scroll">
          {jadwalHariIni.slice(0, 6).map((s) => (
            <div
              key={s.id}
              className={cn(
                "flex items-start gap-2 rounded-lg px-2.5 py-1.5",
                s.type === "ujian" ? "bg-warning-soft/60" : "bg-surface-alt/70"
              )}
            >
              <span className="b4 font-bold tabular-nums text-primary-600 shrink-0 w-[3.2rem] leading-snug">
                {s.start_time?.slice(0, 5) ?? "—"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="b3 truncate font-medium text-ink leading-snug">{s.title}</p>
                {s.room && (
                  <p className="b5 truncate text-ink-muted">{s.room}</p>
                )}
              </div>
              {s.type === "ujian" && (
                <span className="b5 shrink-0 rounded px-1.5 py-0.5 bg-warning/15 text-warning font-semibold">
                  Ujian
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {ujianTerdekat.length > 0 && (
        <div className="mt-2 border-t border-line/40 pt-2 flex-none">
          <p className="b5 font-semibold text-ink-muted mb-1">Ujian terdekat</p>
          {ujianTerdekat.map((s) => (
            <div key={s.id} className="flex items-center gap-2 py-0.5">
              <span className="b5 font-semibold text-warning shrink-0 w-12 tabular-nums">
                {s.event_date
                  ? new Date(`${s.event_date}T00:00:00`).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })
                  : "—"}
              </span>
              <p className="b4 truncate text-ink">{s.title}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SpendingWidget() {
  const fmtTanggalWib = useMemo(
    () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    []
  );

  const { data } = useQuery({
    queryKey: ["transactions"],
    queryFn: async (): Promise<Transaction[]> => {
      const dari = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
      const r = await fetch(`/api/transactions?from=${dari}`);
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 60_000,
  });

  const semua = (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) }));
  const [kini] = useState(() => Date.now());
  const hariIni = fmtTanggalWib.format(new Date(kini));
  const batas30 = kini - 30 * 864e5;

  const pengeluaranHariIni = semua
    .filter((t) => fmtTanggalWib.format(new Date(t.occurred_at)) === hariIni)
    .reduce((s, t) => s + t.amount, 0);

  const pengeluaranBulan = semua
    .filter((t) => Date.parse(t.occurred_at) >= batas30)
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="flex-none">
      {/* Section header */}
      <div className="mb-2 flex items-center justify-between">
        <p className="b4 font-semibold text-ink-muted uppercase tracking-wider">Pengeluaran</p>
        <Link
          href="/spending"
          className="b5 text-primary-500 hover:text-primary-600 transition-colors font-semibold"
        >
          Detail →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl bg-surface-alt px-3 py-2.5">
          <p
            className="h5 font-bold tabular-nums text-ink truncate leading-none"
            title={formatRpPenuh(pengeluaranHariIni)}
          >
            {formatRp(pengeluaranHariIni)}
          </p>
          <p className="b5 text-ink-muted mt-1">Hari ini</p>
        </div>
        <div className="min-w-0 rounded-xl bg-surface-alt px-3 py-2.5">
          <p
            className="h5 font-bold tabular-nums text-ink truncate leading-none"
            title={formatRpPenuh(pengeluaranBulan)}
          >
            {formatRp(pengeluaranBulan)}
          </p>
          <p className="b5 text-ink-muted mt-1">30 hari</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Bottom Nav (Mobile) ─────────────── */
function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/96 backdrop-blur-md px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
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
                "relative flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 b5 transition-colors",
                active ? "font-semibold text-primary-600" : "text-ink-muted hover:text-ink"
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span>{label}</span>
              {active && (
                <span aria-hidden className="absolute top-1 size-1 rounded-full bg-primary-500" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/* ─────────────── Content Area ─────────────── */
function ContentArea({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChatPage = pathname === "/chat" || pathname.startsWith("/chat/");

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Main */}
      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          isChatPage ? "overflow-hidden" : "overflow-y-auto"
        )}
      >
        <div
          className={cn(
            "mx-auto w-full",
            isChatPage
              ? "flex h-full min-h-0 flex-col px-4 pt-3 pb-3"
              : "max-w-5xl px-4 pt-4 pb-24 lg:px-5 lg:pt-5 lg:pb-8"
          )}
        >
          {children}
        </div>
      </main>

      {/* ─── Right Panel (desktop only, chat pages) ─── */}
      {isChatPage && (
        <aside
          aria-label="Panel konteks"
          className="hidden w-[260px] shrink-0 flex-col py-2 pr-2 xl:flex"
        >
          {/*
            Outer: full height, white rounded panel with border.
            Inner structure:
            - Schedule section: flex-1 so it grows to fill remaining space
            - Spending section: flex-none, pinned at bottom of panel
          */}
          <div className="flex h-full min-h-0 flex-col rounded-2xl bg-surface border border-line/60 shadow-bento overflow-hidden">
            {/* Schedule — grows to fill */}
            <div className="flex min-h-0 flex-1 flex-col p-3 pb-2">
              <Suspense fallback={null}>
                <ScheduleWidget />
              </Suspense>
            </div>

            {/* Divider */}
            <div className="mx-3 h-px bg-line/50 flex-none" />

            {/* Spending — fixed height at bottom */}
            <div className="flex-none p-3 pt-2.5">
              <Suspense fallback={null}>
                <SpendingWidget />
              </Suspense>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

/* ─────────────── Main Shell ─────────────── */
export default function Shell({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <SolarProvider strokeWidth={1.5}>
        <div className="flex h-dvh overflow-hidden bg-canvas">
          {/* ─── Sidebar desktop ─── */}
          <aside
            className={cn(
              "hidden h-full shrink-0 p-2 lg:flex lg:flex-col transition-[width] duration-300",
              collapsed ? "w-[56px]" : "w-[252px]"
            )}
            style={{ transitionTimingFunction: "var(--ease-smooth)" }}
          >
            <Suspense fallback={null}>
              <SidebarBody
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed(!collapsed)}
              />
            </Suspense>
          </aside>

          {/* ─── Drawer mobile ─── */}
          {drawer && (
            <div
              className="fixed inset-0 z-50 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi"
            >
              <div
                className="absolute inset-0 bg-ink/20 backdrop-blur-sm"
                onClick={() => setDrawer(false)}
              />
              <aside
                className="absolute top-0 left-0 h-full w-[252px] bg-canvas p-2 shadow-lift"
                style={{ animation: "slideInLeft 0.25s var(--ease-smooth) both" }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDrawer(false)}
                  aria-label="Tutup menu"
                  className="absolute top-3 right-3 z-10 size-8 rounded-xl"
                >
                  <CloseIcon className="size-4 shrink-0" aria-hidden />
                </Button>
                <Suspense fallback={null}>
                  <SidebarBody onNavigate={() => setDrawer(false)} />
                </Suspense>
              </aside>
            </div>
          )}

          {/* ─── Main content area ─── */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Topbar mobile */}
            <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface/95 backdrop-blur-md px-3 lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDrawer(true)}
                aria-label="Buka menu"
                className="size-8 rounded-xl"
              >
                <HamburgerMenuIcon className="size-[18px] shrink-0" aria-hidden />
              </Button>
              <span aria-hidden className="text-lg leading-none">🌸</span>
              <span className="h5 font-bold text-ink">Hana</span>
            </header>

            <Suspense fallback={null}>
              <ContentArea>{children}</ContentArea>
            </Suspense>

            {/* Bottom nav mobile */}
            <Suspense fallback={null}>
              <BottomNav />
            </Suspense>
          </div>
        </div>
      </SolarProvider>
    </QueryClientProvider>
  );
}
