'use client';

import React, { useEffect, useRef, useState } from 'react';

type WeatherChangeCb = (name: string) => void;
interface Props { onWeatherChange?: WeatherChangeCb; }

/* --- keep your existing interfaces (Bird, Pipe, Weather, etc.) here --- */
interface Bird { x:number; y:number; velocity:number; animationFrame:number; animationTimer:number; rotation:number; }
interface Pipe { x:number; gapY:number; passed:boolean; }
interface GameStats { fps:number; mobile:boolean; birdPos:string; }
interface WeatherParticle { x:number; y:number; vx:number; vy:number; size:number; opacity:number; angle?:number; }
interface Weather {
  type:'sunny'|'cloudy'|'rainy'|'snowy'|'foggy'|'windy';
  name:string;
  skyGradient:{start:string; end:string};
  cloudOpacity:number; cloudCount:number; cloudSpeed:number;
  particles:WeatherParticle[]; fogOpacity?:number;
}

const FlappyBirdGame: React.FC<Props> = ({ onWeatherChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<{
    bird: Bird; pipes: Pipe[]; score: number; gameRunning: boolean; gameStarted: boolean;
    lastTime: number; pipeTimer: number; animationId: number; weather: Weather;
  } | null>(null);

  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [stats, setStats] = useState<GameStats>({ fps: 0, mobile: false, birdPos: '' });

  // constants
  const GRAVITY = 0.5, JUMP_FORCE = -8, PIPE_WIDTH = 50, PIPE_GAP = 150, PIPE_SPEED = 2, BIRD_SIZE = 20;

  const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 768;

  const createWeatherParticles = (type:Weather['type'], w:number, h:number):WeatherParticle[] => {
    const parts:WeatherParticle[] = [];
    if (type === 'rainy') {
      for (let i=0;i<80;i++) parts.push({ x:Math.random()*(w+100)-50, y:Math.random()*h, vx:-1-Math.random()*2, vy:8+Math.random()*4, size:1+Math.random()*2, opacity:0.6+Math.random()*0.4, angle:Math.PI/6 });
    } else if (type === 'snowy') {
      for (let i=0;i<60;i++) parts.push({ x:Math.random()*(w+100)-50, y:Math.random()*h, vx:-0.5+Math.random()*1, vy:1+Math.random()*2, size:2+Math.random()*3, opacity:0.7+Math.random()*0.3, angle:Math.random()*Math.PI*2 });
    }
    return parts;
  };

  const generateRandomWeather = ():Weather => {
    const types:Weather['type'][] = ['sunny','cloudy','rainy','snowy','foggy','windy'];
    const t = types[Math.floor(Math.random()*types.length)];
    const cfg:Record<Weather['type'], any> = {
      sunny:{name:'☀️ Sunny', skyGradient:{start:'#87CEEB',end:'#E0F6FF'}, cloudOpacity:0.6, cloudCount:3, cloudSpeed:1},
      cloudy:{name:'☁️ Cloudy', skyGradient:{start:'#778899',end:'#C0C0C0'}, cloudOpacity:0.9, cloudCount:8, cloudSpeed:0.8},
      rainy:{name:'🌧️ Rainy', skyGradient:{start:'#2F4F4F',end:'#696969'}, cloudOpacity:1.0, cloudCount:6, cloudSpeed:1.5},
      snowy:{name:'❄️ Snowy', skyGradient:{start:'#B0C4DE',end:'#F0F8FF'}, cloudOpacity:0.8, cloudCount:5, cloudSpeed:0.6},
      foggy:{name:'🌫️ Foggy', skyGradient:{start:'#A9A9A9',end:'#DCDCDC'}, cloudOpacity:0.4, cloudCount:4, cloudSpeed:0.3, fogOpacity:0.3},
      windy:{name:'💨 Windy', skyGradient:{start:'#4682B4',end:'#B0E0E6'}, cloudOpacity:0.7, cloudCount:7, cloudSpeed:2.5},
    };
    return { type:t, ...cfg[t], particles: createWeatherParticles(t, 800, 600) };
  };

  const updateWeatherParticles = (wthr:Weather, dt:number, W:number, H:number) => {
    for (let i=wthr.particles.length-1;i>=0;i--){
      const p = wthr.particles[i];
      p.x += p.vx*(dt/16); p.y += p.vy*(dt/16);
      if (wthr.type==='snowy' && p.angle!==undefined) p.angle += 0.02*(dt/16);
      if (p.x<-50 || p.x>W+50 || p.y>H+50) {
        wthr.particles.splice(i,1);
        if (wthr.type==='rainy' || wthr.type==='snowy') {
          wthr.particles.push({
            x:Math.random()*(W+100)-50, y:-10,
            vx: wthr.type==='rainy' ? -1-Math.random()*2 : -0.5+Math.random()*1,
            vy: wthr.type==='rainy' ? 8+Math.random()*4 : 1+Math.random()*2,
            size: wthr.type==='rainy' ? 1+Math.random()*2 : 2+Math.random()*3,
            opacity: wthr.type==='rainy' ? 0.6+Math.random()*0.4 : 0.7+Math.random()*0.3,
            angle: wthr.type==='snowy' ? Math.random()*Math.PI*2 : Math.PI/6
          });
        }
      }
    }
  };

  const notifyWeather = (name:string) => onWeatherChange?.(name);

  const initializeGame = () => {
    const newWeather = generateRandomWeather();
    gameRef.current = {
      bird: { x:150, y:300, velocity:0, animationFrame:0, animationTimer:0, rotation:0 },
      pipes: [], score:0, gameRunning:true, gameStarted:false, lastTime:0, pipeTimer:0, animationId:0,
      weather: newWeather
    };
    setScore(0); setGameOver(false); setGameStarted(false); setShowInstructions(true);
    setStats(p => ({ ...p, mobile: isMobile() }));
    notifyWeather(newWeather.name);
  };

  const jump = () => {
    if (!gameRef.current) return;
    if (gameOver) { initializeGame(); return; }
    if (!gameRef.current.gameStarted) { gameRef.current.gameStarted = true; setGameStarted(true); setShowInstructions(false); }
    gameRef.current.bird.velocity = JUMP_FORCE;
    playSound(200, 0.1);
  };

  const playSound = (freq:number, dur:number) => {
    if (typeof window === 'undefined') return;
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    try {
      const ac = new Ctx(); const osc = ac.createOscillator(); const g = ac.createGain();
      osc.connect(g); g.connect(ac.destination);
      osc.frequency.value = freq; osc.type = 'square';
      g.gain.setValueAtTime(0.1, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + dur);
      osc.start(ac.currentTime); osc.stop(ac.currentTime + dur);
    } catch {}
  };

  const updateGame = (dt:number) => {
    if (!gameRef.current || !gameRef.current.gameRunning) return;
    const g = gameRef.current;

    if (g.gameStarted) g.bird.velocity += GRAVITY;
    g.bird.y += g.bird.velocity;

    g.bird.animationTimer += dt;
    const flapSpeed = g.bird.velocity < 0 ? 120 : 200;
    if (g.bird.animationTimer > flapSpeed) { g.bird.animationFrame = (g.bird.animationFrame + 1) % 3; g.bird.animationTimer = 0; }
    const targetRotation = Math.max(-0.5, Math.min(1.2, g.bird.velocity * 0.1));
    g.bird.rotation += (targetRotation - g.bird.rotation) * 0.1;

    if (g.gameStarted) {
      g.pipeTimer += dt;
      if (g.pipeTimer > 2000) {
        const gapY = 150 + Math.random() * 200;
        g.pipes.push({ x: 800, gapY, passed: false });
        g.pipeTimer = 0;
      }
    }

    for (let i = g.pipes.length - 1; i >= 0; i--) {
      const p = g.pipes[i]; p.x -= PIPE_SPEED;
      if (!p.passed && g.bird.x > p.x + PIPE_WIDTH) { p.passed = true; g.score++; setScore(g.score); playSound(400, 0.2); }
      if (p.x + PIPE_WIDTH < 0) g.pipes.splice(i, 1);
    }

    if (g.gameStarted) {
      if (g.bird.y + BIRD_SIZE > 600 - 50 || g.bird.y - BIRD_SIZE < 0) { endGame(); return; }
      for (const p of g.pipes) {
        if (g.bird.x + BIRD_SIZE > p.x && g.bird.x - BIRD_SIZE < p.x + PIPE_WIDTH &&
            (g.bird.y - BIRD_SIZE < p.gapY - PIPE_GAP/2 || g.bird.y + BIRD_SIZE > p.gapY + PIPE_GAP/2)) {
          endGame(); return;
        }
      }
    }

    updateWeatherParticles(g.weather, dt, 800, 600);

    setStats(prev => ({ ...prev, birdPos: `${Math.round(g.bird.x)}, ${Math.round(g.bird.y)}` }));
  };

  const endGame = () => {
    if (!gameRef.current) return;
    gameRef.current.gameRunning = false;
    setGameOver(true);
    playSound(100, 0.5);
  };

  const drawAnimatedBird = (ctx:CanvasRenderingContext2D, x:number, y:number, frame:number, size:number) => {
    ctx.fillStyle = '#FFD700'; ctx.beginPath(); ctx.ellipse(x, y, size*0.9, size*0.7, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FFFF99'; ctx.beginPath(); ctx.ellipse(x-3, y-2, size*0.5, size*0.3, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FFA500'; let wingY=y; let wingRot=0;
    if (frame===0){ wingY=y-8; wingRot=-0.3; } else if (frame===1){ wingY=y-2; } else { wingY=y+4; wingRot=0.3; }
    ctx.save(); ctx.translate(x-5, wingY); ctx.rotate(wingRot);
    ctx.beginPath(); ctx.ellipse(0,0,size*0.8,size*0.4,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#FF8C00'; ctx.save(); ctx.translate(x-8, wingY); ctx.rotate(wingRot);
    ctx.beginPath(); ctx.ellipse(0,0,size*0.5,size*0.2,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    ctx.fillStyle='#FFA500'; ctx.beginPath(); ctx.moveTo(x+size-2,y-2); ctx.lineTo(x+size+8,y-4); ctx.lineTo(x+size+8,y+4); ctx.lineTo(x+size-2,y+2); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#FFB84D'; ctx.beginPath(); ctx.moveTo(x+size-1,y-1); ctx.lineTo(x+size+6,y-2); ctx.lineTo(x+size+6,y+1); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x+6,y-4,5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#000'; ctx.beginPath(); ctx.arc(x+7,y-4,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x+8,y-5,1,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#FF8C00'; for (let i=0;i<3;i++){ ctx.beginPath(); ctx.ellipse(x-size+2,y+i*3-3,size*0.3,size*0.15,0.2+i*0.1,0,Math.PI*2); ctx.fill(); }
  };

  const render = (canvas:HTMLCanvasElement, ctx:CanvasRenderingContext2D) => {
    if (!gameRef.current) return;
    const g = gameRef.current, w = g.weather;

    ctx.clearRect(0,0,canvas.width,canvas.height);
    const grad = ctx.createLinearGradient(0,0,0,canvas.height);
    grad.addColorStop(0, w.skyGradient.start); grad.addColorStop(1, w.skyGradient.end);
    ctx.fillStyle = grad; ctx.fillRect(0,0,canvas.width,canvas.height);

    ctx.fillStyle = `rgba(255,255,255,${w.cloudOpacity})`;
    const spacing = Math.max(80, canvas.width / w.cloudCount);
    for (let i=0;i<w.cloudCount;i++){
      const cx = ((i*spacing + 50 + Date.now()*w.cloudSpeed*0.01) % (canvas.width+200)) - 100;
      const cy = 60 + Math.sin(Date.now()*0.001 + i)*15 + (i%3)*20;
      const s = 25 + (i%3)*8;
      ctx.beginPath(); ctx.arc(cx,cy,s,0,Math.PI*2); ctx.arc(cx+s*0.7,cy,s*0.8,0,Math.PI*2);
      ctx.arc(cx-s*0.7,cy,s*0.8,0,Math.PI*2); ctx.arc(cx,cy-s*0.5,s*0.6,0,Math.PI*2); ctx.fill();
    }

    if (w.particles.length){
      for (const p of w.particles){
        ctx.globalAlpha = p.opacity;
        if (w.type==='rainy'){
          ctx.strokeStyle = '#4682B4'; ctx.lineWidth = p.size; ctx.lineCap='round';
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x+p.vx*3,p.y+p.vy*3); ctx.stroke();
        } else if (w.type==='snowy'){
          ctx.fillStyle='#fff'; ctx.save(); ctx.translate(p.x,p.y); if (p.angle!==undefined) ctx.rotate(p.angle);
          const s = p.size; ctx.beginPath(); ctx.arc(0,0,s,0,Math.PI*2); ctx.fill();
          ctx.strokeStyle='#E0E0E0'; ctx.lineWidth=1; ctx.beginPath();
          ctx.moveTo(-s,0); ctx.lineTo(s,0); ctx.moveTo(0,-s); ctx.lineTo(0,s);
          ctx.moveTo(-s*0.7,-s*0.7); ctx.lineTo(s*0.7,s*0.7); ctx.moveTo(-s*0.7,s*0.7); ctx.lineTo(s*0.7,-s*0.7);
          ctx.stroke(); ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }

    if (w.type==='foggy' && w.fogOpacity){
      ctx.fillStyle = `rgba(192,192,192,${w.fogOpacity})`;
      ctx.fillRect(0,0,canvas.width,canvas.height*0.4);
      for (let i=0;i<3;i++){
        const fx = ((Date.now()*0.02*(i+1)) % (canvas.width+200)) - 100;
        const fy = 100 + i*50;
        ctx.fillStyle = `rgba(220,220,220,${w.fogOpacity*0.5})`;
        ctx.beginPath(); ctx.ellipse(fx,fy,150+i*30,40+i*10,0,0,Math.PI*2); ctx.fill();
      }
    }

    ctx.fillStyle = '#8B4513'; ctx.fillRect(0,canvas.height-50,canvas.width,50);

    ctx.fillStyle = '#228B22';
    for (const p of g.pipes){
      ctx.fillRect(p.x,0,PIPE_WIDTH,p.gapY-PIPE_GAP/2);
      ctx.fillRect(p.x,p.gapY+PIPE_GAP/2,PIPE_WIDTH,canvas.height-(p.gapY+PIPE_GAP/2)-50);
      ctx.fillStyle='#006400'; ctx.fillRect(p.x-5,p.gapY-PIPE_GAP/2-15,PIPE_WIDTH+10,30);
      ctx.fillRect(p.x-5,p.gapY+PIPE_GAP/2-15,PIPE_WIDTH+10,30); ctx.fillStyle='#228B22';
    }

    ctx.save(); ctx.translate(g.bird.x,g.bird.y); ctx.rotate(g.bird.rotation);
    drawAnimatedBird(ctx,0,0,g.bird.animationFrame,BIRD_SIZE); ctx.restore();

    ctx.fillStyle='#fff'; ctx.font='bold 24px Arial'; ctx.strokeStyle='#000'; ctx.lineWidth=2;
    ctx.strokeText(`Score: ${g.score}`,20,40); ctx.fillText(`Score: ${g.score}`,20,40);

    if (!stats.mobile && showInstructions){
      ctx.fillStyle='rgba(0,0,0,0.7)'; ctx.fillRect(canvas.width/2-100,60,200,80);
      ctx.fillStyle='#fff'; ctx.font='16px Arial'; ctx.textAlign='center';
      ctx.fillText('Controls:',canvas.width/2,85); ctx.font='14px Arial';
      ctx.fillText('SPACE - Jump',canvas.width/2,105); ctx.fillText('Click - Jump',canvas.width/2,125); ctx.textAlign='left';
    }

    if (showInstructions && !g.gameStarted){
      ctx.fillStyle='#FFD700'; ctx.font='bold 28px Arial'; ctx.textAlign='center';
      ctx.strokeStyle='#000'; ctx.lineWidth=2; const t='Tap or Press SPACE to Jump!';
      ctx.strokeText(t,canvas.width/2,canvas.height/2-50); ctx.fillText(t,canvas.width/2,canvas.height/2-50); ctx.textAlign='left';
    }

    if (gameOver){
      ctx.fillStyle='rgba(0,0,0,0.7)'; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#FF0000'; ctx.font='bold 32px Arial'; ctx.textAlign='center';
      ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.strokeText('Game Over!',canvas.width/2,canvas.height/2-20);
      ctx.fillText('Game Over!',canvas.width/2,canvas.height/2-20);
      ctx.fillStyle='#fff'; ctx.font='bold 24px Arial'; ctx.strokeStyle='#000';
      ctx.strokeText(`Final Score: ${g.score}`,canvas.width/2,canvas.height/2+20);
      ctx.fillText(`Final Score: ${g.score}`,canvas.width/2,canvas.height/2+20);
      ctx.font='18px Arial'; ctx.strokeText('Tap/Space to Restart',canvas.width/2,canvas.height/2+60);
      ctx.fillText('Tap/Space to Restart',canvas.width/2,canvas.height/2+60); ctx.textAlign='left';
    }
  };

  const gameLoop = (ts:number) => {
    if (!gameRef.current) return;
    const dt = ts - gameRef.current.lastTime;
    gameRef.current.lastTime = ts;
    const fps = Math.round(1000 / Math.max(dt, 0.0001));
    setStats(p => ({ ...p, fps: isFinite(fps) ? fps : 0 }));

    updateGame(dt);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) render(canvas, ctx);
    }
    gameRef.current.animationId = requestAnimationFrame(gameLoop);
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    canvas.width = 800; canvas.height = 600;
    initializeGame();
    gameRef.current!.animationId = requestAnimationFrame(gameLoop);

    const onKey = (e:KeyboardEvent) => { if (e.code==='Space'){ e.preventDefault(); jump(); } };
    const onClick = () => jump();
    const onTouch = (e:TouchEvent) => { e.preventDefault(); jump(); };

    document.addEventListener('keydown', onKey);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('touchstart', onTouch);

    return () => {
      if (gameRef.current?.animationId) cancelAnimationFrame(gameRef.current.animationId);
      document.removeEventListener('keydown', onKey);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('touchstart', onTouch);
    };
  }, []);

  useEffect(() => {
    const sync = () => setStats(p => ({ ...p, mobile: isMobile() }));
    sync();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', sync);
      return () => window.removeEventListener('resize', sync);
    }
  }, []);

  const handleResetClick = () => initializeGame();

  return (
    <div className="relative w-full flex flex-col items-center">
      {stats.mobile && !gameStarted && !gameOver && (
        <div className="mb-3 p-3 bg-yellow-100 rounded-lg border border-yellow-300">
          <p className="text-yellow-800 text-center font-medium">
            👆 Tap anywhere on the game screen to make the bird jump!
          </p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="border-2 border-white/20 rounded-lg shadow-lg bg-sky-200 max-w-full h-auto touch-none"
        style={{ width: '100%', maxWidth: 800, height: 'auto', aspectRatio: '800 / 600' }}
      />

      {gameOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto mt-8">
            <button
              onClick={handleResetClick}
              className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg shadow-lg border border-green-700 transition-transform hover:scale-105"
            >
              🔄 Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlappyBirdGame;
