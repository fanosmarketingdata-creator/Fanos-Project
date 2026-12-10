/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cache navigasi sisi-klien: halaman dinamis yang baru dikunjungi/diprefetch dipakai ulang 30 detik,
  // sehingga menutup form kembali ke daftar terasa instan. Simpan/ubah data (revalidatePath) tetap menyegarkan otomatis.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
    ],
  },
};

module.exports = nextConfig;
