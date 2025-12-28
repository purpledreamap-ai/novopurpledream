
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Music, Heart } from 'lucide-react';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="h-screen w-full relative overflow-hidden flex flex-col items-center justify-center px-8 bg-black">
      {/* Imagem de Fundo com transição suave */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none transition-opacity duration-1000 ease-out"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?q=80&w=1920&auto=format&fit=crop')",
          backgroundSize: 'cover',
          backgroundPosition: 'center 20%',
          opacity: isVisible ? 0.45 : 0,
          filter: 'saturate(1.4) contrast(1.2) blur(1px)',
        }}
      />
      
      <div className="absolute inset-0 z-[1] bg-gradient-to-b from-black/80 via-purple-900/10 to-black pointer-events-none"></div>

      {/* Ícones Flutuantes */}
      <div className="absolute top-10 left-10 text-pink-500/40 animate-pulse z-10"><Star size={40} /></div>
      <div className="absolute bottom-20 right-10 text-purple-500/40 animate-bounce z-10"><Music size={32} /></div>
      <div className="absolute top-1/4 right-5 text-pink-400/20 z-10"><Heart size={50} /></div>

      <div className={`relative z-20 flex flex-col items-center`}>
        <div className={`relative group ${isVisible ? 'animate-bounce-in animate-pulse-glow' : 'opacity-0'}`}>
           <div className="absolute inset-0 bg-purple-600 blur-[60px] rounded-full opacity-50"></div>
           <h1 className="text-7xl font-black text-white italic relative tracking-tighter drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] text-center leading-[0.9]">
              <span className="text-pink-500">P</span>urple<br/>
              <span className="text-glow-purple">Dream</span>
           </h1>
        </div>
        <p className={`mt-6 text-purple-300 text-center tracking-[0.3em] uppercase text-xs font-black opacity-90 text-glow-purple bg-black/40 px-4 py-1 rounded-full backdrop-blur-sm border border-purple-500/20 transition-all duration-1000 delay-500 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
          K-POP Fandom Experience
        </p>
      </div>

      <div className={`relative z-20 mt-24 w-full max-w-xs space-y-4 transition-all duration-1000 delay-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
        <button 
          onClick={() => navigate('/login')}
          className="w-full py-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-black text-lg hover:bg-white/20 transition-all active:scale-95 neon-purple uppercase tracking-[0.2em] shadow-2xl"
        >
          Entrar
        </button>
        <button 
          onClick={() => navigate('/admin/login')}
          className="w-full py-4 rounded-2xl bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 text-zinc-500 font-bold text-[10px] hover:text-purple-400 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em]"
        >
          Acesso Admin
        </button>
      </div>

      <footer className="absolute bottom-10 z-20 text-zinc-500 text-[9px] tracking-[0.4em] font-black uppercase opacity-60">
        MADE FOR REAL FANS • 2026
      </footer>
    </div>
  );
};

export default Home;
