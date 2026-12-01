"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  LogOut, 
  ShieldCheck, 
  LayoutDashboard, 
  Briefcase,
  Loader2,
  ArrowLeft
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ProfilPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkUser() {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.replace("/login");
        return;
      }

      setUserEmail(session.user.email || "");
      setLoading(false);
    }

    checkUser();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center text-gray-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  // Paksa verifikasi admin langsung dari email yang dijamin benar
  const isAdmin = userEmail === "admin.katrina@gmail.com";
  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "A";

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-6 font-sans">
      <Link href="/" className="inline-flex items-center text-sm font-bold text-gray-600 hover:text-[#004aad] mb-8">
        <ArrowLeft className="w-4 h-4 mr-1" /> Kembali ke Beranda
      </Link>

      <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        
        <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <div className="w-24 h-24 bg-gradient-to-br from-[#004aad] to-[#002b66] rounded-full flex items-center justify-center text-white text-4xl font-extrabold shrink-0 shadow-md">
            {userInitial}
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-gray-900">
              {isAdmin ? "Administrator Ankasa" : "Mahasiswa Ankasa"}
            </h1>
            <p className="text-gray-500 text-xs font-semibold flex items-center justify-center md:justify-start gap-1.5">
              <span>✉</span> {userEmail}
            </p>
            
            {isAdmin ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-200">
                <ShieldCheck className="w-4 h-4" />
                Akun Administrator
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-[#004aad] rounded-full text-xs font-bold border border-blue-100">
                <ShieldCheck className="w-4 h-4" />
                Akun Freemium
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full md:w-auto">
          {isAdmin ? (
            <>
              <Link 
                href="/admin" 
                className="inline-flex items-center justify-center gap-2 bg-[#004aad] hover:bg-[#00337a] text-white px-6 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm w-full"
              >
                <LayoutDashboard className="w-4 h-4" />
                Masuk Panel Admin (CRUD)
              </Link>
              <Link 
                href="/career/jobs/manage" 
                className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm w-full"
              >
                <Briefcase className="w-4 h-4" />
                Kelola Loker Nabila
              </Link>
            </>
          ) : null}
          
          <button 
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-6 py-2.5 rounded-xl font-bold text-xs transition-colors w-full"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>

      </div>
    </div>
  );
}