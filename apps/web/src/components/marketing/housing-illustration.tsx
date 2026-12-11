/** Illustration SVG originale — silhouette immobilière contemporaine (Guinée / Afrique de l’Ouest). */
export function HousingIllustration({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 720 560"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration de logements contemporains"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F3A30" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#092820" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="facade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C5E8DC" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#176B53" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <rect width="720" height="560" fill="url(#sky)" />
      {/* Horizon doux */}
      <path
        d="M0 420 C120 390 220 450 360 430 C500 410 580 380 720 400 L720 560 L0 560 Z"
        fill="#0F3A30"
        opacity="0.55"
      />
      {/* Immeuble gauche */}
      <path d="M90 470 V210 H230 V470 Z" fill="url(#facade)" stroke="#C5E8DC" strokeWidth="1.5" />
      <path d="M90 210 L160 150 L230 210" stroke="#C6A15B" strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((row) =>
        [0, 1].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={115 + col * 50}
            y={240 + row * 38}
            width="28"
            height="22"
            rx="2"
            stroke="#C5E8DC"
            strokeOpacity="0.55"
          />
        )),
      )}
      {/* Tour centrale */}
      <path d="M250 470 V120 H400 V470 Z" fill="url(#facade)" stroke="#C5E8DC" strokeWidth="1.6" />
      <path d="M250 120 L325 55 L400 120" stroke="#C6A15B" strokeWidth="2.2" />
      <circle cx="325" cy="95" r="4" fill="#C6A15B" />
      {[0, 1, 2, 3, 4, 5, 6].map((row) =>
        [0, 1, 2].map((col) => (
          <rect
            key={`t-${row}-${col}`}
            x={270 + col * 40}
            y={150 + row * 40}
            width="24"
            height="20"
            rx="2"
            stroke="#C5E8DC"
            strokeOpacity="0.5"
          />
        )),
      )}
      {/* Villa basse droite — langage résidentiel */}
      <path d="M430 470 V280 H640 V470 Z" fill="url(#facade)" stroke="#C5E8DC" strokeWidth="1.5" />
      <path d="M415 290 L535 210 L655 290" stroke="#C6A15B" strokeWidth="2" />
      <path d="M500 470 V350 H570 V470" stroke="#C5E8DC" strokeWidth="1.5" />
      <rect x="455" y="320" width="32" height="26" rx="2" stroke="#C5E8DC" strokeOpacity="0.55" />
      <rect x="580" y="320" width="32" height="26" rx="2" stroke="#C5E8DC" strokeOpacity="0.55" />
      {/* Palmier stylisé — ancrage ouest-africain discret */}
      <path
        d="M660 470 C658 420 650 380 645 340"
        stroke="#C6A15B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M645 340 C620 330 600 345 590 360 M645 340 C630 310 640 290 655 280 M645 340 C670 320 690 330 700 350"
        stroke="#C5E8DC"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}
