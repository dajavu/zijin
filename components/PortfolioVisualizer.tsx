
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Shield, Zap, Rocket, CheckCircle2, RefreshCcw, ChevronRight, ChevronLeft, Layers, TrendingUp, Globe, Activity, Calculator } from 'lucide-react';

// --- DATA STRUCTURE ---

type AssetType = {
  name: string;
  percent: number;
  note?: string;
  group?: string; // Specific sub-group
};

type CategoryType = {
  id: string;
  name: string;
  desc: string;
  colorBase: string;
  icon: React.ReactNode;
  assets: AssetType[];
};

const PORTFOLIO_DATA: CategoryType[] = [
  {
    id: 'core',
    name: '懂的投资 (核心)',
    desc: '最有信心的仓位',
    colorBase: '#4F46E5', // Indigo
    icon: <Zap size={24} />,
    assets: [
      // 1. Tech Growth - No group label requested
      { name: 'Nasdaq 100', percent: 25.50 },
      
      // 2. Defensive Cash Flow Faction - Requested
      { name: '茅台', percent: 10.29, group: '防守现金流派系' },
      { name: '富时自由现金', percent: 2.06, group: '防守现金流派系' },

      // 3. Defensive Dividend Faction - Requested
      { name: '东证红利低波', percent: 6.48, group: '防守红利派系' },
      { name: '红利低波 100', percent: 5.25, group: '防守红利派系' },
      { name: 'SHS红利低波', percent: 3.76, group: '防守红利派系' },
      
      // 4. Anti-Currency Debasement - No group label requested
      { name: '黄金 (Gold)', percent: 1.94 },
      { name: 'BTC', percent: 1.83 },
    ]
  },
  {
    id: 'satellite',
    name: '不懂/尝试 (卫星)',
    desc: '观察 & 卫星',
    colorBase: '#9333EA', // Purple
    icon: <Rocket size={24} />,
    assets: [
      // No groups requested for these
      { name: '恒生科技', percent: 4.73 },
      { name: '日本东证', percent: 4.56 },
      { name: '中证 A500', percent: 3.26 },
      { name: '券商', percent: 2.05 },
    ]
  },
  {
    id: 'defensive',
    name: '固收 & 现金',
    desc: '压舱石',
    colorBase: '#059669', // Emerald
    icon: <Shield size={24} />,
    assets: [
      { name: '7-10 Bonds', percent: 10.71, group: '债券' },
      { name: '美债 TLT', percent: 7.96, group: '债券' },
      { name: '可用现金', percent: 9.61, group: '现金' },
    ]
  }
];

// Flatten the data for the timeline
type Step = {
  type: 'intro' | 'category' | 'asset' | 'finished';
  categoryIndex: number;
  assetIndex?: number;
  label: string;
  data?: any;
};

// --- HELPER MATH FOR SVG ARCS ---

const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
  const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
  return {
    x: centerX + (radius * Math.cos(angleInRadians)),
    y: centerY + (radius * Math.sin(angleInRadians))
  };
};

const describeDonutSegment = (x: number, y: number, innerRadius: number, outerRadius: number, startAngle: number, endAngle: number) => {
    const startOuter = polarToCartesian(x, y, outerRadius, endAngle);
    const endOuter = polarToCartesian(x, y, outerRadius, startAngle);
    const startInner = polarToCartesian(x, y, innerRadius, endAngle);
    const endInner = polarToCartesian(x, y, innerRadius, startAngle);

    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

    return [
        "M", startOuter.x, startOuter.y,
        "A", outerRadius, outerRadius, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
        "L", endInner.x, endInner.y,
        "A", innerRadius, innerRadius, 0, largeArcFlag, 1, startInner.x, startInner.y,
        "Z"
    ].join(" ");
};

// --- MAIN COMPONENT ---

export const PortfolioVisualizer: React.FC = () => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Generate Steps
  const steps: Step[] = useMemo(() => {
    const s: Step[] = [{ type: 'intro', categoryIndex: -1, label: '总览' }];
    
    PORTFOLIO_DATA.forEach((cat, catIdx) => {
        // Category Intro Step
        s.push({ type: 'category', categoryIndex: catIdx, label: cat.name, data: cat });
        // Asset Steps
        cat.assets.forEach((asset, assetIdx) => {
            s.push({ type: 'asset', categoryIndex: catIdx, assetIndex: assetIdx, label: asset.name, data: asset });
        });
    });
    
    s.push({ type: 'finished', categoryIndex: -1, label: '完成' });
    return s;
  }, []);

  const currentStep = steps[currentStepIndex];

  // Navigation
  const nextStep = () => {
    if (currentStepIndex < steps.length - 1) setCurrentStepIndex(p => p + 1);
  };
  const prevStep = () => {
    if (currentStepIndex > 0) setCurrentStepIndex(p => p - 1);
  };
  const reset = () => setCurrentStepIndex(0);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') nextStep();
      if (e.key === 'ArrowLeft') prevStep();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStepIndex]);

  // -- CHART CALCULATIONS --
  
  let accumulatedAngle = 0;
  const GAP = 1; // degrees
  const TOTAL_PERCENT = 100;
  
  const chartData = PORTFOLIO_DATA.map(cat => {
    const catTotalPercent = cat.assets.reduce((sum, a) => sum + a.percent, 0);
    const startAngle = accumulatedAngle;
    const sweepAngle = (catTotalPercent / TOTAL_PERCENT) * 360;
    
    accumulatedAngle += sweepAngle;

    // Calculate asset sub-angles
    let assetAccumulatedAngle = startAngle;
    const assetsWithAngles = cat.assets.map(asset => {
        const assetSweep = (asset.percent / TOTAL_PERCENT) * 360;
        const data = {
            ...asset,
            startAngle: assetAccumulatedAngle,
            endAngle: assetAccumulatedAngle + assetSweep,
            midAngle: assetAccumulatedAngle + (assetSweep / 2)
        };
        assetAccumulatedAngle += assetSweep;
        return data;
    });

    return {
        ...cat,
        totalPercent: catTotalPercent,
        startAngle,
        endAngle: startAngle + sweepAngle,
        midAngle: startAngle + (sweepAngle / 2),
        assets: assetsWithAngles
    };
  });

  // Visibility Helpers
  const isCategoryVisible = (catIdx: number) => {
    if (currentStep.type === 'intro') return false;
    return currentStep.categoryIndex >= catIdx || currentStep.type === 'finished';
  };

  const isAssetVisible = (catIdx: number, assetIdx: number) => {
    if (currentStep.type === 'intro') return false;
    if (currentStep.type === 'finished') return true;
    
    if (currentStep.categoryIndex > catIdx) return true;
    if (currentStep.categoryIndex < catIdx) return false;
    
    // Same category
    if (currentStep.type === 'category') return false; 
    return (currentStep.assetIndex !== undefined && currentStep.assetIndex >= assetIdx);
  };

  // Dimensions
  const SIZE = 800;
  const CX = SIZE / 2;
  const CY = SIZE / 2;
  const R_INNER_CAT = 120;
  const R_OUTER_CAT = 170;
  const R_INNER_ASSET = 180;
  const R_OUTER_ASSET = 280;
  const LABEL_RADIUS = 340;
  const LABEL_BOX_WIDTH = 250;
  const LABEL_BOX_HEIGHT = 100;

  return (
    <div className="flex flex-col xl:flex-row h-screen overflow-hidden bg-slate-50 font-sans">
      
      {/* LEFT PANEL: VISUALIZATION */}
      <div className="flex-1 flex items-center justify-center relative bg-slate-100/50">
         <div className="relative w-full h-full flex items-center justify-center p-2">
            <svg viewBox="-250 -50 1300 900" className="w-full h-full drop-shadow-2xl select-none" preserveAspectRatio="xMidYMid meet">
                <defs>
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                </defs>

                {/* --- CENTER TEXT --- */}
                <foreignObject x={CX - 100} y={CY - 100} width={200} height={200}>
                    <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center shadow-inner text-center p-2 border border-slate-100 z-50">
                         {currentStep.type === 'intro' ? (
                             <motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-slate-800">
                                 <div className="text-4xl font-serif font-bold">Total</div>
                                 <div className="text-sm text-slate-500 uppercase tracking-widest mt-1">Portfolio</div>
                             </motion.div>
                         ) : (
                            <motion.div 
                                key={currentStep.label}
                                initial={{opacity:0, scale: 0.8}} 
                                animate={{opacity:1, scale: 1}}
                                className="text-slate-800"
                            >
                                <div className="text-5xl font-bold font-serif tabular-nums tracking-tighter">
                                    {currentStep.data?.percent ? currentStep.data.percent.toFixed(1) : chartData[currentStep.categoryIndex]?.totalPercent.toFixed(1)}<span className="text-xl text-slate-400">%</span>
                                </div>
                                <div className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-2 truncate max-w-[150px] mx-auto">
                                    {currentStep.type === 'category' ? 'Category' : 'Asset Allocation'}
                                </div>
                            </motion.div>
                         )}
                    </div>
                </foreignObject>

                {/* --- RINGS --- */}
                <g>
                    {chartData.map((cat, catIdx) => {
                        const isCatVis = isCategoryVisible(catIdx);
                        const isHighlighted = currentStep.categoryIndex === catIdx;

                        return (
                            <g key={cat.id}>
                                {/* Category Ring */}
                                <motion.path
                                    d={describeDonutSegment(CX, CY, R_INNER_CAT, R_OUTER_CAT, cat.startAngle + GAP, cat.endAngle - GAP)}
                                    fill={cat.colorBase}
                                    fillOpacity={isCatVis ? (isHighlighted && currentStep.type === 'category' ? 1 : 0.7) : 0}
                                    stroke="white"
                                    strokeWidth="2"
                                    initial={{ opacity: 0, scale: 0.9, originX: 0.5, originY: 0.5 }}
                                    animate={{ 
                                        opacity: isCatVis ? 1 : 0.1, 
                                        scale: (isHighlighted && currentStep.type === 'category') ? 1.02 : 1 
                                    }}
                                    transition={{ duration: 0.4 }}
                                />
                                
                                {/* Category Label on Ring */}
                                {isCatVis && (
                                    <motion.text
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        x={polarToCartesian(CX, CY, (R_INNER_CAT + R_OUTER_CAT)/2, cat.midAngle).x}
                                        y={polarToCartesian(CX, CY, (R_INNER_CAT + R_OUTER_CAT)/2, cat.midAngle).y}
                                        textAnchor="middle"
                                        dominantBaseline="middle"
                                        fill="white"
                                        fontSize="14"
                                        fontWeight="bold"
                                        className="pointer-events-none"
                                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                                    >
                                        {cat.totalPercent.toFixed(0)}%
                                    </motion.text>
                                )}

                                {/* Assets Ring */}
                                {cat.assets.map((asset, assetIdx) => {
                                    const isAssetVis = isAssetVisible(catIdx, assetIdx);
                                    const isAssetActive = currentStep.categoryIndex === catIdx && currentStep.assetIndex === assetIdx;
                                    
                                    // Group start detection for thicker borders
                                    const isGroupStart = assetIdx === 0 || asset.group !== cat.assets[assetIdx-1].group;

                                    // Callout Coordinates
                                    const labelPos = polarToCartesian(CX, CY, LABEL_RADIUS, asset.midAngle);
                                    const lineStart = polarToCartesian(CX, CY, R_OUTER_ASSET - 8, asset.midAngle);
                                    const isRightSide = asset.midAngle < 180;
                                    const labelX = isRightSide ? labelPos.x + 30 : labelPos.x - 30;

                                    return (
                                        <g key={asset.name}>
                                            <motion.path
                                                d={describeDonutSegment(CX, CY, R_INNER_ASSET, R_OUTER_ASSET, asset.startAngle + (isGroupStart ? GAP*2 : GAP/2), asset.endAngle - GAP/2)}
                                                fill={cat.colorBase}
                                                filter={isAssetActive ? 'url(#glow)' : ''}
                                                fillOpacity={isAssetVis ? (assetIdx % 2 === 0 ? 0.95 : 0.8) : 0}
                                                stroke="white"
                                                strokeWidth={isGroupStart ? 4 : 1}
                                                initial={{ pathLength: 0 }}
                                                animate={{ 
                                                    pathLength: isAssetVis ? 1 : 0,
                                                    fillOpacity: isAssetVis ? (isAssetActive ? 1 : (assetIdx % 2 === 0 ? 0.85 : 0.6)) : 0.1
                                                }}
                                                transition={{ duration: 0.5, ease: "easeOut" }}
                                            />

                                            {/* CALLOUT LABELS (Arrows) */}
                                            {isAssetVis && (asset.percent > 2 || isAssetActive) && (
                                                <motion.g
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: isAssetActive || currentStep.type === 'finished' ? 1 : 0.6 }}
                                                >
                                                    <polyline 
                                                        points={`${lineStart.x},${lineStart.y} ${labelPos.x},${labelPos.y} ${labelX},${labelPos.y}`}
                                                        fill="none"
                                                        stroke={isAssetActive ? cat.colorBase : "#64748b"}
                                                        strokeWidth={isAssetActive ? 2 : 1.5}
                                                    />
                                                    <circle cx={lineStart.x} cy={lineStart.y} r="3" fill={cat.colorBase} />
                                                    
                                                    <foreignObject 
                                                        x={isRightSide ? labelX : labelX - LABEL_BOX_WIDTH} 
                                                        y={labelPos.y - (LABEL_BOX_HEIGHT / 2)} 
                                                        width={LABEL_BOX_WIDTH} 
                                                        height={LABEL_BOX_HEIGHT}
                                                    >
                                                        <div className={`h-full flex flex-col justify-center ${isRightSide ? 'text-left pl-3' : 'text-right pr-3'}`}>
                                                            <div 
                                                                className={`font-bold leading-tight mb-1 ${isAssetActive ? 'text-slate-900 text-lg' : 'text-slate-800 text-base'} transition-all origin-${isRightSide ? 'left' : 'right'}`}
                                                                style={{ textShadow: '0 0 10px rgba(255,255,255,0.9)' }}
                                                            >
                                                                {asset.name}
                                                            </div>
                                                            <div 
                                                                className={`font-mono ${isAssetActive ? 'text-4xl' : 'text-2xl'} font-bold tracking-tight`} 
                                                                style={{color: cat.colorBase, textShadow: '0 0 10px rgba(255,255,255,0.9)'}}
                                                            >
                                                                {asset.percent.toFixed(2)}%
                                                            </div>
                                                        </div>
                                                    </foreignObject>
                                                </motion.g>
                                            )}
                                        </g>
                                    );
                                })}
                            </g>
                        );
                    })}
                </g>
            </svg>
            
            <div className="absolute bottom-4 left-0 right-0 text-center text-slate-500 text-sm font-mono font-medium pointer-events-none">
                SPACE / ARROWS to navigate
            </div>
         </div>
      </div>

      {/* RIGHT PANEL: INFO & LEGEND */}
      <div className="w-full xl:w-[500px] bg-white border-l border-slate-200 shadow-xl flex flex-col relative z-10 shrink-0">
          
          {/* Header */}
          <div className="p-8 border-b border-slate-100 bg-slate-50/50 backdrop-blur-md">
            <h1 className="font-serif text-3xl text-slate-900 mb-2">My Portfolio</h1>
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <span>Asset Allocation Strategy</span>
            </div>
          </div>

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
             <AnimatePresence mode="wait">
                
                {/* INTRO STATE */}
                {currentStep.type === 'intro' && (
                    <motion.div 
                        key="intro-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="flex flex-col items-center justify-center h-full text-center space-y-6 mt-12"
                    >
                        <div className="p-6 bg-indigo-50 rounded-full text-indigo-600 mb-4 ring-4 ring-indigo-50/50">
                            <PieChart size={64} />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-800">仓位分布演示</h2>
                        <div className="flex flex-wrap justify-center gap-2 max-w-xs mx-auto">
                            <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-bold">核心 (Core)</span>
                            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-bold">卫星 (Satellite)</span>
                            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">防守 (Defensive)</span>
                        </div>
                    </motion.div>
                )}

                {/* ACTIVE CONTENT STATE */}
                {currentStep.type !== 'intro' && (
                    <div className="space-y-6">
                        {/* Current Category Header */}
                        <motion.div 
                            key={`cat-${currentStep.categoryIndex}`}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex items-center gap-4 p-5 rounded-xl text-white shadow-md transition-colors duration-500 relative overflow-hidden"
                            style={{ backgroundColor: chartData[currentStep.categoryIndex].colorBase }}
                        >
                            <div className="absolute right-0 top-0 bottom-0 w-32 bg-white/10 skew-x-12 -mr-10"></div>
                            
                            <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm shadow-inner">
                                {PORTFOLIO_DATA[currentStep.categoryIndex].icon}
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold">{PORTFOLIO_DATA[currentStep.categoryIndex].name}</h2>
                                <p className="text-white/80 text-sm font-medium">{PORTFOLIO_DATA[currentStep.categoryIndex].desc}</p>
                            </div>
                        </motion.div>

                        {/* List of Assets in this Category */}
                        <div className="space-y-2 relative pb-10">
                            {/* Vertical line connecting items */}
                            <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-100 z-0"></div>

                            {chartData[currentStep.categoryIndex].assets.map((asset, idx) => {
                                const isRevealed = isAssetVisible(currentStep.categoryIndex, idx);
                                const isActive = currentStep.assetIndex === idx && currentStep.type === 'asset';
                                
                                // Group Header Logic
                                const prevAsset = idx > 0 ? chartData[currentStep.categoryIndex].assets[idx - 1] : null;
                                const isGroupStart = idx === 0 || asset.group !== prevAsset?.group;
                                const showGroupHeader = isGroupStart && asset.group && isRevealed;

                                // Group Total Calculation
                                const groupTotalPercent = showGroupHeader 
                                    ? chartData[currentStep.categoryIndex].assets
                                        .filter(a => a.group === asset.group)
                                        .reduce((sum, a) => sum + a.percent, 0)
                                    : 0;

                                if (!isRevealed && currentStep.type !== 'finished') return null;

                                return (
                                    <React.Fragment key={asset.name}>
                                        {/* Group Separator/Header */}
                                        {showGroupHeader && (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="relative z-10 pt-6 pb-2 flex items-center gap-3"
                                            >
                                                <div className="bg-white p-1 rounded border border-slate-200 shadow-sm z-10">
                                                    <Layers size={14} className="text-slate-500" />
                                                </div>
                                                <span className="text-sm font-bold uppercase tracking-wider text-slate-800 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                                                    {asset.group}
                                                </span>
                                                <span className="text-sm font-bold text-slate-500">
                                                    {groupTotalPercent.toFixed(2)}%
                                                </span>
                                                <div className="h-px flex-1 bg-slate-100"></div>
                                            </motion.div>
                                        )}

                                        <motion.div 
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ 
                                                opacity: 1, 
                                                x: 0,
                                                scale: isActive ? 1.02 : 1,
                                                borderColor: isActive ? chartData[currentStep.categoryIndex].colorBase : '#f1f5f9'
                                            }}
                                            className={`relative z-10 flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-300 ${isActive ? 'bg-white shadow-xl' : 'bg-slate-50 opacity-70'}`}
                                        >
                                            <div 
                                                className={`w-3 h-3 rounded-full shrink-0 ${isActive ? 'ring-4' : ''}`}
                                                style={{ 
                                                    backgroundColor: chartData[currentStep.categoryIndex].colorBase,
                                                    boxShadow: isActive ? `0 0 0 4px ${chartData[currentStep.categoryIndex].colorBase}33` : 'none'
                                                }}
                                            ></div>
                                            
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-end mb-1">
                                                    <span className={`font-bold truncate pr-2 ${isActive ? 'text-slate-900 text-xl' : 'text-slate-600 text-lg'}`}>
                                                        {asset.name}
                                                    </span>
                                                    <span className={`font-mono font-bold whitespace-nowrap ${isActive ? 'text-3xl' : 'text-slate-400 text-lg'}`} style={{color: isActive ? chartData[currentStep.categoryIndex].colorBase : undefined}}>
                                                        {asset.percent.toFixed(2)}%
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    {/* Always show metadata tags if they exist */}
                                                    {asset.note && (
                                                        <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">
                                                            {asset.note === '波动较大' && <Activity size={10} />}
                                                            {asset.note === '海外指数' && <Globe size={10} />}
                                                            {asset.note}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            {isActive && (
                                                <motion.div 
                                                    layoutId="active-indicator"
                                                    className="absolute -left-1 top-4 bottom-4 w-1 rounded-full"
                                                    style={{ backgroundColor: chartData[currentStep.categoryIndex].colorBase }}
                                                />
                                            )}
                                        </motion.div>
                                    </React.Fragment>
                                )
                            })}
                        </div>
                    </div>
                )}
             </AnimatePresence>
          </div>

          {/* Footer Controls */}
          <div className="p-6 border-t border-slate-100 bg-white flex justify-between items-center z-20">
             <button 
                onClick={reset}
                className="p-3 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                title="Restart"
             >
                 <RefreshCcw size={20} />
             </button>

             <div className="flex items-center gap-4">
                 <button 
                    onClick={prevStep}
                    disabled={currentStepIndex === 0}
                    className="p-4 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-slate-100 text-slate-700 transition-colors"
                 >
                     <ChevronLeft size={24} />
                 </button>
                 <div className="text-sm font-mono text-slate-400 font-bold min-w-[3rem] text-center">
                    {currentStepIndex} / {steps.length - 1}
                 </div>
                 <button 
                    onClick={nextStep}
                    disabled={currentStepIndex === steps.length - 1}
                    className="p-4 rounded-full bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-white transition-all shadow-lg hover:shadow-xl hover:scale-105 active:scale-95"
                 >
                     {currentStepIndex === steps.length - 1 ? <CheckCircle2 size={24} /> : <ChevronRight size={24} />}
                 </button>
             </div>
          </div>

      </div>
    </div>
  );
};
