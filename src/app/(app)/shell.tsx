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

  ClockCircleIcon,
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

/* ─────────────── Rupiah formatter ─────────────── */
/* (formatRp/formatRpPenuh dari @/lib/format) */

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

  async function hapusObrolan(id: string) {
    try {
      await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    } catch {
      // fallback: archive instead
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
          "group flex items-center gap-3 rounded-xl px-3 b3 transition-all duration-200",
          collapsed ? "h-10 w-10 justify-center" : "h-10",
          active
            ? "bg-primary-100/60 font-semibold text-primary-700"
            : "text-ink-muted hover:bg-primary-10 hover:text-ink"
        )}
      >
        <Icon
          className={cn(
            "size-[18px] shrink-0 transition-colors",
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
      <div className="flex h-full flex-col items-center gap-1 py-4">
        {/* Logo */}
        <Link
          href="/chat"
          onClick={onNavigate}
          className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-10 text-xl transition-transform hover:scale-105"
          title="Hana"
        >
          🌸
        </Link>

        {/* New chat */}
        <button
          onClick={() => router.push("/chat")}
          className="flex size-10 items-center justify-center rounded-xl bg-primary-500 text-white shadow-sm transition-all hover:bg-primary-400 hover:-translate-y-px"
          title="Obrolan baru"
        >
          <AddCircleIcon className="size-[18px]" aria-hidden />
        </button>

        <div className="my-2 h-px w-6 bg-line" />

        {/* Main nav icons */}
        {NAV.map((n) => navItem(n.href, n.label, n.icon))}
        {MORE_NAV.map((n) => navItem(n.href, n.label, n.icon))}

        <div className="flex-1" />

        {/* Expand button */}
        <button
          onClick={onToggleCollapse}
          className="flex size-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors"
          title="Perluas sidebar"
        >
          <AltArrowRightIcon className="size-[18px]" aria-hidden />
        </button>

        {/* Logout */}
        <button
          onClick={logout}
          className="flex size-10 items-center justify-center rounded-xl text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors"
          title="Keluar"
        >
          <Logout2Icon className="size-[18px]" aria-hidden />
        </button>
      </div>
    );
  }

  /* ── Full sidebar: satu panel ── */
  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl bg-surface p-4 shadow-bento">
      {/* ── Header ── */}
      <div>
        <div className="flex items-center justify-between">
          <Link href="/chat" onClick={onNavigate} className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-9 items-center justify-center rounded-xl bg-primary-10 text-xl"
            >
              🌸
            </span>
            <div className="flex flex-col">
              <span className="h5 leading-none text-ink font-bold tracking-tight">
                Hana
              </span>
              <span className="b5 text-ink-muted leading-tight">Asisten Pribadi</span>
            </div>
          </Link>
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors"
              title="Kecilkan sidebar"
            >
              <MinimizeSquare3Icon className="size-4" aria-hidden />
            </button>
          )}
        </div>

        <Button
          className="mt-3 w-full shadow-sm"
          onClick={() => {
            router.push("/chat");
            onNavigate?.();
          }}
        >
          <AddCircleIcon className="size-4 shrink-0" aria-hidden /> Obrolan baru
        </Button>
      </div>

      {/* ── Riwayat ── */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative mb-2">
          <MagnifierIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted"
          />
          <Input
            type="search"
            placeholder="Cari obrolan…"
            aria-label="Cari obrolan"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="h-9 pl-8.5 text-[13px]"
          />
        </div>

        <p className="b5 mb-1.5 px-1 font-semibold tracking-wider text-ink-muted/70 uppercase">
          Obrolan
        </p>

        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto bento-scroll pr-0.5">
          {tampilObrolan.length === 0 ? (
            <p className="b4 rounded-xl bg-surface-alt/60 px-3 py-4 text-center text-ink-muted">
              {cari ? "Tidak ketemu." : "Belum ada obrolan."}
            </p>
          ) : (
            tampilObrolan.map((c) => {
              const aktif = pathname === `/chat/${c.id}`;
              return (
                <div
                  key={c.id}
                  className={cn(
                    "group relative flex items-center rounded-xl transition-all duration-200",
                    aktif
                      ? "bg-primary-10 shadow-xs"
                      : "hover:bg-surface-alt"
                  )}
                >
                  <Link
                    href={`/chat/${c.id}`}
                    onClick={onNavigate}
                    aria-current={aktif ? "page" : undefined}
                    className="min-w-0 flex-1 px-3 py-2"
                  >
                    <p className="b3 truncate font-medium text-ink">{c.title}</p>
                    <p className="b5 mt-0.5 text-ink-muted">
                      {new Date(c.updated_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </Link>
                  {/* Delete button - appears on hover */}
                  {hapusConfirm === c.id ? (
                    <div className="flex items-center gap-1 pr-2">
                      <button
                        onClick={() => hapusObrolan(c.id)}
                        className="rounded-lg bg-danger px-2 py-1 b5 text-white font-medium transition-colors hover:bg-danger/80"
                      >
                        Hapus
                      </button>
                      <button
                        onClick={() => setHapusConfirm(null)}
                        className="rounded-lg px-2 py-1 b5 text-ink-muted transition-colors hover:bg-surface-alt"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setHapusConfirm(c.id)}
                      className="mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-ink-muted opacity-0 transition-all group-hover:opacity-100 hover:bg-danger-soft hover:text-danger"
                      title="Hapus obrolan"
                    >
                      <TrashBinTrashIcon className="size-3.5" aria-hidden />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Navigasi ── */}
      <div>
        <p className="b5 mb-1.5 px-1 font-semibold tracking-wider text-ink-muted/70 uppercase">
          Menu
        </p>
        <div className="flex flex-col gap-1">
          {NAV.map((n) => navItem(n.href, n.label, n.icon))}
          {MORE_NAV.map((n) => navItem(n.href, n.label, n.icon))}
        </div>

        <div className="mt-2 border-t border-line/60 pt-2">
          <button
            onClick={logout}
            className="flex h-10 w-full items-center gap-3 rounded-xl px-3 b3 text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Logout2Icon className="size-[18px] shrink-0" aria-hidden />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Right Panel: Dashboard Widgets ─────────────── */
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

  const hariIniIdx = new Date().getDay(); // 0=Sun, 1=Mon, ...
  const dayOfWeek = hariIniIdx === 0 ? 7 : hariIniIdx; // 1=Mon, 7=Sun
  const hariIniStr = new Date().toISOString().slice(0, 10);

  const jadwalHariIni = (data ?? []).filter(
    (s) =>
      (s.type === "kuliah" && s.day_of_week === dayOfWeek) ||
      (s.type === "ujian" && s.event_date === hariIniStr)
  ).sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));

  const ujianTerdekat = (data ?? [])
    .filter((s) => s.type === "ujian" && (s.event_date ?? "") >= hariIniStr)
    .sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? ""))
    .slice(0, 2);

  return (
    <section aria-label="Jadwal hari ini" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-10 text-primary-600">
            <CalendarDateIcon className="size-4" aria-hidden />
          </span>
          <p className="h5 text-ink">Hari ini</p>
        </div>
        <Link href="/schedule" className="b5 text-primary-500 hover:text-primary-600 transition-colors font-medium">
          Lihat semua →
        </Link>
      </div>
      {jadwalHariIni.length === 0 ? (
        <p className="b4 text-ink-muted rounded-xl bg-surface-alt py-3 text-center">
          Tidak ada jadwal hari ini 🎉
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto bento-scroll pr-0.5">
          {jadwalHariIni.slice(0, 4).map((s) => (
            <div
              key={s.id}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 border transition-colors",
                s.type === "ujian"
                  ? "border-warning/30 bg-warning-soft/40"
                  : "border-line/60 bg-surface-alt/40"
              )}
            >
              <ClockCircleIcon className="size-3.5 shrink-0 text-primary-500" aria-hidden />
              <span className="b4 font-semibold text-primary-600 shrink-0 w-[4.5rem]">
                {s.start_time?.slice(0, 5) ?? "—"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="b4 truncate font-medium text-ink">{s.title}</p>
                {s.room && <p className="b5 truncate text-ink-muted">{s.room}</p>}
              </div>
              {s.type === "ujian" && (
                <span className="b5 rounded-md bg-warning/10 px-1.5 py-0.5 text-warning font-semibold">
                  UJIAN
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {ujianTerdekat.length > 0 && (
        <div className="mt-3 border-t border-line/60 pt-2">
          <p className="b5 font-semibold text-ink-muted mb-1.5">Ujian terdekat</p>
          {ujianTerdekat.map((s) => (
            <div key={s.id} className="flex items-center gap-2 py-1">
              <span className="b5 font-semibold text-warning shrink-0">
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
    </section>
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
    <section aria-label="Pengeluaran" className="flex-none">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-secondary-10 text-secondary-600">
            <Wallet2Icon className="size-4" aria-hidden />
          </span>
          <p className="h5 text-ink">Pengeluaran</p>
        </div>
        <Link href="/spending" className="b5 text-primary-500 hover:text-primary-600 transition-colors font-medium">
          Detail →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl bg-surface-alt px-3 py-3 text-center">
          <p className="h4 tabular-nums break-words text-ink font-bold" title={formatRpPenuh(pengeluaranHariIni)}>
            {formatRp(pengeluaranHariIni)}
          </p>
          <p className="b5 text-ink-muted mt-0.5">Hari ini</p>
        </div>
        <div className="min-w-0 rounded-xl bg-surface-alt px-3 py-3 text-center">
          <p className="h4 tabular-nums break-words text-ink font-bold" title={formatRpPenuh(pengeluaranBulan)}>
            {formatRp(pengeluaranBulan)}
          </p>
          <p className="b5 text-ink-muted mt-0.5">30 hari</p>
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Bottom Nav (Mobile) ─────────────── */
function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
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
                "relative flex flex-1 flex-col items-center gap-0.5 rounded-lg py-2 b5 transition-colors",
                active ? "font-semibold text-primary-600" : "text-ink-muted hover:text-ink"
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span>{label}</span>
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

/* ─────────────── Content Area (needs pathname) ─────────────── */
function ContentArea({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChatPage = pathname === "/chat" || pathname.startsWith("/chat/");

  return (
    <div className="flex min-h-0 flex-1">
      {/* Main */}
      <main className="flex min-h-0 flex-1 flex-col px-4 pt-4 pb-24 lg:px-4 lg:pt-3 lg:pb-3">
        <div
          className={cn(
            "mx-auto w-full",
            isChatPage
              ? "lg:h-full lg:min-h-0 lg:overflow-hidden"
              : "max-w-5xl lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-4"
          )}
        >
          {children}
        </div>
      </main>

      {/* ─── Right Panel (desktop only, chat pages): satu panel konteks ─── */}
      {isChatPage && (
        <aside className="hidden min-h-0 w-72 shrink-0 flex-col pr-2 pt-3 pb-3 xl:flex">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl bg-surface p-4 shadow-bento">
            <Suspense fallback={null}>
              <ScheduleWidget />
            </Suspense>
            <div className="border-t border-line/60" aria-hidden />
            <Suspense fallback={null}>
              <SpendingWidget />
            </Suspense>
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
        <div className="min-h-dvh bg-canvas lg:flex lg:h-dvh lg:overflow-hidden">
          {/* ─── Sidebar desktop ─── */}
          <aside
            className={cn(
              "sticky top-0 hidden h-dvh shrink-0 p-2 lg:block transition-all duration-300",
              collapsed ? "w-[72px]" : "w-72"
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
                className="absolute inset-0 bg-ink/30 backdrop-blur-sm transition-opacity"
                onClick={() => setDrawer(false)}
              />
              <aside
                className="absolute top-0 left-0 h-full w-72 bg-canvas p-2 shadow-lift duration-300"
                style={{ animation: "slideInLeft 0.3s var(--ease-smooth) both" }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDrawer(false)}
                  aria-label="Tutup menu"
                  className="absolute top-3 right-3 rounded-xl z-10"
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
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Topbar mobile */}
            <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/95 backdrop-blur-md px-4 lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDrawer(true)}
                aria-label="Buka menu"
                className="rounded-xl"
              >
                <HamburgerMenuIcon className="size-5 shrink-0" aria-hidden />
              </Button>
              <span aria-hidden className="text-xl">
                🌸
              </span>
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

