import React, { useState, useEffect } from 'react';
import { MODEL_TYPES } from './constants';

export const ManipulativeWrapper = ({ modelType, renderData, userState, setUserState, interactionRules, isInteractive }) => {
    
    // --- 1. LOCAL ASSET MANAGEMENT ---
    const [allAssets, setAllAssets] = useState(renderData.initial_assets || []);

    useEffect(() => {
        setAllAssets(renderData.initial_assets || []);
    }, [renderData.initial_assets]);

    // --- HELPER: NORMALIZE TEXT ---
    const normalize = (s) => s?.toLowerCase().trim() || "";

    // --- 2. ASSET FACTORY ---
    const renderAsset = (asset) => {
        if (!asset) return null;
        const styleBase = `shadow-sm flex items-center justify-center select-none transition-transform 
            ${isInteractive ? 'cursor-grab active:cursor-grabbing hover:scale-110 z-10' : 'cursor-default'}`;
        
        let content = null;

        if (asset.type === 'base_ten_block') {
            if (asset.variant === 'cube') {
                content = <div className={`${styleBase} w-6 h-6 bg-yellow-400 border border-yellow-600 shadow-sm`} title="One"></div>;
            }
            if (asset.variant === 'rod') {
                content = (
                    <div className={`${styleBase} w-6 h-24 bg-green-500 border-2 border-green-700 flex flex-col shadow-md`} title="Ten">
                        {[...Array(10)].map((_, i) => (
                            <div key={i} className="flex-1 w-full border-b border-green-800/40 last:border-0"></div>
                        ))}
                    </div>
                );
            }
        }
        else if (asset.type === 'counter_chip') {
            const bg = asset.color === 'red' ? 'bg-red-500' : asset.color === 'blue' ? 'bg-blue-500' : 'bg-green-500';
            content = <div className={`${styleBase} w-10 h-10 rounded-full border-2 border-white/40 ${bg} shadow-md`}></div>;
        }
        else if (asset.type === 'currency_item') {
             content = <div className={`${styleBase} w-8 h-8 bg-orange-400 rounded-full border-2 border-orange-600`}>¢</div>
        }

        return (
            <div 
                key={asset.id} 
                draggable={isInteractive} 
                onDragStart={(e) => isInteractive && e.dataTransfer.setData("asset_id", asset.id)} 
                className="inline-block m-1"
            >
                {content}
            </div>
        );
    };

    // --- 3. DROP LOGIC ---
    const onDrop = (e, targetZoneId) => {
        if (!isInteractive) return;
        e.preventDefault();
        const draggedId = e.dataTransfer.getData("asset_id");
        const draggedAsset = allAssets.find(a => a.id === draggedId);

        if (!draggedAsset) return;

        // HELPER: Map Zone ID back to Column Name (e.g., "col_ones" -> "Ones")
        const targetColName = (renderData.columns || []).find(c => `col_${c.toLowerCase()}` === targetZoneId) || 'Ones';

        const isRod = draggedAsset.type === 'base_ten_block' && draggedAsset.variant === 'rod';
        const isCube = draggedAsset.type === 'base_ten_block' && draggedAsset.variant === 'cube';
        const isTargetTens = targetZoneId.toLowerCase().includes('ten');
        const isTargetOnes = targetZoneId.toLowerCase().includes('one');

        // RULE: Reject Cubes in Tens Column
        if (isCube && isTargetTens) return;

        // --- PREPARE THE DROP STATE ---
        const currentDrops = { ...userState?.droppedItems } || {};

        // Hydrate target zone if empty
        if (targetZoneId !== 'bank' && !currentDrops[targetZoneId]) {
            currentDrops[targetZoneId] = allAssets.filter(a => {
                const zone = a.zone || a.column;
                if (zone) return normalize(zone) === normalize(targetColName);
                if (!zone && targetColName === 'Ones') return true; 
                return false;
            }).map(a => a.id);
        }

        // --- CASE: RETURN TO BANK (Bi-Directional Drag) ---
        if (targetZoneId === 'bank') {
            // Remove the item from ANY drop zone it might be in
            Object.keys(currentDrops).forEach(k => {
                if (currentDrops[k]) currentDrops[k] = currentDrops[k].filter(id => id !== draggedId);
            });
            setUserState({ droppedItems: currentDrops });
            return;
        }

        // --- CASE: DECOMPOSITION (Ten -> Ones) ---
        if (isRod && isTargetOnes) {
            const newCubes = Array.from({ length: 10 }).map((_, i) => ({
                id: `${draggedId}_broken_${Date.now()}_${i}`,
                type: 'base_ten_block',
                variant: 'cube',
                color: 'yellow',
                column: 'Ones'
            }));

            // Replace Rod with Cubes
            const updatedAssets = [
                ...allAssets.filter(a => a.id !== draggedId), 
                ...newCubes
            ];
            setAllAssets(updatedAssets);

            // Remove Rod from old zones
            Object.keys(currentDrops).forEach(k => {
                if (currentDrops[k]) currentDrops[k] = currentDrops[k].filter(id => id !== draggedId);
            });

            // Add Cubes to Target
            currentDrops[targetZoneId] = [
                ...currentDrops[targetZoneId],
                ...newCubes.map(c => c.id)
            ];

            setUserState({ droppedItems: currentDrops });
            return;
        }

        // --- CASE: STANDARD MOVE ---
        // Remove from old zone
        Object.keys(currentDrops).forEach(k => {
            if (currentDrops[k]) currentDrops[k] = currentDrops[k].filter(id => id !== draggedId);
        });

        // Add to new zone
        if (!currentDrops[targetZoneId].includes(draggedId)) {
            currentDrops[targetZoneId].push(draggedId);
        }
        
        setUserState({ droppedItems: currentDrops });
    };

    // --- 4. RENDER HELPER ---
    const getItemsForZone = (colName) => {
        const zoneKey = `col_${colName.toLowerCase()}`;
        
        if (userState?.droppedItems?.[zoneKey]) {
            return userState.droppedItems[zoneKey];
        }

        return allAssets
            .filter(a => {
                const target = a.zone || a.column;
                if (target) return normalize(target) === normalize(colName);
                if (!target && colName === 'Ones') return true; 
                return false;
            })
            .map(a => a.id);
    };

    const allZoneItemIds = (renderData.columns || []).flatMap(col => getItemsForZone(col));
    const genericDroppedIds = Object.values(userState?.droppedItems || {}).flat();
    const bankItems = allAssets.filter(a => !allZoneItemIds.includes(a.id) && !genericDroppedIds.includes(a.id));

    // --- RENDERER SELECTION ---

    // 1. PLACE VALUE MAT (Specific Layout)
    if (modelType === MODEL_TYPES.PLACE_VALUE_MAT) {
        return (
            <div className="flex border-4 border-gray-800 rounded-lg overflow-hidden bg-white shadow-lg flex-1 select-none">
                {(renderData.columns || ['Tens','Ones']).map(col => {
                    const zoneId = `col_${col.toLowerCase()}`;
                    const itemIds = getItemsForZone(col);
                    
                    return (
                        <div 
                            key={zoneId} 
                            onDragOver={e => e.preventDefault()} 
                            onDrop={e => onDrop(e, zoneId)} 
                            className="flex-1 min-h-[250px] border-r-4 border-gray-800 last:border-0 flex flex-col"
                        >
                            <div className="text-center font-bold border-b-4 border-gray-800 py-2 bg-gray-50 uppercase tracking-widest text-sm text-gray-600">
                                {col}
                            </div>
                            <div className="flex-1 p-4 flex flex-wrap content-start gap-2 bg-slate-50/50 overflow-y-auto">
                                {itemIds.map(id => renderAsset(allAssets.find(a => a.id === id)))}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    // 2. STATIC DISPLAY (For Grid/Scatter when Mode = NONE)
    if (!isInteractive) {
        // DETECT GRID PREFERENCE
        const isGrid = modelType === MODEL_TYPES.GRID_LAYOUT;
        
        // CSS GRID LOGIC
        // If it's a Grid Layout, enforce strict columns (5 or 10).
        // If it's Scatter, keep the loose "flex-wrap" pile.
        
        let containerClass = "w-full h-full p-6 border-2 border-gray-200 bg-slate-50 rounded-xl shadow-sm select-none flex flex-wrap gap-4 justify-center items-center content-center"; // Default Scatter
        
        if (isGrid) {
            const count = allAssets.length;
            // Rule: Small counts (<=20) -> 5 per row. Large counts -> 10 per row.
            const cols = count > 20 ? 'grid-cols-10' : 'grid-cols-5';
            containerClass = `w-full h-full p-6 border-2 border-gray-200 bg-slate-50 rounded-xl shadow-sm select-none grid ${cols} gap-2 place-items-center content-center`;
        }

        return (
            <div className={containerClass}>
                 {allAssets.map(renderAsset)}
            </div>
        );
    }

    // 3. INTERACTIVE GENERIC (For Grid/Scatter when Mode = DRAG)
    
    // --- GRID CALCULATION START ---
    const isGrid = modelType === MODEL_TYPES.GRID_LAYOUT;
    let targetContainerClass = "min-h-[200px] flex-1 border-2 border-blue-300 bg-blue-50 rounded-xl p-4 shadow-sm select-none";
    
    if (isGrid) {
        // Enforce 5 or 10 columns for Grid Layouts
        const count = allAssets.length;
        const cols = count > 20 ? 'grid-cols-10' : 'grid-cols-5';
        targetContainerClass += ` grid ${cols} gap-2 place-content-start`;
    } else {
        // Default Scatter: Loose flex packing
        targetContainerClass += " flex flex-wrap gap-4 content-start";
    }
    // --- GRID CALCULATION END ---

    return (
        <div className="flex flex-col gap-4 w-full h-full select-none">
            {/* BANK (Source) */}
            <div 
                onDragOver={e => e.preventDefault()} 
                onDrop={e => onDrop(e, 'bank')} 
                className="bg-gray-100 p-3 rounded-lg min-h-[80px] flex flex-wrap gap-2 border-dashed border-2 border-gray-300 shadow-inner"
            >
                {bankItems.length === 0 && <span className="text-xs text-gray-400 font-bold m-auto">Bank Empty</span>}
                {bankItems.map(renderAsset)}
            </div>

            {/* TARGET (Drop Zone) - Now with Grid Support */}
            <div 
                onDragOver={e => e.preventDefault()} 
                onDrop={e => onDrop(e, 'main')} 
                className={targetContainerClass}
            >
                 {genericDroppedIds.length === 0 && <span className="text-xs text-blue-300 font-bold col-span-full m-auto">Drop Here</span>}
                 {(userState?.droppedItems?.['main'] || []).map(id => renderAsset(allAssets.find(a => a.id === id)))}
            </div>
        </div>
    );
};