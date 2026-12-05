// ============================================================================
// 12 CUSTOM HAND-CRAFTED VECTOR SVG PORTRAITS (ZERO EMOJIS! DIVERSE CAST!)
// Hero, Forest Archer, Tiki Boomerang, Clockwork Tack, Pirate Bomb, Ranger Sniper,
// Goblin Slime Alchemist, Frost Mage, Tesla Coil, Flame Dragon, Corsair Boat, Crystal Farm
// ============================================================================

export const PORTRAITS = {
  hero: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pHero" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#EA580C"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pHero)"/>
    <path d="M10 78 L25 50 L55 50 L70 78 Z" fill="#DC2626" stroke="#2A1608" stroke-width="2.5"/>
    <path d="M24 78 L31 53 L49 53 L56 78 Z" fill="#1D4ED8" stroke="#2A1608" stroke-width="2.5"/>
    <circle cx="40" cy="36" r="20" fill="#F6C89F" stroke="#2A1608" stroke-width="2.8"/>
    <path d="M18 28 Q40 10 62 28 L57 34 Q40 24 23 34 Z" fill="#FACC15" stroke="#2A1608" stroke-width="2.5"/>
    <polygon points="40,8 45,20 35,20" fill="#EF4444" stroke="#2A1608" stroke-width="2"/>
    <circle cx="32" cy="38" r="3.4" fill="#1E293B"/><circle cx="48" cy="38" r="3.4" fill="#1E293B"/>
    <circle cx="33" cy="37" r="1.2" fill="#FFF"/><circle cx="49" cy="37" r="1.2" fill="#FFF"/>
    <path d="M33 47 Q40 52 47 47" fill="none" stroke="#451A03" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M58 64 L73 40" stroke="#38BDF8" stroke-width="4" stroke-linecap="round"/>
    <polygon points="76,35 67,40 73,46" fill="#FEF08A"/>
  </svg>`,

  archer: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pArch" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#86EFAC"/><stop offset="100%" stop-color="#15803D"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pArch)"/>
    <path d="M18 78 L28 52 L52 52 L62 78 Z" fill="#166534" stroke="#052E16" stroke-width="2.5"/>
    <polygon points="15,35 24,30 22,42" fill="#F6C89F" stroke="#2A1608" stroke-width="2"/>
    <polygon points="65,35 56,30 58,42" fill="#F6C89F" stroke="#2A1608" stroke-width="2"/>
    <circle cx="40" cy="38" r="18" fill="#F6C89F" stroke="#2A1608" stroke-width="2.6"/>
    <path d="M18 34 Q40 4 62 34 Q42 22 18 34 Z" fill="#22C55E" stroke="#052E16" stroke-width="2.5"/>
    <circle cx="33" cy="39" r="3.2" fill="#1E293B"/><circle cx="47" cy="39" r="3.2" fill="#1E293B"/>
    <path d="M35 47 Q40 51 45 47" fill="none" stroke="#451A03" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M60 22 Q74 44 60 66" fill="none" stroke="#92400E" stroke-width="4" stroke-linecap="round"/>
    <line x1="60" y1="22" x2="60" y2="66" stroke="#FEF9C3" stroke-width="1.6"/>
    <line x1="48" y1="44" x2="73" y2="44" stroke="#E2E8F0" stroke-width="3"/>
    <polygon points="77,44 69,39 69,49" fill="#FACC15"/>
  </svg>`,

  boomerang: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pBoom" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#D97706"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pBoom)"/>
    <rect x="20" y="18" width="40" height="48" rx="12" fill="#92400E" stroke="#2A1608" stroke-width="3"/>
    <path d="M24 26 L56 26 L52 34 L28 34 Z" fill="#EF4444" stroke="#2A1608" stroke-width="2"/>
    <ellipse cx="32" cy="40" rx="5.5" ry="4" fill="#FEF08A" stroke="#2A1608" stroke-width="2"/>
    <ellipse cx="48" cy="40" rx="5.5" ry="4" fill="#FEF08A" stroke="#2A1608" stroke-width="2"/>
    <circle cx="32" cy="40" r="2" fill="#1E293B"/><circle cx="48" cy="40" r="2" fill="#1E293B"/>
    <rect x="30" y="50" width="20" height="8" rx="3" fill="#FEF9C3" stroke="#2A1608" stroke-width="2"/>
    <path d="M50 58 Q73 54 70 30 Q63 30 61 45 Q55 50 46 50 Z" fill="#38BDF8" stroke="#0F172A" stroke-width="2.4"/>
  </svg>`,

  tack: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pTack" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#FCA5A5"/><stop offset="100%" stop-color="#991B1B"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pTack)"/>
    <circle cx="40" cy="45" r="23" fill="#DC2626" stroke="#2A1608" stroke-width="3"/>
    <rect x="35" y="12" width="10" height="14" rx="3" fill="#475569" stroke="#0F172A" stroke-width="2"/>
    <rect x="57" y="40" width="14" height="10" rx="3" fill="#475569" stroke="#0F172A" stroke-width="2"/>
    <rect x="9" y="40" width="14" height="10" rx="3" fill="#475569" stroke="#0F172A" stroke-width="2"/>
    <rect x="51" y="21" width="12" height="9" rx="3" transform="rotate(-45 57 25)" fill="#475569" stroke="#0F172A" stroke-width="2"/>
    <rect x="17" y="21" width="12" height="9" rx="3" transform="rotate(45 23 25)" fill="#475569" stroke="#0F172A" stroke-width="2"/>
    <circle cx="40" cy="45" r="10" fill="#FACC15" stroke="#2A1608" stroke-width="2.5"/>
    <polygon points="40,37 42,43 49,45 42,47 40,53 38,47 31,45 38,43" fill="#FEF08A"/>
  </svg>`,

  bomb: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pBomb" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#CBD5E1"/><stop offset="100%" stop-color="#334155"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pBomb)"/>
    <circle cx="24" cy="60" r="11" fill="#92400E" stroke="#1E293B" stroke-width="3"/>
    <circle cx="56" cy="60" r="11" fill="#92400E" stroke="#1E293B" stroke-width="3"/>
    <circle cx="24" cy="60" r="4" fill="#FACC15"/><circle cx="56" cy="60" r="4" fill="#FACC15"/>
    <ellipse cx="40" cy="44" rx="22" ry="18" fill="#1E293B" stroke="#0F172A" stroke-width="3"/>
    <circle cx="53" cy="36" r="11" fill="#0F172A" stroke="#FACC15" stroke-width="3"/>
    <path d="M22 27 Q16 16 26 13" fill="none" stroke="#D97706" stroke-width="3" stroke-linecap="round"/>
    <circle cx="27" cy="13" r="5.5" fill="#F97316"/><circle cx="27" cy="13" r="2.5" fill="#FEF08A"/>
  </svg>`,

  sniper: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pSnip" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="100%" stop-color="#065F46"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pSnip)"/>
    <circle cx="40" cy="40" r="26" fill="none" stroke="#064E3B" stroke-width="3"/>
    <circle cx="40" cy="40" r="14" fill="none" stroke="#EF4444" stroke-width="2.5"/>
    <line x1="40" y1="8" x2="40" y2="72" stroke="#064E3B" stroke-width="2.4"/>
    <line x1="8" y1="40" x2="72" y2="40" stroke="#064E3B" stroke-width="2.4"/>
    <circle cx="40" cy="40" r="4" fill="#EF4444"/>
    <rect x="18" y="54" width="46" height="8" rx="3" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
    <rect x="30" y="48" width="16" height="5" rx="2" fill="#0F172A"/>
  </svg>`,

  alchemist: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pAlc" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#D9F99D"/><stop offset="100%" stop-color="#4D7C0F"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pAlc)"/>
    <polygon points="10,34 24,30 22,42" fill="#65A30D" stroke="#1A2E05" stroke-width="2.2"/>
    <polygon points="70,34 56,30 58,42" fill="#65A30D" stroke="#1A2E05" stroke-width="2.2"/>
    <circle cx="40" cy="40" r="19" fill="#84CC16" stroke="#1A2E05" stroke-width="2.8"/>
    <rect x="22" y="29" width="16" height="12" rx="5" fill="#FEF08A" stroke="#1E293B" stroke-width="2.5"/>
    <rect x="42" y="29" width="16" height="12" rx="5" fill="#FEF08A" stroke="#1E293B" stroke-width="2.5"/>
    <circle cx="30" cy="35" r="3" fill="#1E293B"/><circle cx="50" cy="35" r="3" fill="#1E293B"/>
    <path d="M32 49 Q40 54 48 49" fill="none" stroke="#1A2E05" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M56 54 L66 54 L70 72 L52 72 Z" fill="#A3E635" stroke="#1A2E05" stroke-width="2.2"/>
    <circle cx="61" cy="63" r="3" fill="#FEF08A"/>
  </svg>`,

  frost: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pFrost" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="100%" stop-color="#0284C7"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pFrost)"/>
    <polygon points="40,10 56,38 40,68 24,38" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2.8"/>
    <polygon points="40,16 50,38 40,60 30,38" fill="#BAE6FD"/>
    <line x1="40" y1="8" x2="40" y2="72" stroke="#FFFFFF" stroke-width="2.4"/>
    <line x1="14" y1="38" x2="66" y2="38" stroke="#FFFFFF" stroke-width="2.4"/>
    <line x1="21" y1="20" x2="59" y2="56" stroke="#E0F2FE" stroke-width="2"/>
    <line x1="59" y1="20" x2="21" y2="56" stroke="#E0F2FE" stroke-width="2"/>
    <circle cx="40" cy="38" r="7" fill="#FFFFFF" stroke="#0284C7" stroke-width="2.5"/>
  </svg>`,

  tesla: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pTes" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#67E8F9"/><stop offset="100%" stop-color="#312E81"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pTes)"/>
    <rect x="24" y="58" width="32" height="12" rx="4" fill="#475569" stroke="#0F172A" stroke-width="2.5"/>
    <rect x="33" y="28" width="14" height="32" fill="#B45309" stroke="#0F172A" stroke-width="2.4"/>
    <rect x="26" y="34" width="28" height="6" rx="3" fill="#F59E0B" stroke="#0F172A" stroke-width="2"/>
    <rect x="26" y="45" width="28" height="6" rx="3" fill="#F59E0B" stroke="#0F172A" stroke-width="2"/>
    <circle cx="40" cy="22" r="11" fill="#38BDF8" stroke="#FFFFFF" stroke-width="2.5"/>
    <polyline points="12,18 24,24 18,32 28,34" fill="none" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
    <polyline points="68,16 56,24 62,32 52,35" fill="none" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  dragon: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pDrag" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#B91C1C"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pDrag)"/>
    <polygon points="18,14 30,28 20,34" fill="#FACC15" stroke="#450A0A" stroke-width="2.2"/>
    <polygon points="62,14 50,28 60,34" fill="#FACC15" stroke="#450A0A" stroke-width="2.2"/>
    <path d="M20 34 Q40 16 60 34 L54 58 Q40 68 26 58 Z" fill="#DC2626" stroke="#450A0A" stroke-width="2.8"/>
    <polygon points="27,36 37,40 28,44" fill="#FEF08A" stroke="#450A0A" stroke-width="1.6"/>
    <polygon points="53,36 43,40 52,44" fill="#FEF08A" stroke="#450A0A" stroke-width="1.6"/>
    <path d="M28 58 Q40 74 52 58 Q46 50 40 56 Q34 50 28 58 Z" fill="#F97316"/>
    <path d="M33 60 Q40 70 47 60 Q40 56 33 60 Z" fill="#FEF08A"/>
  </svg>`,

  boat: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pBoat" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#67E8F9"/><stop offset="100%" stop-color="#0369A1"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pBoat)"/>
    <path d="M12 56 Q40 70 68 56 L62 70 Q40 76 18 70 Z" fill="#92400E" stroke="#2A1608" stroke-width="2.5"/>
    <line x1="40" y1="14" x2="40" y2="58" stroke="#78350F" stroke-width="4"/>
    <path d="M40 16 Q64 26 59 48 L40 48 Z" fill="#FEF9C3" stroke="#2A1608" stroke-width="2.2"/>
    <polygon points="40,14 26,20 40,26" fill="#EF4444" stroke="#2A1608" stroke-width="1.8"/>
  </svg>`,

  farm: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pFarm" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#15803D"/></radialGradient></defs>
    <rect width="80" height="80" rx="16" fill="url(#pFarm)"/>
    <polygon points="40,12 58,38 40,66 22,38" fill="#FACC15" stroke="#78350F" stroke-width="2.8"/>
    <polygon points="40,12 58,38 40,42" fill="#FEF9C3"/>
    <polygon points="22,38 40,42 40,66" fill="#D97706"/>
    <polygon points="18,46 28,58 18,68 10,58" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2"/>
    <polygon points="62,46 70,58 62,68 52,58" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2"/>
  </svg>`,
};
