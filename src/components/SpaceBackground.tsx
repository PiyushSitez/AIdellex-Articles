import React, { useEffect, useRef } from 'react';

interface FaintStar {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface AsteroidSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Asteroid {
  x: number;
  y: number;
  startX: number;
  startY: number;
  angle: number;
  speed: number;
  length: number;
  headRadius: number;
  tailWidth: number;
  opacity: number;
  life: number;
  maxLife: number;
  colorType: 'cyan' | 'gold' | 'white';
  sparks: AsteroidSpark[];
}

export const SpaceBackground: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = 0;
    let height = 0;
    let dpr = 1;

    // Very few faint background stars (ultra-clean, uncluttered)
    const faintStars: FaintStar[] = [];
    const activeAsteroids: Asteroid[] = [];

    // Next asteroid spawn timestamp (starts almost immediately: 500ms)
    let nextAsteroidTime = performance.now() + 500;

    const initFaintStars = (w: number, h: number) => {
      faintStars.length = 0;
      // Drastically reduced count: 8 on mobile, 14 on tablet, 20 on desktop
      let starCount = 20;
      if (w < 640) starCount = 8;
      else if (w < 1024) starCount = 14;

      for (let i = 0; i < starCount; i++) {
        const baseAlpha = Math.random() * 0.15 + 0.08; // very faint (0.08 to 0.23)
        faintStars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          radius: Math.random() * 0.6 + 0.4, // tiny pinpoints
          alpha: baseAlpha,
          baseAlpha,
          twinkleSpeed: Math.random() * 0.002 + 0.001,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const spawnAsteroid = (forcedX?: number, forcedY?: number, delayFrames = 0) => {
      const isMobile = width < 640;
      const isTablet = width >= 640 && width < 1024;

      // Trajectory angle: ~32 to 50 degrees downward
      const angle = (Math.PI * 0.22) + (Math.random() - 0.5) * 0.2;

      // Start position across top width
      const startX = forcedX !== undefined ? forcedX : Math.random() * (width * 0.95) - (width * 0.1);
      const startY = forcedY !== undefined ? forcedY : Math.random() * (height * 0.35) - 25;

      // Device-adaptive sizing: compact on mobile, majestic on desktop
      let headRadius = Math.random() * 0.6 + 1.9;
      let length = Math.random() * 35 + 85;
      let tailWidth = Math.random() * 0.4 + 1.4;
      let speed = Math.random() * 2.5 + 7.2;

      if (isMobile) {
        headRadius = Math.random() * 0.3 + 1.1; // Small & subtle on mobile
        length = Math.random() * 18 + 42;      // Compact tail on mobile
        tailWidth = 0.9;
        speed = Math.random() * 1.5 + 5.2;
      } else if (isTablet) {
        headRadius = Math.random() * 0.4 + 1.5;
        length = Math.random() * 25 + 65;
        tailWidth = 1.2;
        speed = Math.random() * 2.0 + 6.2;
      }

      // Elegant palette choices
      const colors: ('cyan' | 'gold' | 'white')[] = ['cyan', 'cyan', 'white', 'gold'];
      const colorType = colors[Math.floor(Math.random() * colors.length)];

      activeAsteroids.push({
        x: startX,
        y: startY,
        startX,
        startY,
        angle,
        speed,
        length,
        headRadius,
        tailWidth,
        opacity: 0,
        life: -delayFrames, // staggered start if delay specified
        maxLife: isMobile ? 46 : 56,
        colorType,
        sparks: [],
      });
    };

    const resize = () => {
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(rect.width, 300);
      height = Math.max(rect.height, 200);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);
      initFaintStars(width, height);
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);
    resize();

    // 60FPS render loop
    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw minimal, subtle faint pinpoints (no heavy cluster or distracting flares)
      faintStars.forEach((star) => {
        const twinkle = Math.sin(now * star.twinkleSpeed + star.phase);
        const curAlpha = star.baseAlpha * (0.7 + 0.3 * twinkle);

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${curAlpha})`;
        ctx.fill();
      });

      // 2. Spawn next asteroid wave at frequent 1 to 2 second intervals (1-2 at a time)
      if (now > nextAsteroidTime) {
        const countToSpawn = Math.random() < 0.55 ? 2 : 1;

        spawnAsteroid();

        if (countToSpawn === 2) {
          // Second asteroid with separated trajectory and staggered frame delay
          const startXOffset = Math.random() * (width * 0.9) - (width * 0.05);
          const startYOffset = Math.random() * (height * 0.35) - 25;
          const stagger = Math.floor(Math.random() * 8 + 6);
          spawnAsteroid(startXOffset, startYOffset, stagger);
        }

        // 1 to 2 seconds random interval (1000ms - 2000ms)
        nextAsteroidTime = now + (1000 + Math.random() * 1000);
      }

      // 3. Update & render falling asteroids
      for (let i = activeAsteroids.length - 1; i >= 0; i--) {
        const ast = activeAsteroids[i];
        ast.life++;

        // Staggered asteroid waiting to enter
        if (ast.life < 0) continue;

        const progress = ast.life / ast.maxLife;

        // Smooth sinusoidal opacity curve (clean fade-in & soft dissipation)
        if (progress < 0.25) {
          ast.opacity = (progress / 0.25) * 0.85;
        } else {
          ast.opacity = (1 - (progress - 0.25) / 0.75) * 0.85;
        }

        // Advance position along trajectory
        ast.x += Math.cos(ast.angle) * ast.speed;
        ast.y += Math.sin(ast.angle) * ast.speed;

        // Emit micro stardust sparks behind the asteroid
        if (Math.random() < 0.35 && ast.opacity > 0.2) {
          ast.sparks.push({
            x: ast.x + (Math.random() - 0.5) * 4,
            y: ast.y + (Math.random() - 0.5) * 4,
            vx: -Math.cos(ast.angle) * (Math.random() * 1.5 + 0.5) + (Math.random() - 0.5) * 0.8,
            vy: -Math.sin(ast.angle) * (Math.random() * 1.5 + 0.5) + (Math.random() - 0.5) * 0.8,
            alpha: ast.opacity * 0.6,
            life: 0,
            maxLife: Math.random() * 15 + 10,
            size: Math.random() * 0.8 + 0.5,
          });
        }

        // Calculate tail coordinate
        const tailX = ast.x - Math.cos(ast.angle) * ast.length;
        const tailY = ast.y - Math.sin(ast.angle) * ast.length;

        // Theme colors
        let coreColor = 'rgba(255, 255, 255, ';
        let auraColor = 'rgba(6, 182, 212, '; // Cyan glow
        let tailColor = 'rgba(6, 182, 212, ';

        if (ast.colorType === 'gold') {
          auraColor = 'rgba(251, 191, 36, '; // Amber gold
          tailColor = 'rgba(245, 158, 11, ';
        } else if (ast.colorType === 'white') {
          auraColor = 'rgba(224, 242, 254, '; // Diamond icy white
          tailColor = 'rgba(255, 255, 255, ';
        }

        // Draw luminous tapering tail
        const tailGrad = ctx.createLinearGradient(ast.x, ast.y, tailX, tailY);
        tailGrad.addColorStop(0, `${coreColor}${ast.opacity * 0.95})`);
        tailGrad.addColorStop(0.2, `${auraColor}${ast.opacity * 0.65})`);
        tailGrad.addColorStop(0.65, `${tailColor}${ast.opacity * 0.25})`);
        tailGrad.addColorStop(1, `${tailColor}0)`);

        ctx.beginPath();
        ctx.moveTo(ast.x, ast.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = ast.tailWidth;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Soft outer atmospheric glow around asteroid nucleus
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.headRadius * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `${auraColor}${ast.opacity * 0.25})`;
        ctx.fill();

        // Incandescent core head
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.headRadius, 0, Math.PI * 2);
        ctx.fillStyle = `${coreColor}${ast.opacity})`;
        ctx.fill();

        // Render micro sparks / ember trail
        for (let s = ast.sparks.length - 1; s >= 0; s--) {
          const spark = ast.sparks[s];
          spark.life++;
          spark.x += spark.vx;
          spark.y += spark.vy;
          const sparkProgress = spark.life / spark.maxLife;
          const curSparkAlpha = spark.alpha * (1 - sparkProgress);

          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size * (1 - sparkProgress * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = `${auraColor}${curSparkAlpha})`;
          ctx.fill();

          if (spark.life >= spark.maxLife) {
            ast.sparks.splice(s, 1);
          }
        }

        // Remove if completed or flew off bounds
        if (ast.life >= ast.maxLife || ast.x > width + 100 || ast.y > height + 100) {
          activeAsteroids.splice(i, 1);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full block" 
      />
    </div>
  );
};
