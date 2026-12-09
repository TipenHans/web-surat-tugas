import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center gap-4">
      <Link
        href="/generate-surat"
        className="rounded-lg bg-green-600 px-6 py-3 text-white"
      >
        Dosen
      </Link>

      <Link
        href="/surat-tugas-mahasiswa"
        className="rounded-lg bg-green-600 px-6 py-3 text-white"
      >
        Mahasiswa
      </Link>
      <Link
        href="/surat-staff"
        className="rounded-lg bg-green-600 px-6 py-3 text-white"
      >
        Staff
      </Link>
      <Link
        href="/sertifikat"
        className="rounded-lg bg-green-600 px-6 py-3 text-white"
      >
        Sertifikat
      </Link>
      <Link
        href="/surat-kegiatan"
        className="rounded-lg bg-green-600 px-6 py-3 text-white"
      >
        Kegiatan
      </Link>
    </main>
  );
}