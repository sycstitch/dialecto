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