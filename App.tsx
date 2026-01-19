
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  ChevronRight, 
  BarChart3, 
  ClipboardList, 
  LayoutDashboard, 
  TrendingUp, 
  Trash2, 
  Lightbulb, 
  ArrowLeft, 
  Download, 
  Database, 
  Search, 
  Scale, 
  History, 
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Calendar as CalendarIcon
} from 'lucide-react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { Cattle, WeightRecord, View, DGResult } from './types';
import { getGrowthAnalysis } from './services/geminiService';

const App: React.FC = () => {
  // --- States ---
  const [view, setView] = useState<View>('dashboard');
  const [cattles, setCattles] = useState<Cattle[]>(() => {
    const saved = localStorage.getItem('cattles');
    return saved ? JSON.parse(saved) : [];
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCattleId, setSelectedCattleId] = useState<string | null>(null);
  const [isAddingCattle, setIsAddingCattle] = useState(false);
  const [isAddingWeight, setIsAddingWeight] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [entryWeight, setEntryWeight] = useState<string>('');

  // クイック計算用State (初期値を今日に設定)
  const todayStr = new Date().toISOString().split('T')[0];
  const [qPrevDate, setQPrevDate] = useState('');
  const [qPrevWeight, setQPrevWeight] = useState('');
  const [qCurrDate, setQCurrDate] = useState(todayStr);
  const [qCurrWeight, setQCurrWeight] = useState('');
  const [qResult, setQResult] = useState<{dg: number, days: number, gain: number} | null>(null);
  const [qError, setQError] = useState<string | null>(null);

  // --- Persistence ---
  useEffect(() => {
    localStorage.setItem('cattles', JSON.stringify(cattles));
  }, [cattles]);

  // --- Logic ---
  const handleQuickCalc = () => {
    setQError(null);
    const pW = parseFloat(qPrevWeight);
    const cW = parseFloat(qCurrWeight);

    if (!qPrevDate || !qCurrDate || isNaN(pW) || isNaN(cW)) {
      setQError("すべての項目を入力してください");
      return;
    }

    const d1 = new Date(qPrevDate);
    const d2 = new Date(qCurrDate);
    const diffTime = d2.getTime() - d1.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      setQError("日付が不正です（今回を前回より後にしてください）");
      setQResult(null);
      return;
    }

    const gain = cW - pW;
    const dg = gain / diffDays;

    setQResult({ dg, days: diffDays, gain });
  };

  const calculateCurrentDG = (records: WeightRecord[]): DGResult | null => {
    if (records.length < 2) return null;
    const sorted = [...records].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const current = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    
    const d1 = new Date(previous.date);
    const d2 = new Date(current.date);
    const diffDays = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) return null;
    const gain = current.weight - previous.weight;
    const dg = gain / diffDays;

    return {
      currentDG: dg,
      periodDays: diffDays,
      weightGain: gain,
      status: dg < 0.8 ? 'low' : dg > 1.2 ? 'high' : 'normal'
    };
  };

  const filteredCattles = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return cattles.filter(c => c.tagId.includes(q) || c.name.toLowerCase().includes(q));
  }, [cattles, searchQuery]);

  const selectedCattle = cattles.find(c => c.id === selectedCattleId);

  // --- Views ---
  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <ClipboardList className="w-5 h-5 text-emerald-600 mb-2" />
          <p className="text-xs font-bold text-slate-400 uppercase">管理頭数</p>
          <p className="text-2xl font-black text-slate-800">{cattles.length} <span className="text-sm font-normal">頭</span></p>
        </div>
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <TrendingUp className="w-5 h-5 text-blue-600 mb-2" />
          <p className="text-xs font-bold text-slate-400 uppercase">全体平均DG</p>
          <p className="text-2xl font-black text-slate-800">
            {(cattles.reduce((acc, c) => acc + (calculateCurrentDG(c.records)?.currentDG || 0), 0) / (cattles.filter(c => c.records.length >= 2).length || 1)).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
        <div className="flex items-center gap-2 mb-6">
          <div className="bg-emerald-100 p-2 rounded-xl text-emerald-600"><Scale className="w-5 h-5" /></div>
          <h3 className="text-lg font-black text-slate-800">クイック計算機</h3>
        </div>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase">前回日付</label>
              <input type="date" value={qPrevDate} onChange={e => setQPrevDate(e.target.value)} className="w-full p-4 bg-slate-50 border-none rounded-2xl text-sm font-bold" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase">前回体重(kg)</label>
              <input type="number" placeholder="0.0" value={qPrevWeight} onChange={e => setQPrevWeight(e.target.value)} className="w-full p-4 bg-slate-50 border-none rounded-2xl text-sm font-bold text-center" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-emerald-600 ml-1 uppercase">今回日付</label>
              <input type="date" value={qCurrDate} onChange={e => setQCurrDate(e.target.value)} className="w-full p-4 bg-emerald-50 border-none rounded-2xl text-sm font-bold text-emerald-700" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-emerald-600 ml-1 uppercase">今回体重(kg)</label>
              <input type="number" placeholder="0.0" value={qCurrWeight} onChange={e => setQCurrWeight(e.target.value)} className="w-full p-4 bg-emerald-50 border-none rounded-2xl text-sm font-bold text-center text-emerald-700" />
            </div>
          </div>
          
          <button onClick={handleQuickCalc} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-lg active:scale-95 transition-transform shadow-lg shadow-emerald-200">
            計算を実行
          </button>

          {qError && (
            <div className="flex items-center gap-2 text-rose-500 bg-rose-50 p-4 rounded-2xl border border-rose-100 text-sm font-bold">
              <AlertCircle className="w-4 h-4" /> {qError}
            </div>
          )}

          {qResult && (
            <div className="bg-slate-900 text-white p-6 rounded-3xl mt-4 animate-in zoom-in duration-300">
              <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-3">
                <span className="text-xs font-bold text-white/50 uppercase tracking-widest">Result</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-white/40 font-bold mb-1">期間</p>
                  <p className="text-xl font-black">{qResult.days}日</p>
                </div>
                <div>
                  <p className="text-[10px] text-white/40 font-bold mb-1">増体</p>
                  <p className="text-xl font-black">{qResult.gain.toFixed(1)}kg</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-400 font-bold mb-1">DG</p>
                  <p className="text-3xl font-black text-emerald-400 leading-none">{qResult.dg.toFixed(2)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderCattleList = () => (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="識別ID、名前で検索..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
          />
        </div>
        <button 
          onClick={() => setIsAddingCattle(true)}
          className="bg-emerald-600 text-white p-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 active:scale-95"
        >
          <Plus className="w-5 h-5" /> 新規個体を登録
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredCattles.map(c => {
          const dg = calculateCurrentDG(c.records);
          return (
            <div 
              key={c.id} 
              onClick={() => { setSelectedCattleId(c.id); setView('cattle-detail'); }}
              className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm active:bg-slate-50 transition-colors"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-black text-slate-800">{c.name}</h3>
                  <p className="text-xs font-mono text-slate-400 font-bold">ID: {c.tagId}</p>
                </div>
                {dg && (
                  <div className="text-right">
                    <span className="text-[10px] font-black text-slate-300 uppercase block">Current DG</span>
                    <span className={`text-2xl font-black ${dg.currentDG >= c.targetDG ? 'text-emerald-600' : 'text-amber-500'}`}>{dg.currentDG.toFixed(2)}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                <span className="flex items-center gap-1"><History className="w-3 h-3" /> {c.records.length} 件の記録</span>
                <span className="text-emerald-600 flex items-center">詳細 <ChevronRight className="w-4 h-4" /></span>
              </div>
            </div>
          );
        })}
      </div>

      {isAddingCattle && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom-10 duration-300">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-800">個体登録</h3>
              <button onClick={() => setIsAddingCattle(false)} className="bg-slate-100 p-2 rounded-full"><Plus className="w-6 h-6 rotate-45 text-slate-400" /></button>
            </div>
            <form onSubmit={e => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const newItem: Cattle = {
                id: crypto.randomUUID(),
                name: fd.get('name') as string,
                tagId: fd.get('tagId') as string,
                sex: fd.get('sex') as any,
                targetDG: parseFloat(fd.get('targetDG') as string) || 1.0,
                breed: '黒毛和種',
                birthDate: '',
                records: []
              };
              setCattles([...cattles, newItem]);
              setIsAddingCattle(false);
            }} className="space-y-6">
              <input required name="name" placeholder="名前 (例: はなこ)" className="w-full p-5 bg-slate-50 rounded-2xl font-bold outline-none border-none focus:ring-2 focus:ring-emerald-500" />
              <input required name="tagId" placeholder="個体識別番号 (10桁)" maxLength={10} className="w-full p-5 bg-slate-50 rounded-2xl font-bold outline-none border-none focus:ring-2 focus:ring-emerald-500" />
              <div className="grid grid-cols-2 gap-4">
                <select name="sex" className="w-full p-5 bg-slate-50 rounded-2xl font-bold outline-none border-none">
                  <option>去勢</option><option>メス</option><option>オス</option>
                </select>
                <input name="targetDG" type="number" step="0.1" defaultValue="0.9" placeholder="目標DG" className="w-full p-5 bg-slate-50 rounded-2xl font-bold text-center outline-none border-none" />
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-lg">登録を確定</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderCattleDetail = () => {
    if (!selectedCattle) return null;
    const dg = calculateCurrentDG(selectedCattle.records);
    return (
      <div className="space-y-6 pb-32 animate-in fade-in duration-500">
        <button onClick={() => setView('cattle-list')} className="flex items-center gap-2 text-slate-400 font-bold"><ArrowLeft className="w-5 h-5" /> 戻る</button>
        
        <div className="bg-emerald-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-100">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-3xl font-black leading-tight">{selectedCattle.name}</h2>
              <p className="font-mono text-white/60 text-sm font-bold">ID: {selectedCattle.tagId}</p>
            </div>
            <button onClick={() => { if(confirm('削除しますか？')) { setCattles(cattles.filter(c => c.id !== selectedCattle.id)); setView('cattle-list'); } }} className="bg-white/10 p-2 rounded-xl"><Trash2 className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 p-4 rounded-2xl">
              <span className="text-[10px] font-black uppercase text-white/40 block mb-1">目標DG</span>
              <p className="text-xl font-black">{selectedCattle.targetDG.toFixed(2)}</p>
            </div>
            <div className="bg-white/10 p-4 rounded-2xl">
              <span className="text-[10px] font-black uppercase text-white/40 block mb-1">最新DG</span>
              <p className="text-xl font-black">{dg ? dg.currentDG.toFixed(2) : '--'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2"><History className="w-5 h-5 text-emerald-600" /> 測定履歴</h3>
            <button 
              onClick={() => { setEntryWeight(selectedCattle.records.length > 0 ? selectedCattle.records[selectedCattle.records.length-1].weight.toString() : ''); setIsAddingWeight(true); }}
              className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-black active:scale-95"
            >
              + 新規記録
            </button>
          </div>
          <div className="space-y-3">
            {[...selectedCattle.records].reverse().map(r => (
              <div key={r.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg"><CalendarIcon className="w-4 h-4 text-slate-400" /></div>
                  <span className="font-bold text-slate-600">{r.date}</span>
                </div>
                <span className="text-lg font-black text-slate-800">{r.weight} kg</span>
              </div>
            ))}
          </div>
        </div>

        {isAddingWeight && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
            <div className="bg-white w-full max-w-sm rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 animate-in slide-in-from-bottom-10 duration-300">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-black">体重を記録</h3>
                <button onClick={() => setIsAddingWeight(false)} className="bg-slate-100 p-2 rounded-full"><Plus className="w-6 h-6 rotate-45 text-slate-400" /></button>
              </div>
              <form onSubmit={handleAddWeight} className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 ml-1 uppercase">測定日</label>
                  <input required name="date" type="date" defaultValue={todayStr} className="w-full p-5 bg-slate-50 rounded-2xl font-bold border-none outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 ml-1 uppercase text-center block">体重 (kg)</label>
                  <input required name="weight" type="number" step="0.1" value={entryWeight} onChange={e => setEntryWeight(e.target.value)} className="w-full p-8 bg-emerald-50 rounded-[2rem] text-5xl font-black text-emerald-600 text-center border-none outline-none" autoFocus />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-6 rounded-2xl font-black text-xl shadow-lg shadow-emerald-100">保存</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleAddWeight = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedCattleId) return;
    const fd = new FormData(e.currentTarget);
    const date = fd.get('date') as string;
    const weight = parseFloat(entryWeight);
    if (!date || isNaN(weight)) return;

    const newRecord: WeightRecord = { id: crypto.randomUUID(), date, weight };
    setCattles(prev => prev.map(c => 
      c.id === selectedCattleId 
        ? { ...c, records: [...c.records, newRecord].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()) } 
        : c
    ));
    setIsAddingWeight(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-40 p-4 pt-[calc(1rem+var(--sat))]">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg shadow-emerald-200"><TrendingUp className="w-5 h-5" /></div>
          <h1 className="text-xl font-black tracking-tighter text-slate-900">CowDG Master</h1>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 pt-6 pb-32">
        {view === 'dashboard' && renderDashboard()}
        {view === 'cattle-list' && renderCattleList()}
        {view === 'cattle-detail' && renderCattleDetail()}
      </main>

      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-slate-900 shadow-2xl rounded-[2.5rem] p-2 flex items-center justify-around z-50 border border-white/5 backdrop-blur-sm">
        <button 
          onClick={() => setView('dashboard')} 
          className={`p-4 rounded-full transition-all ${view === 'dashboard' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <LayoutDashboard className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setView('cattle-list')} 
          className={`p-4 rounded-full transition-all ${view === 'cattle-list' || view === 'cattle-detail' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <ClipboardList className="w-6 h-6" />
        </button>
        <button onClick={() => setIsAddingCattle(true)} className="p-4 rounded-full text-slate-500 hover:text-emerald-400"><Plus className="w-7 h-7" /></button>
      </nav>
    </div>
  );
};

export default App;
