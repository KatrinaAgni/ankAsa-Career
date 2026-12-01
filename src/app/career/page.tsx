"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Search,
  FilePlus2,
  Archive,
  FileText,
  LayoutTemplate,
  MessageSquareText,
  Filter,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  UploadCloud,
  Loader2,
  Plus,
  Trash2,
  FileCheck,
  Eye,
  Download,
  ShieldCheck,
  Layers,
  Info,
  Link as LinkIcon,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getSessionProfile } from "@/lib/auth";

interface ParsedCvPoint {
  text: string;
  period: string;
}

function parsePointsWithYear(text?: string): ParsedCvPoint[] {
  if (!text) return [];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

  const periodRegex =
    /^(.*?)(?:[,|–—-]\s*|\s+)(\(?\d{4}(?:\/\d{4})?\s*(?:[-–—]|to|s\.?d\.?|sampai)\s*(?:\d{4}(?:\/\d{4})?|present|sekarang|now)\)?|\(?\d{4}(?:\/\d{4})?\)?)$/i;

  return lines.map((line) => {
    const match = line.match(periodRegex);
    if (match && match[1]?.trim() && match[2]?.trim()) {
      return {
        text: match[1].trim().replace(/[,|–—-]+$/, "").trim(),
        period: match[2].trim().replace(/^\(|\)$/g, "").trim(),
      };
    }
    return { text: line, period: "" };
  });
}

export default function CareerPage() {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState("loker");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // State Portal Loker
  const [lokers, setLokers] = useState<any[]>([]);
  const [filterLokasi, setFilterLokasi] = useState("Semua");
  const [filterJenis, setFilterJenis] = useState("Semua");
  const [searchPosisi, setSearchPosisi] = useState("");

  // --- STATE PEMBANGUN CV AI (BERSIH DARI DATA CONTOH) ---
  const [cvData, setCvData] = useState({
    nama: "",
    email: "",
    telepon: "",
    lokasi: "",
    github: "",
    linkedin: "",
    ringkasan: "",
    pendidikan: "",
    organisasi: "",
    pengalamanKerja: "",
    keahlian: "",
  });

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [builderFeedback, setBuilderFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  // --- STATE AUDIT CV ATS AI (TERHUBUNG KE /api/career-ai) ---
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvPreviewUrl, setCvPreviewUrl] = useState<string | null>(null);
  const [targetPosisiAudit, setTargetPosisiAudit] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [detailedAuditReport, setDetailedAuditReport] = useState<any | null>(
    null,
  );

  useEffect(() => {
    async function initializeSession() {
      const profile = await getSessionProfile();
      setIsAdmin(profile.isAdmin);

      const { data } = await supabase
        .from("loker")
        .select("*")
        .order("id", { ascending: false });
      if (data) setLokers(data);
    }
    initializeSession();
  }, []);

  const handleAIEnhanceContent = async () => {
    setIsGeneratingAI(true);
    setBuilderFeedback(null);
    try {
      const res = await fetch("/api/career-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvData }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Layanan AI sedang padat atau koneksi terganggu. Silakan coba lagi beberapa saat.",
        );
      }

      if (data.optimizedCv) {
        setCvData((prev) => ({
          ...prev,
          ringkasan: data.optimizedCv.ringkasan ?? prev.ringkasan,
          pendidikan: data.optimizedCv.pendidikan ?? prev.pendidikan,
          organisasi: data.optimizedCv.organisasi ?? prev.organisasi,
          pengalamanKerja:
            data.optimizedCv.pengalamanKerja ?? prev.pengalamanKerja,
          keahlian: data.optimizedCv.keahlian ?? prev.keahlian,
        }));
        setBuilderFeedback({
          type: "success",
          message: "Konten CV berhasil dirapikan dan dioptimalkan oleh AI.",
        });
      }
    } catch (err: any) {
      setBuilderFeedback({
        type: "error",
        message:
          err?.message || "Terjadi kesalahan saat memproses optimasi AI.",
      });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleRunDetailedAudit = async () => {
    if (!cvFile) return;
    setIsAnalyzing(true);
    setAuditError(null);
    setDetailedAuditReport(null);

    try {
      const formData = new FormData();
      formData.append("file", cvFile);
      formData.append("targetPosisi", targetPosisiAudit);

      const res = await fetch("/api/career-ai", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Server model AI sedang mengalami lonjakan trafik atau koneksi terputus. Klik Coba Lagi untuk mengirim ulang.",
        );
      }

      setDetailedAuditReport(data);
    } catch (err: any) {
      setAuditError(
        err?.message ||
          "Gagal memindai dokumen PDF. Silakan coba ulangi beberapa saat lagi.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResetAuditForm = () => {
    setDetailedAuditReport(null);
    setAuditError(null);
    setCvFile(null);
    setCvPreviewUrl(null);
    setTargetPosisiAudit("");
  };

  const handleDeleteLoker = async (id: number) => {
    if (!confirm("Hapus lowongan ini dari database?")) return;
    const { error } = await supabase.from("loker").delete().eq("id", id);
    if (!error) setLokers(lokers.filter((item) => item.id !== id));
  };

  const filteredLokers = lokers.filter((loker) => {
    const matchLokasi =
      filterLokasi === "Semua" ||
      loker.lokasi?.toLowerCase().includes(filterLokasi.toLowerCase());
    const matchJenis =
      filterJenis === "Semua" ||
      loker.jenis?.toLowerCase().includes(filterJenis.toLowerCase());
    const matchPosisi =
      searchPosisi === "" ||
      loker.posisi?.toLowerCase().includes(searchPosisi.toLowerCase());
    return matchLokasi && matchJenis && matchPosisi;
  });

  const pendidikanItems = parsePointsWithYear(cvData.pendidikan);
  const organisasiItems = parsePointsWithYear(cvData.organisasi);

  const renderSectionPoints = (items: ParsedCvPoint[]) => (
    <ul className="list-disc list-outside ml-4 space-y-1 font-sans text-[10px] text-gray-700 leading-normal">
      {items.map((item, idx) => (
        <li key={idx}>
          <div className="flex justify-between items-baseline gap-4">
            <span className="flex-1">{item.text}</span>
            {item.period && (
              <span className="text-gray-600 font-medium shrink-0 text-right">
                {item.period}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-gray-800 flex flex-col font-sans">
      {/* HEADER ATAS */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/80 backdrop-blur-md shadow-sm">
        <div className="container mx-auto flex h-14 items-center px-4 md:px-6 gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-gray-600 hover:text-[#004aad] font-bold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />{" "}
            <span className="hidden sm:inline">Beranda</span>
          </Link>
          <div className="w-px h-5 bg-gray-200 mx-1"></div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="flex items-center justify-center text-gray-500 bg-gray-100 p-2 rounded-xl hover:bg-gray-200 hover:text-[#004aad] transition-colors"
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      <div className="flex-grow container mx-auto px-4 py-8 flex flex-col md:flex-row gap-6 max-w-7xl">
        {/* SIDEBAR NAVIGASI LENGKAP */}
        <aside
          className={`${
            isSidebarOpen
              ? "w-full md:w-64 opacity-100"
              : "w-0 overflow-hidden opacity-0 p-0 m-0 border-0"
          } shrink-0 transition-all duration-300 ease-in-out`}
        >
          <div className="sticky top-20 bg-white/70 backdrop-blur-md border border-white/80 shadow-sm rounded-[2rem] p-5 w-full md:w-64 space-y-1">
            <div className="mb-4 px-2">
              <h2 className="text-xl font-extrabold text-[#004aad]">
                Ankasa Career
              </h2>
            </div>
            <nav className="space-y-1.5 text-xs font-bold">
              <button
                onClick={() => setActiveMenu("loker")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "loker"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <Search className="w-4 h-4" /> Portal Loker
              </button>

              <button
                onClick={() => setActiveMenu("cv_builder")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "cv_builder"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <FilePlus2 className="w-4 h-4" /> Pembangun CV AI (ATS)
              </button>

              <button
                onClick={() => setActiveMenu("cv_audit")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "cv_audit"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <FileCheck className="w-4 h-4" /> Audit CV ATS AI
              </button>

              <button
                onClick={() => setActiveMenu("portofolio")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "portofolio"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <LayoutTemplate className="w-4 h-4" /> Portofolio
              </button>

              <div className="my-2 border-t border-gray-100"></div>

              <button
                onClick={() => setActiveMenu("arsip")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "arsip"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <Archive className="w-4 h-4" /> Arsip Digital
              </button>

              <button
                onClick={() => setActiveMenu("publikasi")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeMenu === "publikasi"
                    ? "bg-[#004aad] text-white shadow-md shadow-[#004aad]/20"
                    : "text-gray-600 hover:bg-white/80 hover:text-[#004aad]"
                }`}
              >
                <MessageSquareText className="w-4 h-4" /> Publikasi Artikel
              </button>
            </nav>
          </div>
        </aside>

        {/* KONTEN UTAMA */}
        <main className="flex-1 min-w-0">
          <div className="bg-white/70 backdrop-blur-xl border border-white/80 shadow-sm rounded-[2rem] p-6 md:p-8 min-h-[75vh]">
            {/* 1. PORTAL LOKER */}
            {activeMenu === "loker" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-extrabold text-gray-900 mb-1">
                      Portal Lowongan & MBKM
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Cari peluang magang dan karir profesional dari mitra
                      terpercaya.
                    </p>
                  </div>
                  {isAdmin && (
                    <Link
                      href="/career/jobs/manage"
                      className="inline-flex items-center gap-2 bg-[#004aad] text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-sm"
                    >
                      <Plus className="w-4 h-4" /> Kelola Loker
                    </Link>
                  )}
                </div>

                <div className="bg-white p-4 rounded-2xl border border-gray-100 mb-6 flex flex-wrap gap-3 items-center shadow-sm">
                  <Filter className="w-4 h-4 text-[#004aad]" />
                  <select
                    value={filterLokasi}
                    onChange={(e) => setFilterLokasi(e.target.value)}
                    className="bg-gray-50 border border-gray-200 text-xs font-semibold rounded-xl px-3 py-2 outline-none"
                  >
                    <option value="Semua">Lokasi (Semua)</option>
                    <option value="Semarang">Semarang</option>
                    <option value="Jakarta">Jakarta</option>
                    <option value="Remote">Remote</option>
                  </select>
                  <select
                    value={filterJenis}
                    onChange={(e) => setFilterJenis(e.target.value)}
                    className="bg-gray-50 border border-gray-200 text-xs font-semibold rounded-xl px-3 py-2 outline-none"
                  >
                    <option value="Semua">Jenis (Semua)</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Magang">Magang</option>
                    <option value="MBKM">MBKM</option>
                  </select>
                  <input
                    type="text"
                    value={searchPosisi}
                    onChange={(e) => setSearchPosisi(e.target.value)}
                    placeholder="Cari posisi..."
                    className="bg-gray-50 border border-gray-200 text-xs rounded-xl px-3 py-2 outline-none flex-grow"
                  />
                </div>

                <div className="space-y-4">
                  {filteredLokers.map((loker) => (
                    <div
                      key={loker.id}
                      className="bg-white p-5 border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all flex justify-between items-center group"
                    >
                      <div
                        onClick={() => router.push(`/career/jobs/${loker.id}`)}
                        className="cursor-pointer flex-grow"
                      >
                        <h3 className="font-extrabold text-base text-gray-900 group-hover:text-[#004aad]">
                          {loker.posisi}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {loker.perusahaan} •{" "}
                          <span className="font-bold text-gray-700">
                            {loker.lokasi}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] bg-blue-50 text-[#004aad] px-2.5 py-1 rounded-md font-bold">
                          {loker.jenis}
                        </span>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteLoker(loker.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. PEMBANGUN CV AI KOMPLET (FORM BERSIH) */}
            {activeMenu === "cv_builder" && (
              <div className="space-y-6">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-[#004aad] text-[10px] font-extrabold uppercase tracking-wider rounded-lg mb-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#5de0e6]" />{" "}
                      AI-Powered ATS Resume Builder
                    </div>
                    <h2 className="text-2xl font-extrabold text-gray-900">
                      Pembangun CV Standar ATS Profesional
                    </h2>
                    <p className="text-xs text-gray-500 mt-1 font-medium">
                      Isi seluruh form di bawah ini. Dokumen akan merender satu
                      halaman penuh dengan format baku perusahaan multinasional.
                    </p>
                  </div>
                  <button
                    onClick={handleAIEnhanceContent}
                    disabled={isGeneratingAI}
                    className="inline-flex items-center gap-2 bg-[#004aad] hover:bg-[#00337a] text-white px-5 py-3 rounded-xl font-extrabold text-xs shadow-md transition-all disabled:opacity-50"
                  >
                    {isGeneratingAI ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> AI
                        Menyusun...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-[#5de0e6]" /> Optimasi
                        AI Konten CV
                      </>
                    )}
                  </button>
                </div>

                {builderFeedback && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                      builderFeedback.type === "error"
                        ? "bg-red-50 border-red-200 text-red-800"
                        : "bg-emerald-50 border-emerald-200 text-emerald-800"
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="font-medium">{builderFeedback.message}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 max-h-[750px] overflow-y-auto pr-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#004aad] border-b pb-2 flex items-center gap-1.5">
                      <Layers className="w-4 h-4" /> Formulir Data Curriculum
                      Vitae
                    </h3>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        value={cvData.nama}
                        onChange={(e) =>
                          setCvData({ ...cvData, nama: e.target.value })
                        }
                        placeholder="Masukkan nama lengkap..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          Email Profesional
                        </label>
                        <input
                          type="text"
                          value={cvData.email}
                          onChange={(e) =>
                            setCvData({ ...cvData, email: e.target.value })
                          }
                          placeholder="email@domain.com"
                          className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          Nomor Telepon
                        </label>
                        <input
                          type="text"
                          value={cvData.telepon}
                          onChange={(e) =>
                            setCvData({ ...cvData, telepon: e.target.value })
                          }
                          placeholder="+62..."
                          className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Lokasi & Tautan GitHub/LinkedIn
                      </label>
                      <input
                        type="text"
                        value={cvData.lokasi}
                        onChange={(e) =>
                          setCvData({ ...cvData, lokasi: e.target.value })
                        }
                        placeholder="Kota, Provinsi"
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad] mb-2"
                      />
                      <input
                        type="text"
                        value={cvData.github}
                        onChange={(e) =>
                          setCvData({ ...cvData, github: e.target.value })
                        }
                        placeholder="github.com/username"
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Tentang Saya
                      </label>
                      <textarea
                        rows={4}
                        value={cvData.ringkasan}
                        onChange={(e) =>
                          setCvData({ ...cvData, ringkasan: e.target.value })
                        }
                        placeholder="Tulis ringkasan singkat profil Anda..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Riwayat Pendidikan
                      </label>
                      <textarea
                        rows={3}
                        value={cvData.pendidikan}
                        onChange={(e) =>
                          setCvData({ ...cvData, pendidikan: e.target.value })
                        }
                        placeholder="Nama institusi, jurusan, tahun..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Riwayat Organisasi & Kepemimpinan
                      </label>
                      <textarea
                        rows={4}
                        value={cvData.organisasi}
                        onChange={(e) =>
                          setCvData({ ...cvData, organisasi: e.target.value })
                        }
                        placeholder="Nama organisasi, jabatan, kontribusi..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Pengalaman Kerja & Proyek Profesional
                      </label>
                      <textarea
                        rows={4}
                        value={cvData.pengalamanKerja}
                        onChange={(e) =>
                          setCvData({
                            ...cvData,
                            pengalamanKerja: e.target.value,
                          })
                        }
                        placeholder="Posisi, perusahaan, deskripsi tugas..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">
                        Keahlian & Keterampilan Teknis
                      </label>
                      <textarea
                        rows={3}
                        value={cvData.keahlian}
                        onChange={(e) =>
                          setCvData({ ...cvData, keahlian: e.target.value })
                        }
                        placeholder="Bahasa pemrograman, tools, keahlian khusus..."
                        className="w-full bg-gray-50 border p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                      ></textarea>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-gray-100 p-6 rounded-3xl border border-gray-200 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                          <Eye className="w-4 h-4 text-[#004aad]" /> Pratinjau
                          Dokumen ATS (1 Halaman Penuh)
                        </h3>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-md">
                          ATS Certified Layout
                        </span>
                      </div>

                      <div className="bg-white p-10 rounded-xl border border-gray-300 shadow-xl text-gray-900 space-y-5 min-h-[720px] font-serif text-[11px] leading-relaxed">
                        <div className="border-b-2 border-gray-900 pb-3 text-center space-y-1">
                          <h1 className="text-xl font-black uppercase tracking-wider text-gray-900">
                            {cvData.nama || "NAMA LENGKAP"}
                          </h1>
                          <p className="font-sans text-[10px] text-gray-600">
                            {cvData.email}{" "}
                            {cvData.telepon && `| ${cvData.telepon}`}{" "}
                            {cvData.lokasi && `| ${cvData.lokasi}`}{" "}
                            {cvData.github && `| ${cvData.github}`}
                          </p>
                        </div>

                        {cvData.ringkasan && (
                          <div>
                            <h3 className="font-sans font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-400 pb-0.5 mb-1 text-[11px]">
                              Tentang Saya
                            </h3>
                            <p className="font-sans text-[10px] text-gray-700 leading-normal">
                              {cvData.ringkasan}
                            </p>
                          </div>
                        )}

                        {pendidikanItems.length > 0 && (
                          <div>
                            <h3 className="font-sans font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-400 pb-0.5 mb-1.5 text-[11px]">
                              Pendidikan
                            </h3>
                            {renderSectionPoints(pendidikanItems)}
                          </div>
                        )}

                        {organisasiItems.length > 0 && (
                          <div>
                            <h3 className="font-sans font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-400 pb-0.5 mb-1.5 text-[11px]">
                              Pengalaman Organisasi & Kepemimpinan
                            </h3>
                            {renderSectionPoints(organisasiItems)}
                          </div>
                        )}

                        {cvData.pengalamanKerja && (
                          <div>
                            <h3 className="font-sans font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-400 pb-0.5 mb-1 text-[11px]">
                              Pengalaman Kerja & Proyek
                            </h3>
                            <p className="font-sans text-[10px] text-gray-700 whitespace-pre-line leading-normal">
                              {cvData.pengalamanKerja}
                            </p>
                          </div>
                        )}

                        {cvData.keahlian && (
                          <div>
                            <h3 className="font-sans font-extrabold uppercase tracking-wider text-gray-900 border-b border-gray-400 pb-0.5 mb-1 text-[11px]">
                              Keahlian & Keterampilan
                            </h3>
                            <p className="font-sans text-[10px] text-gray-700 whitespace-pre-line leading-normal">
                              {cvData.keahlian}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => window.print()}
                      className="mt-6 w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs shadow-md flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Cetak / Simpan Dokumen
                      PDF
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. AUDIT CV ATS AI DETAIL (TANPA POP-UP ALERT, DENGAN RETRY INLINE) */}
            {activeMenu === "cv_audit" && (
              <div className="space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-[#004aad] text-[10px] font-extrabold uppercase tracking-wider rounded-lg mb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#004aad]" /> AI
                    ATS Scanner
                  </div>
                  <h2 className="text-2xl font-extrabold text-gray-900">
                    Audit & Analisis Kelayakan CV Mendalam
                  </h2>
                  <p className="text-xs text-gray-500 mt-1 font-medium">
                    Unggah berkas CV PDF Anda untuk mendapatkan laporan analitik
                    komprehensif berbasis isi dokumen asli via AI.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* SISI KIRI: UPLOAD, TARGET POSISI, PESAN INLINE, & LAPORAN */}
                  <div className="lg:col-span-6 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div>
                      {!detailedAuditReport ? (
                        <div className="space-y-4">
                          <label
                            className={`border-2 border-dashed rounded-2xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-colors ${
                              cvFile
                                ? "border-[#5de0e6] bg-[#5de0e6]/10"
                                : "border-gray-200 bg-gray-50 hover:bg-gray-100/70"
                            }`}
                          >
                            <input
                              type="file"
                              accept=".pdf"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  setAuditError(null);
                                  setCvFile(e.target.files[0]);
                                  setCvPreviewUrl(
                                    URL.createObjectURL(e.target.files[0]),
                                  );
                                }
                              }}
                            />
                            <UploadCloud className="w-10 h-10 text-gray-400 mb-3" />
                            <h4 className="font-bold text-gray-800 text-xs">
                              Unggah Dokumen PDF Asli Anda
                            </h4>
                            <p className="text-[10px] text-gray-500 mt-1">
                              AI akan membaca langsung isi PDF untuk
                              mengevaluasi kesesuaian dan struktur ATS.
                            </p>
                            {cvFile && (
                              <span className="mt-3 bg-blue-50 text-[#004aad] font-bold text-xs px-3 py-1 rounded-lg">
                                {cvFile.name}
                              </span>
                            )}
                          </label>

                          {/* Kotak Input Target Posisi Opsional */}
                          <div className="w-full text-left">
                            <label className="block text-[11px] font-bold text-gray-700 mb-1">
                              Target Posisi yang Dilamar (Opsional)
                            </label>
                            <input
                              type="text"
                              value={targetPosisiAudit}
                              onChange={(e) =>
                                setTargetPosisiAudit(e.target.value)
                              }
                              placeholder="Misal: Software Engineer / Data Analyst"
                              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                            />
                          </div>

                          {/* Notifikasi Error / Lonjakan Trafik Inline */}
                          {auditError && (
                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2.5">
                              <div className="flex items-start gap-2.5">
                                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                <div className="text-xs leading-relaxed">
                                  <p className="font-extrabold text-amber-900 mb-0.5">
                                    Pemindaian Tertunda Sementara
                                  </p>
                                  <p className="text-amber-800">{auditError}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleRunDetailedAudit}
                                disabled={!cvFile || isAnalyzing}
                                className="inline-flex items-center gap-1.5 bg-amber-900 hover:bg-amber-950 text-white font-bold text-[11px] px-3.5 py-2 rounded-xl transition-colors disabled:opacity-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Coba Lagi
                                Sekarang
                              </button>
                            </div>
                          )}

                          <button
                            onClick={handleRunDetailedAudit}
                            disabled={!cvFile || isAnalyzing}
                            className="w-full py-4 bg-[#004aad] hover:bg-[#00337a] text-white font-extrabold rounded-xl text-xs shadow-md disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                          >
                            {isAnalyzing ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />{" "}
                                Sedang Memindai PDF...
                              </>
                            ) : (
                              "Jalankan Audit ATS Komprehensif"
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-5 animate-in fade-in duration-300">
                          <div className="bg-gradient-to-r from-[#004aad] to-[#00337a] text-white p-5 rounded-2xl shadow-sm flex justify-between items-center">
                            <div>
                              <span className="text-[10px] font-extrabold bg-white/20 px-2.5 py-1 rounded-md uppercase tracking-wider">
                                {detailedAuditReport.tierGrade}
                              </span>
                              <h3 className="text-3xl font-black mt-1">
                                Skor ATS: {detailedAuditReport.overallScore}/100
                              </h3>
                            </div>
                            <button
                              onClick={handleResetAuditForm}
                              className="text-xs bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-1.5 rounded-xl transition-colors"
                            >
                              Ganti Berkas
                            </button>
                          </div>

                          <p className="text-xs text-gray-600 leading-relaxed">
                            {detailedAuditReport.summaryText}
                          </p>

                          <div className="space-y-3">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
                              Rincian Penilaian Aspek:
                            </h4>
                            {detailedAuditReport.metrics?.map(
                              (m: any, i: number) => (
                                <div
                                  key={i}
                                  className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 space-y-1"
                                >
                                  <div className="flex justify-between items-center">
                                    <h5 className="text-xs font-extrabold text-gray-900">
                                      {m.category}
                                    </h5>
                                    <span className="text-xs font-bold text-[#004aad] bg-blue-50 px-2 py-0.5 rounded">
                                      {m.score}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-gray-600">
                                    {m.description}
                                  </p>
                                </div>
                              ),
                            )}
                          </div>

                          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-2">
                            <h4 className="text-xs font-extrabold text-[#004aad] flex items-center gap-1">
                              <Info className="w-4 h-4" /> Rekomendasi
                              Peningkatan Profesional:
                            </h4>
                            <ul className="list-disc list-inside text-[11px] text-gray-700 space-y-1">
                              {detailedAuditReport.actionableRecommendations?.map(
                                (rec: string, idx: number) => (
                                  <li key={idx}>{rec}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* SISI KANAN: PRATINJAU PDF */}
                  <div className="lg:col-span-6 bg-gray-50 p-6 rounded-3xl border border-gray-200 flex flex-col">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#004aad]" /> Pratinjau
                      Dokumen Asli Terunggah
                    </h3>
                    <div className="flex-grow bg-white rounded-2xl border border-gray-200 shadow-sm flex items-center justify-center min-h-[500px] overflow-hidden">
                      {cvPreviewUrl ? (
                        <iframe
                          src={cvPreviewUrl}
                          className="w-full h-[600px]"
                          title="PDF Preview"
                        ></iframe>
                      ) : (
                        <div className="text-center p-6 text-gray-400">
                          <FileText className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                          <p className="text-xs font-medium">
                            Unggah file PDF di sebelah kiri untuk menampilkan
                            pratinjau dokumen asli.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. KONTEN PORTOFOLIO */}
            {activeMenu === "portofolio" && (
              <div className="animate-in fade-in duration-300 space-y-4">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">
                  Penyusunan Portofolio Digital
                </h2>
                <p className="text-xs text-gray-500 mb-6 font-medium">
                  Kirimkan karya milikmu via Google Drive, tim Ankasa akan
                  mendesainnya menjadi portofolio web digital yang interaktif.
                </p>

                <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-2xl space-y-4 max-w-xl shadow-sm">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-800 mb-2">
                      Link Folder Google Drive (Karya / Sertifikat / Gambar)
                    </label>
                    <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5">
                      <LinkIcon className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                      <input
                        type="text"
                        placeholder="https://drive.google.com/drive/folders/..."
                        className="bg-transparent w-full outline-none text-xs"
                      />
                    </div>
                  </div>

                  <a
                    href="https://wa.me/6285848953387?text=Halo%20Admin%20Ankasa,%20saya%20ingin%20mengirimkan%20link%20portofolio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-[#004aad] text-white font-extrabold py-3.5 px-6 rounded-xl w-full text-xs shadow-md hover:bg-[#00337a] transition-all"
                  >
                    Kirim Link ke Admin WhatsApp
                  </a>
                </div>
              </div>
            )}

            {/* 5. KONTEN ARSIP DIGITAL */}
            {activeMenu === "arsip" && (
              <div className="animate-in fade-in duration-300 space-y-4">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">
                  Jasa Kelola Arsip Digital
                </h2>
                <p className="text-xs text-gray-500 mb-6 font-medium">
                  Kirimkan tautan Google Drive, tim kami akan merapikan struktur
                  file dan mengirimkan file terorganisir via WhatsApp.
                </p>

                <div className="bg-blue-50/40 border border-blue-100 p-6 md:p-8 rounded-2xl space-y-4 max-w-xl">
                  <div>
                    <label className="block text-xs font-extrabold text-[#004aad] mb-2">
                      Link Google Drive Folder Mentah
                    </label>
                    <div className="flex items-center bg-white border border-blue-200 rounded-xl px-3.5 py-2.5">
                      <LinkIcon className="w-4 h-4 text-[#004aad] mr-2 shrink-0" />
                      <input
                        type="text"
                        placeholder="Masukkan link folder Drive..."
                        className="bg-transparent w-full outline-none text-xs"
                      />
                    </div>
                  </div>

                  <a
                    href="https://wa.me/6285848953387?text=Halo%20Admin,%20saya%20butuh%20jasa%20kelola%20arsip%20digital"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-[#004aad] text-white font-extrabold py-3.5 px-6 rounded-xl w-full text-xs shadow-md hover:bg-[#00337a] transition-all"
                  >
                    Minta Perapihan File via WA
                  </a>
                </div>
              </div>
            )}

            {/* 6. KONTEN PUBLIKASI ARTIKEL */}
            {activeMenu === "publikasi" && (
              <div className="animate-in fade-in duration-300 space-y-4">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">
                  Jasa Pembuatan & Publikasi Artikel
                </h2>
                <p className="text-xs text-gray-500 mb-6 font-medium">
                  Konsultasikan gagasan tulisan ilmiah atau artikel populer
                  milikmu dengan tim penulis Ankasa.
                </p>

                <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-2xl space-y-4 max-w-xl shadow-sm">
                  <div>
                    <label className="block text-xs font-extrabold text-gray-800 mb-2">
                      Topik Utama Artikel
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Perkembangan IoT dalam Pertanian Smart Farming"
                      className="w-full bg-gray-50 border border-gray-200 p-3 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-gray-800 mb-2">
                      Gagasan Spesifik / Catatan Tambahan
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Jelaskan secara singkat ide tulisan yang ingin kamu publikasikan..."
                      className="w-full bg-gray-50 border border-gray-200 p-3 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#004aad]"
                    ></textarea>
                  </div>

                  <a
                    href="https://wa.me/6285848953387?text=Halo%20Admin,%20saya%20ingin%20konsultasi%20pembuatan%20artikel"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3.5 rounded-xl text-xs shadow-md transition-all"
                  >
                    Konsultasi Tulisan via WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}