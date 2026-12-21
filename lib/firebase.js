// Firebase setup for login and comments
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Web config is public; access is protected by Firestore rules
const firebaseConfig = {
  apiKey: "AIzaSyCGHzpjfB9LKR17BTdMed1yV_TkelfFdMY",
  authDomain: "nishant-186d1.firebaseapp.com",
  projectId: "nishant-186d1",
  storageBucket: "nishant-186d1.firebasestorage.app",
  messagingSenderId: "39149146977",
  appId: "1:39149146977:web:789f1af6eda265fe5b2b20",
};

// Reuse the app if it is already initialized
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
export const ADMIN_EMAIL = "prasad.kamta@gmail.com";
