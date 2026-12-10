"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

type Mahasiswa = {
    nama: string;
    nim: string;
};

type FormData = {
    modeCetak: string;
    nomorSurat: string;
    tanggalSurat: string;

    Mahasiswa: [];

    namaSertifikat: string;
    penyelenggara: string;

    tanggalMulai: string;
    tanggalSelesai: string;

    tingkat: string;

    mahasiswa: Mahasiswa[];
};

const bulanRomawi: Record<number, string> = {
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
    6: "VI",
    7: "VII",
    8: "VIII",
    9: "IX",
    10: "X",
    11: "XI",
    12: "XII",
};

function formatTanggal(tanggal: string) {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function formatBulan(tanggal: string) {
    if (!tanggal) return "-";

    const [tahun, bulan] = tanggal.split("-");

    const date = new Date(Number(tahun), Number(bulan) - 1, 1);

    return date.toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
    });
}

function fixPDFColors(
    clonedDocument: Document,
    selector: string
) {
    const pages = clonedDocument.querySelectorAll(selector);

    pages.forEach((page) => {
        const elements = [
            page,
            ...Array.from(page.querySelectorAll("*")),
        ] as HTMLElement[];

        elements.forEach((el) => {
            const styles =
                clonedDocument.defaultView?.getComputedStyle(el);

            if (!styles) return;

            const colorProperties = [
                "color",
                "background-color",
                "border-top-color",
                "border-right-color",
                "border-bottom-color",
                "border-left-color",
                "outline-color",
                "text-decoration-color",
            ];

            colorProperties.forEach((property) => {
                const value = styles.getPropertyValue(property);

                if (/lab\(|oklab\(|lch\(|oklch\(/i.test(value)) {
                    el.style.setProperty(
                        property,
                        property === "background-color"
                            ? "#ffffff"
                            : "#000000"
                    );
                }
            });

            if (
                /lab\(|oklab\(|lch\(|oklch\(/i.test(styles.boxShadow)
            ) {
                el.style.boxShadow = "none";
            }
        });
    });
}

export default function SuratPage() {
    const [showPreview, setShowPreview] = useState(false);
    const [gunakanTtd, setGunakanTtd] = useState(false);

    const [gunakanBulanSaja, setGunakanBulanSaja] = useState(false);

    const [bulkMahasiswa, setBulkMahasiswa] = useState("");
    const [bulkMessage, setBulkMessage] = useState("");

    const [form, setForm] = useState<FormData>({
        modeCetak: "basah",
        nomorSurat: "",
        tanggalSurat: new Date().toISOString().split("T")[0],

        Mahasiswa: [],
        namaSertifikat: "",
        penyelenggara: "",

        tanggalMulai: "",
        tanggalSelesai: "",

        tingkat: "Internasional",

        mahasiswa: [],
    });

    function handleChange(
        field: keyof FormData,
        value: string
    ) {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    function handleMahasiswaChange(
        index: number,
        field: keyof Mahasiswa,
        value: string
    ) {
        const mahasiswa = [...form.mahasiswa];

        mahasiswa[index] = {
            ...mahasiswa[index],
            [field]: value,
        };

        setForm((prev) => ({
            ...prev,
            mahasiswa,
        }));
    }

    function handleBulkMahasiswa() {
        if (!bulkMahasiswa.trim()) {
            setBulkMessage("Silakan masukkan data mahasiswa terlebih dahulu.");
            return;
        }

        const rows = bulkMahasiswa
            .split("\n")
            .map((row) => row.trim())
            .filter(Boolean);

        const mahasiswaBaru: Mahasiswa[] = [];
        const barisError: number[] = [];

        rows.forEach((row, index) => {
            // Format: NAMA MAHASISWA NIM
            // NIM harus berupa angka di bagian paling akhir
            const match = row.match(/^(.+?)\s+(\d+)$/);

            if (!match) {
                barisError.push(index + 1);
                return;
            }

            const nama = match[1].trim();
            const nim = match[2].trim();

            if (!nama || !nim) {
                barisError.push(index + 1);
                return;
            }

            mahasiswaBaru.push({
                nama,
                nim,
            });
        });

        if (mahasiswaBaru.length > 0) {
            setForm((prev) => ({
                ...prev,
                mahasiswa: [
                    ...prev.mahasiswa,
                    ...mahasiswaBaru,
                ],
            }));

            setBulkMahasiswa("");

            if (barisError.length > 0) {
                setBulkMessage(
                    `${mahasiswaBaru.length} mahasiswa berhasil ditambahkan. Baris ${barisError.join(", ")} gagal diproses.`
                );
            } else {
                setBulkMessage(
                    `${mahasiswaBaru.length} mahasiswa berhasil ditambahkan!`
                );
            }
        } else {
            setBulkMessage(
                "Tidak ada data valid. Pastikan format Nama diikuti NIM."
            );
        }
    }

    function handlePreview() {
        setShowPreview(true);

        setTimeout(() => {
            document
                .getElementById("preview-surat")
                ?.scrollIntoView({
                    behavior: "smooth",
                });
        }, 100);
    }

    async function generatePDF() {
        const element = document.getElementById("surat-document");

        if (!element) {
            alert("Silakan preview surat terlebih dahulu.");
            return;
        }

        try {
            const canvas = await html2canvas(element, {
                scale: 1.5,
                useCORS: true,
                allowTaint: false,
                backgroundColor: "#ffffff",
                logging: false,
                windowWidth: 794,

                onclone: (clonedDocument) => {
                    fixPDFColors(
                        clonedDocument,
                        "#surat-document"
                    );
                },
            });

            const imgData = canvas.toDataURL("image/png", 0.85);

            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4",
            });

            const pageWidth = 210;
            const pageHeight = 297;

            const margin = 0;

            const imgWidth = pageWidth - margin * 2;
            const imgHeight =
                (canvas.height * imgWidth) / canvas.width;

            let heightLeft = imgHeight;
            let position = margin;

            pdf.addImage(
                imgData,
                "JPEG",
                margin,
                position,
                imgWidth,
                imgHeight,
                undefined,
                "FAST"
            );

            heightLeft -= pageHeight;

            while (heightLeft > 0) {
                position = heightLeft - imgHeight;

                pdf.addPage();

                pdf.addImage(
                    imgData,
                    "PNG",
                    margin,
                    position,
                    imgWidth,
                    imgHeight
                );

                heightLeft -= pageHeight;
            }
            // AMBIL SEMUA HALAMAN LAMPIRAN
            const lampiranPages = document.querySelectorAll<HTMLElement>(
                ".lampiran-page"
            );

            // Masukkan setiap halaman lampiran ke PDF
            if (form.mahasiswa.length > 6 && lampiranPages.length > 0) {
                for (const halaman of Array.from(lampiranPages)) {
                    const canvasLampiran = await html2canvas(halaman, {
                        scale: 1.5,
                        useCORS: true,
                        allowTaint: false,
                        backgroundColor: "#ffffff",
                        logging: false,
                        windowWidth: 794,

                        onclone: (clonedDocument) => {
                            fixPDFColors(
                                clonedDocument,
                                ".lampiran-page"
                            );
                        },
                    });
                    const imgLampiran = canvasLampiran.toDataURL("image/png", 0.85);

                    const lampiranWidth = 210;
                    const lampiranHeight =
                        (canvasLampiran.height * lampiranWidth) /
                        canvasLampiran.width;

                    // Setiap lampiran dimulai di halaman PDF baru
                    pdf.addPage();

                    pdf.addImage(
                        imgLampiran,
                        "JPEG",
                        0,
                        0,
                        lampiranWidth,
                        lampiranHeight,
                        undefined,
                        "FAST"
                    );
                }
            }

            const nomorSurat = form.nomorSurat
                ? `${form.nomorSurat}`
                : "Tanpa-Nomor";

            const namaKegiatan = form.namaSertifikat
                ? form.namaSertifikat
                    .replace(/[\/\\:*?"<>|]/g, "-")
                    .trim()
                : "Nama-Kegiatan";

            const namaMahasiswa = form.mahasiswa[0]?.nama
                ? form.mahasiswa[0].nama
                    .replace(/[\/\\:*?"<>|]/g, "-")
                    .trim()
                : "Mahasiswa";

            const namaFile = `Surat-Tugas-${nomorSurat} (${namaKegiatan} - ${namaMahasiswa}).pdf`;

            pdf.save(namaFile);
        } catch (error) {
            console.error("Gagal membuat PDF:", error);

            alert(
                "Gagal membuat PDF. Silakan buka Console browser untuk melihat detail error."
            );
        }
    }

    const MAHASISWA_PER_HALAMAN = 20;

    const halamanLampiran = Array.from(
        {
            length: Math.ceil(
                form.mahasiswa.length / MAHASISWA_PER_HALAMAN
            ),
        },
        (_, index) =>
            form.mahasiswa.slice(
                index * MAHASISWA_PER_HALAMAN,
                (index + 1) * MAHASISWA_PER_HALAMAN
            )
    );
    return (
        <main className="min-h-screen bg-gray-100 px-6 py-10">
            <div className="mx-auto max-w-6xl">

                {/* HEADER */}
                <div className="mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Generate Surat Tugas
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Isi data berikut untuk membuat surat tugas
                        secara otomatis.
                    </p>

                </div>
                <div className="flex gap-2">
                    <Link
                        href="/generate-surat"
                        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900"
                    >
                        Dosen
                    </Link>

                    <Link
                        href="/surat-tugas-mahasiswa"
                        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900"
                    >
                        Mahasiswa
                    </Link>

                    <Link
                        href="/surat-staff"
                        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900"
                    >
                        Staff
                    </Link>
                    <Link
                        href="/sertifikat"
                        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900"
                    >
                        Sertifikat
                    </Link>
                    <Link
                        href="/surat-kegiatan"
                        className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900"
                    >
                        Kegiatan
                    </Link>
                </div>

                <div className="mt-4 grid gap-8 lg:grid-cols-[420px_1fr]">

                    {/* ================= FORM ================= */}

                    <section className="h-fit rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    setForm((prev) => ({
                                        ...prev,
                                        modeCetak: "basah",
                                    }))
                                }
                                className={`rounded-lg border px-4 py-3 text-left transition ${form.modeCetak === "basah"
                                    ? "border-[#000000] bg-[#527A9B]/10 text-[#000000]"
                                    : "border-gray-300 bg-white text-black"
                                    }`}
                            >
                                <p className="font-semibold">Cetak Basah</p>
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setForm((prev) => ({
                                        ...prev,
                                        modeCetak: "digital",
                                    }))
                                }
                                className={`rounded-lg border px-4 py-3 text-left transition ${form.modeCetak === "digital"
                                    ? "border-[#000000] bg-[#527A9B]/10 text-[#000000]"
                                    : "border-gray-300 bg-white text-black"
                                    }`}
                            >
                                <p className="font-semibold">Cetak Digital</p>
                            </button>
                        </div>

                        <div className="mt-4 rounded-lg border border-gray-200 p-4">
                            <label className="flex cursor-pointer items-center gap-3">

                                <input
                                    type="checkbox"
                                    checked={gunakanTtd}
                                    onChange={(e) => setGunakanTtd(e.target.checked)}
                                    className="h-4 w-4 accent-black"
                                />

                                <div>
                                    <p className="text-sm font-semibold text-gray-800">
                                        Tanda Tangan
                                    </p>
                                </div>

                            </label>
                        </div>


                        {/* DATA SURAT */}

                        <h2 className="mb-4 text-base font-semibold text-gray-900">
                            Data Surat
                        </h2>

                        <div className="space-y-4">

                            <div>

                                <Input
                                    label="Nomor Surat"
                                    value={form.nomorSurat}
                                    onChange={(value) =>
                                        handleChange("nomorSurat", value)
                                    }
                                    placeholder="Nomor Surat"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Tanggal Surat
                                </label>

                                <input
                                    type="date"
                                    value={form.tanggalSurat}
                                    onChange={(e) =>
                                        handleChange(
                                            "tanggalSurat",
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
                                />
                            </div>

                        </div>

                        <hr className="my-6" />

                        {/* DATA ORANG */}

                        <h2 className="mb-4 text-base font-semibold text-gray-900">
                            Data yang Ditugaskan
                        </h2>

                        <div className="space-y-4">

                            {/* BULK INPUT MAHASISWA */}

                            <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50 p-4">

                                <div className="mb-3">
                                    <h3 className="text-sm font-semibold text-gray-800">
                                        Input Banyak Mahasiswa
                                    </h3>

                                </div>

                                <textarea
                                    value={bulkMahasiswa}
                                    onChange={(e) => {
                                        setBulkMahasiswa(e.target.value);
                                        setBulkMessage("");
                                    }}
                                    placeholder={`Tipen 000123
Cello 123`}
                                    rows={8}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm outline-none transition focus:border-black"
                                />



                                <button
                                    type="button"
                                    onClick={handleBulkMahasiswa}
                                    disabled={!bulkMahasiswa.trim()}
                                    className="mt-3 w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    + Tambahkan Semua Mahasiswa
                                </button>

                                {bulkMessage && (
                                    <p className="mt-3 text-xs font-medium text-gray-700">
                                        {bulkMessage}
                                    </p>
                                )}

                            </div>

                            {form.mahasiswa.map((mahasiswa, index) => (
                                <div key={index} className="space-y-3 rounded-lg border border-gray-200 p-4">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-semibold text-gray-700">
                                            {index + 1}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm((prev) => ({
                                                    ...prev,
                                                    mahasiswa: prev.mahasiswa.filter(
                                                        (_, i) => i !== index
                                                    ),
                                                }));
                                            }}
                                            className="rounded-lg bg-red-800 px-4 py-2 text-sm font-medium text-white"
                                        >
                                            Hapus
                                        </button>
                                    </div>

                                    <div className="flex-1">
                                        <Input
                                            label="Nama Mahasiswa"
                                            value={mahasiswa.nama}
                                            onChange={(value) => {
                                                setForm((prev) => ({
                                                    ...prev,
                                                    mahasiswa: prev.mahasiswa.map((item, i) =>
                                                        i === index
                                                            ? { ...item, nama: value }
                                                            : item
                                                    ),
                                                }));
                                            }}
                                            placeholder="Nama Lengkap"
                                        />
                                        <Input
                                            label="NIM"
                                            value={mahasiswa.nim}
                                            onChange={(value) => {
                                                setForm((prev) => ({
                                                    ...prev,
                                                    mahasiswa: prev.mahasiswa.map((item, i) =>
                                                        i === index
                                                            ? { ...item, nim: value }
                                                            : item
                                                    ),
                                                }));
                                            }}
                                            placeholder="NIM"
                                        />


                                    </div>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={() => {
                                    setForm((prev) => ({
                                        ...prev,
                                        mahasiswa: [
                                            ...prev.mahasiswa,
                                            {
                                                nama: "",
                                                nim: "",
                                            },
                                        ],
                                    }));
                                }}
                                className="text-left text-sm font-medium text-gray-700 hover:text-black"
                            >
                                + Tambah Mahasiswa
                            </button>

                            <Input
                                label="Nama Sertifikat"
                                value={form.namaSertifikat}
                                onChange={(value) =>
                                    handleChange(
                                        "namaSertifikat",
                                        value
                                    )
                                }
                                placeholder="Nama Sertifikat"
                            />
                            <Input
                                label="Penyelenggara"
                                value={form.penyelenggara}
                                onChange={(value) =>
                                    handleChange("penyelenggara", value)
                                }
                                placeholder="Contoh: Universitas Multimedia Nusantara"
                            />

                            <div className="space-y-3">
                                {/* CHECKBOX BULAN SAJA */}
                                <label className="flex cursor-pointer items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={gunakanBulanSaja}
                                        onChange={(e) => setGunakanBulanSaja(e.target.checked)}
                                        className="h-4 w-4 accent-black"
                                    />
                                    <span className="text-sm text-gray-700">
                                        Gunakan bulan saja (tanpa tanggal)
                                    </span>
                                </label>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-gray-700">
                                            {gunakanBulanSaja ? "Bulan Mulai" : "Tanggal Mulai"}
                                        </label>

                                        <input
                                            type={gunakanBulanSaja ? "month" : "date"}
                                            value={
                                                gunakanBulanSaja
                                                    ? form.tanggalMulai.slice(0, 7)
                                                    : form.tanggalMulai.length === 7
                                                        ? `${form.tanggalMulai}-01`
                                                        : form.tanggalMulai
                                            }
                                            onChange={(e) =>
                                                handleChange(
                                                    "tanggalMulai",
                                                    gunakanBulanSaja
                                                        ? `${e.target.value}-01`
                                                        : e.target.value
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-gray-700">
                                            {gunakanBulanSaja ? "Bulan Selesai" : "Tanggal Selesai"}
                                        </label>

                                        <input
                                            type={gunakanBulanSaja ? "month" : "date"}
                                            value={
                                                gunakanBulanSaja
                                                    ? form.tanggalSelesai.slice(0, 7)
                                                    : form.tanggalSelesai.length === 7
                                                        ? `${form.tanggalSelesai}-01`
                                                        : form.tanggalSelesai
                                            }
                                            onChange={(e) =>
                                                handleChange(
                                                    "tanggalSelesai",
                                                    gunakanBulanSaja
                                                        ? `${e.target.value}-01`
                                                        : e.target.value
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                            </div>



                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Tingkat
                                </label>

                                <select
                                    value={form.tingkat}
                                    onChange={(e) =>
                                        handleChange(
                                            "tingkat",
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                                >
                                    <option>Internasional</option>
                                    <option>Nasional</option>
                                    <option>Regional</option>
                                    <option>Universitas</option>
                                </select>
                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={handlePreview}
                            className="mt-6 w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
                        >
                            Preview Surat
                        </button>

                    </section>

                    {/* ================= PREVIEW ================= */}

                    <section
                        id="preview-surat"
                        className="rounded-xl border border-gray-200 bg-gray-200 p-6"
                    >

                        {!showPreview ? (
                            <div className="flex min-h-[700px] items-center justify-center text-center">
                                <div>
                                    <p className="font-medium text-gray-500">
                                        Preview Surat
                                    </p>

                                    <p className="mt-1 text-sm text-gray-400">
                                        Isi form di sebelah kiri lalu klik
                                        &quot;Preview Surat&quot;.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <div
                                    id="surat-document"
                                    className="mx-auto flex min-h-[1100px] w-[794px] flex-col bg-white px-20 pt-8 pb-5 text-[14px] leading-relaxed text-black shadow-lg"
                                    style={{
                                        fontFamily: '"Times New Roman", Times, serif',
                                    }}
                                >

                                    {/* JUDUL */}

                                    {form.modeCetak === "digital" && (
                                        <div className="flex justify-end mr-[-80]">
                                            <img
                                                src="/umn.png"
                                                alt="Logo"
                                                className="h-40 w-auto object-contain"
                                            />
                                        </div>
                                    )}
                                    <div className="text-center">
                                        <h1 className={`text-[20px] font-bold underline ${form.modeCetak === "digital" ? "mt-[-64px]" : "mt-24"}`}>
                                            SURAT TUGAS
                                        </h1>

                                        <p className="mt-1">
                                            No. {form.nomorSurat}
                                        </p>
                                    </div>

                                    {/* PEMBUKA */}

                                    <p className="mt-8 text-justify">
                                        Dengan ini Universitas Multimedia Nusantara menugaskan mahasiswa dibawah ini untuk mengikuti{" "}
                                        <strong>{form.namaSertifikat || "-"}</strong>
                                    </p>

                                    {/* DATA ORANG */}

                                    <table className="mt-5 w-full">
                                        <tbody>
                                            {form.mahasiswa.length > 0 && (
                                                <tr>
                                                    <td className="w-32 align-top whitespace-nowrap">
                                                        Nama Mahasiswa
                                                    </td>

                                                    <td className="w-4 align-top">
                                                        :
                                                    </td>

                                                    <td className="align-top">
                                                        {form.mahasiswa.length > 6 ? (
                                                            <span className="italic">
                                                                Terlampir
                                                            </span>
                                                        ) : (
                                                            form.mahasiswa.map((mahasiswa, index) => (
                                                                <div key={index} className="flex">
                                                                    <span className="w-7 shrink-0">
                                                                        {index + 1}.
                                                                    </span>

                                                                    <span className="flex-1">
                                                                        {mahasiswa.nama || "-"}{" "} - {" "}
                                                                        {mahasiswa.nim || "-"} -{" "} Peserta
                                                                    </span>
                                                                </div>
                                                            ))
                                                        )}
                                                    </td>
                                                </tr>
                                            )}

                                            <tr>
                                                <td className="w-32 align-top">
                                                    Nama Kegiatan
                                                </td>
                                                <td className="w-4 align-top">
                                                    :
                                                </td>
                                                <td>
                                                    {form.namaSertifikat || "-"}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="align-top">
                                                    Penyelenggara
                                                </td>
                                                <td className="align-top">
                                                    :
                                                </td>
                                                <td>
                                                    {form.penyelenggara || "-"}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="align-top">
                                                    Tanggal Kegiatan
                                                </td>
                                                <td className="align-top">
                                                    :
                                                </td>
                                                <td>
                                                    {form.tanggalMulai
                                                        ? gunakanBulanSaja
                                                            ? formatBulan(form.tanggalMulai)
                                                            : formatTanggal(form.tanggalMulai)
                                                        : "-"}

                                                    {form.tanggalSelesai &&
                                                        form.tanggalSelesai !== form.tanggalMulai &&
                                                        ` s.d. ${gunakanBulanSaja
                                                            ? formatBulan(form.tanggalSelesai)
                                                            : formatTanggal(form.tanggalSelesai)
                                                        }`}
                                                </td>
                                            </tr>

                                            <tr>
                                                <td className="align-top">
                                                    Tingkat
                                                </td>
                                                <td className="align-top">
                                                    :
                                                </td>
                                                <td>
                                                    {form.tingkat}
                                                </td>
                                            </tr>

                                        </tbody>
                                    </table>

                                    {/* PENUTUP */}

                                    <p className="mt-6 text-justify">
                                        Mengingat kegiatan tersebut di atas berguna bagi kegiatan pengembangan <i>soft skills</i> dan mengharumkan nama Universitas Multimedia Nusantara maka mohon agar surat keterangan ini dapat dipergunakan sebagaimana mestinya.
                                    </p>

                                    {/* TANDA TANGAN */}

                                    <div className="mt-10 w-64 shrink-0 overflow-visible text-left">

                                        <p className="inline-block py-1 leading-relaxed overflow-visible">
                                            Tangerang,{" "}
                                            {formatTanggal(form.tanggalSurat)}
                                        </p>


                                        {/* <div className="h-3"></div> */}

                                        <div className="flex h-24 items-center overflow-visible">
                                            {gunakanTtd && (
                                                <img
                                                    src="/ttd.png"
                                                    alt="Tanda Tangan Bu Ika"
                                                    className="h-20 w-40 object-contain object-left"
                                                />
                                            )}
                                        </div>

                                        <p className="font-semibold underline">
                                            Ika Yanuarti, S.E., M.S.F., Ph.D.
                                        </p>
                                        <p>
                                            Wakil Rektor Bidang <i>Student Engagement</i>,
                                        </p>
                                        <p>
                                            <i>Employability</i>, & <i>Entrepreneurship</i>
                                        </p>

                                    </div>
                                    {form.modeCetak === "digital" && (
                                        <div className="mt-auto shrink-0 text-center text-[10px] leading-tight text-[#1f497d] font-medium">
                                            Kampus UMN, Scientia Garden | Jl. Boulevard Gading Serpong – Tangerang | P. +62 21 5422 0808 | F. +62 21 5422 0800 | www.umn.ac.id
                                        </div>
                                    )}
                                </div>

                                {form.mahasiswa.length > 6 && (
                                    <>
                                        {halamanLampiran.map((daftarMahasiswa, pageIndex) => (
                                            <div
                                                key={pageIndex}
                                                className="lampiran-page mx-auto mt-10 box-border h-[1123px] w-[794px] shrink-0 bg-white px-[76px] py-[65px] text-[14px] leading-relaxed text-black shadow-lg"
                                                style={{
                                                    fontFamily: '"Times New Roman", Times, serif',
                                                }}
                                            >
                                                <div className="text-center">
                                                    <h2 className="text-lg font-bold">
                                                        LAMPIRAN
                                                    </h2>

                                                    <h3 className="mt-2 text-base font-bold">
                                                        Daftar Peserta {form.namaSertifikat || "-"}
                                                    </h3>

                                                    {pageIndex > 0 && (
                                                        <p className="mt-1 text-xs">
                                                            (Lanjutan)
                                                        </p>
                                                    )}
                                                </div>

                                                <table className="mt-8 w-full table-fixed border-collapse border border-black text-sm">
                                                    <thead>
                                                        <tr>
                                                            <th className="w-12 border border-black px-2 py-2">
                                                                No.
                                                            </th>
                                                            <th className="border border-black px-3 py-2 text-left">
                                                                Nama Mahasiswa
                                                            </th>
                                                            <th className="w-28 border border-black px-3 py-2 text-left">
                                                                NIM
                                                            </th>
                                                            <th className="w-28 border border-black px-3 py-2 text-left">
                                                                Keterangan
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {daftarMahasiswa.map((mahasiswa, index) => (
                                                            <tr key={index}>
                                                                <td className="border border-black px-2 py-2 text-center">
                                                                    {pageIndex * MAHASISWA_PER_HALAMAN + index + 1}
                                                                </td>

                                                                <td className="border border-black px-3 py-2 break-words">
                                                                    {mahasiswa.nama || "-"}
                                                                </td>

                                                                <td className="border border-black px-3 py-2">
                                                                    {mahasiswa.nim || "-"}
                                                                </td>

                                                                <td className="border border-black px-3 py-2">
                                                                    Peserta
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>

                                                <div className="mt-4 text-right text-xs text-gray-600">
                                                    Halaman Lampiran {pageIndex + 1} dari {halamanLampiran.length}
                                                </div>
                                            </div>
                                        ))}
                                    </>
                                )}


                            </div>
                        )}
                        <div className="mt-12 flex gap-3 border-t pt-5">

                            <button
                                type="button"
                                onClick={generatePDF}
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                            >
                                Generate PDF
                            </button>

                            {/* <button
                    type="button"
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Generate DOCX
                  </button> */}

                        </div>
                    </section>

                </div>
            </div>
        </main>
    );
}

/* ================= INPUT COMPONENT ================= */

function Input({
    label,
    value,
    onChange,
    placeholder,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
                {label}
            </label>

            <input
                type="text"
                value={value}
                onChange={(e) =>
                    onChange(e.target.value)
                }
                placeholder={placeholder}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-black"
            />
        </div>
    );
}

