import React from 'react';

/** Crisp layered vector illustrations for the 4-step interactive appointment & lab guide. */
export default function GuideSceneIllustration({ step = 1, mode = 'doctors' }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 320 250" fill="none" className="w-full max-w-[290px] h-auto mx-auto select-none" aria-hidden="true">
        {/* Top-Left Yellow/Amber Clinic Circle */}
        <circle cx="96" cy="70" r="52" fill="#FEF3C7" fillOpacity="0.9" />
        <rect x="74" y="54" width="44" height="36" rx="4" fill="#FB7185" />
        <rect x="85" y="45" width="22" height="10" rx="2" fill="#4338CA" />
        <rect x="94" y="47" width="4" height="6" rx="1" fill="#FFFFFF" />
        <rect x="93" y="48" width="6" height="4" rx="1" fill="#FFFFFF" />
        <rect x="80" y="61" width="6" height="7" rx="1" fill="#FFFBEB" />
        <rect x="93" y="61" width="6" height="7" rx="1" fill="#FFFBEB" />
        <rect x="106" y="61" width="6" height="7" rx="1" fill="#FFFBEB" />
        <rect x="92" y="76" width="8" height="14" rx="1.5" fill="#FFFBEB" />
        <path d="M58 90H134" stroke="#312E81" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M62 88V72M55 76C55 71 62 67 62 67C62 67 69 71 69 76C69 80 55 80 55 76Z" fill="#4338CA" />

        {/* Right Pink Consultation Phone Circle */}
        <circle cx="222" cy="112" r="64" fill="#FCE7F3" fillOpacity="0.9" />
        <rect x="195" y="66" width="52" height="84" rx="11" fill="#1E293B" stroke="#312E81" strokeWidth="3" />
        <rect x="200" y="73" width="42" height="69" rx="7" fill="#F8FAFC" />
        <rect x="213" y="69" width="16" height="2.5" rx="1.2" fill="#475569" />
        <circle cx="221" cy="96" r="10" fill="#FDBA74" />
        <path d="M211 93C211 87 231 87 231 93C231 85 211 85 211 93Z" fill="#7C2D12" />
        <path d="M204 128C204 115 238 115 238 128V137H204V128Z" fill="#E0F2FE" />
        <path d="M214 116L221 128L228 116" stroke="#0EA5E9" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="221" cy="133" r="5" fill="#F43F5E" />
        <path d="M218 133H224" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />

        {/* Left Mint Doctor Avatar Circle */}
        <circle cx="88" cy="154" r="46" fill="#DCFCE7" fillOpacity="0.92" />
        <path d="M56 188C60 171 116 171 120 188" fill="#60A5FA" />
        <circle cx="88" cy="144" r="17" fill="#FDBA74" />
        <path d="M71 139C71 125 105 125 105 139H71Z" fill="#38BDF8" />
        <rect x="86" y="130" width="4" height="6" rx="1" fill="#FFFFFF" />
        <rect x="85" y="131" width="6" height="4" rx="1" fill="#FFFFFF" />
        <rect x="76" y="143" width="24" height="16" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

        {/* Bottom Lavender Stethoscope / Test Tube Circle */}
        <circle cx="174" cy="196" r="40" fill="#EDE9FE" fillOpacity="0.92" />
        {mode === 'services' ? (
          <>
            <rect x="163" y="174" width="22" height="42" rx="7" fill="#FFFFFF" stroke="#6366F1" strokeWidth="2.5" />
            <rect x="166" y="192" width="16" height="21" rx="4" fill="#34D399" fillOpacity="0.65" />
            <path d="M161 174H187" stroke="#312E81" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M160 176V190C160 198 166 204 174 204C182 204 188 198 188 190V176" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            <path d="M174 204V212C174 217 185 217 185 210V200" stroke="#7C3AED" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="185" cy="197" r="4" fill="#F43F5E" />
          </>
        )}
      </svg>
    );
  }

  if (step === 2) {
    return (
      <svg viewBox="0 0 320 250" fill="none" className="w-full max-w-[300px] h-auto mx-auto select-none" aria-hidden="true">
        {/* Left Compact Card */}
        <rect x="12" y="58" width="84" height="132" rx="10" fill="#FFFFFF" fillOpacity="0.95" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="54" cy="92" r="21" fill="#DCFCE7" />
        <circle cx="54" cy="88" r="9" fill="#D97706" />
        <path d="M39 110C41 100 67 100 69 110" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="38" cy="108" r="7" fill="#1E3A8A" />
        <rect x="28" y="128" width="52" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.55" />
        <rect x="34" y="140" width="40" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.4" />
        <text x="54" y="172" textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="bold">★★★★★</text>

        {/* Right Compact Card */}
        <rect x="224" y="58" width="84" height="132" rx="10" fill="#FFFFFF" fillOpacity="0.95" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="266" cy="92" r="21" fill="#E0F2FE" />
        <circle cx="266" cy="88" r="9" fill="#B45309" />
        <path d="M251 110C253 100 279 100 281 110" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="250" cy="108" r="7" fill="#1E3A8A" />
        <rect x="240" y="128" width="52" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.55" />
        <rect x="246" y="140" width="40" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.4" />
        <text x="266" y="172" textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="bold">★★★★★</text>

        {/* Center Highlighted Specialist Card */}
        <rect x="92" y="28" width="136" height="186" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
        <circle cx="160" cy="78" r="32" fill="#FCE7F3" />
        <path d="M137 67C137 49 183 49 183 67C183 76 177 83 177 83H143C143 83 137 76 137 67Z" fill="#1E293B" />
        <circle cx="160" cy="69" r="14" fill="#FDBA74" />
        <path d="M132 108C136 92 184 92 188 108V114H132V108Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M148 96L160 112L172 96" fill="#EC4899" fillOpacity="0.85" />
        <circle cx="136" cy="103" r="10.5" fill="#1E3A8A" />
        <path d="M132 103L135 106L141 100" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        <rect x="114" y="130" width="92" height="7" rx="3.5" fill="#94A3B8" fillOpacity="0.55" />
        <rect x="122" y="146" width="76" height="7" rx="3.5" fill="#94A3B8" fillOpacity="0.4" />
        <rect x="130" y="162" width="60" height="7" rx="3.5" fill="#94A3B8" fillOpacity="0.4" />
        <text x="160" y="196" textAnchor="middle" fill="#10B981" fontSize="15" fontWeight="bold">★★★★★</text>

        {/* Magnifying Glass Overlay */}
        <circle cx="204" cy="142" r="40" fill="#FEF3C7" fillOpacity="0.45" stroke="#1E3A81" strokeWidth="9" />
        <path d="M232 172L264 214" stroke="#1E3A8A" strokeWidth="13" strokeLinecap="round" />
      </svg>
    );
  }

  if (step === 3) {
    return (
      <svg viewBox="0 0 320 250" fill="none" className="w-full max-w-[290px] h-auto mx-auto select-none" aria-hidden="true">
        {/* Soft Pink Circular Aura Behind Clinician */}
        <circle cx="145" cy="112" r="76" fill="#FCE7F3" fillOpacity="0.88" />
        {/* Clinician Silhouette */}
        <path d="M88 182C94 142 196 142 202 182Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
        <path d="M126 145L145 178L164 145" fill="#10B981" />
        <circle cx="145" cy="96" r="28" fill="#F59E0B" fillOpacity="0.65" />
        <path d="M116 86C116 58 174 58 174 86C174 78 164 70 156 70C140 70 132 82 116 86Z" fill="#1E293B" />
        <path d="M114 146C106 164 106 184 120 192M176 146C184 164 184 180 176 190" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />

        {/* Interactive Calendar Card Foreground */}
        <path d="M152 130L256 116L278 202L174 222Z" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
        <path d="M152 130L174 222L146 210L152 130Z" fill="#F59E0B" />
        {/* Calendar Spiral Rings */}
        {[166, 184, 202, 220, 238, 254].map((x, idx) => (
          <path
            key={idx}
            d={`M${x} ${124 - idx * 2}C${x} ${116 - idx * 2} ${x + 8} ${116 - idx * 2} ${x + 8} ${124 - idx * 2}`}
            stroke="#312E81"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        ))}
        {/* Calendar Date Dots + Highlighted Confirmed Slot */}
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => {
            const cx = 178 + col * 22 + row * 4;
            const cy = 148 + row * 20 - col * 3;
            const isPicked = row === 1 && col === 2;
            return isPicked ? (
              <g key={`${row}-${col}`}>
                <circle cx={cx} cy={cy} r="10.5" fill="#EA580C" />
                <path d={`M${cx - 4.5} ${cy}L${cx - 1} ${cy + 3.5}L${cx + 5} ${cy - 3.5}`} stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : (
              <circle key={`${row}-${col}`} cx={cx} cy={cy} r="4.5" fill="#D97706" fillOpacity="0.65" />
            );
          })
        )}
      </svg>
    );
  }

  // Step 4: Confirmed Booking Smartphone Scene
  return (
    <svg viewBox="0 0 320 250" fill="none" className="w-full max-w-[290px] h-auto mx-auto select-none" aria-hidden="true">
      {/* Amber Celebration Sparkles */}
      <path d="M90 42L94 52L104 56L94 60L90 70L86 60L76 56L86 52Z" fill="#F97316" />
      <path d="M68 28L70 33L75 35L70 37L68 42L66 37L61 35L66 33Z" fill="#FB923C" />
      <path d="M254 148L257 155L264 158L257 161L254 168L251 161L244 158L251 155Z" fill="#F97316" />

      {/* Left Hand Holding Phone */}
      <path d="M60 88C68 80 86 90 98 106L96 178C80 166 62 128 60 88Z" fill="#EA7B4F" />
      <rect x="82" y="114" width="24" height="13" rx="6.5" fill="#EA7B4F" />
      <rect x="80" y="131" width="26" height="13" rx="6.5" fill="#EA7B4F" />
      <rect x="82" y="148" width="24" height="13" rx="6.5" fill="#EA7B4F" />
      <rect x="85" y="165" width="21" height="12" rx="6" fill="#EA7B4F" />

      {/* Smartphone Frame */}
      <rect x="100" y="34" width="118" height="196" rx="22" fill="#1E293B" stroke="#312E81" strokeWidth="4.5" />
      <rect x="108" y="42" width="102" height="180" rx="16" fill="#FFFFFF" />
      <rect x="141" y="42" width="36" height="8" rx="4" fill="#1E293B" />

      {/* Emerald Confirmed Checkmark Circle */}
      <circle cx="159" cy="128" r="32" fill="#10B981" />
      <path d="M144 128L154.5 138.5L175 117" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Right Hand Thumb & Sleeve */}
      <path d="M204 122C212 110 228 118 232 140L248 188L216 196L200 156C198 142 200 128 204 122Z" fill="#EA7B4F" />
      <path d="M244 176L296 194L280 236L228 214Z" fill="#3B82F6" />
    </svg>
  );
}
