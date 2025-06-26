// public/main.js

// Import the secret key from the config file that our build process will create.
import { geminiApiKey } from '../config.js';

// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

// Your Firebase config object is safe to be here directly.
const firebaseConfig = {
  apiKey: "AIzaSyCz-sA41iUE-lh2rzL9cG3bzm4AOiDHCYA", // Use your actual Firebase API key here
  authDomain: "dialecto-2e045.firebaseapp.com",
  projectId: "dialecto-2e045",
  storageBucket: "dialecto-2e045.firebasestorage.app", // Related to Cloud Storage (not Firestore Database), not used currently
  messagingSenderId: "210434286453",
  appId: "1:210434286453:web:7ffe575f1ef7074c4f293c",
  measurementId: "G-LKQJ0FS0Q2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Now, the Gemini API Key is also available in this file
// You can use it to initialize the Gemini client.
// For example:
// const genAI = new GoogleGenerativeAI(geminiApiKey);

console.log("Firebase App initialized successfully!");
console.log("Gemini API Key is available:", geminiApiKey ? "Yes" : "No");