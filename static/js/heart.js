// Hình trái tim giải phẫu (SVG gốc do CardioScreen vẽ) – điểm nhấn nhận diện, không phải dữ liệu.
let n = 0;
export function heartSVG({ ecg = true, label = "Minh họa trái tim giải phẫu" } = {}) {
  const k = `h${++n}`;
  return `<svg viewBox="0 0 400 420" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${k}b" cx="38%" cy="28%" r="85%"><stop offset="0" stop-color="#f4a093"/><stop offset=".35" stop-color="#d9544a"/><stop offset=".78" stop-color="#9c2a33"/><stop offset="1" stop-color="#5e1423"/></radialGradient>
    <radialGradient id="${k}l" cx="62%" cy="40%" r="70%"><stop offset="0" stop-color="#e56a5d"/><stop offset=".6" stop-color="#b2343a"/><stop offset="1" stop-color="#6c1726"/></radialGradient>
    <linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f08377"/><stop offset="1" stop-color="#a62c37"/></linearGradient>
    <linearGradient id="${k}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fa6d6"/><stop offset="1" stop-color="#34608f"/></linearGradient>
    <radialGradient id="${k}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#4fd6c9" stop-opacity=".45"/><stop offset="1" stop-color="#4fd6c9" stop-opacity="0"/></radialGradient>
    <clipPath id="${k}c"><path d="M196 118C140 96 82 128 80 200c-2 82 70 152 130 190 66-36 122-102 112-186-8-68-60-104-126-86Z"/></clipPath>
  </defs>
  <circle cx="200" cy="230" r="190" fill="url(#${k}g)"/>
  <ellipse cx="205" cy="404" rx="96" ry="10" fill="#000" opacity=".22"/>
  <!-- tĩnh mạch chủ trên & động mạch phổi (xanh) -->
  <path d="M146 132C136 96 140 58 150 22" stroke="url(#${k}v)" stroke-width="30" stroke-linecap="round" fill="none"/>
  <path d="M146 132C136 96 140 58 150 22" stroke="#bcd5ee" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" fill="none" transform="translate(-6 0)"/>
  <path d="M232 128C246 96 282 86 312 98" stroke="url(#${k}v)" stroke-width="26" stroke-linecap="round" fill="none"/>
  <!-- động mạch chủ (đỏ) -->
  <path d="M206 130C196 68 236 34 276 56c26 14 28 50 24 78" stroke="url(#${k}a)" stroke-width="34" stroke-linecap="round" fill="none"/>
  <path d="M212 118C206 78 232 52 262 62" stroke="#ffd1c8" stroke-opacity=".5" stroke-width="7" stroke-linecap="round" fill="none"/>
  <!-- thân tim -->
  <path d="M196 118C140 96 82 128 80 200c-2 82 70 152 130 190 66-36 122-102 112-186-8-68-60-104-126-86Z" fill="url(#${k}b)"/>
  <g clip-path="url(#${k}c)">
    <path d="M222 120c70-6 110 60 96 150-10 64-60 112-100 134 30-80 36-150 14-210-10-30-20-52-10-74Z" fill="url(#${k}l)" opacity=".9"/>
    <path d="M196 124C176 200 178 300 214 392" stroke="#7d1b2c" stroke-opacity=".55" stroke-width="5" fill="none"/>
    <!-- động mạch vành -->
    <path d="M198 136c-32 40-48 94-34 156" stroke="#f6c98a" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/>
    <path d="M178 176c-22-4-40 6-52 26M168 232c-20 2-34 16-40 34M180 260c16 6 28 20 32 38" stroke="#f6c98a" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".8"/>
    <path d="M214 140c36 18 62 52 70 98M252 196c14 8 22 24 24 40" stroke="#f6c98a" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/>
    <ellipse cx="146" cy="176" rx="34" ry="52" fill="#fff" opacity=".13" transform="rotate(14 146 176)"/>
  </g>
  <!-- tiểu nhĩ -->
  <path d="M240 126c22-14 54-4 62 22-18 8-46 2-62-22Z" fill="#c4413e"/>
  <path d="M116 150c-20 4-34 22-30 44 18-2 34-18 30-44Z" fill="#c4413e"/>
  ${ecg ? `<path d="M28 262h72l18-44 28 92 24-64 18 16h84" stroke="#4fd6c9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".95" stroke-dasharray="520" stroke-dashoffset="520"><animate attributeName="stroke-dashoffset" values="520;0;0;-520" keyTimes="0;.45;.75;1" dur="3.6s" repeatCount="indefinite"/></path>` : ""}
</svg>`;
}
export const brandMark = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34S5 25 5 14.5C5 7 14 4 20 12c6-8 15-5 15 2.5C35 25 20 34 20 34Z"/><path d="M8 21h7l4-7 5 14 4-7h4"/></svg>`;
