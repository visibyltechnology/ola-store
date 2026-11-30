import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
const firebaseConfig = {
  apiKey: "AIzaSyCsB1Gyhf0GTP60IOInILXG8eg7r-IcO5U",
  authDomain: "olasandbselectronics-959c7.firebaseapp.com",
  projectId: "olasandbselectronics-959c7",
  storageBucket: "olasandbselectronics-959c7.firebasestorage.app",
  messagingSenderId: "258031638602",
  appId: "1:258031638602:web:8e2751634dd46ad032eeb3",
  measurementId: "G-GZTYHTTF5J"
};
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
