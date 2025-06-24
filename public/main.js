// public/main.js

// Import the secret key from the config file that our build process will create.
import { API_KEY } from './config.js';

// Import Firebase modules
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

// Your Firebase config object is safe to be here directly.
const firebaseConfig = {
  apiKey: "AIzaSyCz-sA41iUE-lh2rzL9cG3bzm4AOiDHCYA", // Use your actual Firebase API key here
  authDomain: "dialecto-2e045.firebaseapp.com",
  projectId: "dialecto-2e045",
  storageBucket: "dialecto-2e045.firebasestorage.app",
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
// const genAI = new GoogleGenerativeAI(API_KEY);

console.log("Firebase App initialized successfully!");
console.log("Gemini API Key is available:", API_KEY ? "Yes" : "No");