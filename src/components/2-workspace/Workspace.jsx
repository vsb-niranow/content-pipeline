import React, { useState, useEffect } from 'react';
import StructuredAssetEditor from './StructuredAssetEditor';
import VisualPreview from './VisualPreview';
import StandardsBreakdownEditor from './StandardsBreakdownEditor';
import { FirestoreService } from '../../services/firestoreService';
import { COLLECTION_MAP } from '../../config/appConstants';

// --- NOTIFICATION COMPONENT ---
const NotificationToast = ({ type, message }) => {
  if (!message) return null;
  const isSuccess = type === 'success';
  return (
    <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[100] px-6 py-3 rounded-lg shadow-xl border flex items-center gap-3 animate-bounce-in ${
      isSuccess ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
    }`}>
       <span className="text-xl">{isSuccess ? '✅' : '❌'}</span>
       <span className="font-bold text-sm">{message}</span>
    </div>
  );
};

// --- SUB-COMPONENT: TEACHER VERIFICATION KEY ---
const TeacherAnswerKey = ({ asset }) => {
    if (!asset) return null;

    // Helper to render diagnosis tags
    const DiagnosisTag = ({ diagnosis }) => {
        if (!diagnosis) return null;
        return (
            <div className="flex flex-col gap-1 mt-1">
                 <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Error ID:</span>
                    <code className="text-xs text-red-600 font-mono font-bold bg-red-50 px-1 rounded">
                        {diagnosis.error_id || "ERR_GENERIC"}
                    </code>
                </div>
                <div className="text-xs text-gray-500 italic border-l-2 border-red-100 pl-2">
                    "{diagnosis.teacher_insight || "No insight provided."}"
                </div>
            </div>
        );
    };

    return (
        <div className="mt-8 border-t border-gray-200 pt-8">
            <div className="flex items-center gap-2 mb-6">
                <span className="text-xl">👩‍🏫</span>
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-widest">Teacher Verification Key</h3>
            </div>
            
            {/* --- CASE A: MULTIPLE CHOICE / OPTIONS --- */}
            {asset.options && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {asset.options.map((opt, idx) => (
                        <div key={idx} className={`p-4 rounded-lg border flex items-start gap-3 transition-colors ${opt.is_correct ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${opt.is_correct ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                {opt.option_id || opt.id || idx}
                            </div>
                            <div className="flex-1 space-y-1.5">
                                <p className={`text-sm font-medium ${opt.is_correct ? 'text-green-800' : 'text-gray-700'}`}>
                                    {opt.text}
                                </p>
                                {opt.is_correct ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-green-200 text-green-800 uppercase tracking-wide">
                                        Correct Answer
                                    </span>
                                ) : (
                                    <DiagnosisTag diagnosis={opt.diagnosis} />
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* --- CASE B: TEXT ENTRY / VALIDATION RULES --- */}
            {!asset.options && asset.validation_rules && (
                <div className="space-y-6">
                    {/* 1. Correct Answer Card */}
                    <div className="p-4 rounded-lg border bg-green-50 border-green-200 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest block mb-1">Exact Correct Answer</span>
                            <span className="text-lg font-bold text-green-900 font-mono">
                                "{asset.correct_value}"
                            </span>
                        </div>
                        <div className="bg-white p-2 rounded border border-green-100 shadow-sm text-xs text-green-700">
                             Match Type: <strong>EXACT</strong>
                        </div>
                    </div>

                    {/* 2. Specific Error Traps */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Anticipated Incorrect Answers (Traps)</h4>
                        {asset.validation_rules.map((rule, idx) => (
                            <div key={idx} className="p-4 rounded-lg border border-red-100 bg-white flex flex-col md:flex-row gap-4 items-start">
                                <div className="shrink-0 w-32">
                                     <span className="text-[10px] text-gray-400 uppercase block mb-1">If Student Types:</span>
                                     <div className="bg-gray-100 px-3 py-2 rounded text-sm font-mono font-bold text-gray-800 border border-gray-200 text-center">
                                         "{rule.trigger_value}"
                                     </div>
                                </div>
                                <div className="flex-1 border-l border-gray-100 pl-4">
                                     <DiagnosisTag diagnosis={rule.diagnosis} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* --- NEW: INTERACTIVE GRAPH VALIDATION --- */}
            {asset.validation_logic?.method === 'MATCH_GRAPH_VALUES' && (
                <div className="mt-6 p-4 rounded-lg border bg-blue-50 border-blue-200">
                    <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl">📊</span>
                        <div>
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">
                                Correct Graph Values
                            </span>
                            <span className="text-xs text-blue-800">
                                The student must set the graph items to these exact counts:
                            </span>
                        </div>
                    </div>
                    
                    <div className="bg-white rounded border border-blue-100 p-3 grid grid-cols-2 gap-4">
                        {/* CASE A: Object Format (Bar/Picture Graph) -> { Apples: 5, Bananas: 3 } */}
                        {!Array.isArray(asset.validation_logic.correct_data) && 
                          Object.entries(asset.validation_logic.correct_data || {}).map(([label, value]) => (
                            <div key={label} className="flex justify-between items-center border-b border-gray-100 last:border-0 pb-1 last:pb-0">
                                <span className="text-sm font-bold text-gray-600">{label}</span>
                                <span className="text-sm font-mono font-bold text-blue-600 bg-blue-50 px-2 rounded">
                                    {value}
                                </span>
                            </div>
                        ))}

                        {/* CASE B: Array Format (Line Plot) -> [1, 2, 2, 5] */}
                        {Array.isArray(asset.validation_logic.correct_data) && (
                            <div className="col-span-2">
                                <span className="text-xs text-gray-500 uppercase font-bold mr-2">Target Data Points:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {asset.validation_logic.correct_data.map((val, i) => (
                                        <code key={i} className="text-sm bg-gray-100 px-2 py-1 rounded border border-gray-200">
                                            {val}
                                        </code>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- CATCH-ALL DIAGNOSIS (Always Show if present) --- */}
            {asset.default_diagnosis && (
                <div className="mt-6 p-4 rounded-lg border border-orange-100 bg-orange-50/50">
                     <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">🛡️</span>
                        <h4 className="text-xs font-bold text-orange-600 uppercase tracking-wider">Catch-All Diagnosis (Default)</h4>
                     </div>
                     <p className="text-xs text-gray-600 mb-2">
                        Applied when the student's wrong answer does <strong>not</strong> match any specific traps above.
                     </p>
                     <DiagnosisTag diagnosis={asset.default_diagnosis} />
                </div>
            )}

            {/* MISSING DATA WARNING */}
            {!asset.options && !asset.validation_rules && (
                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg text-orange-800 text-sm mt-4">
                    <strong>⚠️ Warning:</strong> No answer key found (Options or Validation Rules missing).
                </div>
            )}
        </div>
    );
};

export default function Workspace({ generatedAssets, generationContext, onExit }) {
  const assetsArray = Array.isArray(generatedAssets) ? generatedAssets : [generatedAssets];
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentAsset, setCurrentAsset] = useState(assetsArray[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState(null); 
  const [isJsonEditorOpen, setIsJsonEditorOpen] = useState(false);

  // --- MODE FLAGS ---
  const type = generationContext.templateType;
  const isBreakdown = type === 'STANDARDS_BREAKDOWN';
  const isDeckView = type === 'INSTRUCTION' || type === 'BELL_RINGER';
  const isItemView = type === 'ASSESSMENT' || type === 'PRACTICE';

  useEffect(() => {
    if (assetsArray[currentIndex]) {
        setCurrentAsset(assetsArray[currentIndex]);
    }
  }, [currentIndex, assetsArray]);

  const triggerNotification = (type, msg) => {
    setNotification({ type, message: msg });
    if (type === 'success') {
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleApprove = async () => {
    setIsSaving(true);
    setNotification(null);
    
    // --- 1. Standards Breakdown Save ---
    if (isBreakdown) {
       const result = await FirestoreService.saveStandardsBreakdown(
          generationContext.targetGrade,
          generationContext.targetStandard,
          generationContext.targetStandardTitle,
          generationContext.targetStandardDescription,
          currentAsset
       );

       if (result.success) {
           triggerNotification('success', "Standards Breakdown Saved Successfully!");
           setTimeout(() => onExit(), 1500);
       } else {
           setIsSaving(false);
           triggerNotification('error', "Save Failed: " + result.error);
       }
    } 
    
    // --- 2. Asset Save (Iterative) ---
    else {
       const targetCollection = COLLECTION_MAP[type] || "assessment_items";
       const result = await FirestoreService.saveApprovedAsset(
          targetCollection,
          currentAsset,
          generationContext
       );

       if (result.success) {
           const isLastItem = currentIndex === assetsArray.length - 1;
           if (!isLastItem) {
               triggerNotification('success', `Saved Item ${currentIndex + 1}. Loading Next...`);
               setTimeout(() => {
                   setCurrentIndex(prev => prev + 1);
                   setIsSaving(false);
                   setNotification(null);
               }, 1000);
           } else {
               triggerNotification('success', "Batch Complete! All items saved.");
               setTimeout(() => onExit(), 1500);
           }
       } else {
           setIsSaving(false);
           triggerNotification('error', "Save Failed: " + result.error);
       }
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 font-sans relative">
      
      {/* 0. NOTIFICATION LAYER */}
      <NotificationToast type={notification?.type} message={notification?.message} />

      {/* 1. TOOLBAR */}
      <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm z-20 shrink-0">
         <div className="flex items-center space-x-4">
            <button onClick={onExit} className="text-gray-500 hover:text-gray-800 font-medium transition-colors">← Exit</button>
            <div className="flex flex-col">
                <span className="font-bold text-gray-800 text-lg">
                {isBreakdown ? "Standards Map Review" : 
                 isDeckView ? "Instructional Deck Review" : 
                 `Review Item ${currentIndex + 1} of ${assetsArray.length}`}
                </span>
                {!isBreakdown && (
                    <span className="text-xs text-gray-400 font-mono">
                        ID: {currentAsset.question_meta?.id || "NEW"}
                    </span>
                )}
            </div>
         </div>
         
         <div className="flex items-center gap-4">
             {/* EDIT JSON BUTTON (Only for Item View) */}
             {isItemView && (
                 <button 
                    onClick={() => setIsJsonEditorOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 font-bold text-sm transition-all border border-indigo-100"
                 >
                    <span className="font-mono text-xs">{`{ }`}</span> Edit JSON
                 </button>
             )}

             <div className="h-6 w-px bg-gray-300 mx-2"></div>

             {!isBreakdown && (
                <button 
                    className="text-red-500 hover:text-red-700 font-bold text-sm px-2"
                    onClick={() => {
                        if (currentIndex < assetsArray.length - 1) setCurrentIndex(c => c + 1);
                        else onExit();
                    }}
                >
                    Skip
                </button>
             )}

             <button 
                onClick={handleApprove} 
                disabled={isSaving} 
                className="bg-gray-900 hover:bg-black text-white px-6 py-2 rounded-lg font-bold shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
             >
                {isSaving ? "Saving..." : (currentIndex === assetsArray.length - 1 || isBreakdown) ? "Finish Batch" : "Approve & Next →"}
             </button>
         </div>
      </div>

      {/* 2. MAIN WORKSPACE AREA */}
      <div className="flex-1 overflow-y-auto relative">
         <div className="max-w-5xl mx-auto p-8 pb-32">
             
             {/* CASE A: STANDARDS BREAKDOWN (Full Screen Editor) */}
             {isBreakdown && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden min-h-[600px]">
                    <StandardsBreakdownEditor data={currentAsset} onUpdate={setCurrentAsset} />
                </div>
             )}

             {/* CASE B: DECK VIEW (Instruction / Bell Ringer) */}
             {isDeckView && (
                <div className="bg-white rounded-xl shadow-xl overflow-hidden min-h-[80vh]">
                   <StructuredAssetEditor data={currentAsset} onUpdate={setCurrentAsset} />
                </div>
             )}

             {/* CASE C: ITEM VIEW (Assessment / Practice) - NEW VERTICAL LAYOUT */}
             {isItemView && (
                <div className="space-y-8 animate-fadeIn">
                   
                   {/* 1. VISUAL PREVIEW CARD */}
                   <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                       <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex justify-between items-center">
                           <h3 className="font-bold text-gray-500 text-xs uppercase tracking-widest">Student View Simulation</h3>
                           <span className="text-[10px] bg-indigo-100 text-indigo-600 px-2 py-1 rounded font-bold border border-indigo-200">
                               Interactive Mode
                           </span>
                       </div>
                       
                       {/* Expanded Container for Visual Engine */}
                       <div className="p-8 min-h-[500px] flex justify-center items-start bg-white">
                           <div className="w-full max-w-4xl">
                                <VisualPreview questionData={currentAsset} />
                           </div>
                       </div>
                   </div>

                   {/* 2. TEACHER VERIFICATION KEY */}
                   <TeacherAnswerKey asset={currentAsset} />

                </div>
             )}
         </div>
      </div>

      {/* 3. JSON EDITOR MODAL (Overlay) */}
      {isJsonEditorOpen && isItemView && (
          <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-8 animate-fadeIn">
              <div className="bg-white w-full max-w-6xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden ring-1 ring-white/20">
                  
                  {/* Modal Header */}
                  <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 bg-gray-50 shrink-0">
                      <div className="flex items-center gap-3">
                          <h3 className="font-bold text-gray-800 text-lg">Raw JSON Editor</h3>
                          <span className="text-xs font-mono text-gray-400 bg-gray-200 px-2 py-1 rounded">Read/Write Mode</span>
                      </div>
                      <button 
                        onClick={() => setIsJsonEditorOpen(false)}
                        className="text-gray-400 hover:text-gray-700 text-3xl leading-none transition-colors"
                      >
                          &times;
                      </button>
                  </div>
                  
                  {/* Modal Body */}
                  <div className="flex-1 overflow-hidden relative bg-white">
                      <StructuredAssetEditor data={currentAsset} onUpdate={setCurrentAsset} initialJsonMode={true} />
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}