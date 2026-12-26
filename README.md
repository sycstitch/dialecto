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

### Step 3: Test Hosted Version (End User View)

> This version is deployed to Firebase Hosting. App Check verifies visitors with reCAPTCHA, so no debug token is needed.

🔗 [https://dialecto-2e045.web.app](https://dialecto-2e045.web.app)

---

## 🛠 Developer Notes

To run locally without Docker:

```bash
npm install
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
├── firestore.rules
├── firebase-debug.log
├── firestore-debug.log
├── node_modules/
├── package.json
├── package-lock.json
├── public/
│   ├── app.js
│   ├── index.html
│   └── main.js
└── README.md
```