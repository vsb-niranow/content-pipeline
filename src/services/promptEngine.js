import { PROMPT_TEMPLATES } from '../prompts/index';

export const PromptEngine = {
  
  constructPrompt(templateType, inputs, dbContext) {
    console.log(`📝 Hydrating Template: ${templateType}`);

    // 1. Get Template
    let rawTemplate = PROMPT_TEMPLATES[templateType];
    
    if (!rawTemplate) {
        console.warn(`Template ${templateType} not found.`);
        return `Generate content for ${inputs.targetStandard}`;
    }

    // Helper: Safely convert to string
    const val = (v, fallback = '') => (v !== null && v !== undefined) ? String(v) : fallback;

    // Helper: Handle Sibling Concepts (Array of Strings OR Objects)
    let siblingString = "None";
    if (inputs.siblingConcepts && Array.isArray(inputs.siblingConcepts) && inputs.siblingConcepts.length > 0) {
        siblingString = inputs.siblingConcepts.map(s => {
            if (typeof s === 'string') return s; // It's just a name
            return s.name || s.id; // It's an object
        }).join(', ');
    }

    // 2. Hydrate Common Fields (All Modes)
    let hydrated = rawTemplate
      .replace(/\[INSERT_GRADE\]/g, val(inputs.targetGrade, '5'))
      .replace(/\[INSERT_STANDARD\]/g, val(inputs.targetStandard, 'UNKNOWN'))
      .replace(/\[INSERT_STANDARD_TITLE\]/g, val(inputs.targetStandardTitle, ''))
      .replace(/\[INSERT_TARGET_CONCEPT\]/g, val(inputs.targetConcept, 'General'))
      .replace(/\[INSERT_STANDARD_DESCRIPTION\]/g, val(inputs.targetStandardDescription, ''))
      .replace(/\[INSERT_STANDARD_SAFE\]/g, val(inputs.targetStandard, 'STD').replace(/[^a-zA-Z0-9]/g, ''));

    // 3. Hydrate INSTRUCTION Mode
    if (templateType === 'INSTRUCTION') {
        hydrated = hydrated
           .replace(/\[INSERT_GROUP_SELECTOR\]/g, val(inputs.targetGroup, 'YELLOW'))
           .replace(/\[INSERT_GROUP\]/g, val(inputs.targetGroup, 'YELLOW'))
           .replace(/\[INSERT_THEME_LIST\]/g, val(inputs.targetThemeList, 'General'))
           .replace(/\[INSERT_VISUAL_CONSTRAINT\]/g, val(inputs.visualConstraint, 'None'));
           
        // Inject Errors
        const errorListJson = inputs.fetchedErrors && inputs.fetchedErrors.length > 0
          ? JSON.stringify(inputs.fetchedErrors.map(e => ({ 
              id: e.id, 
              display_name: e.display_name, 
              teacher_insight: e.teacher_insight, 
              error_type: e.error_type 
            })))
          : "[]"; 
        hydrated = hydrated.replace(/\[INSERT_FETCHED_ERROR_LIST\]/g, errorListJson);
        
        // Sibling List
        hydrated = hydrated.replace(/\[INSERT_LIST\]/g, siblingString);
    }

    // 4. Hydrate ASSESSMENT / PRACTICE / BELL_RINGER
    if (['ASSESSMENT', 'PRACTICE', 'BELL_RINGER'].includes(templateType)) {
        hydrated = hydrated
           .replace(/\[INSERT_INTERACTION_TYPE\]/g, val(inputs.interactionType, 'CHOICE_SINGLE'))
           .replace(/\[INSERT_STYLE\]/g, val(inputs.cognitiveStyle, 'DIRECT'))
           
           .replace(/\[INSERT_GROUP\]/g, val(inputs.targetGroup, 'YELLOW')) 
           
           .replace(/\[INSERT_STIMULUS_FORMAT\]/g, val(inputs.stimulusFormat, 'TEXT_ONLY'))
           .replace(/\[INSERT_OFFSET_NUMBER\]/g, val(inputs.rotationOffset, '0'))
           .replace(/\[INSERT_DOK_LEVEL\]/g, val(inputs.dokLevel, '1'))
           
           // --- VISUAL ENGINE TAGS (FIXED) ---
           // We now map specific inputs to specific tags
           .replace(/\[INSERT_ENGINE\]/g, val(inputs.visualEngine, 'NONE'))
           .replace(/\[INSERT_MODEL\]/g, val(inputs.visualModel, 'NONE'))
           .replace(/\[INSERT_REQUIREMENT\]/g, val(inputs.visualRequirement, 'NONE')) // Fallback for templates using old tag
           
           .replace(/\[INSERT_MODE\]/g, val(inputs.interactionMode, 'NONE'))

           // --- DIRECTOR MODE TAGS ---
           .replace(/\[INSERT_THEME_LIST\]/g, val(inputs.targetThemeList, 'General'))
           .replace(/\[INSERT_VISUAL_CONSTRAINT\]/g, val(inputs.visualConstraint, 'None'));

        // Inject Errors
        const errorListJson = inputs.fetchedErrors && inputs.fetchedErrors.length > 0
          ? JSON.stringify(inputs.fetchedErrors.map(e => ({ 
              id: e.id, 
              display_name: e.display_name, 
              teacher_insight: e.teacher_insight, 
              error_type: e.error_type 
            })))
          : "[]";

        hydrated = hydrated
           .replace(/\[INSERT_FETCHED_ERROR_LIST\]/g, errorListJson)
           .replace(/\[INSERT_LIST\]/g, siblingString);
    }
    
    return hydrated;
  }
};