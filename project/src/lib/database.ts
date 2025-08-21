// Firebase initialization for frontend data access
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBUQ_CS0EFp6aVoT5BBfStbVC8gYTsIrFg",
  authDomain: "threeidiots-3720d.firebaseapp.com",
  projectId: "threeidiots-3720d",
  storageBucket: "threeidiots-3720d.appspot.com",
  messagingSenderId: "453436512422",
  appId: "1:453436512422:web:7f3bf7bdc7d15698c63c67"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { app, db };