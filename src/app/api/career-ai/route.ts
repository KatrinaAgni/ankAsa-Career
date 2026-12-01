import { NextRequest, NextResponse } from "next/server";

const CANDIDATE_MODELS = [
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
];

const auditResponseSchema = {
  type: "OBJECT",
  properties: {
    overallScore: {
      type: "INTEGER",
      description:
        "Skor kelayakan ATS keseluruhan dari 0 sampai 100 berdasarkan fakta isi dokumen dan target posisi.",
    },
    tierGrade: {
      type: "STRING",
      description:
        "Label tier singkat dalam Bahasa Indonesia, misalnya: 'Tier A - Sangat Sesuai', 'Tier B - Cukup Baik', atau 'Tier C - Perlu Perombakan / Mismatch'.",
    },
    summaryText: {
      type: "STRING",
      description:
        "Ringkasan analisis faktual dan objektif dalam Bahasa Indonesia berdasarkan isi PDF yang benar-benar terbaca.",
    },
    metrics: {
      type: "ARRAY",
      description: "Rincian penilaian per aspek penting.",
      items: {
        type: "OBJECT",
        properties: {
          category: { type: "STRING" },
          score: {
            type: "STRING",
            description: "Format skor misal '85/100' atau '32/100'.",
          },
          description: {
            type: "STRING",
            description: "Penjelasan spesifik berdasarkan isi dokumen asli.",
          },
        },
        required: ["category", "score", "description"],
      },
    },
    actionableRecommendations: {
      type: "ARRAY",
      description: "Daftar saran perbaikan nyata dan spesifik sesuai isi CV.",
      items: { type: "STRING" },
    },
  },
  required: [
    "overallScore",
    "tierGrade",
    "summaryText",
    "metrics",
    "actionableRecommendations",
  ],
};

const cvBuilderResponseSchema = {
  type: "OBJECT",
  properties: {
    ringkasan: { type: "STRING" },
    pendidikan: { type: "STRING" },
    organisasi: { type: "STRING" },
    pengalamanKerja: { type: "STRING" },
    keahlian: { type: "STRING" },
  },
  required: [
    "ringkasan",
    "pendidikan",
    "organisasi",
    "pengalamanKerja",
    "keahlian",
  ],
};

async function callGeminiWithFallback(contents: unknown[], responseSchema: unknown) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum diatur di environment server.");
  }

  let lastErrorMessage = "Gagal memanggil API.";

  for (const modelName of CANDIDATE_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(
          `${endpoint}?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(15000),
            body: JSON.stringify({
              contents,
              generationConfig: {
                responseMimeType: "application/json",
                responseSchema,
                temperature: 0.2,
              },
            }),
          }
        );

        const data = await res.json();
        if (res.ok) {
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) {
            throw new Error("Model tidak mengembalikan hasil analisis.");
          }
          return JSON.parse(rawText);
        }

        lastErrorMessage = data?.error?.message || lastErrorMessage;
        const retryable =
          res.status === 429 ||
          res.status === 503 ||
          /high demand|overloaded|temporarily unavailable|not found|no longer available/i.test(
            lastErrorMessage
          );

        if (!retryable) {
          throw new Error(lastErrorMessage);
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (err: any) {
        if (
          err?.name === "TimeoutError" ||
          err?.code === "UND_ERR_HEADERS_TIMEOUT"
        ) {
          lastErrorMessage = `Timeout saat menghubungi model ${modelName} (UND_ERR_HEADERS_TIMEOUT). Cek koneksi/DNS/firewall/VPN di laptop.`;
        } else {
          lastErrorMessage = err?.message || lastErrorMessage;
        }

        if (attempt === 2) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  throw new Error(lastErrorMessage);
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // MODE 1: AUDIT PDF CV ASLI (multipart/form-data)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      const targetPosisi = ((formData.get("targetPosisi") as string) || "").trim();

      if (!file) {
        return NextResponse.json(
          { error: "File PDF CV wajib diunggah." },
          { status: 400 }
        );
      }

      if (file.type !== "application/pdf") {
        return NextResponse.json(
          { error: "Format berkas harus PDF." },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const base64Pdf = Buffer.from(arrayBuffer).toString("base64");

      const prompt = `
Kamu adalah sistem audit CV & ATS evaluator profesional yang ketat, jujur, dan berbasis fakta isi dokumen (bukan tebakan atau asumsi yang tidak ada di PDF).

Tugas:
1. Baca dan analisis seluruh isi PDF CV yang dilampirkan. Jangan mengarang skill, pengalaman, atau tools yang tidak tertulis di dalam dokumen.
2. ${
        targetPosisi
          ? `Target posisi yang dilamar user adalah: "${targetPosisi}". Nilai secara tegas dan jujur apakah latar belakang, pendidikan, pengalaman, dan keterampilan di dalam CV benar-benar relevan atau justru tidak nyambung (mismatch) dengan posisi "${targetPosisi}". Jika tidak nyambung jauh, berikan skor rendah yang realistis dan jelaskan alasannya.`
          : `User belum mengisi target posisi spesifik. Nilai kelayakan struktur ATS, kejelasan informasi, kekuatan kata kerja/metrik, dan keterbacaan dokumen secara umum berdasarkan isi PDF.`
      }
3. Evaluasi juga aspek tata letak/keterbacaan ATS (misalnya: apakah ada foto/multi-kolom/tabel yang berpotensi menyulitkan parser ATS, kejelasan bagian, dan kelengkapan data).
4. Tulis seluruh output dalam Bahasa Indonesia yang jelas, analitis, dan langsung ke inti.
`;

      const parsed = await callGeminiWithFallback(
        [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: "application/pdf",
                  data: base64Pdf,
                },
              },
              { text: prompt },
            ],
          },
        ],
        auditResponseSchema
      );

      return NextResponse.json({
        fileName: file.name,
        fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        ...parsed,
      });
    }

    // MODE 2: OPTIMASI / PENYUSUNAN KONTEN CV ATS (application/json)
    const body = await req.json();
    const { cvData } = body;

    if (!cvData) {
      return NextResponse.json(
        { error: "Data CV tidak ditemukan." },
        { status: 400 }
      );
    }

    const builderPrompt = `
Kamu adalah career writer spesialis CV format ATS standar industri.
Rapikan dan tingkatkan kualitas bahasa pada data CV berikut agar ringkas, profesional, menggunakan action verbs yang kuat, dan mempertahankan fakta asli dari input user tanpa mengada-ada informasi baru yang tidak ada di input:

Nama: ${cvData.nama || "-"}
Ringkasan Awal: ${cvData.ringkasan || "-"}
Pendidikan Awal: ${cvData.pendidikan || "-"}
Organisasi Awal: ${cvData.organisasi || "-"}
Pengalaman Kerja/Proyek Awal: ${cvData.pengalamanKerja || "-"}
Keahlian Awal: ${cvData.keahlian || "-"}

Gunakan bahasa yang sama dengan input user (jika input Bahasa Indonesia, gunakan Bahasa Indonesia; jika Bahasa Inggris, gunakan Bahasa Inggris). Jika ada bagian yang kosong, biarkan string kosong "".
`;

    const optimizedCv = await callGeminiWithFallback(
      [{ role: "user", parts: [{ text: builderPrompt }] }],
      cvBuilderResponseSchema
    );

    return NextResponse.json({ optimizedCv });
  } catch (error: any) {
    console.error("Career AI Route Error:", error);
    return NextResponse.json(
      { error: error?.message || "Terjadi kesalahan saat memproses permintaan AI." },
      { status: 500 }
    );
  }
}