// public/main.js

// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app-check.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { getAI, GoogleAIBackend } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-ai.js";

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

// The reCAPTCHA site key is public by design. It only works on the domains registered with it.
const RECAPTCHA_SITE_KEY = "6LeUOFEuAAAAAIxa-vDZDEVAjP3lL7EVWbghjawg";
const PRODUCTION_HOSTS = ["dialecto-2e045.web.app", "dialecto-2e045.firebaseapp.com"];

// Localhost and PR previews can't pass reCAPTCHA, so they use a debug token instead.
// The token is printed in the browser console and does nothing until it's registered in the Firebase console.
if (!PRODUCTION_HOSTS.includes(location.hostname)) {
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

// Initialize Firebase
export const app = initializeApp(firebaseConfig);

// App Check has to start before the other services so their requests carry its token.
initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),
  isTokenAutoRefreshEnabled: true
});

export const analytics = getAnalytics(app); // currently not used in favor of google analytics
export const auth = getAuth(app);
export const db = getFirestore(app);

// Gemini calls go through Firebase AI Logic, which keeps the Gemini key on Google's side.
export const ai = getAI(app, {
  backend: new GoogleAIBackend(),
  useLimitedUseAppCheckTokens: true // a fresh token per request, so a captured one can't be reused
});

console.log("Firebase App initialized successfully!");
