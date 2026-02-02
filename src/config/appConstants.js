// src/config/appConstants.js

export const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8"];

export const GENERATOR_MODES = {
  STANDARDS_BREAKDOWN: { label: "Standards Breakdown", icon: "🗺️" },
  ASSESSMENT: { label: "Assessment Item", icon: "📝" },
  PRACTICE: { label: "Practice Batch", icon: "⚡" },
  // --- NEW MODES ---
  BELL_RINGER: { label: "Bell Ringer", icon: "🔔" },
  INSTRUCTION: { label: "Instructional Script", icon: "👩‍🏫" },
};

// --- NEW THEME CONSTANTS ---
export const THEMES = [
  "Soccer", "Basketball", "Tennis", // Sports
  "Animals", "Toys", "Snacks", "Classroom", "Playground", // K-2
  "Minecraft", "Video Games", "Space", // High Engagement
  "Shopping", "Recipes", "Budgeting", // Real World
  "Science Data", "Architecture", "Travel" // Professional
];

export const INTERACTION_TYPES = [
  "CHOICE_SINGLE (N=3)", "CHOICE_MULTI (N=2)", "TEXT_ENTRY (N=3)", 
  "DROP_DOWN (N=3)", "SORTING (N=2)", "ORDERING (N=3)", "MATCHING (N=3)","GRAPH_BUILDER (No Options)"
];

export const INTERACTION_MODES = [
  "NONE", "MODE_PARTITION", "MODE_DRAG_DROP", "MODE_SELECT", "MODE_TOGGLE", "MODE_TEXT_ENTRY","MODE_DRAW_LINE"
];

export const COGNITIVE_STYLES = [
  "DIRECT", "INTERPRETATION", "MISDIRECTION", "MULTI_STEP", "ERROR_ANALYSIS"
];

export const DOK_LEVELS = [1, 2, 3, 4];

// --- REFACTORED VISUAL CONSTANTS ---
export const VISUAL_ENGINES = {
  NONE: "NONE",
  SCHEMATIC: "ENGINE_SCHEMATIC",       // Geometry, Measurement, Fractions
  MANIPULATIVE: "ENGINE_MANIPULATIVE", // Counters, Money, Blocks
  CHART: "ENGINE_CHART"                // Graphs, Tables
};

export const VISUAL_MODELS = {
  NONE: ["NONE"],
  
  // Geometry & Measurement
  ENGINE_SCHEMATIC: [
    "CANVAS",           // Custom composite shapes
    "NUMBER_LINE", 
    "CLOCK_FACE",       
    "RULER_VIEW",
    "GRID_MODEL",       // Area/Array
    "GEOMETRY_SHAPE",   // Polygons
    "FRACTION_MODEL"    // Pie/Bar
  ],

  // Number Sense
  ENGINE_MANIPULATIVE: [
    "SCATTER",          // Random pile
    "GRID_LAYOUT",      // Ordered array
    "TEN_FRAME",
    "PLACE_VALUE_MAT"
  ],

  // Data
  ENGINE_CHART: [
    "BAR_GRAPH", 
    "LINE_PLOT", 
    "HUNDREDS_CHART", 
    "TALLY_CHART",
    "PICTURE_GRAPH"
  ]
};

export const TARGET_GROUPS = ["RED", "YELLOW", "GREEN"];

export const STIMULUS_FORMATS = [
  "TEXT_ONLY", "SHORT_STORY", "DATA_TABLE", "DIAGRAM_ANALYSIS", "CONVERSATION"
];

export const COLLECTION_MAP = {
  STANDARDS_BREAKDOWN: "standards_breakdowns",
  ASSESSMENT: "assessment_items",
  PRACTICE: "practice_batches",
  // --- NEW COLLECTIONS ---
  BELL_RINGER: "bell_ringers",
  INSTRUCTION: "instructional_modules"
};

export const GEOMETRY_SUB_MODE_MAPPING = {
  MODE_SELECT: "WHOLE",   // Select the entire object
  FACE: "FACE",           // Select surfaces (3D)
  EDGE: "EDGE",           // Select lines
  VERTEX: "VERTEX",       // Select corners
  MODE_PARTITION: "PARTITION", // Select slices (Fractions)
  MODE_DRAW_LINE: "DRAW_LINE"  // Draw Symmetry/Cut lines
};