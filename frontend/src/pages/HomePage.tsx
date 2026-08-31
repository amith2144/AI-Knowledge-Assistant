import { useState, useRef, UIEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Upload, ArrowUpRight } from 'lucide-react';
import { documentsApi } from '@/services/api';
import VortexCanvas from '@/components/VortexCanvas';
import HeroArtifact from '@/components/HeroArtifact';
import IntelligenceField from '@/components/IntelligenceField';
import ChatPage from './ChatPage';

export default function HomePage() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  
  // Transition state
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isHoveringChat, setIsHoveringChat] = useState(false);
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['documentsStats'],
    queryFn: documentsApi.getStats,
  });
  
  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) return;
    setScrollProgress(Math.max(0, Math.min(1, el.scrollTop / maxScroll)));
  };

  const interpolate = (start: number, end: number) => {
    if (scrollProgress <= start) return 0;
    if (scrollProgress >= end) return 1;
    return (scrollProgress - start) / (end - start);
  };

  // Scene 1: Hero Artifact (0.0 -> 0.3)
  const heroProgress = interpolate(0.0, 0.3);
  const heroOpacity = 1 - heroProgress * 1.5;
  const heroScale = 1 - heroProgress * 0.15;
  const heroY = -heroProgress * 100;

  // Scene 2: Vortex (0.05 -> 0.3 to fade in, fades out at 0.8)
  const vortexFadeIn = interpolate(0.05, 0.3);
  const vortexFadeOut = interpolate(0.8, 1.0);
  const vortexOpacity = vortexFadeIn - (vortexFadeOut * 0.9); // Fades down to 0.1
  
  // Scene 3: Chat Gateway (0.25 -> 0.45)
  const chatProgress = interpolate(0.25, 0.45);
  const chatFadeOut = interpolate(0.65, 0.85);
  const chatOpacity = chatProgress - chatFadeOut;
  const chatY = 40 * (1 - chatProgress) - (chatFadeOut * 40);

  // Scene 4: Knowledge Base Editorial Content (0.65 -> 0.9)
  const kbProgress = interpolate(0.65, 0.9);
  const kbOpacity = kbProgress;
  const kbY = 100 * (1 - kbProgress);

  const handleChatClick = () => {
    setIsTransitioning(true);
    // The organic mask takes ~1.5s to fully cover the screen.
    // Once it's fully expanded, we formally navigate to /chat.
    // Because ChatPage is already mounted in the mask, this navigation is visually seamless.
    setTimeout(() => {
      navigate('/chat', { state: { fromTransition: true } });
    }, 1500);
  };

  const formatStorage = (bytes: number) => {
    if (bytes === 0) return { value: '0.0', unit: 'GB' };
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return {
      value: (bytes / Math.pow(k, i)).toFixed(1),
      unit: sizes[i]
    };
  };

  const storage = stats ? formatStorage(stats.total_size_bytes) : { value: '0.0', unit: 'GB' };

  return (
    <>
      {/* The Chat UI waiting underneath */}
      <div 
        style={{ 
          position: 'fixed', 
          inset: 0, 
          zIndex: 0, 
          opacity: isTransitioning ? 1 : 0, 
          transition: isTransitioning ? 'opacity 0.2s' : 'opacity 0s',
          pointerEvents: isTransitioning ? 'auto' : 'none' 
        }}
      >
        {isTransitioning && <ChatPage />}
      </div>

      {/* HomePage Content masked by the inverted blob */}
      <div 
        ref={scrollContainerRef} 
        onScroll={handleScroll}
        style={{ 
          position: 'relative',
          zIndex: 10,
          flex: 1, 
          height: '100%', 
          overflowY: isTransitioning ? 'hidden' : 'auto', 
          overflowX: 'hidden', 
          background: 'var(--background)',
          mask: isTransitioning ? 'url(#inverted-blob-mask)' : 'none',
          WebkitMask: isTransitioning ? 'url(#inverted-blob-mask)' : 'none',
        }}
      >
        {/* Organic SVG Mask Definition */}
        <svg style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: -1 }}>
          <defs>
            <mask id="inverted-blob-mask">
              <rect width="100%" height="100%" fill="white" />
              <circle cx="50%" cy="50%" fill="black" r={isTransitioning ? 3000 : 0} style={{ transition: 'r 1.2s cubic-bezier(0.8, 0, 0.2, 1) 0.1s' }} />
              <circle cx="45%" cy="40%" fill="black" r={isTransitioning ? 3000 : 0} style={{ transition: 'r 1.4s cubic-bezier(0.8, 0, 0.2, 1) 0.15s' }} />
              <circle cx="60%" cy="55%" fill="black" r={isTransitioning ? 3000 : 0} style={{ transition: 'r 1.1s cubic-bezier(0.8, 0, 0.2, 1) 0.05s' }} />
              <circle cx="40%" cy="60%" fill="black" r={isTransitioning ? 3000 : 0} style={{ transition: 'r 1.3s cubic-bezier(0.8, 0, 0.2, 1) 0.2s' }} />
              <circle cx="55%" cy="45%" fill="black" r={isTransitioning ? 3000 : 0} style={{ transition: 'r 1.5s cubic-bezier(0.8, 0, 0.2, 1) 0.25s' }} />
            </mask>
          </defs>
        </svg>

        {/* Continuous Scroll Environment */}
        <div style={{ position: 'relative', height: '400vh' }}>
        
        {/* Sticky viewport frame */}
        <div 
          style={{ 
            position: 'sticky', 
            top: 0, 
            height: '100vh',
            width: '100%',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Vortex Background */}
          <div style={{ position: 'absolute', inset: 0, opacity: vortexOpacity, transition: 'opacity 0.1s', pointerEvents: 'none', zIndex: 0 }}>
            <VortexCanvas isTransitioning={isTransitioning} isHoveringCenter={isHoveringChat} />
          </div>

          {/* SCENE 1: Hero Artifact + Intelligence Field */}
          <div 
            style={{ 
              position: 'absolute', 
              top: '50%',
              left: '50%',
              width: '100%',
              maxWidth: 1800,
              transform: `translate(-50%, -50%) translate3d(0, ${heroY}px, 0) scale(${heroScale})`,
              opacity: isTransitioning ? 0 : heroOpacity,
              pointerEvents: heroProgress > 0.5 || isTransitioning ? 'none' : 'auto',
              zIndex: 10,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 40px',
              gap: 40,
              transition: isTransitioning ? 'opacity 0.5s' : 'none'
            }}
          >
            {/* Left: System Artifact */}
            <div style={{ flex: '1 1 800px', maxWidth: 900, display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: '100%' }}>
                <HeroArtifact progress={heroProgress} />
              </div>
            </div>
            
            {/* Right: Intelligence Field */}
            <div style={{ flex: '1 1 500px', maxWidth: 800, minHeight: 500, display: 'flex', justifyContent: 'center' }}>
              <IntelligenceField documentCount={stats?.total_documents ?? 0} />
            </div>
          </div>

          {/* SCENE 3: Chat Gateway */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '100%',
              maxWidth: 480,
              transform: `translate(-50%, -50%) translate3d(0, ${chatY}px, 0) scale(${isTransitioning ? 0.9 : 1})`,
              opacity: isTransitioning ? 0 : chatOpacity, // Fades out during transition
              pointerEvents: chatOpacity > 0.5 && !isTransitioning ? 'auto' : 'none',
              zIndex: 20,
              padding: '0 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transition: 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.5s'
            }}
          >
            <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-2)', margin: '0 0 24px' }}>
              What would you like to know?
            </p>
            
            {/* The primary Chat Button (Eye of the Vortex) */}
            <button
              onClick={handleChatClick}
              onMouseEnter={() => setIsHoveringChat(true)}
              onMouseLeave={() => setIsHoveringChat(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                width: '100%',
                padding: '24px 32px',
                borderRadius: 24,
                background: 'var(--glass-base)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid var(--glass-border)',
                boxShadow: isHoveringChat 
                  ? '0 32px 64px -12px var(--glass-shadow), 0 0 0 1px var(--glass-shadow-subtle)' 
                  : '0 24px 48px -12px var(--glass-shadow-subtle)',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                transform: isHoveringChat ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              <MessageSquare size={22} color="var(--accent-2)" />
              <span style={{ fontSize: 20, fontWeight: 600, color: 'var(--foreground)' }}>
                Chat with your knowledge
              </span>
            </button>
            
            <button
              onClick={() => navigate('/documents')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 24,
                padding: '10px 20px',
                borderRadius: 12,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--foreground-muted)',
                fontSize: 14,
                fontWeight: 500,
                transition: 'color 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--foreground)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--foreground-muted)'; }}
            >
              <Upload size={14} /> Upload documents
            </button>
          </div>

          {/* SCENE 4: Knowledge Base (Editorial Layout) */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              transform: `translate3d(0, ${kbY}px, 0)`,
              opacity: isTransitioning ? 0 : kbOpacity,
              pointerEvents: kbOpacity > 0.5 && !isTransitioning ? 'auto' : 'none',
              zIndex: 30,
              padding: '120px 64px 64px',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--background)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 100%)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 100%)',
              transition: isTransitioning ? 'opacity 0.5s' : 'none'
            }}
          >
            <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-2)', margin: '0 0 64px' }}>
                Knowledge Base
              </p>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 32, alignItems: 'start' }}>
                
                {/* Massive Scale Columns */}
                <div style={{ gridColumn: 'span 5' }}>
                  <div style={{ marginBottom: 80 }}>
                    <h1 style={{ fontSize: 120, fontWeight: 300, letterSpacing: '-0.05em', color: 'var(--foreground)', margin: '0 0 -16px', lineHeight: 1 }}>
                      {stats?.total_documents ?? 0}
                    </h1>
                    <p style={{ fontSize: 24, color: 'var(--foreground-muted)', fontWeight: 400, margin: 0, letterSpacing: '-0.02em' }}>
                      documents indexed
                    </p>
                  </div>
                  
                  <div>
                    <h2 style={{ fontSize: 64, fontWeight: 300, letterSpacing: '-0.04em', color: 'var(--foreground)', margin: '0 0 -8px', lineHeight: 1 }}>
                      {storage.value}
                    </h2>
                    <p style={{ fontSize: 20, color: 'var(--foreground-muted)', fontWeight: 400, margin: 0, letterSpacing: '-0.01em' }}>
                      {storage.unit} of institutional knowledge
                    </p>
                  </div>
                </div>

                {/* Editorial Lists */}
                <div style={{ gridColumn: 'span 6', gridColumnStart: 7, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, paddingTop: 24 }}>
                  
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, borderBottom: '1px solid var(--border)', paddingBottom: 16, margin: '0 0 32px' }}>
                      Recently Updated
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                      {(stats?.recently_updated || []).map((doc) => (
                        <div key={doc} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                          <span style={{ fontSize: 16, fontWeight: 400, color: 'var(--foreground)', transition: 'color 0.2s', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {doc}
                          </span>
                          <ArrowUpRight size={14} color="var(--foreground-subtle)" style={{ flexShrink: 0 }} />
                        </div>
                      ))}
                      {(!stats?.recently_updated || stats.recently_updated.length === 0) && (
                        <span style={{ fontSize: 14, color: 'var(--foreground-muted)' }}>No documents yet</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, borderBottom: '1px solid var(--border)', paddingBottom: 16, margin: '0 0 32px' }}>
                      Your Activity
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                      <div>
                        <div style={{ fontSize: 32, fontWeight: 300, lineHeight: 1, marginBottom: 4, color: 'var(--foreground)' }}>{stats?.queries_this_week ?? 0}</div>
                        <div style={{ fontSize: 14, color: 'var(--foreground-muted)' }}>queries this week</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 32, fontWeight: 300, lineHeight: 1, marginBottom: 4, color: 'var(--foreground)' }}>{stats?.pinned_documents ?? 0}</div>
                        <div style={{ fontSize: 14, color: 'var(--foreground-muted)' }}>pinned documents</div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
    </>
  );
}
