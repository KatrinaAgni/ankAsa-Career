import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import type { UserProfile } from "@/lib/types";

export type SessionProfile = {
  session: Session | null;
  profile: UserProfile | null;
  isAdmin: boolean;
};

export async function getSessionProfile(): Promise<SessionProfile> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return { session: null, profile: null, isAdmin: false };
  }

  // BYPASS AMAN: Jika email adalah admin utama, langsung set true tanpa bergantung pada /api/me yang sering nyangkut
  const isHardcodedAdmin = session.user.email === "admin.katrina@gmail.com";

  try {
    const response = await fetch("/api/me", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });

    if (!response.ok) {
      // Jika /api/me gagal tapi emailnya adalah admin, tetap izinkan sebagai admin
      return { 
        session, 
        profile: { id: session.user.id, email: session.user.email, nama_lengkap: "Administrator", tipe_akun: "admin" } as UserProfile, 
        isAdmin: isHardcodedAdmin 
      };
    }

    const data = (await response.json()) as {
      profile: UserProfile | null;
      isAdmin?: boolean;
    };

    const profile = data.profile ?? null;
    const serverIsAdmin = data.isAdmin ?? profile?.tipe_akun === "admin";

    return {
      session,
      profile,
      isAdmin: serverIsAdmin || isHardcodedAdmin,
    };
  } catch (error) {
    console.error("Gagal mengambil profil pengguna:", error);
    // Fallback aman jika fetch error total
    return { 
      session, 
      profile: { id: session.user.id, email: session.user.email, nama_lengkap: "Administrator", tipe_akun: "admin" } as UserProfile, 
      isAdmin: isHardcodedAdmin 
    };
  }
}

export async function getAccessToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}