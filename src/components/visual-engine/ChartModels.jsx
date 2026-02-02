import React from 'react';

// ==========================================
// 1. BAR GRAPH MODEL (Starts at 0 in Interactive Mode)
// ==========================================
export const BarGraphModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const { 
        categories = [], 
        axis_config = { min: 0, max: 10, step: 1 } 
    } = renderData;

    // LOGIC FIX: 
    // If Interactive: Start at 0 (or userState). 
    // If Static: Show the full answer (renderData).
    const activeValues = isInteractive 
        ? (userState || categories.reduce((acc, cat) => ({ ...acc, [cat.label]: 0 }), {}))
        : categories.reduce((acc, cat) => ({ ...acc, [cat.label]: cat.value }), {});

    const { min, max, step } = axis_config;
    const range = max - min;

    const getPct = (val) => {
        if (typeof val !== 'number') return 0;
        return Math.max(0, Math.min(100, ((val - min) / range) * 100));
    };

    const handleBarClick = (label, e) => {
        if (!isInteractive) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const clickY = e.clientY - rect.top; 
        const heightPx = rect.height; 
        const pctFromBottom = 1 - (clickY / heightPx);
        const rawValue = min + (pctFromBottom * range);
        const snappedValue = Math.round(rawValue / step) * step;
        const finalValue = Math.max(min, Math.min(max, snappedValue));
        
        setUserState({ ...activeValues, [label]: finalValue });
    };

    const ticks = [];
    for (let i = min; i <= max; i += step) {
        ticks.push(i);
    }

    return (
        <div className="flex flex-row gap-4 p-6 w-full h-full select-none bg-white" style={{ height: '300px' }}>
            
            {/* Y-AXIS */}
            <div className="relative h-full w-12 border-r border-transparent mr-2">
                {ticks.map((t) => (
                    <span 
                        key={t} 
                        className="absolute right-0 text-xl font-bold text-gray-700 leading-none transform translate-y-1/2"
                        style={{ bottom: `${getPct(t)}%` }} 
                    >
                        {t}
                    </span>
                ))}
            </div>

            {/* CHART AREA */}
            <div className="flex-1 h-full border-l-2 border-b-2 border-gray-800 relative mb-12">
                {/* 1. HIGH-CONTRAST GRID LINES */}
                <div className="absolute inset-0 pointer-events-none z-0">
                     {ticks.map((t) => (
                        <div 
                            key={t} 
                            className="absolute w-full border-t-2 border-dashed border-gray-300 opacity-75"
                            style={{ bottom: `${getPct(t)}%` }} 
                        ></div>
                     ))}
                </div>

                {/* Bars */}
                <div className="absolute inset-0 flex items-end justify-around px-4 z-10">
                    {categories.map((cat, i) => {
                        const currentVal = activeValues[cat.label] ?? 0;
                        const heightPct = getPct(currentVal);
                        
                        return (
                            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full relative group mx-2">
                                {/* CLICK AREA (Always visible hover hint) */}
                                <div 
                                    className={`absolute inset-0 z-20 rounded-t-sm transition-colors ${isInteractive ? 'cursor-pointer hover:bg-gray-100/50' : ''}`}
                                    onClick={(e) => handleBarClick(cat.label, e)}
                                ></div>

                                {/* THE BAR */}
                                <div 
                                    className={`w-full transition-all duration-200 rounded-t-sm shadow-sm relative pointer-events-none border-x border-t border-black/10
                                        ${isInteractive ? 'bg-indigo-500' : 'bg-blue-500'} 
                                        ${currentVal === 0 ? 'opacity-0' : 'opacity-100'} 
                                    `}
                                    style={{ height: `${heightPct}%` }}
                                ></div>

                                {/* "Ghost" Bar for 0 value hint */}
                                {isInteractive && currentVal === 0 && (
                                    <div className="absolute bottom-0 w-full h-1 bg-gray-300 rounded-t-sm pointer-events-none"></div>
                                )}
                                
                                {/* X-AXIS LABEL */}
                                <span className="absolute -bottom-10 text-base font-bold text-gray-800 w-full text-center truncate leading-tight">
                                    {cat.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

// ==========================================
// 2. PICTURE GRAPH MODEL (Starts at 0)
// ==========================================
export const PictureGraphModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const { categories = [], icon_map = {} } = renderData;

    // LOGIC FIX: Start empty if interactive
    const activeValues = isInteractive 
        ? (userState || categories.reduce((acc, cat) => ({ ...acc, [cat.label]: 0 }), {}))
        : categories.reduce((acc, cat) => ({ ...acc, [cat.label]: cat.value }), {});

    const handleToggle = (label, index) => {
        if (!isInteractive) return;
        const currentCount = activeValues[label] || 0;
        let newCount = index + 1;
        if (index + 1 === currentCount) newCount = index; 
        setUserState({ ...activeValues, [label]: newCount });
    };

    const getIcon = (label) => {
        if (icon_map[label]) return icon_map[label];
        const lower = label.toLowerCase();
        if (lower.includes("car") || lower.includes("bus") || lower.includes("truck")) return "🚗";
        if (lower.includes("apple")) return "🍎";
        if (lower.includes("banana")) return "🍌";
        if (lower.includes("orange")) return "🍊";
        if (lower.includes("grape")) return "🍇";
        if (lower.includes("dog") || lower.includes("puppy")) return "🐶";
        if (lower.includes("cat") || lower.includes("kitten")) return "🐱";
        if (lower.includes("bird")) return "🐦";
        if (lower.includes("fish")) return "🐟";
        if (lower.includes("star")) return "⭐";
        if (lower.includes("heart")) return "❤️";
        if (lower.includes("book")) return "📚";
        if (lower.includes("pencil")) return "✏️";
        if (lower.includes("ball") || lower.includes("sport") || lower.includes("soccer")) return "⚽";
        return "🔵"; 
    };

    return (
        <div className="flex flex-col gap-4 w-full h-full p-6 bg-white select-none overflow-y-auto" style={{ height: '300px' }}>
            <h3 className="text-center font-bold text-xl mb-2">{renderData.title || "Picture Graph"}</h3>
            {categories.map((cat, i) => {
                const count = activeValues[cat.label] ?? 0;
                const icon = getIcon(cat.label);
                return (
                    <div key={i} className="flex items-center border-b border-gray-200 py-2 last:border-0">
                        <div className="w-32 font-bold text-lg text-gray-800 text-right pr-4 border-r-2 border-gray-300">
                            {cat.label}
                        </div>
                        <div className="flex-1 flex flex-wrap gap-2 pl-4">
                            {[...Array(10)].map((_, slotIdx) => {
                                const isActive = slotIdx < count;
                                return (
                                    <div 
                                        key={slotIdx}
                                        onClick={() => handleToggle(cat.label, slotIdx)}
                                        className={`
                                            text-3xl transition-all transform duration-150
                                            ${isInteractive ? 'cursor-pointer hover:scale-110 active:scale-95' : ''}
                                            ${isActive ? 'opacity-100 scale-100' : 'opacity-10 scale-75 grayscale blur-[1px]'}
                                        `}
                                    >
                                        {icon}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

// ==========================================
// 3. LINE PLOT MODEL (Starts Empty)
// ==========================================
export const LinePlotModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const axis = renderData.axis_config || { min: 0, max: 10, step: 1 };
    
    // LOGIC FIX: Start empty if interactive
    const points = isInteractive 
        ? (userState?.points || []) 
        : (renderData.points || []);

    const getFreq = (val) => points.filter(p => p === val).length;

    const togglePoint = (val) => {
        if (!isInteractive) return;
        const count = getFreq(val);
        const nextCount = count >= 6 ? 0 : count + 1;
        
        let newPoints = points.filter(p => p !== val);
        for (let k = 0; k < nextCount; k++) newPoints.push(val);
        
        setUserState({ ...userState, points: newPoints });
    };

    const labels = [];
    for (let i = axis.min; i <= axis.max; i += axis.step) labels.push(i);

    return (
        <div className="flex flex-col w-full h-[300px] p-4 bg-white select-none">
            <div className="flex-1 flex items-end border-b-2 border-black pb-2">
                {labels.map(val => (
                    <div 
                        key={val} 
                        onClick={() => togglePoint(val)} 
                        className={`
                            flex-1 flex flex-col-reverse items-center gap-1 h-full transition-colors 
                            ${isInteractive ? 'cursor-pointer hover:bg-blue-50 border-x border-transparent hover:border-blue-100' : ''}
                        `}
                    >
                        {[...Array(getFreq(val))].map((_, i) => (
                            <div key={i} className="font-bold text-blue-600 text-2xl leading-none">X</div>
                        ))}
                        {/* Interactive Hint: Show ghost + when empty */}
                        {isInteractive && getFreq(val) === 0 && (
                            <div className="text-gray-200 text-2xl opacity-0 hover:opacity-100 transition-opacity">+</div>
                        )}
                    </div>
                ))}
            </div>
            <div className="flex w-full mt-4">
                {labels.map(val => (
                    <div key={val} className="flex-1 text-center text-xl font-bold text-gray-800">
                        {val}
                    </div>
                ))}
            </div>
        </div>
    );
};

// ==========================================
// 4. TALLY CHART MODEL (Now Interactive!)
// ==========================================
export const TallyChartModel = ({ renderData, userState, setUserState, isInteractive }) => {
    
    const { categories = [] } = renderData;

    // LOGIC FIX: Interactive State Support
    const activeValues = isInteractive 
        ? (userState || categories.reduce((acc, cat) => ({ ...acc, [cat.label]: 0 }), {}))
        : categories.reduce((acc, cat) => ({ ...acc, [cat.label]: cat.value }), {});

    const handleIncrement = (label) => {
        if (!isInteractive) return;
        const current = activeValues[label] || 0;
        // Cycle: 0 -> 1 ... -> 15 -> 0 (Max reasonable tallies)
        const next = current >= 15 ? 0 : current + 1;
        setUserState({ ...activeValues, [label]: next });
    };

    const renderTally = (n) => {
        const groups = Math.floor(n/5);
        const rem = n%5;
        return (
            <div className="flex flex-wrap gap-3 items-center min-h-[32px]">
                {[...Array(groups)].map((_, i) => (
                    <div key={i} className="relative tracking-widest text-2xl font-mono text-indigo-700">
                        ||||<span className="absolute left-0 top-1/2 w-full h-0.5 bg-black -rotate-12 origin-center transform scale-x-110"></span>
                    </div>
                ))}
                <span className="tracking-widest text-2xl font-mono text-indigo-700">{"|".repeat(rem)}</span>
                
                {/* Ghost Hint */}
                {n === 0 && <span className="text-gray-200 text-2xl font-mono opacity-50">|</span>}
            </div>
        );
    };

    return (
        <div className="w-full h-[300px] flex items-center justify-center p-4 bg-white overflow-y-auto">
            <div className="border-2 border-black w-full max-w-md shadow-lg select-none">
                <div className="bg-gray-100 border-b-2 border-black p-2 text-center font-bold text-xl">
                    {renderData.title || "Tally Chart"}
                </div>
                {categories.map((c, i) => (
                    <div 
                        key={i} 
                        onClick={() => handleIncrement(c.label)}
                        className={`flex border-b border-black last:border-0 min-h-[60px] transition-colors
                             ${isInteractive ? 'cursor-pointer hover:bg-yellow-50 active:bg-yellow-100' : ''}`}
                    >
                        <div className="p-3 border-r border-black font-bold w-1/3 flex items-center bg-gray-50 text-lg">
                            {c.label}
                        </div>
                        <div className="p-3 w-2/3 flex items-center">
                            {renderTally(activeValues[c.label] ?? 0)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// ==========================================
// 5. HUNDREDS CHART (Standard)
// ==========================================
export const HundredsChartModel = ({ userState, setUserState, isInteractive }) => {
    const selected = userState || []; 
    const toggle = (n) => {
        if(!isInteractive) return;
        setUserState(selected.includes(n) ? selected.filter(x=>x!==n) : [...selected, n]);
    };
    return (
        <div className="w-full h-[300px] flex items-center justify-center bg-gray-50 p-4">
            <div className="grid grid-cols-10 gap-px bg-gray-400 border-2 border-gray-600 shadow-sm">
                {[...Array(100)].map((_, i) => (
                    <div key={i} onClick={() => toggle(i+1)} 
                         className={`w-8 h-8 flex items-center justify-center bg-white text-sm ${selected.includes(i+1)?'!bg-yellow-300 font-bold':''} ${isInteractive?'cursor-pointer hover:bg-gray-100':''}`}>
                        {i+1}
                    </div>
                ))}
            </div>
        </div>
    );
};