import React, { useState, useEffect } from 'react';
import AmendaVisualEngine from '../visual-engine/AmendaVisualEngine';

// --- ICONS ---
const IconCheck = () => <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>;
const IconX = () => <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>;

// --- HELPER: ITEM CARD (With Hybrid Scaling) ---
const ItemCard = ({ text, visual, isSelected, onClick, className = "" }) => {
    
    // 1. HYBRID SCALING LOGIC
    const COMPACT_MODELS = ['GEOMETRY_SHAPE', 'CLOCK_FACE', 'FRACTION_MODEL', 'TEN_FRAME', 'CANVAS'];
    const isCompact = visual && COMPACT_MODELS.includes(visual.model_type);

    let containerStyle = {
        width: '200%',       
        height: '200%',
        transform: 'scale(0.5)', 
        transformOrigin: 'top center', 
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    };

    if (isCompact) {
        containerStyle = {
            width: '100%',
            height: '100%',
            transform: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        };
    }

    return (
        <div 
            onClick={onClick}
            className={`relative rounded-xl border-2 transition-all overflow-hidden bg-white cursor-pointer hover:border-indigo-300 flex flex-col ${className} ${isSelected ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-gray-200'}`}
        >
            {visual ? (
                <>
                    <div className="relative flex-1 bg-slate-50 overflow-hidden min-h-[160px]"> 
                        <div className="absolute inset-0 pointer-events-none flex justify-center p-4">
                            <div style={containerStyle}>
                                <AmendaVisualEngine 
                                    visualConfig={{...visual, interaction_rules: null}} 
                                    isInteractive={false} 
                                />
                            </div>
                        </div>
                    </div>
                    {text && (
                        <div className="p-3 text-xs text-center border-t border-gray-100 font-bold text-gray-600 bg-white z-10 relative shrink-0">
                            {text}
                        </div>
                    )}
                </>
            ) : (
                <div className="p-4 flex items-center justify-center min-h-[80px] font-medium text-gray-700 h-full">
                    {text}
                </div>
            )}
            
            {isSelected && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-sm z-20">
                    <span className="w-2 h-2 bg-white rounded-full"></span>
                </div>
            )}
        </div>
    );
};

// --- MAIN COMPONENT ---
export default function VisualPreview({ questionData }) {
  const [userSelection, setUserSelection] = useState([]); 
  const [userState, setUserState] = useState(null);       
  const [textInput, setTextInput] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [shuffledOptions, setShuffledOptions] = useState([]);

  useEffect(() => {
      setUserState(questionData.initial_user_state || null);
      setUserSelection([]); 
      setTextInput("");
      setFeedback(null);

      if (questionData.options && Array.isArray(questionData.options)) {
          const randomized = [...questionData.options].sort(() => Math.random() - 0.5);
          setShuffledOptions(randomized);
      } else {
          setShuffledOptions([]);
      }
  }, [questionData]);

  // --- INTERACTION HANDLING ---
  const interactionType = questionData.alignment?.interaction_type || "";
  const isMulti = interactionType.includes("MULTI") || interactionType.includes("Select all");

  const handleSelection = (id) => {
      if (isMulti) {
          setUserSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
      } else {
          setUserSelection([id]);
      }
  };

  const resolveId = (item, index) => {
      if (item.id && item.id !== "null") return item.id;
      return `opt_${index}`;
  };

  // --- CHECK ANSWER LOGIC (UPDATED) ---
  const handleCheck = () => {
      setFeedback(null);
      
      const logic = questionData.validation_logic || {}; 
      if (!questionData.validation_logic && !questionData.options) return;

      let isCorrect = false;
      let diagnosis = null;

      // 1. MATCH_GRAPH_VALUES (Charts)
      if (logic.method === "MATCH_GRAPH_VALUES") {
          const correctData = logic.correct_data;
          if (!Array.isArray(correctData)) {
              const currentState = userState || {};
              isCorrect = Object.entries(correctData).every(([key, val]) => currentState[key] === val);
          } else {
              const uArr = (userState?.points || []).sort((a,b) => a-b);
              const tArr = [...correctData].sort((a,b) => a-b);
              isCorrect = JSON.stringify(uArr) === JSON.stringify(tArr);
          }
      }

      // 2. MATCH_CELL_IDS / PARTITION (Geometry & Grids) -- [THIS IS THE FIX]
      else if (['MATCH_CELL_IDS', 'MATCH_PARTITION_SELECTION'].includes(logic.method)) {
          let selected = [];
          if (Array.isArray(userState)) {
              selected = userState; 
          } else if (userState && typeof userState === 'object') {
              // Normalize the messy state object to a simple array
              selected = userState.selectedParts || userState.selectedIds || userState.selectedCells || [];
          }

          const target = logic.correct_cell_ids || [];
          
          // A. Check Correctness
          if (logic.method === 'MATCH_PARTITION_SELECTION' && logic.correct_count) {
              isCorrect = selected.length === logic.correct_count;
          } else {
              // Basic array match (length must match + all items must be in target)
              isCorrect = selected.length === target.length && selected.every(id => target.includes(id));
          }

          // B. Scan for Specific Distractor Rules (The Missing Piece!)
          if (!isCorrect && logic.distractor_rules) {
              const matchedRule = logic.distractor_rules.find(rule => {
                  const trigger = rule.trigger_cell_ids || [];
                  // Exact Match Check: Same Length AND Same Items
                  return trigger.length === selected.length && trigger.every(id => selected.includes(id));
              });
              
              if (matchedRule) {
                  diagnosis = matchedRule.diagnosis?.teacher_insight;
              }
          }
      }

      // 3. SYMMETRY LINE (Forgiving Logic for Kids)
      else if (logic.method === 'MATCH_SYMMETRY_LINE') {
          const lines = userState?.drawnLines || (userState?.drawnLine ? [userState.drawnLine] : []);
          
          if (lines.length === 0) {
              isCorrect = false;
              diagnosis = "No lines drawn.";
          } else {
              // FIX 1: UPDATE CENTER to 125 (Matches the new Visual Engine)
              const cx = 125, cy = 125; 
              
              // Helper: Normalize angle to 0-180
              const getAngle = (line) => {
                  let a = Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * (180 / Math.PI);
                  if (a < 0) a += 180;
                  return a % 180;
              };

              // VALIDATE EVERY LINE
              // A line is valid if:
              // 1. It passes close to the center (Center Check)
              // 2. Its angle matches one of the valid_angles (Angle Check)
              
              const badLine = lines.find(line => {
                  // A. Center Check (Math: Perpendicular distance from point to line)
                  // Formula: |(y2-y1)x0 - (x2-x1)y0 + x2y1 - y2x1| / length
                  const numerator = Math.abs((line.y2 - line.y1)*cx - (line.x2 - line.x1)*cy + line.x2*line.y1 - line.y2*line.x1);
                  const denominator = Math.sqrt(Math.pow(line.y2 - line.y1, 2) + Math.pow(line.x2 - line.x1, 2));
                  const dist = numerator / (denominator || 1);
                  
                  // FIX 2: Widen Tolerance from 15 -> 25px (Forgive shaky hands)
                  if (dist > 25) return true; 

                  // B. Angle Check
                  const userAngle = getAngle(line);
                  
                  if (logic.valid_angles?.length) {
                      // Check if this angle matches ANY allowed angle
                      const matchesAny = logic.valid_angles.some(target => {
                          const diff = Math.abs(target - userAngle);
                          // FIX 3: Widen Angle Tolerance from 10 -> 15 degrees
                          // Checks both normal diff and "wrap around" diff (e.g. 179 vs 1)
                          return diff < 15 || Math.abs(diff - 180) < 15; 
                      });
                      
                      if (!matchesAny) return true; // Wrong angle!
                  }
                  return false; // This line is good!
              });

              // C. Count Check
              const required = logic.required_count || 1;
              const hasEnough = lines.length >= required;

              isCorrect = !badLine && hasEnough;

              // DIAGNOSIS
              if (badLine) {
                  const badAngle = getAngle(badLine);
                  // Check Distractors (e.g. Diagonal on Rectangle)
                  if (logic.distractor_rules) {
                       const rule = logic.distractor_rules.find(r => {
                          const diff = Math.abs(r.trigger_angle - badAngle);
                          return diff < 15 || Math.abs(diff - 180) < 15;
                       });
                       if (rule) diagnosis = rule.diagnosis?.teacher_insight;
                  }
                  if (!diagnosis) diagnosis = "One of your lines is crooked or not a line of symmetry. Tap it to remove it.";
              } else if (!hasEnough) {
                  diagnosis = `You found ${lines.length}, but there are ${required} lines of symmetry. Keep looking!`;
              }
          }
      }

      // 4. MULTIPLE CHOICE
      else if (questionData.options) {
          const correctIds = questionData.options
            .map((o, i) => ({ ...o, _safeId: resolveId(o, i) })) 
            .filter(o => o.is_correct)                         
            .map(o => o._safeId);                              
          
          isCorrect = userSelection.length === correctIds.length && userSelection.every(id => correctIds.includes(id));
          
          if (!isCorrect) {
              const wrongId = userSelection.find(id => !correctIds.includes(id));
              const wrongOpt = questionData.options.find((o, i) => resolveId(o, i) === wrongId);
              diagnosis = wrongOpt?.diagnosis?.teacher_insight;
          }
      }

      // 5. TEXT INPUT
      else if (logic.method === "MATCH_TEXT") {
          const answers = (logic.correct_values || []).map(v => v.toLowerCase().trim());
          isCorrect = answers.includes(textInput.trim().toLowerCase());
      }

      setFeedback({ 
          type: isCorrect ? 'success' : 'error', 
          text: isCorrect ? (questionData.success_feedback?.text || "Correct!") : "Incorrect. Try again.",
          insight: diagnosis || questionData.default_diagnosis?.teacher_insight 
      });
  };
 

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm overflow-hidden">
        
        <div className="flex-1 overflow-y-auto p-8">
           
           {/* STEM */}
           {questionData.content?.prompt_text && (
             <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-800 leading-relaxed">{questionData.content.prompt_text}</h3>
             </div>
           )}

           {/* STIMULUS DATA */}
            {questionData.content?.stimulus_data && (
                <div className="mt-4 mb-6 p-4 bg-gray-50 border-l-4 border-indigo-500 rounded-r-lg text-gray-700 font-mono text-sm whitespace-pre-wrap">
                    {questionData.content.stimulus_data}
                </div>
            )}

           {/* MAIN VISUAL STAGE */}
           {questionData.visual_config && (
             <div className="mb-8 min-h-[300px] border border-slate-200 rounded-xl flex items-center justify-center shadow-sm overflow-hidden bg-slate-50 relative">
                <AmendaVisualEngine
                   visualConfig={questionData.visual_config}
                   userState={userState} 
                   setUserState={setUserState} 
                   interactionRules={questionData.interaction_rules}
                   isInteractive={!questionData.options} 
                />
             </div>
           )}
           
           {/* INTERACTION AREA */}
           <div className="space-y-6 max-w-4xl mx-auto">
                
                {/* A. CHOICE BUTTONS */}
                {shuffledOptions.length > 0 && (
                    <div className={`grid gap-4 ${shuffledOptions.some(o => o.visual_config) ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {shuffledOptions.map((opt, idx) => {
                            const safeId = resolveId(opt, idx);
                            return (
                                <ItemCard 
                                    key={safeId}
                                    text={opt.text}
                                    visual={opt.visual_config}
                                    isSelected={userSelection.includes(safeId)}
                                    onClick={() => handleSelection(safeId)}
                                />
                            );
                        })}
                    </div>
                )}

                {/* B. TEXT ENTRY */}
                {!questionData.options && questionData.content?.target_interaction_mode === 'MODE_TEXT_ENTRY' && (
                    <input 
                        type="text" 
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Type answer..."
                        className="w-full p-4 text-lg border-2 border-gray-300 rounded-xl outline-none focus:border-indigo-500"
                    />
                )}
           </div>

           {/* FEEDBACK DISPLAY */}
           {feedback && (
               <div className={`mt-6 p-4 rounded-xl border flex gap-3 animate-fadeIn ${feedback.type === 'success' ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
                   <div className="shrink-0 pt-1">{feedback.type === 'success' ? <IconCheck /> : <IconX />}</div>
                   <div>
                       <div className="font-bold text-lg">{feedback.type === 'success' ? 'Correct!' : 'Incorrect'}</div>
                       <div className="opacity-90">{feedback.text}</div>
                        {feedback.insight && (
                           <div className="mt-2 text-sm bg-white/50 p-2 rounded border border-black/5 font-mono">
                               <strong>Diagnosis:</strong> {feedback.insight}
                           </div>
                       )}
                   </div>
               </div>
           )}
        </div>
        
        {/* CHECK ANSWER BUTTON */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
            <button onClick={handleCheck} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all active:scale-95">Check Answer</button>
        </div>
    </div>
  );
}