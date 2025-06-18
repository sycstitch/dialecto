# Project Documentation: LLM Two Way Translator

**Author**: Lauren Williams-Riddle  
**Date**: June 18, 2025  
**Version**: 1.0

---

## 📦 Versions

<details open>
<summary><strong>Version 1.0</strong> – Initial Release</summary>

### 1. Overview

This document outlines the architecture and implementation details for the first version of the **LLM Two Way Translator**. This project is a single-page web application designed to provide real-time, two-way text translation using a Large Language Model (LLM). The application features a clean, responsive user interface and communicates directly with the Google Gemini API to perform translations. The entire implementation is self-contained in a single `index.html` file.

---

### 2. Core Technologies

The project was built using a minimal and efficient technology stack:

- **Frontend**: HTML5  
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) for a utility-first, responsive design.  
- **Client-Side Logic**: Vanilla JavaScript (ES6+)  
- **LLM Provider**: [Google Gemini API](https://ai.google.dev/) (`gemini-2.0-flash` model)

---

### 3. Key Features

- **Multi-Language Support**: Users can select from a predefined list of languages for both source and target.  
- **Two-Way Translation**: The core feature allows translation from a source language to a target language.  
- **Language Swap**: A dedicated button allows users to instantly swap the source and target languages and their corresponding text content.  
- **Responsive Design**: The UI is fully responsive and optimized for use on desktop, tablet, and mobile devices.  
- **Dynamic UI Feedback**: The application provides real-time feedback, including a loading spinner during API calls and a message box for errors and notifications.  
- **Error Handling**: Robust error handling is in place for input validation and API communication failures.

---

### 4. Implementation Details

#### 4.1. HTML Structure

The foundation of the application is a single `index.html` file.

- **Layout**: The main container is a centered card element that holds all UI components. Flexbox and Grid utilities from Tailwind CSS are used to structure the layout.  
- **Components**:  
    - **Language Selectors**: A `<select>` element is used for the "From" language. The "To" language selector is dynamically created and inserted into the DOM via JavaScript.  
    - **Text Areas**: A `<textarea>` serves as the input for the source text. The translated output is displayed in a non-editable `<div>` to prevent accidental user changes.  
    - **Buttons**: The application includes a "Swap Languages" button and a primary "Translate" button.  
    - **Feedback Elements**: A hidden `<div>` containing an SVG `loading-spinner` and another `<div>` for the `message-box` are included for dynamic user feedback.

#### 4.2. Styling (Tailwind CSS)

Styling is handled exclusively through Tailwind CSS classes directly in the HTML markup.

- **Theme**: A dark/light mode theme is implemented using Tailwind's `dark:` variants (`dark:bg-gray-900`, `dark:text-white`, etc.).  
- **Responsiveness**: Breakpoint prefixes (`md:`, `lg:`) are used to adapt the layout, such as changing the grid from a single column on mobile to two columns on larger screens.  
- **Interactivity**: `hover:`, `focus:`, and `transition` utilities are used to add visual feedback to interactive elements like buttons and input fields.

#### 4.3. Client-Side Logic (JavaScript)

The application's logic resides within a `<script>` tag at the end of the `<body>`.

- **DOM Element References**: The script begins by caching references to all necessary DOM elements for efficient access.  
- **Dynamic Element Creation**: The target language `<select>` element is created and populated by cloning the `innerHTML` of the source language selector. This ensures consistency and reduces code duplication.  
- **Event Handling**: Event listeners are attached to the interactive elements:  
    - `swapBtn`: On click, it swaps the `value` of the two language selectors and the text content of the input/output areas.  
    - `translateBtn`: On click, it triggers the primary `handleTranslation` async function.

- **Core Function: `handleTranslation()`**: This is the main workflow function.
    1. **Input Validation**: It first checks if the input text is empty or if the source and target languages are identical. If so, it displays a message using `showMessage()` and aborts the function.  
    2. **UI State Management**: It disables the translate button and displays the loading spinner to prevent multiple submissions and provide user feedback.  
    3. **Prompt Construction**: A carefully crafted prompt is created to instruct the LLM to return only the translated text.  
        ```javascript
        const prompt = `Translate the following text from ${fromLanguage} to ${toLanguage}. Provide only the translation...`;
        ```  
    4. **API Call (`fetch`)**: It makes an asynchronous `POST` request to the Gemini API endpoint. The `payload` is structured according to the API's requirements.  
    5. **Response Handling**:  
        - The response from the API is parsed as JSON.  
        - The translated text is extracted from the nested JSON structure (`result.candidates[0].content.parts[0].text`).  
        - The extracted text is then displayed in the `targetText` element.  
    6. **Error Handling (`try...catch...finally`)**:  
        - The `try` block contains the API request and response processing.  
        - The `catch` block handles network errors or invalid API responses, logging the error to the console and showing a user-friendly message.  
        - The `finally` block ensures that the loading spinner is hidden and the translate button is re-enabled, regardless of whether the translation succeeded or failed.

- **Helper Function: `showMessage()`**: This utility function displays a message in the message box for a fixed duration (3 seconds) before fading out, providing non-intrusive notifications.

</details>