import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// আপনার Firebase Config এখানে বসান
const firebaseConfig = {
  apiKey: "AIzaSyCmZkDrivEK1XzsQVh8jFwREZZ4eSilh0Y",
  authDomain: "online-sheba-ffd56.firebaseapp.com",
  databaseURL: "https://online-sheba-ffd56-default-rtdb.firebaseio.com",
  projectId: "online-sheba-ffd56",
  storageBucket: "online-sheba-ffd56.firebasestorage.app",
  messagingSenderId: "56858217720",
  appId: "1:56858217720:web:7f171180417b9dea18ff0d",
  measurementId: "G-TGZWKMQMHW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);