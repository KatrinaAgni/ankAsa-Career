import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Konfigurasi Supabase server belum lengkap." },
      { status: 500 }
    );
  }

  const { id } = await params;
  const ebookId = Number(id);
  if (!Number.isInteger(ebookId) || ebookId <= 0) {
    return NextResponse.json(
      { error: "ID e-book tidak valid." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data: ebook, error } = await supabaseAdmin
    .from("ebook")
    .select("file_path")
    .eq("id", ebookId)
    .maybeSingle();

  if (error) {
    console.error("Gagal mengambil data preview e-book:", error.message);
    return NextResponse.json(
      { error: "Gagal mengambil preview e-book." },
      { status: 500 }
    );
  }

  if (!ebook?.file_path) {
    return NextResponse.json({ url: null });
  }

  if (ebook.file_path.startsWith("http")) {
    return NextResponse.json({ url: ebook.file_path });
  }

  const { data, error: signError } = await supabaseAdmin.storage
    .from("ebook-file")
    .createSignedUrl(ebook.file_path, 60 * 15);

  if (signError || !data?.signedUrl) {
    console.error("Gagal membuat signed URL preview:", signError?.message);
    return NextResponse.json(
      { error: "Gagal membuat URL preview e-book." },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: data.signedUrl });
}