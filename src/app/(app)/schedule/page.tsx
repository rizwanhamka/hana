import { EmptyState } from "@/components/ui/empty-state";

export default function SchedulePage() {
  return (
    <EmptyState
      emoji="🗓️"
      title="Jadwal masih kosong"
      description="Setelah mengunggah berkas jadwal, Hana akan menampilkannya di sini."
    />
  );
}
