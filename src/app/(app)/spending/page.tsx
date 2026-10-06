import { EmptyState } from "@/components/ui/empty-state";

export default function SpendingPage() {
  return (
    <EmptyState
      emoji="💸"
      title="Belum ada pengeluaran tercatat"
      description="Setelah Gmail terhubung, pengeluaranmu akan tercatat otomatis di sini."
    />
  );
}
