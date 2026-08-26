import { useEffect, useState, useRef, PointerEvent } from 'react';

interface HeroArtifactProps {
  progress?: number; 
}

const CARDS = [
  { id: 1, tag: 'System Artifact 1', title: 'Corporate Intelligence', desc: 'Understanding unstructured data across all files, communications, and institutional knowledge.' },
  { id: 2, tag: 'System Artifact 2', title: 'Deep Synthesis', desc: 'Generate comprehensive reports by connecting disparate information across multiple sources.' },
  { id: 3, tag: 'System Artifact 3', title: 'Semantic Discovery', desc: 'Uncover hidden connections and trace institutional logic seamlessly.' },
  { id: 4, tag: 'System Artifact 4', title: 'Instant Extraction', desc: 'Pull specific entities, metrics, and policies without manual searching.' },
  { id: 5, tag: 'System Artifact 5', title: 'Continuous Learning', desc: 'The knowledge base evolves automatically as your organisation creates new data.' },
];

export default function HeroArtifact({ progress = 0 }: HeroArtifactProps) {
  const [time, setTime] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  
  // Drag state
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const dragStart = useRef(0);

  // Animation loop for floating
  useEffect(() => {
    let frame: number;
    const loop = () => {
      // Pause floating while dragging
      if (!isDragging) {
        setTime(t => t + 0.02);
      }
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [isDragging]);

  // Autoplay
  useEffect(() => {
    if (isHovered || isDragging) return;
    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % CARDS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isHovered, isDragging]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    
    setIsDragging(true);
    setDragX(0);
    dragStart.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const diff = e.clientX - dragStart.current;
    setDragX(diff);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    
    // Commit threshold
    if (Math.abs(dragX) > 120) {
      if (dragX > 0) {
        // Swiped right -> Previous card
        setActiveIndex((current) => (current - 1 + CARDS.length) % CARDS.length);
      } else {
        // Swiped left -> Next card
        setActiveIndex((current) => (current + 1) % CARDS.length);
      }
    }
    
    // Instantly reset drag tracking; CSS transitions will handle the spring snap back or new entry
    setDragX(0);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // Drag progress (0 to 1) to subtly drive underlying cards
  const dragProgress = Math.min(1, Math.abs(dragX) / 300);
  const isDraggingLeft = dragX < 0;

  return (
    <div 
      ref={containerRef}
      style={{ 
        position: 'relative', 
        width: '100%', 
        maxWidth: 720, 
        height: 600, 
        margin: '0 auto', 
        perspective: '2000px',
        transformStyle: 'preserve-3d',
        touchAction: 'pan-y', // Allow vertical scrolling, intercept horizontal
        userSelect: 'none',
        WebkitUserSelect: 'none'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {CARDS.map((card, i) => {
        let idx = i - activeIndex;
        if (idx < 0) idx += CARDS.length; 
        
        const isFront = idx === 0;

        // Visual drag offset logic
        let activeDragX = 0;
        let dragRotationY = 0;
        
        if (isFront) {
          activeDragX = dragX;
          dragRotationY = dragX * 0.05; // Slightly rotate the card as it's dragged
        } else if (idx === 1 && dragProgress > 0) {
          // If pulling the front card away, the next card should rise up slightly
          activeDragX = dragX * 0.05; 
        }

        // Base architecture
        const spreadY = 70; 
        const spreadZ = 120;
        
        // Effective index incorporates drag progress to smoothly transition depth while dragging
        let effectiveIdx = idx;
        if (isDraggingLeft && dragProgress > 0) {
          // Swiping left (next card). Underlying cards move forward.
          if (idx > 0) effectiveIdx = idx - dragProgress;
        } else if (!isDraggingLeft && dragProgress > 0) {
          // Swiping right (prev card). Back card swings forward.
          if (idx === CARDS.length - 1) {
             effectiveIdx = dragProgress; 
          } else {
             effectiveIdx = idx + dragProgress;
          }
        }

        const baseZ = -effectiveIdx * spreadZ;
        const baseY = effectiveIdx * spreadY;
        
        // Idle floating
        const floatY = Math.sin(time + effectiveIdx * 0.5) * 8;
        const floatRotateX = Math.cos(time * 0.3 + effectiveIdx * 0.5) * 0.5;

        // Scroll compression logic from parent
        const currentY = baseY * (1 - progress) - (progress * 200); 
        const currentZ = baseZ * (1 - progress);

        // When dragging, we remove the CSS transition so it tracks 1-to-1 instantly.
        // When released (isDragging is false), we add the transition back for the spring effect.
        const transitionStyles = isDragging 
          ? 'none' 
          : 'transform 0.5s cubic-bezier(0.3, 0.9, 0.3, 1.1), opacity 0.5s, background 0.5s';

        return (
          <div
            key={card.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 520,
              borderRadius: 32,
              background: isFront ? 'var(--glass-base)' : `rgba(var(--glass-layered), ${0.5 - effectiveIdx * 0.08})`,
              border: isFront ? '1px solid var(--glass-border)' : '1px solid var(--glass-border-subtle)',
              boxShadow: isFront 
                ? '0 40px 80px -20px var(--glass-shadow), 0 0 0 1px var(--glass-shadow-subtle)'
                : '0 20px 40px -10px var(--glass-shadow-subtle)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              transform: `translate3d(${activeDragX}px, ${currentY + floatY}px, ${currentZ}px) rotateY(${dragRotationY}deg) rotateX(${progress * 10 + floatRotateX}deg)`,
              transformOrigin: 'top center',
              zIndex: 10 - idx, // Keep z-index discrete so it doesn't clip improperly
              transition: transitionStyles,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              opacity: 1 - progress * (1 + effectiveIdx * 0.3),
              cursor: isFront ? (isDragging ? 'grabbing' : 'grab') : 'default',
            }}
          >
            {/* Abstract Geometry */}
            <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: isFront ? 0.9 : 0.3, transition: 'opacity 0.5s' }}>
              <defs>
                <pattern id={`fine-grid-${card.id}`} width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke="var(--grid-line)" strokeWidth="1"/>
                </pattern>
                <linearGradient id={`glow-${card.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(99, 102, 241, 0.05)" />
                  <stop offset="50%" stopColor="rgba(255, 255, 255, 0)" />
                  <stop offset="100%" stopColor="rgba(14, 165, 233, 0.08)" />
                </linearGradient>
              </defs>
              
              <rect width="100%" height="100%" fill={`url(#fine-grid-${card.id})`} />
              <rect width="100%" height="100%" fill={`url(#glow-${card.id})`} />
              
              {card.id === 1 && (
                <g>
                  {/* Concentric radar / network */}
                  <circle cx="350" cy="200" r="250" fill="none" stroke="var(--foreground)" strokeOpacity="0.03" strokeWidth="1" strokeDasharray="2 6"/>
                  <circle cx="350" cy="200" r="150" fill="none" stroke="var(--accent-1)" strokeOpacity="0.08" strokeWidth="1"/>
                  <circle cx="350" cy="200" r="50" fill="none" stroke="var(--accent-2)" strokeOpacity="0.15" strokeWidth="1"/>
                  <path d="M 100 200 L 600 200 M 350 -50 L 350 450" stroke="var(--foreground)" strokeOpacity="0.03" />
                  <circle cx="480" cy="120" r="4" fill="var(--accent-1)" />
                  <circle cx="250" cy="300" r="3" fill="var(--accent-2)" />
                  <path d="M 350 200 L 480 120 L 250 300 Z" fill="var(--accent-1)" fillOpacity="0.02" stroke="var(--accent-1)" strokeOpacity="0.1" />
                </g>
              )}

              {card.id === 2 && (
                <g>
                  {/* Intersecting data waves */}
                  <path d="M -100 150 C 200 150 200 350 500 350 S 800 150 1100 150" fill="none" stroke="var(--accent-1)" strokeOpacity="0.15" strokeWidth="2" />
                  <path d="M -100 250 C 150 250 150 100 450 100 S 750 250 1100 250" fill="none" stroke="var(--accent-2)" strokeOpacity="0.1" strokeWidth="1" />
                  <path d="M -100 350 C 300 350 300 200 600 200 S 900 350 1100 350" fill="none" stroke="var(--foreground)" strokeOpacity="0.04" strokeWidth="1" />
                  <circle cx="310" cy="250" r="6" fill="var(--accent-1)" fillOpacity="0.8" />
                  <circle cx="310" cy="250" r="24" fill="none" stroke="var(--accent-1)" strokeOpacity="0.2" />
                  <circle cx="600" cy="200" r="4" fill="var(--accent-2)" />
                </g>
              )}

              {card.id === 3 && (
                <g>
                  {/* Semantic nodes */}
                  <rect x="200" y="100" width="120" height="40" rx="8" fill="var(--accent-1)" fillOpacity="0.05" stroke="var(--accent-1)" strokeOpacity="0.2" />
                  <rect x="400" y="220" width="160" height="40" rx="8" fill="var(--accent-2)" fillOpacity="0.05" stroke="var(--accent-2)" strokeOpacity="0.2" />
                  <rect x="150" y="300" width="100" height="40" rx="8" fill="var(--foreground)" fillOpacity="0.02" stroke="var(--foreground)" strokeOpacity="0.08" />
                  <path d="M 260 140 C 260 180 480 180 480 220" fill="none" stroke="var(--accent-1)" strokeOpacity="0.15" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M 200 320 C 300 320 300 240 400 240" fill="none" stroke="var(--accent-2)" strokeOpacity="0.15" strokeWidth="1.5" />
                  <circle cx="480" cy="220" r="3" fill="var(--accent-1)" />
                  <circle cx="400" cy="240" r="3" fill="var(--accent-2)" />
                </g>
              )}

              {card.id === 4 && (
                <g>
                  {/* Extraction crosshairs and metrics */}
                  <path d="M 300 50 L 300 450 M 50 250 L 550 250" stroke="var(--accent-1)" strokeOpacity="0.08" strokeWidth="1" />
                  <rect x="250" y="200" width="100" height="100" fill="none" stroke="var(--accent-2)" strokeOpacity="0.15" strokeWidth="1" />
                  <path d="M 240 190 L 260 190 M 240 190 L 240 210" stroke="var(--accent-1)" strokeOpacity="0.4" strokeWidth="2" />
                  <path d="M 360 310 L 340 310 M 360 310 L 360 290" stroke="var(--accent-1)" strokeOpacity="0.4" strokeWidth="2" />
                  <circle cx="300" cy="250" r="4" fill="var(--accent-2)" />
                  <circle cx="300" cy="250" r="40" fill="none" stroke="var(--accent-2)" strokeOpacity="0.1" strokeDasharray="2 4" />
                  <text x="370" y="240" fill="var(--accent-1)" opacity="0.4" fontSize="10" fontFamily="monospace">EXTRACT_SEQ_04</text>
                  <text x="370" y="255" fill="var(--foreground)" opacity="0.3" fontSize="10" fontFamily="monospace">CONFIDENCE: 98.4%</text>
                </g>
              )}

              {card.id === 5 && (
                <g>
                  {/* Evolutionary spiral / rings */}
                  <path d="M 200 250 A 150 150 0 1 1 500 250 A 150 150 0 1 1 200 250" fill="none" stroke="var(--accent-1)" strokeOpacity="0.1" strokeWidth="1" />
                  <path d="M 220 250 A 130 130 0 1 1 480 250 A 130 130 0 1 1 220 250" fill="none" stroke="var(--accent-2)" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="4 4" />
                  <path d="M 250 250 A 100 100 0 1 1 450 250" fill="none" stroke="var(--foreground)" strokeOpacity="0.05" strokeWidth="4" />
                  <circle cx="450" cy="250" r="5" fill="var(--accent-1)" />
                  <circle cx="200" cy="250" r="3" fill="var(--accent-2)" />
                  <path d="M 350 100 L 350 400" stroke="var(--foreground)" strokeOpacity="0.03" strokeWidth="1" />
                </g>
              )}
            </svg>

            {/* Editorial Typography */}
            <div style={{ position: 'relative', zIndex: 1, padding: '56px', height: '100%', display: 'flex', flexDirection: 'column', opacity: isFront ? 1 : 0.3, transition: 'opacity 0.5s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-2)', margin: '0 0 20px' }}>
                    {card.tag}
                  </p>
                  <h2 style={{ fontSize: 48, fontWeight: 300, letterSpacing: '-0.04em', color: 'var(--foreground)', margin: 0, lineHeight: 1.05 }}>
                    {card.title.split(' ').map((word, wIdx) => <span key={wIdx}>{word}<br/></span>)}
                  </h2>
                </div>
                <div style={{ padding: '8px 14px', background: 'var(--surface-elevated)', borderRadius: 10, border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground)' }}>v2.4.0</span>
                </div>
              </div>

              <div style={{ marginTop: 'auto' }}>
                <p style={{ fontSize: 18, color: 'var(--foreground-muted)', maxWidth: 360, margin: '0 0 32px', lineHeight: 1.5, fontWeight: 400 }}>
                  {card.desc}
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['Synthesize', 'Extract', 'Discover'].map((tag) => (
                    <span key={tag} style={{ fontSize: 12, padding: '8px 16px', borderRadius: 999, border: '1px solid var(--border)', color: 'var(--foreground-subtle)', background: 'var(--accent-4)' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Navigation dots */}
      <div 
        style={{ 
          position: 'absolute', 
          bottom: -40, 
          left: 0, 
          right: 0, 
          display: 'flex', 
          justifyContent: 'center', 
          gap: 12,
          opacity: 1 - progress * 2, // Fades out very quickly on scroll
          pointerEvents: progress > 0.1 ? 'none' : 'auto'
        }}
      >
        {CARDS.map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); setActiveIndex(i); }}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              padding: 0,
              border: 'none',
              background: i === activeIndex ? 'var(--accent-1)' : 'var(--border-strong)',
              cursor: 'pointer',
              transition: 'all 0.3s',
              transform: i === activeIndex ? 'scale(1.2)' : 'scale(1)'
            }}
          />
        ))}
      </div>
    </div>
  );
}
