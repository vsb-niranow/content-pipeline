import { db } from '../config/firebase';
import { collection, getDocs, doc, setDoc, query, where, writeBatch } from 'firebase/firestore';

export const FirestoreService = {
  
  // --- READ METHODS ---

  async getStandards(gradeLevel) {
    try {
      const q = query(collection(db, "content_standards"), where("grade", "in", [Number(gradeLevel), String(gradeLevel)]));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error("Error fetching standards:", error);
      return [];
    }
  },

  async getConcepts(standardId) {
    try {
      let q = query(collection(db, "content_concepts"), where("standard_id", "==", standardId));
      let snapshot = await getDocs(q);
      if (snapshot.empty) {
         q = query(collection(db, "content_concepts"), where("parent_standard_id", "==", standardId));
         snapshot = await getDocs(q);
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error("Error fetching concepts:", error);
      return [];
    }
  },

  async getErrorsForConcept(conceptId) {
    try {
      const q = query(collection(db, "error_definitions"), where("hierarchy.concept_id", "==", conceptId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      return [];
    }
  },

  async getErrorsForStandard(standardId) {
    try {
      const q = query(collection(db, "error_definitions"), where("standard_id", "==", standardId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      return [];
    }
  },

  // --- WRITE METHODS ---

  /**
   * SAVES: Standard Definition + Concepts + Errors
   * CRITICAL: Accepts 4 arguments now.
   */
  async saveStandardsBreakdown(grade, standardId, standardTitle, standardDesc, parsedJson) {
    // Safety check
    if (!parsedJson) {
      return { success: false, error: "No content generated to save." };
    }

    const batch = writeBatch(db); 
    
    try {
      // A. Save the Standard Document itself (Seeding the DB)
      const standardRef = doc(db, "content_standards", standardId);
      batch.set(standardRef, {
        id: standardId,
        grade: grade,
        title: standardTitle || "",
        description: standardDesc || "No description provided", 
        updated_at: new Date().toISOString()
      }, { merge: true });

      // B. Save Concepts
      if (parsedJson.concepts && Array.isArray(parsedJson.concepts)) {
        parsedJson.concepts.forEach(concept => {
          const conceptRef = doc(db, "content_concepts", concept.id);
          batch.set(conceptRef, {
            ...concept,
            grade_level: grade,       
            standard_id: standardId,
            created_at: new Date().toISOString()
          });
        });
      }

      // C. Save Errors
      if (parsedJson.errors && Array.isArray(parsedJson.errors)) {
        parsedJson.errors.forEach(error => {
          const errorRef = doc(db, "error_definitions", error.id);
          batch.set(errorRef, {
            ...error,
            grade_level: grade,       
            standard_id: standardId,
            created_at: new Date().toISOString()
          });
        });
      }

      await batch.commit();
      return { success: true };

    } catch (error) {
      console.error("Error saving breakdown:", error);
      return { success: false, error: error.message };
    }
  },

  async saveApprovedAsset(collectionName, assetData, contextData) {
    try {
      const docId = assetData.question_meta?.id || assetData.id || doc(collection(db, collectionName)).id;
      
      const finalPayload = {
        ...assetData,
        search_tags: {
            grade_level: contextData.targetGrade,
            standard_id: contextData.targetStandard,
            concept_id: contextData.targetConcept || "GENERAL",
            type: contextData.templateType 
        },
        status: "APPROVED",
        saved_at: new Date().toISOString()
      };

      await setDoc(doc(db, collectionName, docId), finalPayload);
      return { success: true, id: docId };

    } catch (error) {
      console.error(`Error saving to ${collectionName}:`, error);
      return { success: false, error };
    }
  }
};