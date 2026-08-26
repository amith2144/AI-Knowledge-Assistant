import { ReactNode } from 'react';

export default function IntelligenceField({ documentCount = 1284 }: { documentCount?: number }) {
  return (
    <div style={{ 
      position: 'relative', 
      width: '100%', 
      height: '100%', 
      minHeight: 600, 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      pointerEvents: 'none',
      userSelect: 'none'
    }}>
      <svg width="100%" height="100%" viewBox="0 0 800 600" style={{ overflow: 'visible', maxWidth: 800 }}>
        <defs>
          <linearGradient id="net-fade" x1="0" y1="0" x2="1" y2="0.5">
            <stop offset="0%" stopColor="var(--foreground)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--foreground)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--foreground)" stopOpacity="0.01" />
          </linearGradient>
          
          <linearGradient id="net-accent" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--accent-1)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity="0.1" />
          </linearGradient>

          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <g style={{ transformOrigin: '400px 300px', animation: 'float-slow 24s ease-in-out infinite alternate' }}>
          
          {/* Abstract Trajectories */}
          <path d="M150,150 C250,350 550,150 700,500" fill="none" stroke="url(#net-fade)" strokeWidth="1" />
          <path d="M50,450 C300,550 450,100 750,200" fill="none" stroke="url(#net-fade)" strokeWidth="1" />
          <path d="M250,50 C400,250 500,450 650,600" fill="none" stroke="url(#net-accent)" strokeWidth="1" strokeDasharray="10 30 2 20" strokeOpacity="0.4" />

          {/* Orbital Rings */}
          <g style={{ animation: 'spin-orbit 90s linear infinite', transformOrigin: '400px 300px' }}>
            <ellipse cx="400" cy="300" rx="320" ry="110" fill="none" stroke="url(#net-fade)" strokeWidth="1" />
          </g>
          <g style={{ animation: 'spin-orbit-reverse 140s linear infinite', transformOrigin: '400px 300px' }}>
            <ellipse cx="400" cy="300" rx="420" ry="180" fill="none" stroke="url(#net-fade)" strokeWidth="1" strokeDasharray="1 12" />
          </g>
          <g style={{ animation: 'spin-orbit 60s linear infinite', transformOrigin: '400px 300px' }}>
            <ellipse cx="400" cy="300" rx="200" ry="400" fill="none" stroke="url(#net-accent)" strokeWidth="1" strokeDasharray="60 120" opacity="0.3" />
          </g>

          {/* Focal Node 1: Intelligence Core */}
          <g transform="translate(480, 220)">
            <circle r="28" fill="var(--accent-1)" opacity="0.03" filter="url(#glow)" />
            <circle r="14" fill="var(--accent-1)" opacity="0.08" />
            <circle r="3" fill="var(--accent-1)" />
            {/* Leader line & Text */}
            <line x1="0" y1="0" x2="60" y2="-40" stroke="var(--foreground)" strokeOpacity="0.12" strokeWidth="1" />
            <line x1="60" y1="-40" x2="180" y2="-40" stroke="var(--foreground)" strokeOpacity="0.12" strokeWidth="1" />
            <text x="65" y="-48" fill="var(--accent-1)" fontSize="11" fontWeight="600" letterSpacing="0.08em">{documentCount.toLocaleString()}</text>
            <text x="65" y="-26" fill="var(--foreground-subtle)" fontSize="9" letterSpacing="0.06em">DOCUMENTS INDEXED</text>
          </g>

          {/* Focal Node 2: Deep Knowledge */}
          <g transform="translate(260, 440)">
            <circle r="20" fill="var(--accent-2)" opacity="0.04" filter="url(#glow)" />
            <circle r="2" fill="var(--accent-2)" />
            {/* Leader line & Text */}
            <line x1="0" y1="0" x2="-40" y2="30" stroke="var(--foreground)" strokeOpacity="0.1" strokeWidth="1" />
            <line x1="-40" y1="30" x2="-160" y2="30" stroke="var(--foreground)" strokeOpacity="0.1" strokeWidth="1" />
            <text x="-160" y="22" fill="var(--accent-2)" fontSize="11" fontWeight="600" letterSpacing="0.08em">4.8 GB</text>
            <text x="-160" y="44" fill="var(--foreground-subtle)" fontSize="9" letterSpacing="0.06em">INSTITUTIONAL KNOWLEDGE</text>
          </g>

          {/* Focal Node 3: Retrieval Accuracy */}
          <g transform="translate(620, 460)">
            <circle r="2" fill="var(--foreground)" opacity="0.3" />
            {/* Leader line & Text */}
            <line x1="0" y1="0" x2="30" y2="30" stroke="var(--foreground)" strokeOpacity="0.1" strokeWidth="1" />
            <line x1="30" y1="30" x2="110" y2="30" stroke="var(--foreground)" strokeOpacity="0.1" strokeWidth="1" />
            <text x="35" y="22" fill="var(--foreground)" opacity="0.7" fontSize="10" fontWeight="500" letterSpacing="0.08em">89.2%</text>
            <text x="35" y="44" fill="var(--foreground-subtle)" fontSize="9" letterSpacing="0.06em">RETRIEVAL ACCURACY</text>
          </g>

          {/* Minor intersection dots mapping the field */}
          <circle cx="370" cy="280" r="1.5" fill="var(--foreground-muted)" />
          <circle cx="560" cy="190" r="1" fill="var(--foreground-muted)" />
          <circle cx="490" cy="400" r="1.5" fill="var(--foreground-muted)" />
          <circle cx="230" cy="250" r="1" fill="var(--foreground-muted)" />
          <circle cx="700" cy="290" r="1.5" fill="var(--foreground-muted)" />
          <circle cx="150" cy="380" r="1" fill="var(--foreground-muted)" />
          <circle cx="540" cy="550" r="1" fill="var(--foreground-muted)" />

        </g>
      </svg>
      <style>{`
        @keyframes float-slow {
          0% { transform: translateY(0px) rotate(-1deg); }
          100% { transform: translateY(-12px) rotate(1deg); }
        }
        @keyframes spin-orbit {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes spin-orbit-reverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
      `}</style>
    </div>
  );
}
