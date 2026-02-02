import React, { useState, useEffect } from 'react';

// --- ICONS ---
const IconConcept = () => <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>;
const IconError = () => <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>;

export default function StandardsBreakdownEditor({ data, onUpdate }) {
  const [localData, setLocalData] = useState(data);
  const [viewMode, setViewMode] = useState('VISUAL'); // 'VISUAL' | 'JSON'
  const [jsonText, setJsonText] = useState(""); 
  const [isValidJson, setIsValidJson] = useState(true);

  // 1. Sync prop changes to local data 
  useEffect(() => { 
    setLocalData(data); 
  }, [data]);

  // 2. Initialize JSON text ONLY when switching modes.
  useEffect(() => {
    if (viewMode === 'JSON') {
        setJsonText(JSON.stringify(localData, null, 2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]); 

  // --- MANUAL SAVE HANDLER (The Fix) ---
  const handleManualSave = () => {
    try {
      // Force a parse check before closing
      const parsed = JSON.parse(jsonText);
      
      // If successful, update everything and close
      setLocalData(parsed);
      onUpdate(parsed);
      setViewMode('VISUAL');
    } catch (err) {
      // If invalid, STOP the user and show alert
      alert("⚠️ Cannot Save: Invalid JSON Syntax.\n\nPlease check for missing commas, quotes, or brackets (look for red text) before saving.");
    }
  };

  const updateConcept = (idx, field, val) => {
    const newData = { ...localData };
    newData.concepts[idx][field] = val;
    setLocalData(newData);
    onUpdate(newData);
  };

  const updateError = (errorId, field, val) => {
    const newData = { ...localData };
    const errIdx = newData.errors.findIndex(e => e.id === errorId);
    if (errIdx > -1) {
      newData.errors[errIdx][field] = val;
      setLocalData(newData);
      onUpdate(newData);
    }
  };

  // --- RAW JSON EDITOR ---
  if (viewMode === 'JSON') {
    return (
      <div className="h-full w-full flex flex-col bg-gray-900 text-gray-100 absolute inset-0 z-50">
        {/* HEADER */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-gray-700 bg-gray-800 shrink-0">
           <div className="flex items-center gap-3">
             <span className={`text-sm font-bold font-mono ${isValidJson ? 'text-green-400' : 'text-red-400'}`}>
                {isValidJson ? "JSON EDITOR (VALID)" : "SYNTAX ERROR DETECTED"}
             </span>
             <span className="text-xs text-gray-500">
               {isValidJson ? "Ready to save." : "Fix errors to save."}
             </span>
           </div>
           
           {/* THE FIXED BUTTON */}
           <button 
             onClick={handleManualSave}
             className="text-xs font-bold bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded text-white transition-colors shadow-lg"
           >
             Save & Close
           </button>
        </div>
        
        {/* TEXTAREA */}
        <div className="flex-1 relative overflow-hidden">
            <textarea
                className={`w-full h-full bg-gray-900 font-mono text-sm p-6 resize-none outline-none focus:ring-0 overflow-auto ${isValidJson ? 'text-green-300' : 'text-red-300'}`}
                spellCheck="false"
                value={jsonText}
                onChange={(e) => {
                    const newVal = e.target.value;
                    setJsonText(newVal); 

                    try {
                        const parsed = JSON.parse(newVal);
                        setIsValidJson(true);
                        // We still try to auto-update if valid, 
                        // but the Button is now the ultimate gatekeeper.
                        setLocalData(parsed); 
                        onUpdate(parsed); 
                    } catch(err) {
                        setIsValidJson(false);
                    }
                }}
            />
        </div>
      </div>
    );
  }

  // --- VISUAL EDITOR ---
  return (
    <div className="h-full flex flex-col bg-gray-50">
      
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm z-10 shrink-0">
         <div>
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <span className="bg-indigo-100 p-1 rounded text-indigo-600"><IconConcept /></span>
              Standards Breakdown
            </h2>
            <div className="flex gap-4 text-xs text-gray-500 mt-1">
               <span>Concepts: <strong>{localData.concepts?.length || 0}</strong></span>
               <span>Errors: <strong>{localData.errors?.length || 0}</strong></span>
            </div>
         </div>
         <button 
           onClick={() => setViewMode('JSON')}
           className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded border border-indigo-200 transition-colors"
         >
           Review JSON Payload
         </button>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
         
         {localData.concepts?.map((concept, cIdx) => {
            const linkedErrors = localData.errors?.filter(e => e.hierarchy?.concept_id === concept.id) || [];
            
            return (
              <div key={concept.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden group hover:shadow-md transition-all">
                 
                 {/* CONCEPT HEADER */}
                 <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                    <div className="flex justify-between items-start mb-2">
                       <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Micro-Concept {cIdx + 1}</span>
                       <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${linkedErrors.length > 0 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
                          {linkedErrors.length} Linked Errors
                       </span>
                    </div>
                    <input 
                      type="text" 
                      className="w-full text-lg font-bold text-gray-800 bg-transparent border-none p-0 focus:ring-0 placeholder-gray-300"
                      value={concept.name}
                      onChange={(e) => updateConcept(cIdx, 'name', e.target.value)}
                    />
                    <textarea 
                      rows={2}
                      className="w-full text-sm text-gray-600 bg-transparent border-none p-0 mt-1 focus:ring-0 resize-none"
                      value={concept.definition}
                      onChange={(e) => updateConcept(cIdx, 'definition', e.target.value)}
                    />
                 </div>

                 {/* LINKED ERRORS LIST */}
                 <div className="bg-white">
                    {linkedErrors.length === 0 ? (
                       <div className="p-4 text-center text-xs text-gray-300 italic">
                          No errors specifically linked to this concept.
                       </div>
                    ) : (
                       <div className="divide-y divide-gray-100">
                          {linkedErrors.map((err, eIdx) => (
                             <div key={err.id} className="p-4 flex gap-3 hover:bg-red-50/30 transition-colors">
                                <div className="mt-1 shrink-0"><IconError /></div>
                                <div className="flex-1 space-y-1">
                                   <div className="flex justify-between">
                                      <input 
                                         className="text-sm font-bold text-red-700 bg-transparent border-none p-0 focus:ring-0 w-2/3"
                                         value={err.display_name}
                                         onChange={(e) => updateError(err.id, 'display_name', e.target.value)}
                                      />
                                      <span className="text-[10px] font-mono text-gray-300">{err.id}</span>
                                   </div>
                                   <textarea 
                                      rows={2}
                                      className="w-full text-xs text-gray-600 bg-transparent border-none p-0 focus:ring-0 resize-none leading-relaxed"
                                      value={err.teacher_insight}
                                      onChange={(e) => updateError(err.id, 'teacher_insight', e.target.value)}
                                   />
                                </div>
                             </div>
                          ))}
                       </div>
                    )}
                 </div>
              </div>
            );
         })}

         {/* UNASSIGNED ERRORS CATCH-ALL */}
         {localData.errors?.filter(e => !localData.concepts.find(c => c.id === e.hierarchy?.concept_id)).length > 0 && (
            <div className="mt-8 border-t-2 border-dashed border-gray-200 pt-6">
               <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Unassigned / Orphaned Errors</h4>
               <div className="bg-red-50 border border-red-100 rounded-lg p-4 space-y-4">
                  {localData.errors
                     .filter(e => !localData.concepts.find(c => c.id === e.hierarchy?.concept_id))
                     .map(err => (
                        <div key={err.id} className="flex gap-2">
                           <IconError />
                           <div>
                              <div className="text-sm font-bold text-red-800">{err.display_name}</div>
                              <div className="text-xs text-red-600">{err.teacher_insight}</div>
                           </div>
                        </div>
                     ))
                  }
               </div>
            </div>
         )}
      </div>
    </div>
  );
}