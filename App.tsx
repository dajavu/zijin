
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
import { PortfolioVisualizer } from './components/PortfolioVisualizer';
import { ChevronRight, RefreshCw, Play } from 'lucide-react';

const App: React.FC = () => {
  const [started, setStarted] = useState(false);

  // Simple intro screen before the presentation starts
  if (!started) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <h1 className="font-serif text-5xl md:text-7xl mb-6 text-center">投资仓位解析</h1>
        <p className="text-slate-400 text-xl mb-12 font-light tracking-wide">Investment Portfolio Breakdown</p>
        
        <button 
          onClick={() => setStarted(true)}
          className="group flex items-center gap-3 px-8 py-4 bg-white text-slate-900 rounded-full font-bold text-lg hover:bg-slate-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.2)]"
        >
          <span className="bg-slate-900 text-white rounded-full p-1 group-hover:scale-110 transition-transform">
            <Play size={16} fill="currentColor" />
          </span>
          开始演示 (Start Presentation)
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      <PortfolioVisualizer />
    </div>
  );
};

export default App;
