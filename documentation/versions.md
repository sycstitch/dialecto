# Project Documentation: LLM Two Way Translator

**Author**: Lauren Williams-Riddle  
**Date**: June 18, 2025  
**Version**: 1.1

---

## 📦 Versions

<details open>
<summary><strong>Version 1.0</strong> – Initial Release</summary>

### 1. Overview

This document outlines the architecture and implementation details for the first version of the **LLM Two Way Translator**. This project is a single-page web application designed to provide real-time, two-way text translation using a Large Language Model (LLM). The application features a clean, responsive user interface and communicates directly with the Google Gemini API to perform translations. The entire implementation is self-contained in a single `index.html` file.

### 2. Core Technologies

- **Frontend**: HTML5  
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)  
- **Logic**: Vanilla JavaScript (ES6+)  
- **LLM**: Google Gemini API (`gemini-2.0-flash`)

### 3. Key Features

- Two-way text translation with language swap
- Responsive design with real-time feedback
- Error handling for invalid inputs and API failures

### 4. Implementation Details

- **HTML**: Single-page app with `select`, `textarea`, and button controls
- **Tailwind**: Utility-first styling with dark/light theme support
- **JavaScript**:
  - `handleTranslation()` builds a prompt, fetches a response from Gemini, and renders it
  - `swapLanguagesAndText()` swaps source/target languages and text
  - `showMessage()` provides user feedback

</details>





<details>
<summary><strong>Version 1.1</strong> – History + Personalized Feedback</summary>

### 1. Overview

This version adds intelligent feedback via translation history analysis. It introduces Firebase Firestore to persist translations and provides grammar/vocabulary insights based on user activity.

### 2. Key Additions

- **Firebase Firestore Integration**: Translations are stored in a user-specific collection
- **Anonymous Authentication**: Keeps translation histories isolated per user
- **"Analyze History" Button**: Enabled after 3+ translations
- **Gemini-Powered Feedback**:
  - Sends translation history to Gemini
  - Requests structured JSON identifying:
    - Vocabulary themes (`Food`, `Travel`, etc.)
    - Grammar areas (`Verb tenses`, `Prepositions`, etc.)

### 3. Architecture Upgrades

#### 3.1 Firestore

- `addDoc()` stores each translation with timestamp, language pair, and text
- `getDocs()` retrieves the last 20 translations for analysis

#### 3.2 User Auth

- Firebase `signInAnonymously()` or `signInWithCustomToken()` (if provided)
- `userId` is displayed and used to scope data

#### 3.3 History Analysis Workflow

- `handleHistoryAnalysis()`:
  - Fetches recent history
  - Builds a prompt for Gemini
  - Sends history and a strict JSON schema
- `getAnalysisFromLLM()`:
  - Calls Gemini with schema constraints (`responseMimeType: "application/json"`)
  - Parses JSON response and displays results

#### 3.4 Dynamic UI

- A new **"Your Learning Focus"** section:
  - Shows **Vocabulary Focus** grouped by category
  - Shows **Grammar Points** with short explanations
- Loading spinners, message feedback, and button states are managed throughout

### 4. Notes

- Analysis is only available after 3+ saved translations
- API key placeholders remain (`apiKey = ""`) and should be replaced for deployment
- Schema ensures consistent Gemini output, suitable for future export (e.g., Anki, CSV)

</details>





<details>
<summary><strong>Version 1.2</strong> – Light/Dark Mode & Theme Persistence</summary>

### 1. Overview

This version introduces a polished **light/dark mode toggle**, enhancing accessibility and user comfort. It includes both automatic detection and manual override, with theme preferences stored persistently via `localStorage`.

### 2. Key Additions

- **Auto-Detection**:
  - On first visit, checks `localStorage` for a saved theme.
  - If none found, uses system-level `prefers-color-scheme`.
  - Applies `dark` class to `<html>` if dark mode is active.

- **Manual Toggle Button**:
  - Located in the top-right corner of the page header.
  - Switches between sun/moon icons based on current theme.
  - Saves user preference to `localStorage` for consistent experience across sessions.

- **Visual Feedback**:
  - The toggle button uses Tailwind classes for hover and focus.
  - Icon state updates via `.classList.toggle('hidden', ...)` logic.
  - Feedback is immediate and persistent across reloads.

### 3. Styling Fixes

- `.card` components now fully respect the theme toggle:
  - Removed hardcoded `background-color` from `.card` CSS.
  - Cards and containers now rely on Tailwind `dark:` utility classes for theming.
  - This ensures consistent visual contrast and readability in both themes.

- Example class usage for themed elements:
  ```html
  <div class="bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100">
  ```

- Tailwind variants handle:
  - Background color
  - Text color
  - Border styling
  - Hover and focus states

> ⚠️ **Known Bug**: Only the `.card` components fully respond to dark mode. Some outer containers still rely on Tailwind classes that haven't been consistently applied (e.g., root backgrounds, borders, or inherited styles). Full theming requires auditing all elements for `dark:` variants.

### 4. Script Changes

- Theme logic lives at the top of the `<head>` to prevent Flash of Unstyled Content (FOUC).
- Key functions:
  - `applyTheme(theme)` — applies/removes the `dark` class
  - `updateThemeIcon(theme)` — updates icon display
  - `handleThemeToggle()` — toggles the theme and saves it
- Theme initialization script executes immediately on load.

</details>





<details>
<summary><strong>Version 1.2.1</strong> – Authentication Bug Fix</summary>

### 1. Overview

This patch fixes a critical 401 authentication error occurring when translations are attempted before the user is authenticated.

### 2. Authentication Fix for 401 Errors
  - Guard added to `handleTranslation()` to ensure translation requests are only made once user authentication is complete  
  - Improved error handling in `handleTranslation()` to provide clearer messages for 401 and other API errors  
  - Firebase `onAuthStateChanged` is used to manage sign-in state and start Firestore listeners only after authentication

### 3. Implementation Details

- Translation button disables and shows a loading spinner during API calls  
- Translations saved to Firestore under authenticated user ID  
- Real-time Firestore listener updates translation count for enabling/disabling analysis button  
- Analysis feature remains unchanged but is only usable after minimum translation threshold  

### 4. Known Issues

- **UI Theming Bug:** Despite implementing dark mode styles, the theme toggle only changes the background color of the translation cards correctly. Other elements (buttons, backgrounds, text) still do not fully update in the current version.  
- Future versions should address this to ensure consistent theming across all UI components.

---

**Note:** API keys remain placeholders (`apiKey = ""`). Deployers must provide valid keys to enable translation and analysis features.

</details>





<details>
<summary><strong>Version 1.3</strong> – Gemini Key Moved Out of the Browser</summary>

### 1. Overview

This version restores the live demo after Google retired `gemini-2.0-flash` and removes the Gemini API key from the browser.

### 2. Key Changes

- **Model**: Switched to `gemini-3.5-flash-lite`, set in one constant in `public/app.js`
- **Firebase AI Logic**: Translation and analysis requests go through Firebase, which holds the Gemini key
- **App Check**: reCAPTCHA Enterprise verifies visitors, and each Gemini request uses a one-time token
- **Firestore Rules**: Users can read and add only their own translations
- **Firebase SDK**: Upgraded from 10.12.2 to 13.5.1
- **Build**: Removed `config.js` and the step that generated it

</details>
