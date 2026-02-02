import React from 'react';

// --- HELPER: Draggable Chip ---
const Chip = ({ color, isDraggable, onDragStart, id }) => {
    const bgColors = {
        red: 'bg-red-500',
        blue: 'bg-blue-500',
        yellow: 'bg-yellow-400',
        green: 'bg-green-500',
    };
    
    return (
        <div 
            draggable={isDraggable}
            onDragStart={(e) => isDraggable && onDragStart(e, id)}
            className={`w-8 h-8 rounded-full shadow-sm border border-black/20 ${bgColors[color] || 'bg-red-500'} 
            ${isDraggable ? 'cursor-grab active:cursor-grabbing hover:scale-110 transition-transform' : ''}`}
        />
    );
};

// --- HELPER: Simple Static Grid (For "Separate" Mode) ---
const StaticTenFrame = ({ count, color, label }) => (
    <div className="flex flex-col items-center gap-2">
        <div className="grid grid-cols-5 gap-2 bg-gray-200 p-3 rounded-lg border-2 border-gray-400 shadow-inner">
            {[...Array(10)].map((_, i) => (
                <div key={i} className="w-10 h-10 rounded-full border border-black/10 bg-white flex items-center justify-center shadow-sm">
                    {i < count && <Chip color={color} isDraggable={false} />}
                </div>
            ))}
        </div>
        {label && <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{label}</span>}
    </div>
);

export const TenFrameModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const { 
        value = 0, // Initial chips in frame (Anchor)
        secondary_value = 0, // Chips outside (Addends)
        primary_color = "red", 
        secondary_color = "blue",
        layout_mode = "INTEGRATED" // Default to the interactive view
    } = renderData;

    // --- CASE 1: SEPARATE LAYOUT (Static Comparison / Addition) ---
    // Used when the question is "What is 8 + 6?" or "Which is more?"
    if (layout_mode === "SEPARATE") {
        return (
            <div className="flex gap-6 items-center justify-center p-4">
                <StaticTenFrame count={value} color={primary_color} />
                <div className="text-3xl font-black text-gray-300">+</div>
                <StaticTenFrame count={secondary_value} color={secondary_color} />
            </div>
        );
    }

    // --- CASE 2: INTEGRATED LAYOUT (Interactive Strategies) ---
    // Used for "Make Ten", "Decompose", etc.

    // State Tracking
    const addedCount = userState?.addedCount || 0;
    const currentFrameCount = Math.min(10, value + addedCount);
    const currentLooseCount = Math.max(0, secondary_value - addedCount);

    // Handlers
    const handleDragStart = (e, type) => {
        e.dataTransfer.setData("type", type);
    };

    const handleDropInFrame = (e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("type");
        if (type === "loose" && currentFrameCount < 10) {
            setUserState({ ...userState, addedCount: addedCount + 1 });
        }
    };

    const handleDropOutside = (e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("type");
        if (type === "added_chip" && addedCount > 0) {
            setUserState({ ...userState, addedCount: addedCount - 1 });
        }
    };

    return (
        <div className="flex gap-8 items-start justify-center select-none">
            
            {/* FRAME (Target) */}
            <div 
                className="flex flex-col items-center gap-2"
                onDragOver={(e) => isInteractive && e.preventDefault()} 
                onDrop={(e) => isInteractive && handleDropInFrame(e)}
            >
                <div className={`grid grid-cols-5 gap-2 bg-gray-200 p-3 rounded-lg border-2 shadow-inner ${isInteractive ? 'border-indigo-300' : 'border-gray-400'}`}>
                    {[...Array(10)].map((_, i) => {
                        const isAnchor = i < value; 
                        const isAdded = i >= value && i < currentFrameCount;
                        const isEmpty = i >= currentFrameCount;

                        return (
                            <div key={i} className={`w-10 h-10 rounded-full border border-black/10 bg-white flex items-center justify-center shadow-sm ${isEmpty && isInteractive ? 'bg-indigo-50' : ''}`}>
                                {isAnchor && <Chip color={primary_color} isDraggable={false} />}
                                {isAdded && (
                                    <Chip 
                                        color={secondary_color} 
                                        isDraggable={isInteractive} 
                                        onDragStart={(e) => handleDragStart(e, "added_chip")} 
                                        id={`added_${i}`}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Frame ({currentFrameCount})</span>
            </div>

            {/* PILE (Source) */}
            {secondary_value > 0 && (
                <div 
                    className="flex flex-col items-center gap-2"
                    onDragOver={(e) => isInteractive && e.preventDefault()} 
                    onDrop={(e) => isInteractive && handleDropOutside(e)}
                >
                    <div className="flex flex-wrap w-32 gap-2 p-3 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 min-h-[120px] content-start justify-center">
                        {[...Array(currentLooseCount)].map((_, i) => (
                            <Chip 
                                key={i}
                                color={secondary_color}
                                isDraggable={isInteractive}
                                onDragStart={(e) => handleDragStart(e, "loose")}
                                id={`loose_${i}`}
                            />
                        ))}
                        {currentLooseCount === 0 && (
                            <span className="text-xs text-gray-300 font-bold self-center mt-8">Empty</span>
                        )}
                    </div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">Waiting ({currentLooseCount})</span>
                </div>
            )}
        </div>
    );
};