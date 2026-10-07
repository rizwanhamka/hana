export function SectionTitle({ judul, meta }: { judul: string; meta?: string }) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <p className="h4 text-ink">{judul}</p>
      {meta && <span className="b4 text-ink-muted">{meta}</span>}
    </div>
  );
}
