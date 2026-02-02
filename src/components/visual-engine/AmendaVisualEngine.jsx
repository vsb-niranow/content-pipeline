// src/components/visual-engine/AmendaVisualEngine.jsx
import React from 'react';
import { RENDERER_REGISTRY } from './rendererRegistry';

export default function AmendaVisualEngine({ 
  visualConfig,    
  interactionRules,
  userState,      
  setUserState,   
  isInteractive   
}) {

  // 1. Strict Validation: Return NULL if no valid visual is requested
  if (!visualConfig || !visualConfig.model_type || 
      visualConfig.model_type === 'NONE' || 
      visualConfig.model_type === 'null') {
    return null;
  }

  // 2. Resolve Renderer
  const { model_type, render_data } = visualConfig;
  const SpecificRenderer = RENDERER_REGISTRY[model_type];

  if (!SpecificRenderer) {
    // This is the ONLY time the engine should show an error box
    return (
      <div className="p-4 text-center border-2 border-dashed border-red-200 bg-red-50 rounded-lg">
        <span className="text-red-500 font-bold text-xs">Visual Model Missing: {model_type}</span>
      </div>
    );
  }

  // 3. Render
  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <SpecificRenderer
        renderData={render_data || { initial_assets: [] }}
        userState={userState}
        setUserState={setUserState}
        interactionRules={interactionRules || {}}
        isInteractive={isInteractive}
        modelType={model_type}
      />
    </div>
  );
}