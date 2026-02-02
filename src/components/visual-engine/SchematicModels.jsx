import React, { useState, useEffect } from 'react';

// ==========================================
// 1. HELPER: GEOMETRY MATH ENGINE
// ==========================================

// Helper to find the center of a face (for clickable handles)
const getCentroid = (points) => {
    const x = points.reduce((acc, p) => acc + p.x, 0) / points.length;
    const y = points.reduce((acc, p) => acc + p.y, 0) / points.length;
    return { x, y };
};

const getGeometryData = (config, cx, cy, size) => {
    const { 
        shape, sides = 4, angle = 0, 
        partition_count = 0, partition_style = 'EQUAL',
        dimensions = {} 
    } = config;

    // --- A. CIRCLE ---
    if (shape === 'circle') {
        const labels = [];
        if (dimensions.radius) labels.push({ x: cx + size/2, y: cy - 10, text: dimensions.radius });
        
        if (partition_count > 0) {
            const slices = [];
            const hubX = partition_style === 'UNEQUAL' ? cx + size * 0.3 : cx;
            const hubY = partition_style === 'UNEQUAL' ? cy - size * 0.2 : cy;

            for (let i = 0; i < partition_count; i++) {
                const start = (i * 2 * Math.PI) / partition_count - Math.PI / 2;
                const end = ((i + 1) * 2 * Math.PI) / partition_count - Math.PI / 2;
                const x1 = cx + size * Math.cos(start), y1 = cy + size * Math.sin(start);
                const x2 = cx + size * Math.cos(end), y2 = cy + size * Math.sin(end);
                const d = `M ${hubX} ${hubY} L ${x1} ${y1} A ${size} ${size} 0 0 1 ${x2} ${y2} Z`;
                slices.push({ id: `slice_${i}`, path: d });
            }
            return { type: '2D_CURVE', slices, labels };
        }
        return { type: '2D_CURVE', slices: [{ id: 'shape', path: `M ${cx} ${cy} m -${size}, 0 a ${size},${size} 0 1,0 ${size*2},0 a ${size},${size} 0 1,0 -${size*2},0` }], labels };
    }

    // --- B. 3D SOLIDS (Glass Mode + Centroids) ---
    const d = size * 0.6; // Depth
    
    // 1. CUBES & RECTANGULAR PRISMS
    if (shape === 'cube' || shape === 'rectangular_prism') {
        const w = size * 1.5;
        const h = shape === 'cube' ? w : size * 2.0;
        let x = cx - w/2 - 10, y = cy - h/2 + 10;
        
        let v = [
            { id: 'v0', x: x, y: y },         { id: 'v1', x: x+w, y: y },       
            { id: 'v2', x: x+w, y: y+h },     { id: 'v3', x: x, y: y+h },       
            { id: 'v4', x: x+d, y: y-d },     { id: 'v5', x: x+w+d, y: y-d },   
            { id: 'v6', x: x+w+d, y: y+h-d }, { id: 'v7', x: x+d, y: y+h-d }    
        ];

        const rawFaces = [
            { id: 'f1', name: 'Back',   points: [v[4], v[5], v[6], v[7]] },
            { id: 'f3', name: 'Bottom', points: [v[3], v[2], v[6], v[7]] },
            { id: 'f5', name: 'Left',   points: [v[0], v[3], v[7], v[4]] },
            { id: 'f0', name: 'Front',  points: [v[0], v[1], v[2], v[3]] },
            { id: 'f2', name: 'Top',    points: [v[0], v[1], v[5], v[4]] },
            { id: 'f4', name: 'Right',  points: [v[1], v[2], v[6], v[5]] }
        ];

        // Attach Centroids for Click Handles
        const faces = rawFaces.map(f => ({ ...f, center: getCentroid(f.points) }));

        const edges = [
            { id: 'e0', p1: v[0], p2: v[1] }, { id: 'e1', p1: v[1], p2: v[2] }, { id: 'e2', p1: v[2], p2: v[3] }, { id: 'e3', p1: v[3], p2: v[0] }, 
            { id: 'e4', p1: v[0], p2: v[4] }, { id: 'e5', p1: v[1], p2: v[5] }, { id: 'e6', p1: v[2], p2: v[6] }, { id: 'e7', p1: v[3], p2: v[7], dashed: true }, 
            { id: 'e8', p1: v[4], p2: v[5] }, { id: 'e9', p1: v[5], p2: v[6] }, { id: 'e10', p1: v[6], p2: v[7], dashed: true }, { id: 'e11', p1: v[7], p2: v[4], dashed: true } 
        ];
        
        return {
            type: '3D_SOLID', vertices: v, faces, edges,
            labels: dimensions.width ? [{ x: x + w/2, y: y + h + 20, text: dimensions.width }] : []
        };
    }

    // 2. TRIANGULAR PRISM
    if (shape === 'triangular_prism') {
        const w = size * 1.5, h = size * 1.5;
        const v = [
            { id: 'v0', x: cx - w/2, y: cy + h/2 }, { id: 'v1', x: cx + w/2, y: cy + h/2 }, { id: 'v2', x: cx, y: cy - h/2 },
            { id: 'v3', x: cx - w/2 + 40, y: cy + h/2 - 30 }, { id: 'v4', x: cx + w/2 + 40, y: cy + h/2 - 30 }, { id: 'v5', x: cx + 40, y: cy - h/2 - 30 }
        ];
        
        const rawFaces = [
            { id: 'f0', name: 'Front', points: [v[0], v[1], v[2]] },
            { id: 'f1', name: 'Back',  points: [v[3], v[4], v[5]] },
            { id: 'f2', name: 'Right', points: [v[1], v[4], v[5], v[2]] },
            { id: 'f3', name: 'Left',  points: [v[0], v[3], v[5], v[2]] },
            { id: 'f4', name: 'Bottom',points: [v[0], v[1], v[4], v[3]] }
        ];
        const faces = rawFaces.map(f => ({ ...f, center: getCentroid(f.points) }));

        const edges = [
            { id: 'e0', p1: v[0], p2: v[1] }, { id: 'e1', p1: v[1], p2: v[2] }, { id: 'e2', p1: v[2], p2: v[0] },
            { id: 'e3', p1: v[3], p2: v[4], dashed: true }, { id: 'e4', p1: v[4], p2: v[5] }, { id: 'e5', p1: v[5], p2: v[3], dashed: true },
            { id: 'e6', p1: v[0], p2: v[3], dashed: true }, { id: 'e7', p1: v[1], p2: v[4] }, { id: 'e8', p1: v[2], p2: v[5] }
        ];
        return { type: '3D_SOLID', vertices: v, faces, edges, labels: [] };
    }

    // 3. PYRAMIDS
    if (shape === 'rectangular_pyramid') {
        const w = size * 1.6, h = size * 1.8;
        const x = cx - w/2, y = cy + h/2 - d/2;
        const apex = { id: 'v_apex', x: cx, y: cy - h/2 };
        const base = [
            { id: 'v0', x: x, y: y },         { id: 'v1', x: x+w, y: y },       
            { id: 'v2', x: x+w+d/2, y: y-d }, { id: 'v3', x: x+d/2, y: y-d }    
        ];
        
        const rawFaces = [ 
            { id: 'f0', name: 'Base', points: base },
            { id: 'f1', name: 'Front', points: [apex, base[0], base[1]] }, 
            { id: 'f2', name: 'Right', points: [apex, base[1], base[2]] },
            { id: 'f3', name: 'Back', points: [apex, base[2], base[3]] },
            { id: 'f4', name: 'Left', points: [apex, base[3], base[0]] }
        ];
        const faces = rawFaces.map(f => ({ ...f, center: getCentroid(f.points) }));

        const edges = [
            { id: 'e0', p1: base[0], p2: base[1] }, { id: 'e1', p1: base[1], p2: base[2], dashed: true },
            { id: 'e2', p1: base[2], p2: base[3], dashed: true }, { id: 'e3', p1: base[3], p2: base[0] }, 
            { id: 'e4', p1: apex, p2: base[0] }, { id: 'e5', p1: apex, p2: base[1] },
            { id: 'e6', p1: apex, p2: base[2], dashed: true }, { id: 'e7', p1: apex, p2: base[3], dashed: true } 
        ];
        return { type: '3D_SOLID', vertices: [apex, ...base], faces, edges, labels: [] };
    }

    // --- C. SPECIAL 3D ---
    if (['sphere', 'cone', 'cylinder'].includes(shape)) {
        return { type: '3D_SPECIAL', specialRender: shape, rx: size, ry: size * 0.3, h: size * 2, labels: [] };
    }

    // --- D. 2D POLYGONS ---
    const numSides = sides || 3;
    const vertices = [];
    const baseOffset = numSides === 4 ? Math.PI / 4 : -Math.PI / 2; 
    const totalRotation = baseOffset + (angle * Math.PI / 180);

    for (let i = 0; i < numSides; i++) {
        const theta = (i * 2 * Math.PI / numSides) + totalRotation;
        vertices.push({ id: `v${i}`, x: cx + size * Math.cos(theta), y: cy + size * Math.sin(theta) });
    }

    const labels = [];
    if (dimensions.side || dimensions.width) {
        const maxY = Math.max(...vertices.map(v => v.y));
        labels.push({ x: cx, y: maxY + 20, text: dimensions.width || dimensions.side });
    }

    const edges = vertices.map((p, i) => ({ id: `e${i}`, p1: p, p2: vertices[(i+1) % numSides] }));

    let regions = [];
    if (partition_count > 0) {
        const hubX = partition_style === 'UNEQUAL' ? cx + size * 0.4 : cx;
        const hubY = partition_style === 'UNEQUAL' ? cy - size * 0.3 : cy;
        edges.forEach((edge, i) => {
            if (i < partition_count || partition_count === numSides) {
                regions.push({ id: `slice_${i}`, points: `${hubX},${hubY} ${edge.p1.x},${edge.p1.y} ${edge.p2.x},${edge.p2.y}` });
            }
        });
    } else {
        regions.push({ id: 'f0', points: vertices.map(p => `${p.x},${p.y}`).join(' ') });
    }

    return { type: '2D_POLY', vertices, edges, regions, labels };
};

// ==========================================
// 2. MODEL: GEOMETRY SHAPE (RENDERER)
// ==========================================
export const GeometryShapeModel = ({ renderData, isInteractive, userState, setUserState, interactionRules }) => {
    const { fill = '#f0f9ff', stroke = 'black', partition_count = 0 } = renderData;
    const subMode = interactionRules?.sub_mode || (partition_count > 0 ? 'PARTITION' : 'WHOLE');
    
    const [dragStart, setDragStart] = useState(null);
    const [currentLine, setCurrentLine] = useState(null);
    const selectedParts = userState?.selectedParts || [];

    const toggle = (id, e) => {
        e?.stopPropagation();
        if (!isInteractive || subMode === 'DRAW_LINE') return;
        const isMulti = interactionRules?.multi_select ?? true;
        let newSelection = [];
        if (selectedParts.includes(id)) {
            newSelection = selectedParts.filter(x => x !== id);
        } else {
            newSelection = isMulti ? [...selectedParts, id] : [id];
        }
        setUserState({ ...userState, selectedParts: newSelection });
    };

    const handleMouseDown = (e) => {
        if (subMode !== 'DRAW_LINE') return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        setDragStart({ x: e.clientX - rect.left, y: e.clientY - rect.top, rect });
    };
    const handleMouseMove = (e) => {
        if (!dragStart) return;
        const x = e.clientX - dragStart.rect.left;
        const y = e.clientY - dragStart.rect.top;
        setCurrentLine({ x1: dragStart.x, y1: dragStart.y, x2: x, y2: y });
    };
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (dragStart && currentLine) {
                const isMulti = interactionRules?.multi_select ?? false;
                const prevLines = userState?.drawnLines || (userState?.drawnLine ? [userState.drawnLine] : []);
                const newLines = isMulti ? [...prevLines, currentLine] : [currentLine];
                setUserState({ ...userState, drawnLines: newLines, drawnLine: currentLine });
            }
            setDragStart(null);
            setCurrentLine(null);
        };
        if (dragStart) window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
    }, [dragStart, currentLine, userState, setUserState, interactionRules]);


    const geo = getGeometryData(renderData, 125, 125, 80);
    if (!geo) return null;

    const shapeStyle = subMode === 'DRAW_LINE' ? { pointerEvents: 'none' } : { cursor: 'pointer' };
    const getFill = (id, defaultFill) => selectedParts.includes(id) ? '#4338ca' : defaultFill; 
    const getOpacity = (id) => selectedParts.includes(id) ? 0.8 : 0.6; 

    return (
        <svg width="250" height="250" className={`mx-auto select-none overflow-visible ${subMode === 'DRAW_LINE' ? 'cursor-crosshair' : ''}`}
            onMouseDown={handleMouseDown} onMouseMove={handleMouseMove}>
            
            {geo.labels?.map((lbl, i) => (
                <text key={i} x={lbl.x} y={lbl.y} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#4b5563">{lbl.text}</text>
            ))}

            {geo.type === '3D_SOLID' && (
                <>
                    {/* FACES (Polygons) */}
                    {geo.faces.map(face => (
                        <polygon key={face.id} points={face.points.map(p => `${p.x},${p.y}`).join(' ')}
                            fill={getFill(face.id, fill)} 
                            fillOpacity={getOpacity(face.id)}
                            stroke={stroke} strokeWidth="1" strokeOpacity="0.4"
                            style={shapeStyle}
                            onClick={(e) => toggle(face.id, e)} 
                            className={isInteractive ? 'hover:opacity-90' : ''} />
                    ))}
                    
                    {/* EDGES (Rendered after faces, with Fat Hitbox) */}
                    {geo.edges.map(e => (
                        <g key={e.id} onClick={(evt) => toggle(e.id, evt)} style={{ cursor: 'pointer' }}>
                            {/* HIT AREA (60px Transparent) */}
                            <line x1={e.p1.x} y1={e.p1.y} x2={e.p2.x} y2={e.p2.y} 
                                  stroke="black" strokeWidth="60" strokeOpacity="0" pointerEvents="stroke" />
                            {/* VISIBLE LINE */}
                            <line x1={e.p1.x} y1={e.p1.y} x2={e.p2.x} y2={e.p2.y}
                                stroke={selectedParts.includes(e.id) ? '#4338ca' : stroke}
                                strokeWidth={selectedParts.includes(e.id) ? 4 : 2}
                                strokeDasharray={e.dashed ? "4,4" : ""} 
                                opacity={e.dashed ? 0.6 : 1}
                                pointerEvents="none" />
                        </g>
                    ))}

                    {/* VERTICES (Corners) */}
                    {geo.vertices.map(v => (
                        <g key={v.id} onClick={(e) => toggle(v.id, e)} style={{ cursor: 'pointer' }}>
                            <circle cx={v.x} cy={v.y} r={15} fill="transparent" /> 
                            <circle cx={v.x} cy={v.y} r={selectedParts.includes(v.id) ? 6 : 4}
                                fill={selectedParts.includes(v.id) ? '#ef4444' : 'white'} stroke="black" 
                                pointerEvents="none" />
                        </g>
                    ))}

                    {/* FACE HANDLES (The Fix for Overlapping Faces) */}
                    {subMode === 'FACE' && geo.faces.map(face => (
                        <g key={`handle_${face.id}`} onClick={(e) => toggle(face.id, e)} style={{ cursor: 'pointer' }}>
                            <circle cx={face.center.x} cy={face.center.y} r={12} 
                                fill={selectedParts.includes(face.id) ? '#4338ca' : 'white'} 
                                stroke="#4338ca" strokeWidth="2" 
                                className="hover:scale-110 transition-transform" />
                            {/* Optional: Add X if selected? No, color change is enough. */}
                        </g>
                    ))}
                </>
            )}

            {geo.type === '2D_POLY' && (
                <>
                    {/* REGIONS / FACES */}
                    {geo.regions.map(region => (
                        <polygon key={region.id} points={region.points}
                            fill={getFill(region.id, fill)}
                            stroke={subMode === 'PARTITION' ? stroke : 'none'}
                            style={shapeStyle}
                            onClick={(e) => toggle(region.id, e)}
                            className={isInteractive && subMode !== 'DRAW_LINE' ? 'hover:fill-indigo-100' : ''} />
                    ))}
                     {/* EDGES */}
                     {geo.edges.map(e => (
                        <g key={e.id} onClick={(evt) => toggle(e.id, evt)} style={{ cursor: 'pointer' }}>
                            <line x1={e.p1.x} y1={e.p1.y} x2={e.p2.x} y2={e.p2.y} 
                                  stroke="black" strokeWidth="60" strokeOpacity="0" pointerEvents="stroke" />
                            <line x1={e.p1.x} y1={e.p1.y} x2={e.p2.x} y2={e.p2.y} 
                                stroke={selectedParts.includes(e.id) ? '#4338ca' : stroke} 
                                strokeWidth={selectedParts.includes(e.id) ? 4 : (subMode === 'PARTITION' ? 0 : 2)} 
                                pointerEvents="none" />
                        </g>
                    ))}
                    {/* VERTICES */}
                    {geo.vertices.map(v => (
                        <g key={v.id} onClick={(e) => toggle(v.id, e)} style={{ cursor: 'pointer' }}>
                            <circle cx={v.x} cy={v.y} r={20} fill="transparent" /> 
                            <circle cx={v.x} cy={v.y} r={selectedParts.includes(v.id) ? 6 : 4} 
                                fill={selectedParts.includes(v.id) ? '#ef4444' : 'white'} stroke={stroke} 
                                pointerEvents="none" />
                        </g>
                    ))}
                </>
            )}

            {geo.type === '2D_CURVE' && geo.slices.map(slice => (
                <path key={slice.id} d={slice.path} 
                    fill={getFill(slice.id, fill)}
                    stroke={stroke} strokeWidth="2" style={shapeStyle}
                    onClick={(e) => toggle(slice.id, e)}
                    className={isInteractive && subMode !== 'DRAW_LINE' ? 'hover:fill-indigo-100' : ''} />
            ))}

            {/* SPECIAL 3D */}
            {geo.type === '3D_SPECIAL' && (
                <>
                    {geo.specialRender === 'sphere' && <circle cx={125} cy={125} r={geo.rx} fill={selectedParts.includes('shape') ? '#4338ca' : "url(#grad1)"} stroke={stroke} onClick={() => toggle('shape')} />}
                    {geo.specialRender === 'cone' && <path d={`M ${125-geo.rx} ${125+geo.h/2} A ${geo.rx} ${geo.ry} 0 0 0 ${125+geo.rx} ${125+geo.h/2} L 125 ${125-geo.h/2} Z`} fill={selectedParts.includes('shape') ? '#4338ca' : fill} stroke={stroke} onClick={() => toggle('shape')} />}
                    {geo.specialRender === 'cylinder' && (
                         <g onClick={() => toggle('shape')}>
                             <ellipse cx={125} cy={125+geo.h/2} rx={geo.rx} ry={geo.ry} fill={selectedParts.includes('shape') ? '#4338ca' : fill} stroke={stroke} />
                             <rect x={125-geo.rx} y={125-geo.h/2} width={geo.rx*2} height={geo.h} fill={selectedParts.includes('shape') ? '#4338ca' : fill} stroke="none" />
                             <line x1={125-geo.rx} y1={125-geo.h/2} x2={125-geo.rx} y2={125+geo.h/2} stroke={stroke} />
                             <line x1={125+geo.rx} y1={125-geo.h/2} x2={125+geo.rx} y2={125+geo.h/2} stroke={stroke} />
                             <ellipse cx={125} cy={125-geo.h/2} rx={geo.rx} ry={geo.ry} fill={selectedParts.includes('shape') ? '#4338ca' : fill} stroke={stroke} />
                        </g>
                    )}
                    <defs><radialGradient id="grad1" cx="30%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff"/><stop offset="100%" stopColor={fill}/></radialGradient></defs>
                </>
            )}

            {/* DRAWN LINES (UX IMPROVED: Click line to delete, No 'X' clutter) */}
            {(userState?.drawnLines || (userState?.drawnLine ? [userState.drawnLine] : [])).map((line, i) => (
                 <g key={i} 
                    onClick={(e) => {
                        e.stopPropagation();
                        if (!isInteractive) return;
                        const newLines = (userState.drawnLines || []).filter((_, idx) => idx !== i);
                        setUserState({ ...userState, drawnLines: newLines });
                    }}
                    className={isInteractive ? "group cursor-pointer" : ""}
                 >
                     {/* 1. Invisible Fat Hitbox (60px) - Makes clicking easy */}
                     <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} 
                           stroke="black" strokeWidth="60" strokeOpacity="0" pointerEvents="stroke" />
                     
                     {/* 2. Visible Line - Solid Red normally, Fades on Hover */}
                     <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} 
                           stroke="red" strokeWidth="4" 
                           className={isInteractive ? "transition-opacity group-hover:opacity-40 group-hover:stroke-red-800" : ""} 
                     />
                 </g>
            ))}
            
            {/* CURRENT DRAGGING LINE (Dashed Gray) */}
            {currentLine && (
                <line x1={currentLine.x1} y1={currentLine.y1} x2={currentLine.x2} y2={currentLine.y2} 
                      stroke="gray" strokeWidth="3" strokeDasharray="5,5" pointerEvents="none" />
            )}
        </svg>
    );
};

export const CanvasModel = ({ renderData, userState, setUserState, isInteractive, interactionRules }) => {
  const selectedIds = userState?.selectedIds || [];
  const isSelectMode = isInteractive && interactionRules?.type === 'CHOICE_SELECT';
  const handleSelect = (id) => {
      if (!isSelectMode || !id) return;
      const isMulti = interactionRules?.multi_select ?? true;
      let newSel = [];
      if (selectedIds.includes(id)) {
          newSel = selectedIds.filter(s => s !== id);
      } else {
          newSel = isMulti ? [...selectedIds, id] : [id];
      }
      setUserState({ ...userState, selectedIds: newSel });
  };
  return (
    <svg width="400" height="300" className="mx-auto select-none overflow-visible bg-white border border-gray-100 rounded" viewBox="0 0 400 300">
      {(renderData.initial_assets || []).map((asset, i) => {
        const isSelected = selectedIds.includes(asset.id);
        const style = { 
            cursor: isSelectMode && asset.id ? 'pointer' : 'default',
            opacity: isSelected ? 0.6 : 1,
            stroke: isSelected ? 'blue' : (asset.stroke || 'black'),
            strokeWidth: isSelected ? 4 : (asset.strokeWidth || 2),
            fill: asset.fill || 'none'
        };
        const onClick = () => handleSelect(asset.id);
        if (asset.type === 'circle') return <circle key={i} cx={asset.cx} cy={asset.cy} r={asset.r} style={style} onClick={onClick} />;
        if (asset.type === 'rect') return <rect key={i} x={asset.x} y={asset.y} width={asset.width} height={asset.height} style={style} onClick={onClick} />;
        if (asset.type === 'line') return <line key={i} x1={asset.x1} y1={asset.y1} x2={asset.x2} y2={asset.y2} style={style} onClick={onClick} />;
        if (asset.type === 'polygon') return <polygon key={i} points={asset.points} style={style} onClick={onClick} />;
        if (asset.type === 'path') return <path key={i} d={asset.d} style={style} onClick={onClick} />;
        return null;
      })}
    </svg>
  );
};

export const ClockFaceModel = ({ renderData }) => {
    const { initial_assets } = renderData;
    const hourHand = initial_assets?.find(a => a.variant === 'hour')?.value || 12;
    const minuteHand = initial_assets?.find(a => a.variant === 'minute')?.value || 0;
    const hAng = (hourHand % 12) * 30 + (minuteHand / 60) * 30; 
    const mAng = minuteHand * 6; 
    return (
        <svg width="200" height="200" className="mx-auto bg-white rounded-full border-4 border-gray-800 shadow-md">
            {[...Array(12)].map((_, i) => {
                const ang = i * 30 * (Math.PI / 180);
                return (
                    <g key={i}>
                        <line x1={100 + 80*Math.cos(ang)} y1={100 + 80*Math.sin(ang)} x2={100 + 90*Math.cos(ang)} y2={100 + 90*Math.sin(ang)} stroke="black" strokeWidth="2"/>
                        <text x={100 + 65*Math.cos(ang - Math.PI/2 + Math.PI/6)} y={100 + 65*Math.sin(ang - Math.PI/2 + Math.PI/6)} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="bold">{i+1}</text>
                    </g>
                );
            })}
            <line x1="100" y1="100" x2="100" y2="40" stroke="black" strokeWidth="6" strokeLinecap="round" transform={`rotate(${hAng} 100 100)`} />
            <line x1="100" y1="100" x2="100" y2="20" stroke="red" strokeWidth="4" strokeLinecap="round" transform={`rotate(${mAng} 100 100)`} />
            <circle cx="100" cy="100" r="5" fill="black" />
        </svg>
    );
};

export const RulerViewModel = ({ renderData }) => {
    const { length = 15, unit = 'cm', initial_assets = [] } = renderData;
    const object = initial_assets[0]; 
    const scale = 20;
    const rulerWidth = length * scale;
    return (
        <div className="flex flex-col items-center gap-4 p-4 overflow-x-auto">
            {object && (
                <div className="h-8 bg-blue-400 rounded-md border border-blue-600 opacity-80"
                     style={{ width: `${object.value * scale}px`, alignSelf: 'flex-start', marginLeft: '20px' }}
                />
            )}
            <svg width={rulerWidth + 40} height="60" className="bg-yellow-100 border border-yellow-600 shadow-sm">
                {[...Array(length + 1)].map((_, i) => (
                    <g key={i} transform={`translate(${20 + i * scale}, 0)`}>
                        <line x1="0" y1="0" x2="0" y2="30" stroke="black" strokeWidth="1" />
                        <text x="0" y="45" textAnchor="middle" fontSize="12">{i}</text>
                        {i < length && <line x1={scale/2} y1="0" x2={scale/2} y2="15" stroke="gray" strokeWidth="1" />}
                    </g>
                ))}
                <text x={rulerWidth + 30} y="30" fontSize="12" fontWeight="bold">{unit}</text>
            </svg>
        </div>
    );
};

export const NumberLineModel = ({ renderData }) => {
    const { range_min = 0, range_max = 10, initial_assets = [] } = renderData;
    const range = range_max - range_min;
    const width = 400;
    const stepPx = width / range;
    const getX = (val) => (val - range_min) * stepPx;
    return (
        <svg width={width + 50} height="120" className="mx-auto overflow-visible select-none">
            <line x1="10" y1="80" x2={width + 10} y2="80" stroke="black" strokeWidth="2" markerEnd="url(#arrow)" markerStart="url(#arrow)" />
            {[...Array(range + 1)].map((_, i) => {
                const val = range_min + i;
                const x = 10 + i * stepPx;
                return (
                    <g key={i}>
                        <line x1={x} y1="75" x2={x} y2="85" stroke="black" strokeWidth="2" />
                        <text x={x} y="105" textAnchor="middle" fontSize="12">{val}</text>
                    </g>
                );
            })}
            {initial_assets.map((asset, i) => {
                if (asset.type === 'point_marker') {
                    return (
                        <g key={i}>
                            <circle cx={10 + getX(asset.value)} cy="80" r="6" fill="red" />
                            {asset.label && <text x={10 + getX(asset.value)} y="60" textAnchor="middle" fontWeight="bold" fill="red">{asset.label}</text>}
                        </g>
                    );
                }
                if (asset.type === 'jump_arc') {
                    const sx = 10 + getX(asset.start_value);
                    const ex = 10 + getX(asset.end_value);
                    const h = Math.abs(ex - sx) * 0.5;
                    const path = `M ${sx} 80 Q ${(sx+ex)/2} ${80 - h} ${ex} 80`;
                    return (
                        <g key={i}>
                             <path d={path} fill="none" stroke="blue" strokeWidth="2" markerEnd="url(#arrow-blue)"/>
                             <text x={(sx+ex)/2} y={80 - h - 5} textAnchor="middle" fill="blue" fontSize="12">{asset.label}</text>
                        </g>
                    );
                }
                return null;
            })}
            <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L9,3 z" fill="#000" /></marker>
                <marker id="arrow-blue" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L9,3 z" fill="blue" /></marker>
            </defs>
        </svg>
    );
};

export const GridModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const { rows = 5, cols = 5 } = renderData;
    const selectedCells = userState?.selectedCells || [];
    const toggle = (r, c) => {
        if (!isInteractive) return;
        const id = `${r},${c}`;
        const newSel = selectedCells.includes(id) ? selectedCells.filter(x => x !== id) : [...selectedCells, id];
        setUserState({ ...userState, selectedCells: newSel });
    };
    return (
        <div className="flex flex-col gap-1 mx-auto bg-gray-300 p-1 border border-gray-400 inline-block">
            {[...Array(rows)].map((_, r) => (
                <div key={r} className="flex gap-1">
                    {[...Array(cols)].map((_, c) => {
                        const isSel = selectedCells.includes(`${r},${c}`);
                        return (
                            <div key={c} onClick={() => toggle(r, c)}
                                className={`w-10 h-10 border border-gray-400 flex items-center justify-center
                                ${isSel ? 'bg-indigo-500' : 'bg-white'} 
                                ${isInteractive ? 'cursor-pointer hover:bg-indigo-100' : ''}`}
                            />
                        );
                    })}
                </div>
            ))}
        </div>
    );
};

export const FractionModel = ({ renderData, userState, setUserState, isInteractive }) => {
    const { type = 'circle', partitions = 4, is_unequal = false } = renderData;
    const selected = userState?.selectedParts || [];
    const toggle = (i) => {
        if (!isInteractive) return;
        setUserState({ ...userState, selectedParts: selected.includes(i) ? selected.filter(x => x !== i) : [...selected, i] });
    };
    if (type === 'rect') {
        return (
            <div className="flex border-2 border-black w-64 h-16 mx-auto bg-white">
                {[...Array(partitions)].map((_, i) => (
                    <div key={i} onClick={() => toggle(i)}
                        className={`flex-1 border-r border-black last:border-0 ${selected.includes(i) ? 'bg-blue-300' : 'bg-white'} ${isInteractive ? 'cursor-pointer hover:bg-blue-50' : ''}`}
                    />
                ))}
            </div>
        );
    }
    return <GeometryShapeModel renderData={{ shape: 'circle', partition_count: partitions, partition_style: is_unequal ? 'UNEQUAL' : 'EQUAL' }} isInteractive={isInteractive} userState={userState} setUserState={setUserState} interactionRules={{ sub_mode: 'PARTITION' }} />;
};