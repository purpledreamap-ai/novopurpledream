
import React, { useEffect, useState, useRef } from 'react';
import Layout from '../components/Layout';
import { User, Coupon, Wristband, NewsItem, MenuItem } from '../types';
import { supabase } from '../supabase';
import { 
  Ticket, Newspaper, QrCode, MessageCircle, 
  X, Zap, Coffee, Instagram, Star, ArrowRight, Sparkles, ExternalLink, Code2, Heart, Clock, Calendar, ArrowLeft
} from 'lucide-react';

const ClientDashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [wristbands, setWristbands] = useState<Wristband[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [activationError, setActivationError] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [activatedCoupon, setActivatedCoupon] = useState<Coupon | null>(null);
  const [activationTime, setActivationTime] = useState<{date: string, time: string} | null>(null);
  const [timeLeft, setTimeLeft] = useState(600);
  const timerRef = useRef<number | null>(null);

  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      fetchInitialData(u.id);
      setupRealtime(u.id);
    }
  }, []);

  const fetchInitialData = async (userId: string) => {
    const [cRes, wRes, nRes, mRes] = await Promise.all([
      supabase.from('coupons').select('*').eq('client_id', userId),
      supabase.from('wristbands').select('*').eq('client_id', userId),
      supabase.from('news').select('*').order('created_at', { ascending: false }),
      supabase.from('menu').select('*').order('created_at', { ascending: false })
    ]);

    if (cRes.data) setCoupons(cRes.data);
    if (wRes.data) setWristbands(wRes.data);
    if (nRes.data) setNews(nRes.data);
    if (mRes.data) setMenu(mRes.data);
  };

  const setupRealtime = (userId: string) => {
    // Escuta mudanças em Cupons e Pulseiras para este usuário
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons', filter: `client_id=eq.${userId}` }, 
        payload => {
          if (payload.eventType === 'INSERT') setCoupons(prev => [payload.new as Coupon, ...prev]);
          if (payload.eventType === 'UPDATE') setCoupons(prev => prev.map(c => c.id === payload.new.id ? payload.new as Coupon : c));
          if (payload.eventType === 'DELETE') setCoupons(prev => prev.filter(c => c.id !== payload.old.id));
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wristbands', filter: `client_id=eq.${userId}` }, 
        payload => {
          if (payload.eventType === 'INSERT') setWristbands(prev => [payload.new as Wristband, ...prev]);
          if (payload.eventType === 'UPDATE') setWristbands(prev => prev.map(w => w.id === payload.new.id ? payload.new as Wristband : w));
          if (payload.eventType === 'DELETE') setWristbands(prev => prev.filter(w => w.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  };

  useEffect(() => {
    if (showReceipt && timeLeft > 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setShowReceipt(false);
          return 0;
        }
        return prev - 1;
      }), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [showReceipt]);

  const handleActivateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isActivating || !user || !couponCodeInput) return;
    setIsActivating(true);
    setActivationError('');
    const cleanCode = couponCodeInput.trim().toUpperCase();
    const localCoupon = coupons.find(c => c.code.toUpperCase() === cleanCode);

    try {
      let targetCoupon = localCoupon;
      if (!targetCoupon) {
        const { data: dbCoupon } = await supabase.from('coupons').select('*').eq('code', cleanCode).eq('client_id', user.id).maybeSingle();
        targetCoupon = dbCoupon;
      }
      if (!targetCoupon) {
        setActivationError('CÓDIGO NÃO ENCONTRADO.');
        setIsActivating(false);
        return;
      }
      if (targetCoupon.status !== 'active') {
        setActivationError('MIMO JÁ RESGATADO.');
        setIsActivating(false);
        return;
      }

      const { error: updateError } = await supabase.from('coupons').update({ status: 'expired' }).eq('id', targetCoupon.id);
      if (updateError) throw updateError;

      const now = new Date();
      setActivationTime({
        date: now.toLocaleDateString('pt-BR'),
        time: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      });
      setActivatedCoupon(targetCoupon);
      setTimeLeft(600);
      setIsActivateModalOpen(false);
      setShowReceipt(true);
      setCouponCodeInput('');
    } catch (err: any) {
      setActivationError('ERRO DE CONEXÃO.');
    } finally {
      setIsActivating(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!user) return null;

  return (
    <Layout title="Premium Experience">
      <section id="home-section" className="mb-8 px-1 animate-in fade-in duration-700">
        <div className="relative p-7 rounded-[3rem] bg-zinc-950/40 border border-purple-500/20 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 blur-3xl rounded-full"></div>
          <div className="flex items-center gap-6 relative z-10">
            <div className="relative group">
              <div className="absolute inset-0 bg-purple-500 rounded-[2rem] blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <img src={user.photo} className="w-20 h-20 rounded-[2rem] border-2 border-white/10 object-cover shadow-2xl relative" />
              <div className="absolute -top-3 -left-3 bg-pink-500 p-2 rounded-2xl shadow-lg animate-float"><Star size={14} fill="white" /></div>
            </div>
            <div className="flex-1">
              <span className="text-[9px] font-black text-purple-400 uppercase tracking-[0.4em] italic">VIP Member</span>
              <h2 className="text-2xl font-black italic text-white uppercase tracking-tighter leading-tight mt-1">{user.name.split(' ')[0]}</h2>
              <div className="flex items-center gap-2 mt-2">
                 <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                 <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Acesso Autorizado</span>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
             <div className="flex items-center gap-2 text-zinc-600">
                <Code2 size={12} />
                <span className="text-[8px] font-black uppercase tracking-widest">PurpleDream App</span>
             </div>
             <a href="https://www.instagram.com/felipesa23/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 rounded-full border border-purple-500/20 hover:bg-purple-500/20 transition-all group">
                <span className="text-[8px] font-black text-purple-400 uppercase tracking-widest italic">Dev by Felipe Sá</span>
                <ExternalLink size={10} className="text-purple-400 group-hover:translate-x-0.5 transition-transform" />
             </a>
          </div>
        </div>
      </section>

      <section className="mb-12 px-1">
        <button onClick={() => setIsActivateModalOpen(true)} className="w-full py-7 bg-white text-black rounded-[2.5rem] flex items-center justify-center gap-4 font-black uppercase tracking-[0.3em] text-[10px] shadow-[0_15px_30px_rgba(255,255,255,0.1)] active:scale-95 transition-all">
          <Ticket size={20} /> Resgatar no Balcão
        </button>
      </section>

      <div className="space-y-16">
        <section id="coupons-section" className="px-1 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-end mb-8">
            <h3 className="font-black text-[11px] uppercase tracking-[0.4em] text-zinc-600 flex items-center gap-3">
              <div className="w-8 h-[1px] bg-pink-500"></div> Meus Mimos
            </h3>
            <span className="text-[9px] font-black text-pink-500 uppercase">{coupons.filter(c => c.status === 'active').length} Disponíveis</span>
          </div>
          <div className="space-y-5">
            {coupons.length > 0 ? coupons.map(c => (
              <div key={c.id} className={`p-8 rounded-[3rem] border transition-all ${c.status === 'active' ? 'bg-zinc-900/60 border-zinc-800 shadow-xl' : 'opacity-20 grayscale border-transparent'}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-3xl font-black italic text-pink-500 text-glow-pink uppercase leading-none">{c.discount}</h4>
                    <p className="text-[10px] font-black text-zinc-500 mt-3 tracking-[0.3em] uppercase">Ref: {c.code}</p>
                  </div>
                  <div className={`px-5 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest ${c.status === 'active' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-zinc-800 text-zinc-600'}`}>
                    {c.status === 'active' ? 'Liberado' : 'Usado'}
                  </div>
                </div>
              </div>
            )) : (
              <div className="py-16 text-center border-2 border-dashed border-zinc-900 rounded-[3.5rem] bg-zinc-950/20">
                <p className="text-[10px] font-black uppercase text-zinc-700 italic tracking-[0.4em]">Aguardando Mimos...</p>
              </div>
            )}
          </div>
        </section>

        <section className="px-1 animate-in slide-in-from-bottom-4 duration-700">
          <h3 className="font-black text-[11px] uppercase tracking-[0.4em] text-zinc-600 mb-8 flex items-center gap-3">
            <div className="w-8 h-[1px] bg-purple-500"></div> Event Passes
          </h3>
          <div className="space-y-8">
            {wristbands.length > 0 ? wristbands.map(w => (
              <div key={w.id} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-[3.5rem] blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                <div className="bg-zinc-950/90 p-10 rounded-[3.5rem] border border-white/5 relative overflow-hidden flex flex-col items-center text-center">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-transparent"></div>
                  <QrCode size={120} className="text-purple-500 opacity-20 mb-8" />
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.5em] mb-3 italic">Admission Pass</span>
                  <h4 className="text-3xl font-black italic text-white uppercase tracking-tighter mb-8 leading-none">{w.event_name}</h4>
                  <div className={`w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.3em] ${w.status === 'valid' ? 'bg-purple-600 text-white shadow-xl shadow-purple-900/50' : 'bg-zinc-900 text-zinc-700'}`}>
                    {w.status === 'valid' ? 'Acesso Permitido' : 'Check-in Realizado'}
                  </div>
                  <p className="mt-6 text-[8px] font-mono text-zinc-600 uppercase font-bold tracking-widest">ID: {w.code}</p>
                </div>
              </div>
            )) : (
              <div className="py-16 text-center border-2 border-dashed border-zinc-900 rounded-[3.5rem] bg-zinc-950/20">
                <p className="text-[10px] font-black uppercase text-zinc-700 italic tracking-[0.4em]">Sem Eventos Ativos</p>
              </div>
            )}
          </div>
        </section>

        {/* Notícias */}
        <section id="news-section" className="animate-in slide-in-from-bottom-4 duration-1000">
          <div className="flex justify-between items-center mb-8 px-1">
            <h3 className="font-black text-[11px] uppercase tracking-[0.4em] text-zinc-600 flex items-center gap-3">
              <div className="w-8 h-[1px] bg-blue-500"></div> Purple News
            </h3>
            <ArrowRight size={16} className="text-zinc-700" />
          </div>
          <div className="flex overflow-x-auto gap-6 pb-10 no-scrollbar snap-x px-1">
            {news.map(n => (
              <div key={n.id} onClick={() => setSelectedNews(n)} className="w-[280px] flex-shrink-0 bg-zinc-900/40 border border-zinc-800 rounded-[3rem] overflow-hidden snap-center active:scale-95 transition-all shadow-2xl">
                <div className="relative">
                  <img src={n.image} className="w-full h-40 object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent"></div>
                </div>
                <div className="p-8">
                  <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">{n.date}</span>
                  <h4 className="font-black text-[15px] uppercase italic mt-2 text-white leading-tight line-clamp-2">{n.title}</h4>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cardápio */}
        <section id="menu-section" className="animate-in slide-in-from-bottom-4 duration-1000 px-1">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-black text-[11px] uppercase tracking-[0.4em] text-zinc-600 flex items-center gap-3">
              <div className="w-8 h-[1px] bg-yellow-500"></div> Cardápio VIP
            </h3>
            <Coffee size={18} className="text-zinc-700" />
          </div>
          <div className="grid grid-cols-1 gap-6">
            {menu.map(item => (
              <div key={item.id} onClick={() => setSelectedMenuItem(item)} className="bg-zinc-900/40 border border-zinc-800 rounded-[2.5rem] p-6 flex items-center gap-6 group hover:border-purple-500/30 transition-all active:scale-95">
                <img src={item.image} className="w-24 h-24 rounded-[1.8rem] object-cover border border-white/5 shadow-xl group-hover:scale-105 transition-transform" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h4 className="font-black text-[14px] uppercase italic text-white tracking-tighter leading-tight truncate">{item.name}</h4>
                    <span className="text-purple-400 font-black text-[12px] whitespace-nowrap ml-2">{item.price}</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 font-bold mt-2 line-clamp-2 italic leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Floating Controls */}
      <div className="fixed bottom-28 right-6 flex flex-col gap-4 z-40">
        <a href="https://wa.me/5596981240161" target="_blank" rel="noopener noreferrer" className="bg-green-600 p-5 rounded-[1.8rem] shadow-2xl text-white active:scale-90 transition-all border-4 border-black">
          <MessageCircle size={26} fill="white" />
        </a>
        <a href="https://www.instagram.com/purpledream.ap/" target="_blank" rel="noopener noreferrer" className="bg-gradient-to-tr from-purple-600 to-pink-500 p-5 rounded-[1.8rem] shadow-2xl text-white active:scale-90 transition-all border-4 border-black">
          <Instagram size={26} />
        </a>
      </div>

      {/* Modal Resgate */}
      {showReceipt && activatedCoupon && activationTime && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-6 bg-black/98 backdrop-blur-3xl animate-in zoom-in duration-500">
          <div className="bg-white text-black w-full max-w-sm rounded-[4rem] overflow-hidden flex flex-col shadow-[0_0_150px_rgba(147,51,234,0.4)]">
            <div className="bg-purple-600 p-10 text-white text-center border-b-[8px] border-dashed border-white relative">
               <button onClick={() => setShowReceipt(false)} className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors">
                 <X size={24} />
               </button>
               <h2 className="text-3xl font-black italic tracking-tighter uppercase leading-none">PurpleDream</h2>
               <p className="text-[10px] font-black uppercase tracking-[0.4em] mt-3 opacity-60 italic">Comprovante de Resgate</p>
            </div>
            <div className="p-10 pt-14 space-y-10 flex-1 flex flex-col">
              <div className="text-center bg-zinc-50 py-6 rounded-3xl border border-zinc-100">
                <p className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.3em] mb-2">Ticket Expira em</p>
                <div className="flex items-center justify-center gap-3">
                   <Clock size={24} className="text-purple-600 animate-pulse" />
                   <span className="text-5xl font-black font-mono tracking-tighter tabular-nums leading-none text-purple-600">{formatTime(timeLeft)}</span>
                </div>
              </div>
              <div className="space-y-6">
                 <div className="flex justify-between items-end border-b border-zinc-100 pb-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Fã Membro</span>
                    <span className="text-[13px] font-black uppercase italic truncate max-w-[150px]">{user.name}</span>
                 </div>
                 <div className="flex justify-between items-end border-b border-zinc-100 pb-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Data / Hora</span>
                    <span className="text-[13px] font-black uppercase italic">{activationTime.date} • {activationTime.time}</span>
                 </div>
                 <div className="flex justify-between items-end border-b border-zinc-100 pb-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Prêmio</span>
                    <span className="text-xl font-black text-pink-500 uppercase italic tracking-tighter">{activatedCoupon.discount}</span>
                 </div>
              </div>
              <div className="flex items-start gap-4 p-5 bg-yellow-50 rounded-2xl border border-yellow-200/50">
                 <Zap size={20} className="text-yellow-600 shrink-0" fill="currentColor" />
                 <p className="text-[10px] text-yellow-800 font-bold uppercase leading-relaxed tracking-wider">Mostre esta tela ao atendente para receber seu prêmio.</p>
              </div>
            </div>
            <div className="p-6 pt-0">
               <button onClick={() => setShowReceipt(false)} className="w-full py-7 bg-zinc-950 text-white rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all">
                 <ArrowLeft size={16} /> Voltar ao Menu
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Activation Dialog */}
      {isActivateModalOpen && (
        <div className="fixed inset-0 z-[550] flex items-center justify-center p-6 bg-black/98 backdrop-blur-2xl">
          <div className="bg-zinc-950 w-full max-w-sm rounded-[3.5rem] border border-zinc-800 p-12 animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-12">
              <h3 className="text-xl font-black uppercase italic tracking-tighter flex items-center gap-3"><Zap size={24} className="text-pink-500 fill-pink-500" /> Ativar Mimo</h3>
              <button onClick={() => setIsActivateModalOpen(false)} className="text-zinc-600 hover:text-white transition-colors"><X size={32} /></button>
            </div>
            <input 
              type="text" value={couponCodeInput} disabled={isActivating}
              onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
              className="w-full bg-black border-2 border-zinc-800 rounded-[2rem] py-8 text-center text-4xl font-black font-mono tracking-[0.5em] text-pink-500 focus:border-pink-500 outline-none mb-6 shadow-inner disabled:opacity-50"
              placeholder="----" autoFocus
            />
            {activationError && <p className="text-red-500 text-[10px] font-black uppercase text-center mb-8 animate-pulse italic leading-tight px-4">{activationError}</p>}
            <button onClick={handleActivateCoupon} disabled={isActivating || !couponCodeInput} className="w-full py-7 rounded-[2rem] bg-pink-600 text-white font-black uppercase tracking-[0.3em] text-[11px] neon-pink active:scale-95 transition-all shadow-xl shadow-pink-900/20 flex items-center justify-center gap-3 disabled:opacity-50">
              {isActivating ? <><Sparkles size={16} className="animate-spin" /> Sincronizando...</> : 'Confirmar Ativação'}
            </button>
          </div>
        </div>
      )}

      {/* Modals Notícia e Menu */}
      {selectedNews && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center p-4 bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300">
          <div className="bg-zinc-950 w-full max-w-sm rounded-[3.5rem] border border-zinc-800 overflow-hidden relative shadow-2xl flex flex-col max-h-[85vh]">
            <button onClick={() => setSelectedNews(null)} className="absolute top-6 right-6 z-20 bg-black/60 p-3 rounded-full border border-white/10 text-white backdrop-blur-md active:scale-90 transition-all"><X size={20} /></button>
            <div className="overflow-y-auto no-scrollbar scroll-smooth flex-1">
              <img src={selectedNews.image} className="w-full h-64 object-cover" />
              <div className="p-10">
                <div className="flex items-center gap-3 mb-4"><Calendar size={12} className="text-blue-500" /><span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{selectedNews.date}</span></div>
                <h2 className="text-2xl font-black italic uppercase text-white leading-tight tracking-tighter">{selectedNews.title}</h2>
                <div className="w-12 h-1 bg-purple-600 rounded-full my-8"></div>
                <div className="text-zinc-400 text-[14px] leading-relaxed italic opacity-80 whitespace-pre-wrap pb-10">{selectedNews.content}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedMenuItem && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center p-4 bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300">
          <div className="bg-zinc-950 w-full max-w-sm rounded-[3.5rem] border border-zinc-800 overflow-hidden relative shadow-2xl flex flex-col max-h-[85vh]">
            <button onClick={() => setSelectedMenuItem(null)} className="absolute top-6 right-6 z-20 bg-black/60 p-3 rounded-full border border-white/10 text-white backdrop-blur-md active:scale-90 transition-all"><X size={20} /></button>
            <div className="overflow-y-auto no-scrollbar scroll-smooth flex-1">
              <div className="relative">
                <img src={selectedMenuItem.image} className="w-full h-72 object-cover" />
                <div className="absolute bottom-6 right-10 bg-purple-600 px-6 py-2 rounded-full font-black text-white italic shadow-2xl">{selectedMenuItem.price}</div>
              </div>
              <div className="p-10">
                <span className="text-[10px] font-black text-yellow-500 uppercase tracking-widest italic flex items-center gap-2"><Sparkles size={12} /> Sugestão da PurpleDream</span>
                <h2 className="text-3xl font-black italic uppercase mt-3 text-white leading-tight tracking-tighter">{selectedMenuItem.name}</h2>
                <div className="w-12 h-1 bg-pink-500 rounded-full my-8"></div>
                <div className="text-zinc-400 text-[14px] leading-relaxed italic opacity-80 pb-10">{selectedMenuItem.description}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default ClientDashboard;
