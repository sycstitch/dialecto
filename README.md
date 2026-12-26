# Dialecto

![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-20.x-green?style=for-the-badge&logo=node.js&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Gemini%20AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![CI/CD](https://img.shields.io/github/actions/workflow/status/sycstitch/dialecto/firebase-hosting-merge.yml?branch=main&style=for-the-badge&label=CI%2FCD)](https://github.com/sycstitch/dialecto/actions/workflows/firebase-hosting-merge.yml)
![Firebase](https://img.shields.io/badge/Firebase-Deployed-orange?style=for-the-badge&logo=firebase&logoColor=white)

A two-way translator that turns my translation history into vocabulary and grammar study points. It runs on Gemini through Firebase.

**▶ Try it: [dialecto-2e045.web.app](https://dialecto-2e045.web.app)**

## What It Does

- Translates between English, Spanish, French, German, Japanese, Italian and Portuguese
- Saves history under an anonymous account
- After at least 3 translations, analyzes the history and suggests what to study

### About dialects

Dialecto's focus is how translators handle AAVE and Dominican Spanish. **It doesn't have dialect-specific logic yet.** The prompt asks Gemini to translate between the languages listed above, so any dialect handling comes from the model itself. Building real dialect support is the direction I want to take it.

## Demo

![Translating on desktop](media/demos/computer-demo-1.gif)

| Recommendations on desktop | Recommendations on phone |
| :--: | :--: |
| <img src="media/demos/computer-demo-2.jpg" alt="Study recommendations on desktop" width="480"> | <img src="media/demos/recommendations-phone-1.jpg" alt="Study recommendations on a phone" width="200"> |

📱 [Phone demo on YouTube](https://youtube.com/shorts/9YXpPo1dNyo?feature=share)

## Dialect Examples

These are a few phrases I compared in July 2025, when the app used `gemini-2.0-flash`. They're hand-picked examples, not a benchmark, and both tools may answer differently today.

| Phrase | Dialecto | Google Translate |
| :-- | :--: | :--: |
| "under em" | <img src="media/comparisons/dialecto-aave-1.jpg" alt="Dialecto result" width="260"> | <img src="media/comparisons/google-translate-aave-1.png" alt="Google Translate result" width="300"> |
| "bust that corner" | <img src="media/comparisons/dialecto-aave-2.jpg" alt="Dialecto result" width="260"> | <img src="media/comparisons/google-translate-aave-2.png" alt="Google Translate result" width="300"> |
| "Ion wanna" | <img src="media/comparisons/dialecto-aave-3.jpg" alt="Dialecto result" width="260"> | <img src="media/comparisons/google-translate-aave-3.png" alt="Google Translate result" width="300"> |
| "not even gon hold you" | <img src="media/comparisons/dialecto-aave-4.jpg" alt="Dialecto result" width="260"> | <img src="media/comparisons/google-translate-aave-4.png" alt="Google Translate result" width="300"> |

## How It Works

- **Frontend:** plain HTML and JavaScript with Tailwind CSS
- **Translation and analysis:** Gemini (`gemini-3.5-flash-lite`) through Firebase AI Logic, so the Gemini key never reaches the browser
- **Abuse protection:** Firebase App Check with reCAPTCHA Enterprise
- **History:** Firestore, with rules that limit each user to their own translations
- **Delivery:** GitHub Actions deploys a preview for each pull request and the live site on merge to `main`

More detail: [skills used](documentation/skills-used.md), [troubleshooting log](documentation/troubleshooting.md), [version history](documentation/versions.md)

---

## 🧪 Run the App (Local Development)

### Prerequisites
- Install [Firebase CLI](https://firebase.google.com/docs/cli):  
  `npm install -g firebase-tools`
- Authenticate Firebase CLI (only needed once):  
  `firebase login`

### Step 1: API Keys

There are no keys to set up. Gemini calls go through **Firebase AI Logic**, so the Gemini key stays on Google's side and never reaches the browser. The Firebase config and reCAPTCHA site key in `public/main.js` are public by design.

---

### Step 2: Run with Docker (Recommended)

The page runs locally, but sign-in, history and Gemini calls still go to the live Firebase project.

1. Build and run the container:
   ```bash
   docker-compose up
   ```

2. Visit the site:  
   [http://localhost:5000](http://localhost:5000)

3. Register a debug token (once per browser):  
   App Check blocks Gemini calls from localhost and PR previews until I register that browser.
   - Open the browser console and copy the **App Check debug token**.
   - In the Firebase console, go to **App Check > Apps**, open the app's three-dot menu, and choose **Manage debug tokens**.
   - Add the token and reload the page.

> ⚠️ Debug tokens bypass App Check. **Do not commit or share** them.

---

## 🛠 Developer Notes

To run locally without Docker:

```bash
npm install
npm start
```

## 📁 Project Structure

```
.
├── .github/workflows/     # preview and production deploys
├── documentation/
├── media/                 # README images
├── public/
│   ├── app.js             # translation, history and analysis
│   ├── index.html
│   └── main.js            # Firebase setup
├── Dockerfile
├── docker-compose.yml
├── entrypoint.sh
├── firebase.json
├── firestore.rules
├── LICENSE
└── package.json
```
