import { useRef, useEffect } from 'react';
import { useTheme } from './ThemeProvider';

interface VortexCanvasProps {
  isTransitioning?: boolean;
  isHoveringCenter?: boolean;
}

export default function VortexCanvas({ isTransitioning = false, isHoveringCenter = false }: VortexCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  
  // Use refs to pass state to the animation loop without restarting it
  const stateRef = useRef({ isTransitioning, isHoveringCenter, isDark });
  useEffect(() => {
    stateRef.current = { isTransitioning, isHoveringCenter, isDark };
  }, [isTransitioning, isHoveringCenter, isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.fillStyle = stateRef.current.isDark ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    class Particle {
      x: number = 0;
      y: number = 0;
      vx: number = 0;
      vy: number = 0;
      life: number = 0;
      maxLife: number = 0;
      color: string = '';
      size: number = 1;
      angle: number = 0;
      radius: number = 0;

      constructor() {
        this.reset(true);
      }

      reset(randomizeRadius = false) {
        this.angle = Math.random() * Math.PI * 2;
        this.radius = randomizeRadius ? Math.random() * (width * 0.8) : width * 0.6 + Math.random() * 200;
        
        this.x = width / 2 + Math.cos(this.angle) * this.radius;
        this.y = height / 2 + Math.sin(this.angle) * this.radius;
        
        this.maxLife = 150 + Math.random() * 300;
        this.life = randomizeRadius ? Math.random() * this.maxLife : this.maxLife;
        
        const { isDark } = stateRef.current;
        const colors = isDark ? [
          'rgba(99, 102, 241, 0.4)',
          'rgba(14, 165, 233, 0.3)',
          'rgba(139, 92, 246, 0.25)',
          'rgba(255, 255, 255, 0.1)',
        ] : [
          'rgba(15, 23, 42, 0.4)',
          'rgba(67, 56, 202, 0.3)',
          'rgba(99, 102, 241, 0.25)',
          'rgba(14, 165, 233, 0.15)',
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.size = 0.5 + Math.random() * 1.2;
      }

      update(time: number) {
        const cx = width / 2;
        const cy = height / 2;
        const dx = this.x - cx;
        const dy = this.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const theta = Math.atan2(dy, dx);

        const { isHoveringCenter, isTransitioning } = stateRef.current;

        // Base physics
        let orbitStrength = 1.0;
        let pull = 0.15 + Math.min(dist / width, 0.5);
        let speedMult = 1.0;
        let armsMult = 1.0;

        // Interaction physics
        if (isHoveringCenter && !isTransitioning) {
          pull += 0.15;      // Stronger center definition
          speedMult = 1.3;   // Slightly faster
        }

        if (isTransitioning) {
          orbitStrength = 0;   // No spiraling
          pull = 0;            // No inward pull (pushes straight out)
          speedMult = 8.0;     // Violent explosion
          armsMult = 0;        // Disable arm wave
        }

        const orbitAngle = theta + (Math.PI / 2) * orbitStrength;
        const arms = 4;
        const armOffset = Math.sin(theta * arms - time * 1.5) * 0.6 * armsMult;
        
        const finalAngle = orbitAngle + armOffset * 0.5 + pull;
        const speed = (1.5 + (2000 / (dist + 100))) * speedMult;

        this.vx = Math.cos(finalAngle) * speed;
        this.vy = Math.sin(finalAngle) * speed;

        this.x += this.vx;
        this.y += this.vy;
        
        this.life--;

        // Respawn if reaches the eye or dies.
        // During transition, do not respawn, let them all fly off screen.
        if (dist < 15 || this.life <= 0 || dist > width) {
          if (!isTransitioning) {
            this.reset(false);
          }
        }
      }

      draw(ctx: CanvasRenderingContext2D) {
        const alpha = Math.sin((this.life / this.maxLife) * Math.PI);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const stretch = Math.max(1, speed * 0.5);
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(Math.atan2(this.vy, this.vx));
        ctx.beginPath();
        ctx.ellipse(0, 0, stretch * this.size, this.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const numParticles = Math.min(3000, Math.floor((width * height) / 1000));
    const particles: Particle[] = [];
    for (let i = 0; i < numParticles; i++) {
      particles.push(new Particle());
    }

    let animationId: number;
    let time = 0;

    const render = () => {
      const { isDark } = stateRef.current;
      
      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(0, 0, width, height);

      const eyeGradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, 200);
      eyeGradient.addColorStop(0, isDark ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.1)');
      eyeGradient.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0)' : 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = eyeGradient;
      ctx.fillRect(0, 0, width, height);

      time += 0.005;

      particles.forEach(p => {
        p.update(time);
        p.draw(ctx);
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      ctx.fillStyle = stateRef.current.isDark ? '#0f172a' : '#ffffff';
      ctx.fillRect(0, 0, width, height);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
}
