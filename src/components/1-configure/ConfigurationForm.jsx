import React, { useState, useEffect } from 'react';
import { FirestoreService } from '../../services/firestoreService';
import { 
  GRADES, GENERATOR_MODES, INTERACTION_TYPES, 
  COGNITIVE_STYLES, DOK_LEVELS, VISUAL_ENGINES, VISUAL_MODELS, 
  INTERACTION_MODES, STIMULUS_FORMATS, THEMES // <--- Added THEMES import
} from '../../config/appConstants';

export default function ConfigurationForm({ onConfigComplete }) {
  const [mode, setMode] = useState("ASSESSMENT");
  const [grade, setGrade] = useState("5");
  
  // Standard & Concept
  const [standardId, setStandardId] = useState("");
  const [standardTitle, setStandardTitle] = useState("");
  const [standardDesc, setStandardDesc] = useState("");
  const [concept, setConcept] = useState("");
  
  // Data Lists
  const [standardsList, setStandardsList] = useState([]);
  const [conceptsList, setConceptsList] = useState([]);
  const [errorsList, setErrorsList] = useState([]);
  const [siblingConcepts, setSiblingConcepts] = useState([]);

  // Configs
  const [interactionType, setInteractionType] = useState("CHOICE_SINGLE (N=3)");
  const [dok, setDok] = useState(2);
  const [style, setStyle] = useState("DIRECT");
  const [stimulusFormat, setStimulusFormat] = useState("TEXT_ONLY"); 
  const [targetGroup, setTargetGroup] = useState("YELLOW"); 
  const [rotationOffset, setRotationOffset] = useState(0);

  // --- DIRECTOR INPUTS ---
  const [themeList, setThemeList] = useState(""); 
  const [visualEngine, setVisualEngine] = useState("NONE");
  const [visualModel, setVisualModel] = useState("NONE");
  const [interactionMode, setInteractionMode] = useState("NONE");
  const [visualConstraint, setVisualConstraint] = useState("");

  // --- MODE FLAGS ---
  const isBreakdown = mode === "STANDARDS_BREAKDOWN";
  const showAdvancedParams = mode === "ASSESSMENT" || mode === "PRACTICE";

  // --- TARGET GROUP LOGIC ---
  let availableGroups = [];
  if (mode === "PRACTICE") availableGroups = ["RED", "YELLOW", "GREEN"];
  else if (mode === "INSTRUCTION") availableGroups = ["RED", "YELLOW"];

  useEffect(() => {
    if (availableGroups.length > 0 && !availableGroups.includes(targetGroup)) {
        setTargetGroup(availableGroups[0]);
    }
  }, [mode, availableGroups, targetGroup]);

  // --- DATA LOADERS ---
  useEffect(() => {
    async function fetchStandards() {
      if(!grade) return; 
      const data = await FirestoreService.getStandards(grade);
      setStandardsList(data);
      if (!isBreakdown) { setStandardId(""); setConcept(""); }
    }
    fetchStandards();
  }, [grade, isBreakdown]);

  useEffect(() => {
    async function fetchConcepts() {
      if(!standardId || isBreakdown) { setConceptsList([]); return; }
      const data = await FirestoreService.getConcepts(standardId);
      setConceptsList(data);
      setConcept("");
    }
    fetchConcepts();
  }, [standardId, isBreakdown]);

  useEffect(() => {
    async function fetchDeepData() {
      if(!concept || isBreakdown) { setErrorsList([]); setSiblingConcepts([]); return; }
      const errs = await FirestoreService.getErrorsForConcept(concept);
      setErrorsList(errs);
      const siblings = conceptsList.filter(c => c.id !== concept).map(c => c.name || c.id);
      setSiblingConcepts(siblings);
    }
    fetchDeepData();
  }, [concept, conceptsList, isBreakdown]);

  useEffect(() => {
    const availableModels = VISUAL_MODELS[visualEngine] || ["NONE"];
    setVisualModel(availableModels[0]);
  }, [visualEngine]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfigComplete({
      templateType: mode, 
      targetGrade: grade, 
      targetStandard: standardId, 
      targetStandardTitle: standardTitle,
      targetStandardDescription: standardDesc,
      targetConcept: concept,
      siblingConcepts, 
      fetchedErrors: errorsList, 
      interactionType, 
      dokLevel: dok,
      cognitiveStyle: style, 
      stimulusFormat, 
      visualEngine,      // e.g. "ENGINE_MANIPULATIVE"
      visualModel,       // e.g. "TEN_FRAME"
      interactionMode,
      visualConstraint, 
      targetThemeList: themeList, 
      targetGroup: availableGroups.length > 0 ? targetGroup : null, 
      rotationOffset 
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto animate-fadeIn pb-10">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        
        {/* HEADER */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-6 text-white">
          <h2 className="text-2xl font-bold tracking-tight">Content Generator</h2>
          <p className="text-indigo-100 text-sm mt-1 opacity-90">Configure your AI curriculum parameters</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          
          {/* 1. MODE SELECTOR */}
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 block">Generation Mode</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(GENERATOR_MODES).map(([k, v]) => (
                <button
                  key={k} type="button"
                  onClick={() => setMode(k)}
                  className={`py-3 px-2 rounded-lg text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                    mode === k 
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm ring-1 ring-indigo-500' 
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <span>{v.icon}</span>
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. CURRICULUM CONTEXT */}
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-5">
             <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-4 bg-indigo-500 rounded-full"></div>
                <h3 className="text-sm font-bold text-slate-700 uppercase">Curriculum Context</h3>
             </div>

             <div className="grid grid-cols-2 gap-5">
                {/* GRADE & STANDARD */}
                <div>
                   <label className="block text-xs font-semibold text-slate-500 mb-1.5">Grade Level</label>
                   <select value={grade} onChange={e => setGrade(e.target.value)} className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                      {GRADES.map(g => <option key={g} value={g}>Grade {g}</option>)}
                   </select>
                </div>
                <div>
                   <label className="block text-xs font-semibold text-slate-500 mb-1.5">Target Standard ID</label>
                   {isBreakdown ? (
                     <input type="text" placeholder="e.g. 5.NBT.A.1" value={standardId} onChange={e => setStandardId(e.target.value)}
                       className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none" />
                   ) : (
                     <select value={standardId} onChange={e => setStandardId(e.target.value)} disabled={!standardsList.length} className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-100 disabled:text-gray-400">
                        <option value="">Select Standard...</option>
                        {standardsList.map(s => <option key={s.id} value={s.id}>{s.id}</option>)}
                     </select>
                   )}
                </div>

                {/* BREAKDOWN FIELDS */}
                {isBreakdown && (
                  <div className="col-span-2 space-y-4 animate-fadeIn">
                      <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Standard Title</label>
                          <input type="text" placeholder="e.g. Understand Place Value" value={standardTitle} onChange={e => setStandardTitle(e.target.value)} className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1.5">Standard Description</label>
                          <textarea rows={3} placeholder="Full text of the standard..." value={standardDesc} onChange={e => setStandardDesc(e.target.value)} className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                      </div>
                  </div>
                )}

                {/* CONCEPT SELECTOR */}
                {!isBreakdown && (
                   <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">Focus Concept</label>
                      <select value={concept} onChange={e => setConcept(e.target.value)} disabled={!conceptsList.length} className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-100 disabled:text-gray-400">
                          <option value="">Select Concept...</option>
                          {conceptsList.map(c => <option key={c.id} value={c.id}>{c.name || c.id}</option>)}
                      </select>
                   </div>
                )}
             </div>

             {/* TARGET GROUP */}
             {!isBreakdown && availableGroups.length > 0 && (
                 <div className="mt-4 pt-4 border-t border-slate-200">
                    <label className="block text-xs font-bold text-indigo-600 uppercase mb-2">Target Student Group</label>
                    <div className="flex gap-3">
                       {availableGroups.map(t => (
                          <button key={t} type="button" onClick={() => setTargetGroup(t)}
                            className={`flex-1 py-2 px-3 rounded text-xs font-bold border transition-all ${
                                targetGroup === t
                                ? t === 'RED' ? 'bg-red-100 border-red-500 text-red-700'
                                : t === 'YELLOW' ? 'bg-yellow-100 border-yellow-500 text-yellow-700'
                                : 'bg-green-100 border-green-500 text-green-700'
                                : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300'
                            }`}
                          >
                            {t} GROUP
                          </button>
                       ))}
                    </div>
                 </div>
             )}

             {/* --- RESTORED: LIVE CONTEXT PREVIEW --- */}
             {!isBreakdown && concept && (
                <div className="mt-4 pt-4 border-t border-slate-200">
                   <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">AI Context Data</h4>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white p-3 rounded border border-gray-200">
                         <span className="block text-[10px] font-bold text-indigo-500 uppercase">Siblings to Avoid</span>
                         {siblingConcepts.length > 0 ? (
                            <ul className="mt-1 space-y-1">
                               {siblingConcepts.map((s, i) => <li key={i} className="text-xs text-gray-600 truncate">• {s}</li>)}
                            </ul>
                         ) : <span className="text-xs text-gray-400 italic">None found</span>}
                      </div>
                      <div className="bg-white p-3 rounded border border-gray-200">
                         <span className="block text-[10px] font-bold text-red-500 uppercase">Known Misconceptions</span>
                         {errorsList.length > 0 ? (
                            <ul className="mt-1 space-y-1">
                               {errorsList.map(e => <li key={e.id} className="text-xs text-gray-600 truncate" title={e.display_name}>• {e.display_name}</li>)}
                            </ul>
                         ) : <span className="text-xs text-gray-400 italic">None fetched</span>}
                      </div>
                   </div>
                </div>
             )}
          </div>

          {/* 3. ADVANCED PARAMETERS */}
          {showAdvancedParams && (
            <div className="space-y-6">
               <div className="bg-orange-50 p-4 rounded-lg border border-orange-100 text-xs text-orange-800 font-medium">
                  Configuring Assessment Parameters...
               </div>
               
               {/* TOP BLOCK: INTERACTION & THEME */}
               <div className="grid grid-cols-2 gap-4">
                     <div className="col-span-2">
                       <label className="block text-xs font-semibold text-slate-500 mb-1">Question Type</label>
                       <select value={interactionType} onChange={e => setInteractionType(e.target.value)} className="w-full p-2 rounded border border-gray-300 text-sm">
                          {INTERACTION_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
                       </select>
                     </div>

                     {/* --- MODIFIED: THEME DROPDOWN --- */}
                     <div className="col-span-2">
                       <label className="block text-xs font-bold text-indigo-600 mb-1">Theme Context (Director Mode)</label>
                       <select 
                         value={themeList} 
                         onChange={e => setThemeList(e.target.value)} 
                         className="w-full p-2.5 rounded-lg border border-indigo-200 bg-indigo-50/30 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                       >
                           <option value="">✨ Auto-Rotate (Default Mix)</option>
                           <option disabled>──────────</option>
                           {THEMES.map(t => (
                               <option key={t} value={t}>{t}</option>
                           ))}
                       </select>
                       <p className="text-[10px] text-gray-400 mt-1">Select a specific theme or leave default for automatic variety.</p>
                     </div>

                     <div>
                       <label className="block text-xs font-semibold text-slate-500 mb-1">Cognitive Style</label>
                       <select value={style} onChange={e => setStyle(e.target.value)} className="w-full p-2 rounded border border-gray-300 text-sm">
                          {COGNITIVE_STYLES.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                       </select>
                     </div>
                     <div>
                       <label className="block text-xs font-semibold text-slate-500 mb-1">DOK Level</label>
                       <select value={dok} onChange={e => setDok(e.target.value)} className="w-full p-2 rounded border border-gray-300 text-sm">
                          {DOK_LEVELS.map(d => <option key={d} value={d}>Level {d}</option>)}
                       </select>
                     </div>
                     <div>
                       <label className="block text-xs font-semibold text-slate-500 mb-1">Stimulus Format</label>
                       <select value={stimulusFormat} onChange={e => setStimulusFormat(e.target.value)} className="w-full p-2 rounded border border-gray-300 text-sm">
                          {STIMULUS_FORMATS.map(f => <option key={f} value={f}>{f.replace(/_/g, " ")}</option>)}
                       </select>
                     </div>
                     <div>
                       <label className="block text-xs font-semibold text-slate-500 mb-1">Rotation Offset</label>
                       <input type="number" min="0" max="99" value={rotationOffset} onChange={e => setRotationOffset(Number(e.target.value))} className="w-full p-2 rounded border border-gray-300 text-sm font-mono text-center" />
                     </div>
               </div>

             {/* BOTTOM BLOCK: VISUAL ENGINE CONFIG (Refactored) */}
               <div className="border-t border-gray-100 pt-4">
                     <label className="block text-xs font-bold text-gray-500 uppercase mb-3">Visual Engine Configuration</label>
                     
                     <div className="grid grid-cols-2 gap-4">
                         {/* 1. VISUAL ENGINE (Category) */}
                         <div>
                           <label className="block text-xs font-semibold text-slate-500 mb-1">Engine Category</label>
                           <select 
                             value={visualEngine} 
                             onChange={e => setVisualEngine(e.target.value)} 
                             className="w-full p-2 rounded border border-gray-300 text-sm font-bold text-indigo-900"
                           >
                              {Object.entries(VISUAL_ENGINES).map(([label, val]) => (
                                <option key={val} value={val}>{label}</option>
                              ))}
                           </select>
                         </div>

                         {/* 2. VISUAL MODEL (Specific Type - Filtered) */}
                         <div>
                           <label className="block text-xs font-semibold text-slate-500 mb-1">Visual Model</label>
                           <select 
                             value={visualModel} 
                             onChange={e => setVisualModel(e.target.value)} 
                             disabled={visualEngine === "NONE"}
                             className="w-full p-2 rounded border border-gray-300 text-sm disabled:bg-gray-100 disabled:text-gray-400"
                           >
                              {(VISUAL_MODELS[visualEngine] || ["NONE"]).map(m => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                           </select>
                         </div>
                         
                         {/* 3. INTERACTION MODE */}
                         <div className="col-span-2 md:col-span-1">
                           <label className="block text-xs font-semibold text-slate-500 mb-1">Interaction Mode</label>
                           <select value={interactionMode} onChange={e => setInteractionMode(e.target.value)} className="w-full p-2 rounded border border-gray-300 text-sm">
                              {INTERACTION_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                           </select>
                         </div>

                         {/* 4. VISUAL CONSTRAINT */}
                         <div className="col-span-2">
                            <label className="block text-xs font-bold text-indigo-600 mb-1">Visual Constraint (Director Mode)</label>
                            <textarea 
                                rows={2}
                                placeholder="e.g. 'Use a Square and Triangle composite' or 'Use only Quarters and Dimes'"
                                value={visualConstraint}
                                onChange={e => setVisualConstraint(e.target.value)}
                                className="w-full p-2 rounded border border-indigo-200 bg-indigo-50/30 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder-indigo-300"
                            />
                            <p className="text-[10px] text-gray-400 mt-1">Natural language instructions to override or refine the visual assets.</p>
                         </div>
                     </div>
               </div>  
               
            </div>
          )}

          <button 
            type="submit" 
            disabled={!standardId || (!isBreakdown && !concept)}
            className="w-full py-4 bg-gray-900 hover:bg-black text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.99]"
          >
            {isBreakdown ? "Generate Map" : "Generate Content"} →
          </button>
        </form>
      </div>
    </div>
  );
}