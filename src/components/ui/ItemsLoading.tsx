// Tahap loading saat data dokumen sumber (Quotation / BOQ) sedang dimuat ke form.
export default function ItemsLoading({ text }: { text: string }) {
  return (
    <div className="il-wrap" role="status" aria-live="polite">
      <div className="il-banner"><span className="il-spin" /> {text}</div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="il-row" style={{ animationDelay: `${i * 0.12}s` }}>
          <span style={{ flex: 2 }} /><span style={{ width: 70 }} /><span style={{ flex: 1 }} /><span style={{ flex: 1 }} /><span style={{ flex: 1 }} />
        </div>
      ))}
    </div>
  );
}
