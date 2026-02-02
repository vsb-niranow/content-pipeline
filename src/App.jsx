// src/App.jsx
import React, { useState } from 'react';
import ConfigurationForm from './components/1-configure/ConfigurationForm';
import Workspace from './components/2-workspace/Workspace';
import { PromptEngine } from './services/promptEngine';
import { GeminiService } from './services/geminiService';
import { LoggingService } from './services/loggingService';

export default function App() {
  const [appState, setAppState] = useState('CONFIGURE'); 
  const [generationContext, setGenerationContext] = useState(null);
  const [generatedResult, setGeneratedResult] = useState(null);

  const handleConfigComplete = async (config) => {
    setAppState('GENERATING');
    setGenerationContext(config);

    try {
      // --- FIX: USE PRE-FETCHED CONCEPT ERRORS ---
      // We trust the specific list passed from the ConfigurationForm (which is filtered by Concept).
      const dbContext = {
        fetchedErrors: config.fetchedErrors || [],
        siblingConcepts: config.siblingConcepts || [] 
      };

      console.log("Constructing Prompt for:", config.templateType);
      
      // 2. Hydrate Prompt
      const finalPrompt = PromptEngine.constructPrompt(config.templateType, config, dbContext);

      // 3. Call AI
      const rawJson = await GeminiService.generateContent(finalPrompt);

      // 4. Log
      await LoggingService.logGenerationEvent(config, finalPrompt, rawJson);
      
      setGeneratedResult(rawJson);
      setAppState('REVIEW');

    } catch (error) {
      console.error("Pipeline Failed:", error);
      alert("Generation Failed. Check Console.");
      setAppState('CONFIGURE');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      
      <header className="bg-white border-b border-gray-200 px-6 py-4 mb-4 sticky top-0 z-50 flex items-center justify-between">
        <h1 className="text-xl font-bold text-indigo-600 tracking-tight flex items-center gap-2">
           <span className="text-2xl">❖</span> NiraNow Factory 
        </h1>
        <div className="text-xs font-mono text-gray-400">
           Status: <span className={appState === 'CONFIGURE' ? 'text-blue-500' : 'text-gray-500'}>{appState}</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pb-10">
        
        {appState === 'CONFIGURE' && (
          <div className="max-w-xl mx-auto mt-10">
            <ConfigurationForm onConfigComplete={handleConfigComplete} />
          </div>
        )}

        {appState === 'GENERATING' && (
          <div className="flex flex-col items-center justify-center h-[60vh]">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mb-6"></div>
            <h2 className="text-xl font-bold text-gray-700 animate-pulse">Architecting Content...</h2>
            <p className="text-sm text-gray-500 mt-2">Consulting Gemini & Firestore</p>
          </div>
        )}

        {appState === 'REVIEW' && generatedResult && (
          <Workspace 
            generatedAssets={generatedResult} 
            generationContext={generationContext} 
            onExit={() => {
              setGeneratedResult(null);
              setGenerationContext(null);
              setAppState('CONFIGURE');
            }}
          />
        )}

      </main>
    </div>
  );
}