"use client";

import React, { useEffect, useRef, useState } from "react"; import Link from "next/link";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

type Mahasiswa = {
	nama: string;
	prodi: string;
	nim: string;
};

type Dosen = {
	nama: string;
	jabatan: string;
	nuptk: string;
};

type FormData = {
	modeCetak: string;
	nomorSurat: string;
	tanggalSurat: string;

	dosen: Dosen[];

	penugasan: string;
	namaKegiatan: string;
	tempatKegiatan: string;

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

export default function SuratPage() {
	const previewContainerRef = useRef<HTMLElement>(null);
	const [previewScale, setPreviewScale] = useState(1);

	useEffect(() => {
		const container = previewContainerRef.current;

		if (!container) return;

		const updateScale = () => {
			const availableWidth = container.clientWidth - 48;

			setPreviewScale(
				Math.min(1, availableWidth / 794)
			);
		};

		const observer = new ResizeObserver(updateScale);

		observer.observe(container);
		updateScale();

		return () => observer.disconnect();
	}, []);

	const [showPreview, setShowPreview] = useState(false);
	const [gunakanTtd, setGunakanTtd] = useState(false);

	const [bulkMahasiswa, setBulkMahasiswa] = useState("");
	const [bulkMessage, setBulkMessage] = useState("");

	const [form, setForm] = useState<FormData>({
		modeCetak: "basah",
		nomorSurat: "",
		tanggalSurat: new Date().toISOString().split("T")[0],

		dosen: [
			{
				nama: "",
				jabatan: "",
				nuptk: "",
			},
		],

		penugasan: "",
		namaKegiatan: "",
		tempatKegiatan: "",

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

	function handleDosenChange(
		index: number,
		field: keyof Dosen,
		value: string
	) {
		setForm((prev) => ({
			...prev,
			dosen: prev.dosen.map((item, i) =>
				i === index
					? { ...item, [field]: value }
					: item
			),
		}));
	}

	function tambahDosen() {
		setForm((prev) => ({
			...prev,
			dosen: [
				...prev.dosen,
				{
					nama: "",
					jabatan: "",
					nuptk: "",
				},
			],
		}));
	}

	function hapusDosen(index: number) {
		if (index === 0) return;

		setForm((prev) => ({
			...prev,
			dosen: prev.dosen.filter((_, i) => i !== index),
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
			// Format: Nama + NIM + Program Studi
			const match = row.match(/^(.+?)\s+(\d+)\s+(.+)$/);

			if (!match) {
				barisError.push(index + 1);
				return;
			}

			const nama = match[1].trim();
			const nim = match[2].trim();
			const prodi = match[3].trim();

			if (!nama || !nim || !prodi) {
				barisError.push(index + 1);
				return;
			}

			mahasiswaBaru.push({
				nama,
				nim,
				prodi,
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
				"Tidak ada data valid. Pastikan format Nama, NIM, dan Program Studi sudah benar."
			);
		}
	}

	function tambahMahasiswa() {
		setForm((prev) => ({
			...prev,
			mahasiswa: [
				...prev.mahasiswa,
				{
					nama: "",
					prodi: "",
					nim: "",
				},
			],
		}));
	}

	function hapusMahasiswa(index: number) {
		setForm((prev) => ({
			...prev,
			mahasiswa: prev.mahasiswa.filter(
				(_, i) => i !== index
			),
		}));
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
		const pages = document.querySelectorAll<HTMLElement>(
			"#preview-surat .pdf-page"
		);

		if (pages.length === 0) {
			alert("Silakan preview surat terlebih dahulu.");
			return;
		}

		try {
			const pdf = new jsPDF({
				orientation: "portrait",
				unit: "mm",
				format: "a4",
			});

			for (let i = 0; i < pages.length; i++) {

				const canvas = await html2canvas(pages[i], {
					scale: 1.5,
					useCORS: true,
					allowTaint: false,
					backgroundColor: "#ffffff",
					logging: false,
					windowWidth: 794,

					onclone: (clonedDocument) => {
						const clonedPage = clonedDocument.querySelectorAll(".pdf-page");

						clonedPage.forEach((page) => {
							const elements = [
								page,
								...Array.from(page.querySelectorAll("*")),
							] as HTMLElement[];

							elements.forEach((el) => {
								const styles = clonedDocument.defaultView?.getComputedStyle(el);

								if (!styles) return;

								const colorProperties = [
									"color",
									"backgroundColor",
									"borderTopColor",
									"borderRightColor",
									"borderBottomColor",
									"borderLeftColor",
									"outlineColor",
									"textDecorationColor",
								] as const;

								colorProperties.forEach((property) => {
									const value = styles[property];

									if (/lab\(|oklab\(|lch\(|oklch\(/i.test(value)) {
										el.style[property] =
											property === "backgroundColor"
												? "#ffffff"
												: "#000000";
									}
								});

								if (
									/lab\(|oklab\(|lch\(|oklch\(/i.test(styles.boxShadow)
								) {
									el.style.boxShadow = "none";
								}
							});
						});
					},
				});


				const imgData = canvas.toDataURL("image/jpeg", 0.85);

				if (i > 0) {
					pdf.addPage();
				}

				// Setiap elemen pdf-page menjadi satu halaman A4
				pdf.addImage(
					imgData,
					"JPEG",
					0,
					0,
					210,
					297,
					undefined,
					"FAST"
				);
			}

			const nomorSurat = form.nomorSurat || "Tanpa-Nomor";

			const namaKegiatan = form.namaKegiatan
				? form.namaKegiatan
					.replace(/[\/\\:*?"<>|]/g, "-")
					.trim()
				: "Lomba";

			const namaDosen = form.dosen
				.filter((dosen) => dosen.nama.trim() !== "")
				.map((dosen) => dosen.nama.trim())
				.join(", ") || "Dosen";

			const namaDosenFile = namaDosen
				.replace(/[\/\\:*?"<>|]/g, "-");

			const namaFile = `Surat-Tugas-${nomorSurat} (${namaKegiatan} - ${namaDosenFile}).pdf`;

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

						{/* DATA SURAT */}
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
						{/* OPSI TANDA TANGAN */}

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
									placeholder="Nomor"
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
							{form.dosen.map((dosen, index) => (
								<div
									key={index}
									className="rounded-lg border border-gray-200 p-4"
								>
									<div className="mb-3 flex items-center justify-between">
										<span className="text-sm font-semibold text-gray-700">
											Dosen {index + 1}
										</span>

										{index > 0 && (
											<button
												type="button"
												onClick={() => hapusDosen(index)}
												className="text-xs text-red-500 hover:text-red-700"
											>
												Hapus
											</button>
										)}
									</div>

									<div className="space-y-3">
										<Input
											label="Nama"
											value={dosen.nama}
											onChange={(value) =>
												handleDosenChange(index, "nama", value)
											}
											placeholder="Nama lengkap dosen"
										/>

										<Input
											label="Jabatan"
											value={dosen.jabatan}
											onChange={(value) =>
												handleDosenChange(index, "jabatan", value)
											}
											placeholder="Contoh: Dosen Program Studi Informatika"
										/>

										<Input
											label="NUPTK"
											value={dosen.nuptk}
											onChange={(value) =>
												handleDosenChange(index, "nuptk", value)
											}
											placeholder="Nomor NUPTK"
										/>
									</div>
								</div>
							))}

							<button
								type="button"
								onClick={tambahDosen}
								className="w-full rounded-lg border border-dashed border-gray-400 px-4 py-3 text-sm font-medium text-gray-700 hover:border-black hover:text-black"
							>
								+ Tambah Dosen
							</button>
						</div>

						<hr className="my-6" />

						{/* PENUGASAN */}

						<h2 className="mb-4 text-base font-semibold text-gray-900">
							Data Penugasan
						</h2>

						<div className="space-y-4">

							<Input
								label="Penugasan / Peran"
								value={form.penugasan}
								onChange={(value) =>
									handleChange("penugasan", value)
								}
								placeholder="Contoh: Dosen Pendamping Tim Mahasiswa"
							/>

							<Input
								label="Nama Kegiatan"
								value={form.namaKegiatan}
								onChange={(value) =>
									handleChange(
										"namaKegiatan",
										value
									)
								}
								placeholder="Nama kegiatan"
							/>

							<Input
								label="Tempat Kegiatan"
								value={form.tempatKegiatan}
								onChange={(value) =>
									handleChange(
										"tempatKegiatan",
										value
									)
								}
								placeholder="Contoh: Bali, Indonesia"
							/>

							<div className="grid grid-cols-2 gap-3">

								<div>
									<label className="mb-1 block text-sm font-medium text-gray-700">
										Tanggal Mulai
									</label>

									<input
										type="date"
										value={form.tanggalMulai}
										onChange={(e) =>
											handleChange(
												"tanggalMulai",
												e.target.value
											)
										}
										className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
									/>
								</div>

								<div>
									<label className="mb-1 block text-sm font-medium text-gray-700">
										Tanggal Selesai
									</label>

									<input
										type="date"
										value={form.tanggalSelesai}
										onChange={(e) =>
											handleChange(
												"tanggalSelesai",
												e.target.value
											)
										}
										className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
									/>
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
									\                </select>
							</div>

						</div>

						<hr className="my-6" />

						{/* MAHASISWA */}

						<div className="mb-4 flex items-center justify-between">
							<h2 className="text-base font-semibold text-gray-900">
								Data Mahasiswa
							</h2>

							<button
								type="button"
								onClick={tambahMahasiswa}
								className="text-sm font-medium text-blue-600 hover:text-blue-700"
							>
								+ Tambah
							</button>
						</div>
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
								placeholder={`Tipen 000001 Informatika
Cello 000002 DKV`}
								rows={8}
								className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm outline-none transition focus:border-black"
							/>

							<button
								type="button"
								onClick={handleBulkMahasiswa}
								disabled={!bulkMahasiswa.trim()}
								className="mt-3 w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
							>
								+ Tambahkan Semua Mahasiswa
							</button>

							{bulkMessage && (
								<p className="mt-3 text-xs font-medium text-gray-700">
									{bulkMessage}
								</p>
							)}

						</div>

						<hr className="mb-5 border-gray-200" />

						{/* INPUT MANUAL TETAP SEPERTI SEMULA */}

						<div className="space-y-4">
							{form.mahasiswa.map((mhs, index) => (
								<div
									key={index}
									className="rounded-lg border border-gray-200 p-4"
								>
									<div className="mb-3 flex items-center justify-between">
										<span className="text-sm font-semibold text-gray-700">
											Mahasiswa {index + 1}
										</span>

										<button
											type="button"
											onClick={() => hapusMahasiswa(index)}
											className="text-xs text-red-500"
										>
											Hapus
										</button>
									</div>

									<div className="space-y-3">
										<Input
											label="Nama"
											value={mhs.nama}
											onChange={(value) =>
												handleMahasiswaChange(index, "nama", value)
											}
											placeholder="Nama mahasiswa"
										/>

										<Input
											label="Program Studi"
											value={mhs.prodi}
											onChange={(value) =>
												handleMahasiswaChange(index, "prodi", value)
											}
											placeholder="Contoh: Informatika"
										/>

										<Input
											label="NIM"
											value={mhs.nim}
											onChange={(value) =>
												handleMahasiswaChange(index, "nim", value)
											}
											placeholder="Nomor mahasiswa"
										/>
									</div>
								</div>
							))}
						</div>
						{/* BUTTON */}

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
						ref={previewContainerRef}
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
							<div
								className="mx-auto"
								style={{
									width: `${794 * previewScale}px`,
									height: `${1123 * previewScale}px`,
								}}
							>
								<div
									id="surat-document"
									className="pdf-page box-border flex h-[1123px] w-[794px] flex-col bg-white px-20 pt-8 pb-5 text-[14px] leading-relaxed text-black shadow-lg"
									style={{
										fontFamily: '"Times New Roman", Times, serif',
										transform: `scale(${previewScale})`,
										transformOrigin: "top left",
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
										Dalam rangka meningkatkan pembimbingan prestasi dan pengembangan <i>soft skill</i> mahasiswa, maka Wakil Rektor bidang <i>Student Engagement</i>, <i>Employability</i>, dan <i>Entrepreneurship</i> Universitas Multimedia Nusantara menugaskan nama dibawah ini:
									</p>

									{/* DATA ORANG */}

									<table className="mt-5 w-full">
										<tbody>

											<tr>
												<td className="w-32 align-top">
													Nama
												</td>

												<td className="w-4 align-top">:</td>

												<td>
													{form.dosen.map((dosen, index) => (
														<div key={index} className="flex">
															{form.dosen.length > 1 && (
																<span className="w-6 shrink-0">
																	{index + 1}.
																</span>
															)}

															<span>
																{dosen.nama || "-"}{" "}
																- {dosen.jabatan || "-"}{" "}
																- {dosen.nuptk || "-"}
															</span>
														</div>
													))}
												</td>
											</tr>
											<tr>
												<td className="w-32 align-top">
													Penugasan
												</td>
												<td className="w-4 align-top">
													:
												</td>
												<td>
													{form.penugasan || "-"}
												</td>
											</tr>

											<tr>
												<td className="align-top">
													Nama Kegiatan
												</td>
												<td className="align-top">
													:
												</td>
												<td>
													{form.namaKegiatan || "-"}
												</td>
											</tr>

											<tr>
												<td className="align-top">
													Tempat Kegiatan
												</td>
												<td className="align-top">
													:
												</td>
												<td>
													{form.tempatKegiatan || "-"}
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
														? formatTanggal(form.tanggalMulai)
														: "-"}

													{form.tanggalSelesai &&
														form.tanggalSelesai !== form.tanggalMulai &&
														` s.d. ${formatTanggal(form.tanggalSelesai)}`}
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

											{form.mahasiswa.length > 0 && (
												<tr>
													<td className="w-32 align-top whitespace-nowrap">
														Nama Mahasiswa
													</td>

													<td className="w-4 align-top">:</td>

													<td>
														{form.mahasiswa.length > 6 ? (
															<span className="italic">Terlampir</span>
														) : (
															form.mahasiswa.map((mhs, index) => (
																<div key={index} className="flex">
																	<span className="w-[28px] shrink-0">
																		{index + 1}.
																	</span>

																	<span className="min-w-0 flex-1">
																		{mhs.nama || "-"}
																	</span>

																	<span className="w-[210px] shrink-0 whitespace-nowrap">
																		({mhs.prodi || "-"}/{mhs.nim || "-"})
																	</span>
																</div>
															))
														)}
													</td>
												</tr>
											)}
										</tbody>
									</table>

									{/* PENUTUP */}

									<p className="mt-6 text-justify">
										Demikian surat tugas ini disusun agar
										dapat dipergunakan sebagaimana mestinya.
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
												className="mx-auto"
												style={{
													width: `${794 * previewScale}px`,
													height: `${1123 * previewScale}px`,
												}}
											>
												<div
													className="pdf-page box-border h-[1123px] w-[794px] bg-white px-[76px] py-[65px] text-[14px] leading-relaxed text-black shadow-lg"
													style={{
														fontFamily: '"Times New Roman", Times, serif',
														transform: `scale(${previewScale})`,
														transformOrigin: "top left",
													}}
												>
													<div className="text-center">
														<h2 className="text-lg font-bold">
															LAMPIRAN
														</h2>

														<h3 className="mt-2 text-base font-bold">
															Daftar Peserta {form.namaKegiatan || "-"}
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

																<th className="w-28 border border-black px-2 py-2 text-left">
																	NIM
																</th>

																<th className="w-32 border border-black px-3 py-2 text-left">
																	Program Studi
																</th>
															</tr>
														</thead>

														<tbody>
															{daftarMahasiswa.map((mahasiswa, index) => (
																<tr
																	key={pageIndex * MAHASISWA_PER_HALAMAN + index}
																	className="break-inside-avoid"
																>
																	<td className="border border-black px-2 py-2 text-center">
																		{pageIndex * MAHASISWA_PER_HALAMAN + index + 1}
																	</td>

																	<td className="border border-black px-3 py-2 whitespace-normal break-words">
																		{mahasiswa.nama || "-"}
																	</td>

																	<td className="border border-black px-2 py-2 whitespace-nowrap">
																		{mahasiswa.nim || "-"}
																	</td>

																	<td className="border border-black px-3 py-2 whitespace-normal break-words">
																		{mahasiswa.prodi || "-"}
																	</td>
																</tr>
															))}
														</tbody>
													</table>

													<div className="mt-4 text-right text-xs text-gray-600">
														Halaman Lampiran {pageIndex + 1} dari {halamanLampiran.length}
													</div>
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

