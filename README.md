## 🧪 Run the App (Local Development)

### Prerequisites
- Install [Firebase CLI](https://firebase.google.com/docs/cli):  
  `npm install -g firebase-tools`
- Authenticate Firebase CLI (only needed once):  
  `firebase login`

### Step 1: Provide API Keys

This app uses both a **Firebase Web API key** and a **Gemini API key** (from Google AI).

1. Copy the example config file:
   ```bash
   cp src/config.local.js.example src/config.local.js
   ```

2. Paste your API keys inside `src/config.local.js`:
   ```js
   export const firebaseConfig = {
     apiKey: 'YOUR_FIREBASE_API_KEY',
     authDomain: '...',
     projectId: '...',
     ...
   };

   export const geminiApiKey = 'YOUR_GEMINI_API_KEY';
   ```

> ⚠️ `src/config.local.js` is ignored by Git. **Do not commit** real API keys.

---

### Step 2: Run with Docker (Recommended)

1. Build and run the container:
   ```bash
   docker-compose up
   ```

2. Visit the site:  
   [http://localhost:5000](http://localhost:5000)

---

### Step 3: Test Hosted Version (End User View)

> This version is deployed to Firebase Hosting and **does not use hardcoded keys**.  
> It may prompt for user-supplied API keys in the future.

🔗 [https://dialecto-2e045.web.app](https://dialecto-2e045.web.app)

---

## 🛠 Developer Notes

To run locally without Docker:

```bash
# Set up config
cp src/config.local.js.example src/config.local.js
# Paste your keys

# Build and run
npm install
npm run build:local
npm start
```

---

## 📁 Project Structure

```
.
├── .firebaserc
├── .git/
├── .github/
│   └── workflows/
│       ├── firebase-hosting-merge.yml
│       └── firebase-hosting-pull-request.yml
├── documentation/
│   ├── roadmap.md
│   ├── skills-used.md
│   ├── troubleshooting.md
│   └── versions.md
├── docker-compose.yml
├── Dockerfile
├── entrypoint.sh
├── firebase.json
├── firebase-debug.log
├── firestore-debug.log
├── node_modules/
├── package.json
├── package-lock.json
├── public/
│   ├── config.js             # Auto-generated, ignored
│   ├── index.html
│   └── main.js
├── src/
│   ├── config.local.js       # Your real keys (gitignored)
│   └── config.local.js.example
└── README.md
```