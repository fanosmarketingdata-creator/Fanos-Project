export function rupiah(n: number | string | null | undefined) {
  return `Rp ${Number(n ?? 0).toLocaleString('id-ID')}`;
}

export function num(n: number | string | null | undefined) {
  return Number(n ?? 0).toLocaleString('id-ID');
}

export function dateShort(d: string | Date | null | undefined) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}


const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
// Tanggal panjang: 11 Januari 2026 (nama bulan otomatis diterjemahkan oleh kamus bila bahasa Inggris).
export function dateLong(d: string | Date | null | undefined) {
  if (!d) return '-';
  const m = typeof d === 'string' ? d.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  if (m) return `${Number(m[3])} ${BULAN[Number(m[2]) - 1]} ${m[1]}`;
  const x = new Date(d);
  return `${x.getDate()} ${BULAN[x.getMonth()]} ${x.getFullYear()}`;
}
