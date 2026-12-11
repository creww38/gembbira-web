/**
 * GEMBBIRA v3.7 — ilustrasi datar gaya AgroPulse (SVG asli, digambar
 * untuk GEMBBIRA: langit biru, matahari, bukit hijau, lumbung merah,
 * rumah kaca, petani bertopi, drone, ayam).
 *
 * Dipakai di halaman utama (WelcomeScene), banner dashboard (FarmBanner),
 * dan kartu tugas (TaskThumb). Warna ilustrasi sengaja tetap — tidak
 * mengikuti tema profil — supaya suasananya konsisten seperti kit.
 */
import type { ActivityType } from "@/lib/types";

/** Adegan sambutan: petani, rumah kaca, drone, ayam. */
export function WelcomeScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 340" className={className} role="img" aria-label="Ilustrasi petani, rumah kaca, dan drone di kebun">
      <defs>
        <linearGradient id="ws-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
      </defs>
      <rect width="400" height="340" fill="url(#ws-sky)" />
      {/* Matahari */}
      <circle cx="332" cy="46" r="26" fill="#FDE68A" />
      <g stroke="#FDE68A" strokeWidth="4" strokeLinecap="round">
        <line x1="332" y1="8" x2="332" y2="16" />
        <line x1="332" y1="76" x2="332" y2="84" />
        <line x1="294" y1="46" x2="302" y2="46" />
        <line x1="362" y1="46" x2="370" y2="46" />
      </g>
      {/* Awan */}
      <g fill="#FFFFFF" opacity="0.9">
        <ellipse cx="70" cy="52" rx="34" ry="13" />
        <ellipse cx="96" cy="44" rx="26" ry="11" />
        <ellipse cx="250" cy="88" rx="30" ry="11" />
        <ellipse cx="272" cy="80" rx="22" ry="10" />
      </g>
      {/* Bukit */}
      <path d="M0 210 Q 100 150 220 205 T 400 195 V 340 H 0 Z" fill="#86EFAC" />
      <path d="M0 250 Q 130 205 260 248 T 400 240 V 340 H 0 Z" fill="#4ADE80" />
      {/* Tanah */}
      <path d="M0 296 Q 200 282 400 296 V 340 H 0 Z" fill="#92400E" />
      <path d="M0 296 Q 200 282 400 296 V 306 Q 200 292 0 306 Z" fill="#B45309" />
      {/* Rumah kaca */}
      <g>
        <polygon points="28,232 92,192 156,232" fill="#A7F3D0" />
        <rect x="28" y="232" width="128" height="56" fill="#D1FAE5" opacity="0.85" />
        <g stroke="#059669" strokeWidth="3" fill="none">
          <polygon points="28,232 92,192 156,232" />
          <rect x="28" y="232" width="128" height="56" />
          <line x1="92" y1="192" x2="92" y2="288" />
          <line x1="60" y1="212" x2="60" y2="288" />
          <line x1="124" y1="212" x2="124" y2="288" />
          <line x1="28" y1="260" x2="156" y2="260" />
        </g>
        <g stroke="#16A34A" strokeWidth="3" strokeLinecap="round">
          <line x1="44" y1="288" x2="44" y2="272" />
          <line x1="76" y1="288" x2="76" y2="270" />
          <line x1="108" y1="288" x2="108" y2="272" />
          <line x1="140" y1="288" x2="140" y2="270" />
        </g>
      </g>
      {/* Drone */}
      <g>
        <ellipse cx="212" cy="118" rx="16" ry="8" fill="#374151" />
        <circle cx="212" cy="118" r="5" fill="#F97316" />
        <g stroke="#374151" strokeWidth="3" strokeLinecap="round">
          <line x1="196" y1="116" x2="182" y2="108" />
          <line x1="228" y1="116" x2="242" y2="108" />
          <line x1="196" y1="122" x2="182" y2="130" />
          <line x1="228" y1="122" x2="242" y2="130" />
        </g>
        <g stroke="#9CA3AF" strokeWidth="3" strokeLinecap="round">
          <line x1="174" y1="106" x2="190" y2="110" />
          <line x1="234" y1="106" x2="250" y2="110" />
          <line x1="174" y1="132" x2="190" y2="128" />
          <line x1="234" y1="132" x2="250" y2="128" />
        </g>
        <line x1="212" y1="126" x2="212" y2="140" stroke="#374151" strokeWidth="2" />
        <circle cx="212" cy="144" r="4" fill="#F97316" />
      </g>
      {/* Ayam */}
      <g>
        <ellipse cx="196" cy="312" rx="12" ry="9" fill="#FFFFFF" />
        <circle cx="206" cy="304" r="6" fill="#FFFFFF" />
        <polygon points="212,304 217,306 212,308" fill="#F97316" />
        <line x1="192" y1="320" x2="192" y2="326" stroke="#F97316" strokeWidth="2" />
        <line x1="200" y1="320" x2="200" y2="326" stroke="#F97316" strokeWidth="2" />
      </g>
      <g>
        <ellipse cx="232" cy="318" rx="10" ry="8" fill="#FDE68A" />
        <circle cx="240" cy="311" r="5" fill="#FDE68A" />
        <polygon points="245,311 249,313 245,315" fill="#F97316" />
      </g>
      {/* Petani */}
      <g>
        <rect x="288" y="252" width="11" height="42" rx="4" fill="#1F2937" />
        <rect x="305" y="252" width="11" height="42" rx="4" fill="#1F2937" />
        <path d="M282 258 Q 302 240 322 258 L 318 296 L 286 296 Z" fill="#F97316" />
        <circle cx="302" cy="228" r="13" fill="#FCD9B8" />
        <path d="M282 224 Q 302 196 322 224 Q 302 232 282 224 Z" fill="#FDE68A" />
        <ellipse cx="302" cy="224" rx="24" ry="5" fill="#FDE68A" />
        <rect x="318" y="252" width="8" height="26" rx="3" fill="#1F2937" transform="rotate(-18 322 265)" />
        <rect x="322" y="268" width="11" height="17" rx="2" fill="#1F2937" transform="rotate(-18 327 276)" />
      </g>
      {/* Tanaman baris */}
      <g stroke="#16A34A" strokeWidth="3" strokeLinecap="round">
        <line x1="40" y1="296" x2="40" y2="284" />
        <line x1="60" y1="296" x2="60" y2="282" />
        <line x1="80" y1="296" x2="80" y2="284" />
        <line x1="340" y1="300" x2="340" y2="288" />
        <line x1="360" y1="300" x2="360" y2="286" />
      </g>
    </svg>
  );
}

/** Spanduk lebar untuk header dashboard: lumbung, ladang, ayam. */
export function FarmBanner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 190" className={className} role="img" aria-label="Ilustrasi lumbung dan ladang" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
      </defs>
      <rect width="480" height="190" fill="url(#fb-sky)" />
      <circle cx="420" cy="32" r="20" fill="#FDE68A" />
      <g fill="#FFFFFF" opacity="0.9">
        <ellipse cx="70" cy="34" rx="30" ry="11" />
        <ellipse cx="92" cy="27" rx="22" ry="9" />
        <ellipse cx="250" cy="52" rx="26" ry="10" />
      </g>
      <path d="M0 110 Q 120 70 260 105 T 480 100 V 190 H 0 Z" fill="#86EFAC" />
      <path d="M0 140 Q 140 112 300 138 T 480 134 V 190 H 0 Z" fill="#4ADE80" />
      {/* Ladang */}
      <g stroke="#15803D" strokeWidth="2" opacity="0.7">
        <line x1="150" y1="164" x2="300" y2="152" />
        <line x1="150" y1="174" x2="300" y2="164" />
        <line x1="150" y1="184" x2="300" y2="176" />
      </g>
      {/* Lumbung */}
      <g>
        <rect x="320" y="72" width="110" height="66" fill="#DC2626" />
        <polygon points="312,74 375,38 438,74" fill="#991B1B" />
        <rect x="362" y="98" width="26" height="40" fill="#7F1D1D" />
        <g stroke="#FFFFFF" strokeWidth="2">
          <line x1="375" y1="98" x2="375" y2="138" />
          <line x1="362" y1="118" x2="388" y2="118" />
        </g>
        <rect x="332" y="84" width="18" height="14" fill="#FDE68A" />
        <rect x="400" y="84" width="18" height="14" fill="#FDE68A" />
      </g>
      {/* Pagar */}
      <g stroke="#92400E" strokeWidth="3" strokeLinecap="round">
        <line x1="200" y1="150" x2="200" y2="132" />
        <line x1="230" y1="150" x2="230" y2="132" />
        <line x1="260" y1="150" x2="260" y2="132" />
        <line x1="196" y1="138" x2="264" y2="138" />
        <line x1="196" y1="146" x2="264" y2="146" />
      </g>
      {/* Ayam */}
      <g>
        <ellipse cx="120" cy="168" rx="11" ry="8" fill="#FFFFFF" />
        <circle cx="129" cy="161" r="5" fill="#FFFFFF" />
        <polygon points="134,161 138,163 134,165" fill="#F97316" />
      </g>
      {/* Petani kecil */}
      <g>
        <rect x="52" y="146" width="7" height="22" rx="3" fill="#1F2937" />
        <rect x="61" y="146" width="7" height="22" rx="3" fill="#1F2937" />
        <path d="M48 148 Q 60 138 72 148 L 70 166 L 50 166 Z" fill="#F97316" />
        <circle cx="60" cy="132" r="8" fill="#FCD9B8" />
        <path d="M48 130 Q 60 116 72 130 Q 60 135 48 130 Z" fill="#FDE68A" />
      </g>
      {/* Tanaman */}
      <g stroke="#16A34A" strokeWidth="3" strokeLinecap="round">
        <line x1="290" y1="160" x2="290" y2="150" />
        <line x1="306" y1="160" x2="306" y2="148" />
        <line x1="452" y1="160" x2="452" y2="150" />
        <line x1="466" y1="160" x2="466" y2="148" />
      </g>
    </svg>
  );
}

/** Miniatur kartu tugas: "ayam" untuk tugas kandang, "tanaman" untuk tugas lahan. */
export function TaskThumb({ variant, className }: { variant: "ayam" | "tanaman"; className?: string }) {
  if (variant === "tanaman") {
    return (
      <svg viewBox="0 0 160 110" className={className} role="img" aria-label="Ilustrasi rumah kaca dan tanaman">
        <rect width="160" height="110" fill="#E0F2FE" />
        <circle cx="132" cy="20" r="13" fill="#FDE68A" />
        <ellipse cx="40" cy="22" rx="20" ry="8" fill="#FFFFFF" opacity="0.9" />
        <path d="M0 78 Q 80 60 160 76 V 110 H 0 Z" fill="#4ADE80" />
        <g>
          <polygon points="18,66 58,42 98,66" fill="#A7F3D0" />
          <rect x="18" y="66" width="80" height="26" fill="#D1FAE5" opacity="0.9" />
          <g stroke="#059669" strokeWidth="2.5" fill="none">
            <polygon points="18,66 58,42 98,66" />
            <rect x="18" y="66" width="80" height="26" />
            <line x1="58" y1="42" x2="58" y2="92" />
          </g>
        </g>
        <g stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round">
          <line x1="112" y1="96" x2="112" y2="86" />
          <line x1="126" y1="96" x2="126" y2="84" />
          <line x1="140" y1="96" x2="140" y2="86" />
        </g>
        <g>
          <rect x="104" y="70" width="18" height="12" rx="3" fill="#0284C7" />
          <path d="M104 74 Q 94 74 94 82" stroke="#0284C7" strokeWidth="2.5" fill="none" />
          <circle cx="92" cy="86" r="2" fill="#38BDF8" />
          <circle cx="88" cy="90" r="2" fill="#38BDF8" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 110" className={className} role="img" aria-label="Ilustrasi kandang ayam">
      <rect width="160" height="110" fill="#FEF3C7" />
      <circle cx="132" cy="20" r="13" fill="#FDE68A" />
      <ellipse cx="40" cy="22" rx="20" ry="8" fill="#FFFFFF" opacity="0.9" />
      <path d="M0 78 Q 80 60 160 76 V 110 H 0 Z" fill="#86EFAC" />
      <g>
        <rect x="28" y="52" width="56" height="36" fill="#DC2626" />
        <polygon points="22,54 56,34 90,54" fill="#991B1B" />
        <rect x="48" y="66" width="16" height="22" fill="#7F1D1D" />
        <rect x="34" y="58" width="10" height="8" fill="#FDE68A" />
        <rect x="68" y="58" width="10" height="8" fill="#FDE68A" />
      </g>
      <g>
        <ellipse cx="118" cy="92" rx="11" ry="8" fill="#FFFFFF" />
        <circle cx="127" cy="85" r="5" fill="#FFFFFF" />
        <polygon points="132,85 136,87 132,89" fill="#F97316" />
        <line x1="114" y1="99" x2="114" y2="104" stroke="#F97316" strokeWidth="2" />
        <line x1="122" y1="99" x2="122" y2="104" stroke="#F97316" strokeWidth="2" />
      </g>
      <ellipse cx="98" cy="100" rx="12" ry="4" fill="#F97316" />
    </svg>
  );
}

/** Jenis tugas → varian miniatur: tugas ayam vs tugas tanaman. */
export function taskThumbVariant(type: ActivityType): "ayam" | "tanaman" {
  return type === "watering" || type === "weeding" || type === "pest_monitoring" ? "tanaman" : "ayam";
}
