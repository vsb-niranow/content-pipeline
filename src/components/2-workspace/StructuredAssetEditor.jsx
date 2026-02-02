import React, { useState, useEffect } from 'react';

// --- ICONS ---
const IconLeft = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>;
const IconRight = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>;

// --- HELPER: SAFE RENDERER ---
// Recursively converts any value to a render-safe string or element
const safeRender = (val) => {
    if (val === null || val === undefined) return "";
    if (typeof val === 'string' || typeof val === 'number') return val;
    if (typeof val === 'boolean') return val ? "true" : "false";
    if (Array.isArray(val)) return val.map(v => safeRender(v)).join(", ");
    if (typeof val === 'object') return JSON.stringify(val); // Last resort for raw objects
    return String(val);
};

// --- SUB-COMPONENT: DECK EDITOR ---
const DeckEditor = ({ slides, onChange, label }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Safety check for empty decks
  if (!slides || !Array.isArray(slides) || slides.length === 0) {
    return <div className="text-gray-400 italic p-6 text-center border-2 border-dashed border-gray-200 rounded-xl">No content generated for this view.</div>;
  }

  const currentSlide = slides[currentIndex] || {};
  
  // Robust Title Resolver (Fixes the object crash if LLM hallucinates object in title)
  const resolveTitle = () => {
     const t = currentSlide._title || currentSlide.title || currentSlide.headline || currentSlide.slide_title;
     return safeRender(t) || `Slide ${currentIndex + 1}`;
  };

  const displayTitle = resolveTitle();

  return (
    <div className="flex flex-col h-full animate-fadeIn">
        
        {/* 1. CAROUSEL CONTROLS */}
        <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200 shadow-sm shrink-0 mb-4">
            <button 
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 disabled:opacity-30 transition-all"
            >
                <IconLeft />
            </button>
            
            <div className="flex flex-col items-center">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{label} DECK</span>
                <span className="text-sm font-bold text-gray-700">Slide {currentIndex + 1} of {slides.length}</span>
            </div>

            <button 
                onClick={() => setCurrentIndex(prev => Math.min(slides.length - 1, prev + 1))}
                disabled={currentIndex === slides.length - 1}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 disabled:opacity-30 transition-all"
            >
                <IconRight />
            </button>
        </div>

        {/* 2. SLIDE CONTENT CARD */}
        <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden flex flex-col min-h-0">
            
            {/* Slide Header */}
            <div className="bg-slate-50 px-6 py-4 border-b border-gray-200 shrink-0">
                <div className="flex justify-between items-center mb-1">
                   <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide">
                       {safeRender(currentSlide.slide_type || "SLIDE CONTENT")}
                   </span>
                   {currentSlide.error_tag_id && (
                       <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold border border-red-200">
                           Error ID: {safeRender(currentSlide.error_tag_id)}
                       </span>
                   )}
                </div>
                <h3 className="text-lg font-bold text-gray-800">{displayTitle}</h3>
            </div>

            {/* Slide Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {Object.entries(currentSlide).map(([k, v]) => {
                    // FILTERING:
                    // 1. Skip internal keys (_title)
                    // 2. Skip keys used in header (slide_type, error_tag_id)
                    // 3. Skip RAW CONTENT OBJECT if we have flattened it. 
                    //    (The error likely happened because 'content' is an object and we tried to render it)
                    if (k.startsWith('_') || k === 'slide_type' || k === 'error_tag_id') return null;
                    if (k === 'content' && typeof v === 'object') return null; // Skip raw content block if it exists, assume flattened keys exist
                    
                    return (
                        <div key={k} className="space-y-2">
                           <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">{k.replace(/_/g, " ")}</label>
                           
                           {/* A. Handle Arrays (Lines of text) */}
                           {Array.isArray(v) ? (
                               <div className="bg-gray-50 rounded-lg border border-gray-100 p-3 space-y-2">
                                   {v.map((line, idx) => (
                                       <div key={idx} className="text-sm text-gray-700 border-b border-gray-200 last:border-0 pb-1 last:pb-0">
                                          {safeRender(line)}
                                       </div>
                                   ))}
                               </div>
                           ) 
                           /* B. Handle Objects (Nested Key-Value) - Robust NULL check added */
                           : (v !== null && typeof v === 'object') ? (
                               <div className="pl-3 border-l-2 border-indigo-100 space-y-2">
                                   {Object.entries(v).map(([subK, subV]) => (
                                       <div key={subK}>
                                           <span className="text-[10px] font-bold text-indigo-400 uppercase mr-2">{subK}:</span>
                                           <span className="text-sm text-gray-600">{safeRender(subV)}</span>
                                       </div>
                                   ))}
                               </div>
                           ) 
                           /* C. Handle Primitives (Strings/Numbers) */
                           : (
                               <textarea 
                                   readOnly 
                                   className="w-full p-3 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px] resize-y"
                                   value={safeRender(v)}
                               />
                           )}
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
  );
};


// --- MAIN COMPONENT ---
export default function StructuredAssetEditor({ data, onUpdate,initialJsonMode = false }) {
  const [localData, setLocalData] = useState(data);
  const [jsonMode, setJsonMode] = useState(initialJsonMode); // <--- Use the prop here
  const [jsonText, setJsonText] = useState("");
  const [isValid, setIsValid] = useState(true);
  
  // State
  const [activeTab, setActiveTab] = useState(null);

  useEffect(() => { setLocalData(data); }, [data]);
  useEffect(() => { if (jsonMode) setJsonText(JSON.stringify(localData, null, 2)); }, [jsonMode, localData]);

  // --- 1. DETERMINE MODE & VARIANT ---
  const isInstructionKit = localData.asset_type === 'INSTRUCTIONAL_KIT';
  const groupVariant = localData.meta?.group_variant; // "RED" or "YELLOW"
  
  // --- 2. TAB SELECTION LOGIC ---
  useEffect(() => {
    if (isInstructionKit) {
        if (groupVariant === 'YELLOW') setActiveTab('YELLOW');
        else if (groupVariant === 'RED') setActiveTab('RED');
    } else {
        if (localData.question_meta?.target_group) {
             setActiveTab(localData.question_meta.target_group); 
        } else {
             setActiveTab('CORE');
        }
    }
  }, [groupVariant, isInstructionKit, localData.question_meta]);


  // --- 3. DATA FLATTENER ---
  const getInstructionSlides = () => {
      if (!isInstructionKit || !localData.assets) return [];
      
      const assets = localData.assets;
      const slides = [];

      // --- YELLOW GROUP FLATTENER ---
      if (groupVariant === 'YELLOW') {
          // 1. Concept Truth
          if (assets.concept_refresher_slide) {
              slides.push({
                  _title: "⚓️ " + (assets.concept_refresher_slide.headline || "Concept Anchor"),
                  slide_type: "TRUTH ANCHOR",
                  ...assets.concept_refresher_slide
              });
          }
          // 2. Concept Errors
          if (assets.concept_error_summary_slide?.consolidated_errors) {
              assets.concept_error_summary_slide.consolidated_errors.forEach(err => {
                  // FLATTENING LOGIC: Spread content keys to top level to avoid nested object rendering issues
                  const content = err.content || {};
                  slides.push({
                      _title: "⚠️ " + (err.slide_title || "Concept Trap"),
                      slide_type: "CONCEPT ERROR",
                      ...err,
                      ...content // Spread inner content up
                  });
              });
          }
          // 3. Procedure Errors
          if (assets.procedure_error_summary_slide?.consolidated_errors) {
              assets.procedure_error_summary_slide.consolidated_errors.forEach(err => {
                  const content = err.content || {};
                  slides.push({
                      _title: "🔧 " + (err.slide_title || "Procedure Glitch"),
                      slide_type: "PROCEDURE BUG",
                      ...err,
                      ...content // Spread inner content up
                  });
              });
          }
      } 
      
      // --- RED GROUP FLATTENER ---
      else if (groupVariant === 'RED') {
          const script = assets.teacher_script?.script_content || {};
          
          if (script.step_1_foundation_chain) {
              script.step_1_foundation_chain.forEach((step, i) => {
                  slides.push({
                      _title: `Step 1.${i+1}: Foundation`,
                      slide_type: "TEACHER SCRIPT",
                      ...step
                  });
              });
          }
          if (script.step_2_bridge) {
              slides.push({
                  _title: "Step 2: The Bridge",
                  slide_type: "TEACHER SCRIPT",
                  ...script.step_2_bridge
              });
          }
          if (script.step_3_target) {
              slides.push({
                  _title: "Step 3: The Target",
                  slide_type: "TEACHER SCRIPT",
                  ...script.step_3_target
              });
          }
          if (assets.parent_activity) {
              slides.push({
                  _title: "🏠 Parent Activity",
                  slide_type: "HOMEWORK",
                  ...assets.parent_activity
              });
          }
      }

      return slides;
  };

  const handleJsonSave = () => {
    try {
        const parsed = JSON.parse(jsonText);
        setLocalData(parsed);
        onUpdate(parsed);
        setJsonMode(false);
    } catch (e) {
        alert("Invalid JSON.");
    }
  };

  // --- RENDER ---
  if (jsonMode) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col bg-gray-900 text-gray-100 animate-fadeIn">
         <div className="flex items-center justify-between px-4 py-3 bg-gray-800 border-b border-gray-700">
           <span className={`font-mono text-sm font-bold ${isValid ? 'text-green-400' : 'text-red-400'}`}>{isValid ? "JSON EDITOR" : "SYNTAX ERROR"}</span>
           <button onClick={handleJsonSave} className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded">Save & Close</button>
         </div>
         <textarea className="flex-1 w-full bg-gray-900 text-green-300 font-mono text-sm p-6 resize-none outline-none" spellCheck="false" value={jsonText} onChange={e => { setJsonText(e.target.value); try { JSON.parse(e.target.value); setIsValid(true); } catch { setIsValid(false); } }} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
        
        {/* HEADER */}
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
           <div className="flex items-center gap-3">
             <h3 className="font-bold text-gray-700 text-sm uppercase tracking-wide">
                {isInstructionKit ? "Instructional Kit" : "Asset Editor"}
             </h3>
             {groupVariant && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border 
                    ${groupVariant === 'RED' ? 'bg-red-100 text-red-700 border-red-200' : 
                      'bg-yellow-100 text-yellow-700 border-yellow-200'}`}>
                    {groupVariant} GROUP
                </span>
             )}
           </div>
           <button onClick={() => setJsonMode(true)} className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1 rounded">Edit JSON</button>
        </div>

        {/* TAB BAR */}
        {isInstructionKit && (
            <div className="flex border-b border-gray-200 bg-white shrink-0">
                <button
                    className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 
                        ${activeTab === groupVariant 
                            ? (groupVariant === 'RED' ? 'border-red-500 text-red-600 bg-red-50/50' : 'border-yellow-500 text-yellow-600 bg-yellow-50/50')
                            : 'border-transparent text-gray-400'}`}
                >
                    {groupVariant === 'RED' ? "🔴 Remedial Track" : "🟡 Core Repair Track"}
                </button>
            </div>
        )}

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 overflow-hidden p-6 bg-slate-50/50 h-[75vh]">
            {isInstructionKit ? (
                <DeckEditor 
                    label={groupVariant} 
                    slides={getInstructionSlides()} 
                    onChange={() => {}} 
                />
            ) : (
                <div className="h-full flex items-center justify-center text-gray-400 italic">
                    Use JSON Editor for standard items.
                </div>
            )}
        </div>
    </div>
  );
}