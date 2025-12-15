
import React, { useState, useEffect } from 'react';
import { generateWBS } from './services/geminiService';
import { ProcessWBS, ViewMode, ProcessTier } from './types';
import { WBSViewer } from './components/WBSViewer';
import { Sparkles, ArrowRight, GitMerge, CheckCircle, Megaphone, Cpu, LayoutTemplate, Briefcase, History, Trash2, Clock, FolderOpen, Lightbulb, XCircle, Code, X, Gauge, Zap, Search } from 'lucide-react';

// Danh sách gợi ý mẫu
const SUGGESTIONS = [
  {
    id: 'mkt',
    label: 'Digital Marketing',
    icon: <Megaphone size={14} className="text-pink-500" />,
    items: ['Lập kế hoạch SEO tổng thể cho website E-commerce', 'Quy trình chạy quảng cáo Facebook Ads chuyển đổi', 'Chiến dịch Content Marketing trên LinkedIn 3 tháng']
  },
  {
    id: 'ai',
    label: 'AI & Automation',
    icon: <Cpu size={14} className="text-indigo-500" />,
    items: ['Quy trình tích hợp AI Chatbot vào CSKH', 'Tự động hóa quy trình lọc CV tuyển dụng bằng AI', 'Xây dựng quy trình dán nhãn dữ liệu cho Machine Learning']
  },
  {
    id: 'design',
    label: 'Thiết kế & Sáng tạo',
    icon: <LayoutTemplate size={14} className="text-purple-500" />,
    items: ['Quy trình thiết kế bộ nhận diện thương hiệu (Branding)', 'Thiết kế UI/UX cho ứng dụng Mobile Banking', 'Quy trình sản xuất Video Explainer 2D']
  },
  {
    id: 'dev',
    label: 'Lập trình (Development)',
    icon: <Code size={14} className="text-blue-500" />,
    items: ['Quy trình CI/CD cho kiến trúc Microservices', 'Refactor code Legacy sang Clean Architecture', 'Quy trình kiểm thử xâm nhập (Penetration Testing)']
  },
  {
    id: 'pm',
    label: 'Quản lý dự án (PM)',
    icon: <Briefcase size={14} className="text-slate-500" />,
    items: ['Quy trình quản lý rủi ro dự án phần mềm', 'Tổ chức cuộc họp Sprint Retrospective hiệu quả', 'Quy trình bàn giao dự án (Handover) cho khách hàng']
  },
  {
    id: 'strategy',
    label: 'Strategy & Business',
    icon: <Lightbulb size={14} className="text-amber-500" />,
    items: ['Quy trình gọi vốn vòng Seed cho Startup', 'Nghiên cứu thị trường và đối thủ cạnh tranh', 'Kế hoạch Go-to-Market cho sản phẩm SaaS B2B']
  }
];

interface HistoryItem {
  id: number;
  data: ProcessWBS;
  timestamp: string;
}

const App: React.FC = () => {
  const [mode, setMode] = useState<ViewMode>('input');
  const [prompt, setPrompt] = useState('');
  const [selectedTier, setSelectedTier] = useState<ProcessTier>('Standard');
  const [wbsData, setWbsData] = useState<ProcessWBS | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('probreakdown_history');
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  const saveToHistory = (data: ProcessWBS) => {
    const newItem: HistoryItem = {
      id: Date.now(),
      data: data,
      timestamp: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
    };
    
    let currentHistory: HistoryItem[] = [];
    try {
        const savedRaw = localStorage.getItem('probreakdown_history');
        if (savedRaw) {
            currentHistory = JSON.parse(savedRaw);
        }
    } catch (e) {
        console.error("Error reading localStorage", e);
    }

    const filteredHistory = currentHistory.filter(h => h.data.title !== data.title);
    const newHistory = [newItem, ...filteredHistory].slice(0, 20);
    
    localStorage.setItem('probreakdown_history', JSON.stringify(newHistory));
    setHistory(newHistory);
  };

  const deleteFromHistory = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newHistory = history.filter(item => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('probreakdown_history', JSON.stringify(newHistory));
    if (newHistory.length === 0) {
        setShowLibrary(false);
    }
  };
  
  const clearAllHistory = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử quy trình đã lưu?')) {
        setHistory([]);
        localStorage.removeItem('probreakdown_history');
        setShowLibrary(false);
    }
  };

  const loadFromHistory = (item: HistoryItem) => {
    setWbsData(item.data);
    setMode('result');
    setShowLibrary(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerate = async (text: string) => {
    if (!text.trim()) return;

    setMode('processing');
    setError(null);
    try {
      const data = await generateWBS(text, selectedTier);
      setWbsData(data);
      saveToHistory(data);
      setMode('result');
    } catch (err) {
      setError("Không thể tạo quy trình. Vui lòng kiểm tra API Key và thử lại.");
      setMode('input');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleGenerate(prompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (prompt.trim()) {
        handleGenerate(prompt);
      }
    }
  };

  const handleQuickSelect = (text: string) => {
    setPrompt(text);
    const textarea = document.getElementById('process');
    if (textarea) {
        textarea.focus();
    }
  };

  // Callback to update WBS Data from Edit Mode
  const handleUpdateData = (newData: ProcessWBS) => {
      setWbsData(newData);
      // Optional: Update history silently or prompt user to save
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 relative">
      {/* Navigation / Header */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 bg-opacity-90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer group" 
            onClick={() => {
                setMode('input');
                setPrompt('');
                setWbsData(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <GitMerge size={20} />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 hidden sm:inline-block">
              ProBreakdown
            </span>
            <span className="text-xl font-bold text-indigo-600 sm:hidden">PB</span>
          </div>

          <div className="flex items-center gap-3">
             <button 
                onClick={() => setShowLibrary(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-lg transition-all"
                title="Xem danh sách các quy trình đã lưu"
             >
                <History size={16} />
                <span className="hidden sm:inline">Thư viện</span>
                {history.length > 0 && (
                    <span className="min-w-[20px] h-5 flex items-center justify-center bg-white text-slate-600 text-xs font-bold rounded-full border border-slate-200 shadow-sm">
                        {history.length}
                    </span>
                )}
             </button>

             <div className="w-px h-6 bg-slate-200 hidden sm:block"></div>
             <div className="text-sm text-slate-500 hidden sm:block">
               v2.0
             </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {mode === 'input' && (
          <div className="max-w-4xl mx-auto animate-fade-in-up">
            <div className="text-center mb-10">
              <h2 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
                Biến Chiến Lược Thành <span className="text-indigo-600">Hành Động</span>
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Nhập tên quy trình hoặc chiến lược bất kỳ. AI sẽ giúp bạn chia nhỏ thành các đầu việc cụ thể (Work Units) theo chuẩn WBS.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="relative group mb-10">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl blur opacity-25 group-hover:opacity-40 transition duration-200"></div>
              <div className="relative bg-white rounded-xl shadow-xl p-6 border border-slate-100">
                <label htmlFor="process" className="block text-sm font-medium text-slate-700 mb-2">
                  Bạn muốn tổ chức quy trình gì hôm nay?
                </label>
                
                <textarea
                  id="process"
                  className="block w-full rounded-lg border-slate-300 bg-slate-50 p-4 text-lg focus:border-indigo-500 focus:ring-indigo-500 shadow-sm transition-all min-h-[120px] resize-y"
                  placeholder="Ví dụ: Chiến lược nâng cấp ứng dụng Legacy, Quy trình tổ chức sự kiện..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  autoFocus
                />

                <div className="flex flex-col sm:flex-row items-center justify-between mt-4 gap-4">
                    {/* Tier Selection */}
                    <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200 w-full sm:w-auto">
                        <button
                           type="button"
                           onClick={() => setSelectedTier('Quick')}
                           className={`flex-1 px-3 py-1.5 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-all ${selectedTier === 'Quick' ? 'bg-white text-emerald-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-100'}`}
                           title="Nhanh, gọn, ít thủ tục"
                        >
                           <Zap size={12} /> Quick
                        </button>
                        <button
                           type="button"
                           onClick={() => setSelectedTier('Standard')}
                           className={`flex-1 px-3 py-1.5 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-all ${selectedTier === 'Standard' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-100'}`}
                           title="Quy trình tiêu chuẩn, cân bằng"
                        >
                           <Gauge size={12} /> Standard
                        </button>
                        <button
                           type="button"
                           onClick={() => setSelectedTier('Deep-dive')}
                           className={`flex-1 px-3 py-1.5 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-all ${selectedTier === 'Deep-dive' ? 'bg-white text-purple-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-100'}`}
                           title="Chi tiết sâu, rủi ro, kiểm soát chặt"
                        >
                           <Search size={12} /> Deep-dive
                        </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 w-full sm:w-auto">
                        <div className="text-xs text-slate-400 flex items-center gap-1 select-none whitespace-nowrap hidden lg:flex">
                            <span>Cmd/Ctrl + Enter để chạy</span>
                        </div>

                        <button
                            type="submit"
                            disabled={!prompt.trim()}
                            className="w-full sm:w-auto bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-sm shadow-indigo-200"
                        >
                            Bắt đầu <ArrowRight size={16} />
                        </button>
                    </div>
                </div>

                {error && <p className="mt-3 text-red-500 text-sm">{error}</p>}
              </div>
            </form>

            {/* Suggestions Section */}
            <div className="mb-12">
              <div className="flex items-center gap-2 mb-4 justify-center">
                <Sparkles size={16} className="text-amber-500" />
                <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Mẫu quy trình phổ biến</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SUGGESTIONS.map((cat) => (
                  <div key={cat.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-200 transition-colors h-full flex flex-col">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-50">
                      {cat.icon}
                      <span className="font-bold text-slate-800 text-sm">{cat.label}</span>
                    </div>
                    <div className="flex flex-col gap-2 flex-1">
                      {cat.items.map((item) => (
                        <button
                          key={item}
                          onClick={() => handleQuickSelect(item)}
                          className="text-xs px-3 py-2.5 bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg transition-all text-left leading-relaxed"
                          title="Nhấp để điền vào ô nhập liệu"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* History Preview Section */}
            {history.length > 0 && (
              <div className="mb-12 border-t border-slate-200 pt-8">
                 <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <History size={18} className="text-indigo-600" />
                        <h3 className="text-lg font-bold text-slate-900">Mới thực hiện gần đây</h3>
                    </div>
                    <button 
                        onClick={() => setShowLibrary(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                        Xem tất cả
                    </button>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {history.slice(0, 3).map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => loadFromHistory(item)}
                      className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-50 transition-all cursor-pointer relative flex flex-col h-28"
                    >
                      <h4 className="font-bold text-slate-800 text-sm mb-1 line-clamp-2 leading-tight group-hover:text-indigo-700">{item.data.title}</h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-auto">
                        <Clock size={10} />
                        {item.timestamp}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
             {/* Feature Highlights */}
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-slate-200">
              {[
                { title: 'Atomic', desc: 'Chia nhỏ đến đơn vị thấp nhất', icon: <CheckCircle className="text-emerald-500" /> },
                { title: 'Actionable', desc: 'Bắt đầu bằng động từ hành động', icon: <ArrowRight className="text-blue-500" /> },
                { title: 'Assignable', desc: 'Giao việc rõ ràng cho 1 người', icon: <GitMerge className="text-purple-500" /> },
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center text-center p-4">
                  <div className="mb-3 p-2 bg-white rounded-full shadow-sm border border-slate-100">{item.icon}</div>
                  <h3 className="font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-500">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {mode === 'processing' && (
          <div className="flex flex-col items-center justify-center py-20 animate-pulse">
            <div className="relative w-24 h-24 mb-8">
               <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping"></div>
               <div className="relative flex items-center justify-center w-full h-full bg-white rounded-full border-2 border-indigo-100 shadow-sm">
                 <Sparkles className="text-indigo-600 w-10 h-10 animate-spin-slow" />
               </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Đang Phân Tích & Lập Kế Hoạch...</h3>
            <p className="text-slate-500 max-w-md text-center">
              AI Agent đang áp dụng phương pháp WBS cho "{prompt}".<br/>
              Tier: <strong>{selectedTier}</strong>
            </p>
          </div>
        )}

        {mode === 'result' && wbsData && (
          <WBSViewer 
            data={wbsData} 
            onReset={() => {
              setMode('input');
              setPrompt('');
              setWbsData(null);
            }} 
            onSaveToLibrary={saveToHistory}
            onUpdateData={handleUpdateData}
          />
        )}
      </main>

      {/* Library Modal */}
      {showLibrary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <div 
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
                onClick={() => setShowLibrary(false)}
            ></div>
            
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in-up">
                <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                            <History size={24} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">Thư viện của bạn</h3>
                            <p className="text-sm text-slate-500">{history.length} quy trình đã lưu</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setShowLibrary(false)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                    {history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                            <FolderOpen size={48} className="mb-4 opacity-50" />
                            <p className="text-lg font-medium">Chưa có quy trình nào được lưu.</p>
                            <p className="text-sm">Hãy tạo quy trình mới để bắt đầu xây dựng thư viện của bạn.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {history.map((item) => (
                                <div 
                                    key={item.id} 
                                    onClick={() => loadFromHistory(item)}
                                    className="group bg-white p-4 rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-50 transition-all cursor-pointer relative flex flex-col h-40"
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-2 text-indigo-600 bg-indigo-50 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide">
                                            <FolderOpen size={10} />
                                            {item.data.tier || 'WBS'}
                                        </div>
                                        <button 
                                            onClick={(e) => deleteFromHistory(item.id, e)}
                                            className="text-slate-300 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-md transition-all group-hover:opacity-100"
                                            title="Xóa bản ghi này"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                    <h4 className="font-bold text-slate-800 text-sm mb-2 line-clamp-3 leading-relaxed group-hover:text-indigo-700">{item.data.title}</h4>
                                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-auto border-t border-slate-50 pt-3">
                                        <Clock size={10} />
                                        {item.timestamp}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {history.length > 0 && (
                    <div className="p-4 border-t border-slate-100 bg-white flex justify-end">
                        <button 
                            onClick={clearAllHistory}
                            className="text-xs text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg border border-red-200 hover:border-red-300 flex items-center gap-2 transition-all font-medium"
                        >
                            <Trash2 size={14} /> Xóa toàn bộ lịch sử
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
