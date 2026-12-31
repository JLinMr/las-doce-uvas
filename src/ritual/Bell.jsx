export default function Bell({ ringing }) {
  return (
    <svg className={ringing ? "bell ringing" : "bell"} aria-hidden="true" viewBox="0 0 78 72" fill="none">
      <defs>
        <linearGradient id="bell-gold" x1="12" y1="10" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#d59443"/><stop offset=".28" stopColor="#fff3bc"/>
          <stop offset=".55" stopColor="#f4c46d"/><stop offset=".84" stopColor="#ca8838"/><stop offset="1" stopColor="#ffeab2"/>
        </linearGradient>
      </defs>
      <g stroke="url(#bell-gold)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30.5 56a8.5 8.5 0 1 0 17 0" fill="url(#bell-gold)"/>
        <path d="M35 14V9a4 4 0 1 1 8 0v5" strokeWidth="3"/>
        <path d="M39 13c-12 0-18 8.5-18.5 21C20 45 19 47 14 52q-2 4 2 5h46q4-1 2-5c-5-5-6-7-6.5-18C57 21.5 51 13 39 13Z" fill="url(#bell-gold)" strokeWidth="1.5"/>
        <path d="M19 49H59" stroke="#684426" opacity=".66" strokeWidth="2.5"/>
        <path d="M26 38Q26 23 33 21" stroke="#fff7cd" strokeWidth="3.2"/>
        <path d="M15 18Q9 23 9 31M63 18q6 5 6 13M10 11Q2 18 2 26M68 11q8 7 8 15" strokeWidth="2.6"/>
      </g>
    </svg>
  )
}
