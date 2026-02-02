// src/utils.js

export const isNoneOrEmpty = (val) => {
  if (!val) return true;
  if (typeof val === 'string' && val.trim().toUpperCase() === 'NONE') return true;
  if (typeof val === 'object' && Object.keys(val).length === 0) return true;
  return false;
};

export const validateResponse = (userState, validationSchema, assets = []) => {
  if (!validationSchema || userState === null || userState === undefined) {
    return { isCorrect: false, diagnosis: null };
  }
  
  const { method } = validationSchema;

  try {
    switch (method) {
      // --- 1. GRID & PARTITION VALIDATION ---
      case 'GRID_DIMENSIONS':
        return { 
          isCorrect: userState.rows === validationSchema.correct_rows && 
                     userState.cols === validationSchema.correct_cols 
        };
      
      case 'MATCH_PARTITION': 
        return { isCorrect: userState.partitions === validationSchema.correct_partitions };

      // --- 2. SUM VALUE (Updated for Money) ---
      case 'SUM_VALUE': {
        let totalValue = 0;
        const droppedIds = Object.values(userState.droppedItems || {}).flat();
        
        droppedIds.forEach(itemId => {
           const asset = assets.find(a => a.id === itemId);
           if (!asset) return;

           // A. Explicit Value (e.g., Number tokens)
           if (asset.value !== undefined) {
               totalValue += asset.value;
           } 
           // B. Money Variants (Map text to value)
           else if (asset.type === 'currency_item') {
               const map = { 
                   'penny': 0.01, 'nickel': 0.05, 'dime': 0.10, 'quarter': 0.25, 
                   '1_bill': 1, '5_bill': 5, '10_bill': 10, '20_bill': 20, '100_bill': 100 
               };
               totalValue += (map[asset.variant] || 0);
           }
        });
        
        // Floating point comparison safe-guard
        return { isCorrect: Math.abs(totalValue - validationSchema.target_value) < 0.001 };
      }

      // --- 3. COUNT CHECK ---
      case 'CONTAINS_ITEMS': {
        const reqs = validationSchema.required_counts || {};
        let allMet = true;
        
        Object.keys(reqs).forEach(zone => {
            const rule = reqs[zone]; // e.g. { item: 'bear', count: 3 }
            const itemsInZone = userState.droppedItems?.[zone] || [];
            
            const count = itemsInZone.filter(id => {
                const a = assets.find(x => x.id === id);
                return a && a.type === rule.item;
            }).length;
            
            if (count !== rule.count) allMet = false;
        });
        return { isCorrect: allMet };
      }

      // --- 4. SELECTION CHECK (Universal) ---
      case 'MATCH_CELL_IDS': {
        const correct = (validationSchema.correct_cell_ids || []).sort();
        let user = [];
        
        if (Array.isArray(userState)) user = userState; // Charts
        else if (userState.selectedParts) user = userState.selectedParts; // Fraction/Geo
        else if (userState.selectedCells) user = userState.selectedCells; // Grid
        else if (userState.selectedIds) user = userState.selectedIds; // Canvas
        else if (userState.points) user = userState.points; // Line Plot
        
        return { isCorrect: JSON.stringify(correct.sort()) === JSON.stringify(user.sort()) };
      }

      // --- 5. TEXT INPUT ---
      case 'MATCH_TEXT': {
          const input = String(userState).trim().toLowerCase();
          const correctValues = (validationSchema.correct_values || []).map(v => String(v).toLowerCase());
          
          if (correctValues.includes(input)) return { isCorrect: true };

          const matchedDistractor = (validationSchema.distractor_rules || []).find(rule => 
            String(rule.trigger).trim().toLowerCase() === input
          );
          
          return { 
              isCorrect: false, 
              diagnosis: matchedDistractor ? matchedDistractor.diagnosis : null 
          };
      }
      
      // --- 6. MULTIPLE CHOICE ---
      case 'MATCH_OPTION_ID': {
          // Handled by VisualPreview usually, but good to have helper here
          return { isCorrect: userState === validationSchema.correct_option_id };
      }

      // --- NEW: VALIDATE SYMMETRY LINE ---
      case 'MATCH_SYMMETRY_LINE': {
          const line = userState?.drawnLine;
          if (!line) return { isCorrect: false, diagnosis: "No line drawn." };
          
          // Logic: Check distance of line segment from center (100,100)
          const cx = 100, cy = 100;
          const num = Math.abs((line.y2-line.y1)*cx - (line.x2-line.x1)*cy + line.x2*line.y1 - line.y2*line.x1);
          const den = Math.sqrt(Math.pow(line.y2-line.y1, 2) + Math.pow(line.x2-line.x1, 2));
          const dist = num / den;

          return { 
              isCorrect: dist < 15, // Tolerance of 15px
              diagnosis: dist >= 15 ? "The line does not pass through the center of symmetry." : null
          };
      }

      // --- NEW: VALIDATE SELECTION COUNT (Partitioning) ---
      case 'MATCH_PARTITION_SELECTION': {
          const selected = userState?.selectedParts || [];
          const targetCount = validationSchema.correct_count;
          
          if (selected.length !== targetCount) {
              return { 
                  isCorrect: false, 
                  diagnosis: `You selected ${selected.length} parts, but needed ${targetCount}.` 
              };
          }
          // Check for "Equal Parts" Requirement
          if (validationSchema.require_equal && assets?.render_data?.partition_style === 'UNEQUAL') {
              return { isCorrect: false, diagnosis: "These parts are not equal sizes." };
          }
          return { isCorrect: true };
      }

      default:
        console.warn('Unknown validation method:', method);
        return { isCorrect: false };
    }
  } catch (err) {
    console.error("Validation failed:", err);
    return { isCorrect: false, error: err.message };
  }
};