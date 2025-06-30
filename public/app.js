// public/app.js

// Get services and keys from our main setup file
import { app, auth, db, geminiApiKey } from "./main.js";

// Get functions from the Firebase SDK
import { //Authentication
    signInAnonymously,
    signInWithPopup,
    GoogleAuthProvider,
    linkWithCredential,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, query, getDocs, serverTimestamp, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"; //Database

// --- Firebase Configuration ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : { apiKey: "AIzaSyCz-sA41iUE-lh2rzL9cG3bzm4AOiDHCYA", authDomain: "dialecto-2e045.firebaseapp.com", projectId: "dialecto-2e045" };
const appId = typeof __app_id !== 'undefined' ? __app_id : '1:210434286453:web:7ffe575f1ef7074c4f293c';

// --- User Initialization ---
let userId;
let translationsListener = null;

// --- DOM Elements ---
const ui = {
    sourceLang: document.getElementById('source-lang'),
    targetLang: document.getElementById('target-lang'),
    sourceText: document.getElementById('source-text'),
    targetText: document.getElementById('target-text'),
    translateBtn: document.getElementById('translate-btn'),
    swapBtn: document.getElementById('swap-btn'),
    analyzeBtn: document.getElementById('analyze-btn'),
    loadingSpinner: document.getElementById('loading-spinner'),
    analysisLoading: document.getElementById('analysis-loading'),
    analysisResults: document.getElementById('analysis-results'),
    messageBox: document.getElementById('message-box'),
    messageText: document.getElementById('message-text'),
    translationCount: document.getElementById('translation-count'),
    userIdDisplay: document.getElementById('user-id-display'),
    // Theme
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeIconLight: document.getElementById('theme-icon-light'),
    themeIconDark: document.getElementById('theme-icon-dark'),
    // Authentication
    userStatus: document.getElementById('user-status'),
    loginBtn: document.getElementById('login-btn'),
    logoutBtn: document.getElementById('logout-btn'),
};

const MIN_TRANSLATIONS_FOR_ANALYSIS = 3;

// --- Theme Management ---
function updateThemeIcon(theme) {
    ui.themeIconLight.classList.toggle('hidden', theme !== 'light');
    ui.themeIconDark.classList.toggle('hidden', theme !== 'dark');
}

function handleThemeToggle() {
    const isDark = document.documentElement.classList.contains('dark');
    const newTheme = isDark ? 'light' : 'dark';
    applyTheme(newTheme);
    localStorage.setItem('theme', newTheme); // Save user preference
}

// Apply theme is defined in <head> to avoid FOUC.
// We call it here again to set the correct initial icon.
const currentTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
updateThemeIcon(currentTheme);


// --- Authentication ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        userId = user.uid;

        if (user.isAnonymous) {
            // User is anonymous
            ui.userStatus.textContent = "Using as Guest.";
            ui.userIdDisplay.textContent = `User ID: ${userId}`;
            ui.loginBtn.classList.remove('hidden');
            ui.logoutBtn.classList.add('hidden');
        } else {
            // User is a permanent user (e.g., signed in with Google)
            ui.userStatus.textContent = `Signed in as: ${user.displayName || user.email}`;
            ui.loginBtn.classList.add('hidden');
            ui.logoutBtn.classList.remove('hidden');
        }

        listenToTranslations(); // Start listening for history changes
    } else {
        // No user is signed in. Start a new anonymous session.
        signInAnonymously(auth).catch(error => {
            console.error("Anonymous sign-in failed:", error);
            showMessage("Could not start a session. History will not be saved.");
        });
    }
});

// Linking anon account to Google account
async function handleSignIn() {
    const provider = new GoogleAuthProvider();

    try {
        // Start sign in process
        const result = await signInWithPopup(auth, provider);

        const credential = GoogleAuthProvider.credentialFromResult(result);
        await linkWithCredential(auth.currentUser, credential);

        console.log("Anonymous account successfully upgraded to a permanent user.", result.user);
        showMessage(`Welcome, ${result.user.displayName}! Your history has been saved.`, false);
    } catch (error) {
        // Handle errors, e.g., if the user's email is already in use
        console.error("Error linking account:", error);
        if (error.code === 'auth/credential-already-in-use') {
             showMessage("This Google account is already in use. Please sign in directly if you have an existing account.");
             // In a more advanced flow, you would handle signing in with the existing credential
             // and merging data, but for now, this message is sufficient.
        } else {
            showMessage("Could not sign in with Google.");
        }
    }
}

// Signs out, then onAuthStateChanged handler creates new anon session.
async function signOutUser() {
    try {
        await signOut(auth);
        // Clear old data when signing out
        if (translationsListener) translationsListener();
        updateTranslationCount(0);
        ui.analysisResults.innerHTML = '';
        showMessage("You have been signed out.", false);
    } catch (error) {
        console.error("Sign out failed:", error);
        showMessage("Failed to sign out.");
    }
}

// --- UI Initialization ---
function initializeUI() {
    ui.targetLang.innerHTML = ui.sourceLang.innerHTML;
    ui.targetLang.value = "Spanish"; // Default target

    ui.translateBtn.addEventListener('click', handleTranslation);
    ui.swapBtn.addEventListener('click', swapLanguagesAndText);
    ui.analyzeBtn.addEventListener('click', handleHistoryAnalysis);
    ui.themeToggleBtn.addEventListener('click', handleThemeToggle);

    ui.loginBtn.addEventListener('click', handleSignIn);
    ui.logoutBtn.addEventListener('click', signOutUser);
}

function showMessage(message, isError = true) {
    ui.messageText.textContent = message;
    ui.messageBox.className = `fixed top-5 right-5 p-4 rounded-lg shadow-lg transition-opacity duration-300 max-w-sm ${isError ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`;
    ui.messageBox.classList.remove('hidden');
    setTimeout(() => {
        ui.messageBox.classList.add('hidden');
    }, 4000);
}

function swapLanguagesAndText() {
    const tempLang = ui.sourceLang.value;
    ui.sourceLang.value = ui.targetLang.value;
    ui.targetLang.value = tempLang;

    const tempText = ui.sourceText.value;
    ui.sourceText.value = ui.targetText.innerText;
    ui.targetText.innerText = tempText;
}

function setLoadingState(isLoading) {
    ui.loadingSpinner.classList.toggle('hidden', !isLoading);
    ui.translateBtn.disabled = isLoading;
    ui.translateBtn.classList.toggle('btn-disabled', isLoading);
}

function updateTranslationCount(count) {
      ui.translationCount.textContent = count;
      if (count >= MIN_TRANSLATIONS_FOR_ANALYSIS) {
          ui.analyzeBtn.classList.remove('btn-disabled');
          ui.analyzeBtn.disabled = false;
      } else {
          ui.analyzeBtn.classList.add('btn-disabled');
          ui.analyzeBtn.disabled = true;
      }
}

// --- Firestore Realtime Listener ---
function listenToTranslations() {
    if (!db || !userId) return;
    const translationsCol = collection(db, `artifacts/${appId}/users/${userId}/translations`);
    onSnapshot(translationsCol, (snapshot) => {
        updateTranslationCount(snapshot.size);
    }, (error) => {
        console.error("Error listening to translation history:", error);
        showMessage("Could not update translation count in real-time.");
    });
}

// --- Core Translation Logic ---
async function handleTranslation() {
    // Guard against running translation before user is authenticated
    if (!userId) {
        showMessage("Authentication is initializing. Please check your internet connection and try again in a moment.");
        return;
    }

    const textToTranslate = ui.sourceText.value.trim();
    const fromLanguage = ui.sourceLang.value;
    const toLanguage = ui.targetLang.value;

    if (!textToTranslate) return showMessage("Please enter text to translate.");
    if (fromLanguage === toLanguage) return showMessage("Source and target languages cannot be the same.");

    setLoadingState(true);
    ui.targetText.innerText = '';

    try {
        const prompt = `Translate the following text from ${fromLanguage} to ${toLanguage}. Provide only the translation, without any additional explanations or context. Text to translate: "${textToTranslate}"`;
        const payload = { contents: [{ role: "user", parts: [{ text: prompt }] }] };
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error(`API request failed with status ${response.status}`);

        const result = await response.json();
        const translatedText = result.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!translatedText) throw new Error("Invalid response structure from the API.");

        ui.targetText.innerText = translatedText.trim();
        await saveTranslation(textToTranslate, translatedText.trim(), fromLanguage, toLanguage);

    } catch (error) {
        console.error("Translation Error:", error);
        let userMessage = "Failed to get translation. Please try again later.";
        if (error.message.includes("401")) {
            userMessage = "There was an authentication issue with the translation service. Please refresh the page and try again.";
        } else if (error.message.includes("API request failed")) {
            userMessage = "The translation service is currently unavailable. Please try again later.";
        }
        showMessage(userMessage);
        ui.targetText.innerText = "Error: Could not retrieve translation.";
    } finally {
        setLoadingState(false);
    }
}

async function saveTranslation(source, translated, from, to) {
    if (!db || !userId) {
        console.warn("Firestore not available. Skipping save.");
        return;
    }
    try {
        const translationsCol = collection(db, `artifacts/${appId}/users/${userId}/translations`);
        await addDoc(translationsCol, {
            sourceText: source,
            translatedText: translated,
            sourceLang: from,
            targetLang: to,
            createdAt: serverTimestamp()
        });
        // Count will now be updated by the realtime listener, so no manual increment is needed here.
    } catch (error) {
        console.error("Error saving translation to Firestore:", error);
        showMessage("Could not save translation to history.");
    }
}

// --- History Analysis Logic ---
async function handleHistoryAnalysis() {
    if (!db || !userId) return showMessage("History feature is not available. Please wait for authentication to complete.");

    ui.analysisLoading.classList.remove('hidden');
    ui.analysisResults.innerHTML = '';
    ui.analyzeBtn.disabled = true;
    ui.analyzeBtn.classList.add('btn-disabled');

    try {
        const translationsCol = collection(db, `artifacts/${appId}/users/${userId}/translations`);
        const q = query(translationsCol, limit(20));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty || querySnapshot.size < MIN_TRANSLATIONS_FOR_ANALYSIS) {
              throw new Error(`You need at least ${MIN_TRANSLATIONS_FOR_ANALYSIS} translations to get an analysis.`);
        }

        let history = [];
        querySnapshot.forEach(doc => {
            history.push(doc.data());
        });

        const historyString = history.map(t => `From ${t.sourceLang}: "${t.sourceText}" -> To ${t.targetLang}: "${t.translatedText}"`).join('\n');
        const analysis = await getAnalysisFromLLM(historyString, history[0].sourceLang, history[0].targetLang);

        displayAnalysis(analysis);

    } catch (error) {
        console.error("Analysis Error:", error);
        showMessage(error.message);
    } finally {
          ui.analysisLoading.classList.add('hidden');
          ui.analyzeBtn.disabled = false;
          ui.analyzeBtn.classList.remove('btn-disabled');
    }
}

async function getAnalysisFromLLM(history, sourceLang, targetLang) {
    const schema = {
        type: "OBJECT",
        properties: {
            vocabulary: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        category: { type: "STRING" },
                        terms: { type: "ARRAY", items: { type: "STRING" } }
                    },
                    required: ["category", "terms"]
                }
            },
            grammar: {
                type: "ARRAY",
                items: {
                    type: "OBJECT",
                    properties: {
                        concept: { type: "STRING" },
                        explanation: { type: "STRING" }
                    },
                    required: ["concept", "explanation"]
                }
            }
        },
        required: ["vocabulary", "grammar"]
    };

    const prompt = `
        As a language tutor, analyze the following translation history from a user learning ${targetLang} from ${sourceLang}.
        Based on this history, identify key vocabulary themes and important grammar points for the user to focus on.

        Translation History:
        ${history}

        Your analysis should focus on identifying patterns.
        For vocabulary, group related words into categories (e.g., 'Food & Dining', 'Business Terms', 'Travel').
        For grammar, identify recurring structures or potential areas for improvement (e.g., 'Subjunctive Mood', 'Preposition Usage', 'Verb Tenses').
        Provide a brief, helpful explanation for each grammar point, suggesting what the user should study.
        If the languages are related (e.g., Spanish and Italian), you can mention similarities to aid learning.
        Return ONLY the JSON object matching the provided schema.
    `;

    const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    };
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error("Failed to get analysis from the AI model.");

    const result = await response.json();
    const jsonText = result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!jsonText) throw new Error("Received an empty analysis from the AI model.");

    return JSON.parse(jsonText);
}

function displayAnalysis(analysis) {
    ui.analysisResults.innerHTML = ''; // Clear previous results

    if (!analysis.vocabulary?.length && !analysis.grammar?.length) {
        ui.analysisResults.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">No specific patterns detected yet. Keep translating!</p>';
        return;
    }

    // Display Vocabulary
    if (analysis.vocabulary && analysis.vocabulary.length > 0) {
        const vocabHtml = `
            <div class="card">
                <h3 class="text-xl font-semibold mb-3 text-blue-600 dark:text-blue-400">Vocabulary Focus</h3>
                <div class="space-y-4">
                    ${analysis.vocabulary.map(voc => `
                        <div>
                            <h4 class="font-semibold text-gray-700 dark:text-gray-300">${voc.category}</h4>
                            <ul class="list-disc list-inside pl-2 text-gray-600 dark:text-gray-400">
                                ${voc.terms.map(term => `<li>${term}</li>`).join('')}
                            </ul>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        ui.analysisResults.insertAdjacentHTML('beforeend', vocabHtml);
    }

    // Display Grammar
    if (analysis.grammar && analysis.grammar.length > 0) {
        const grammarHtml = `
            <div class="card">
                <h3 class="text-xl font-semibold mb-3 text-purple-600 dark:text-purple-400">Grammar Points</h3>
                <div class="space-y-4">
                    ${analysis.grammar.map(gram => `
                        <div>
                            <h4 class="font-semibold text-gray-700 dark:text-gray-300">${gram.concept}</h4>
                            <p class="text-gray-600 dark:text-gray-400">${gram.explanation}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        ui.analysisResults.insertAdjacentHTML('beforeend', grammarHtml);
    }
}

// --- App Start ---
initializeUI();