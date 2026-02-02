// src/config/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Using Environment Variables for safety
// In your .env file: VITE_FIREBASE_API_KEY=AQ.Ab8RN...
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY, 
  authDomain: "amenda-content-engine.firebaseapp.com",
  projectId: "amenda-content-engine",
  storageBucket: "amenda-content-engine.appspot.com",
  messagingSenderId: "512107354695",
  appId: "1:512107354695:web:75a392ad35f11a7c3e2edb",
  measurementId: "G-MJVR5ME8FX"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);