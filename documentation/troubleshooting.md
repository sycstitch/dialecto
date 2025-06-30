### **General Troubleshooting Strategies**

#### **Core Web Debugging: The Browser DevTools**
When something goes wrong on a web page, the first step is always to open the browser's Developer Tools (`F12` or Right-click > "Inspect").

* **When to check the `Console` tab:**
    * **Always check here first.**
    * **JavaScript Errors:** See errors like `SyntaxError`, `ReferenceError`, and `TypeError` that can stop your script from running.
    * **Log Messages:** View output from `console.log()` to trace your code's execution and variable states.

* **When to check the `Network` tab:**
    * **Failed API Calls & "Infinite Loading":** See the status of requests to external services like Firebase or Gemini. Check for `4xx` errors (like `403 Forbidden`, `404 Not Found`) or `5xx` server errors.
    * **File Loading Errors:** Confirm that all assets (`.js`, `.css`) are being downloaded correctly. A `404 Not Found` here for a critical file can break the page.
    * **Pro Tip: Disable Cache.** While developing, always check the "Disable cache" box in the Network tab to ensure you're testing your latest code.

#### **Docker Troubleshooting Tips**
* **Check the container logs first.** The answer to why a container failed is almost always in its logs. Run `docker-compose logs` or check the Docker Desktop UI.
* **Think about the container's environment.** Remember the container is a separate computer. It has its own operating system, file system, and installed software. Your local machine's setup (like having Java installed) does not affect the container unless you explicitly configure it in the `Dockerfile`.
* **Rebuild when you change configuration.** If you change the `Dockerfile`, `entrypoint.sh`, or copy a new file like `.firebaserc`, you must rebuild the image for the changes to take effect: `docker-compose up --build`.

#### **Firebase Troubleshooting Tips**
* **Host vs. Container:** Differentiate between `firebase-tools` on your host machine (for `firebase login`, `firebase init`) and the version inside your Docker container (for running emulators). They are separate and both may need to be configured.
* **Emulators vs. Production:** The local emulators are great for development but are not the same as the live production services. Security rules, database state, and configurations can differ.
* **Check Status Pages:** If you suspect a widespread outage, check the official [Firebase Status Dashboard](https://status.firebase.google.com/).

#### **Git & GitHub Troubleshooting Tips**
* **Check `git status` often.** This is your best friend for understanding the current state of your local repository. It tells you what's changed, what's staged, and if you're up to date with your branch.
* **Pull before you push.** To avoid merge conflicts, get in the habit of running `git pull origin main` (or your branch name) before you push your own changes.
* **Read the CI/CD logs.** If checks fail on a Pull Request, click the "Details" link to read the full log output from the GitHub Action. The error message is almost always there.

#### **Helpful Documentation**
* [**HTTP Status Codes (MDN)**](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status): A clear, readable reference for what different HTTP codes mean.
* [**Official HTTP Specification (RFC 9110)**](https://httpwg.org/specs/rfc9110.html): The highly detailed, technical specification for the HTTP protocol.
* [**Firebase Documentation**](https://firebase.google.com/docs): The official source for all Firebase products.
* [**Docker Documentation**](https://docs.docker.com/): Official documentation for Docker commands and concepts.
* [**Git Documentation**](https://git-scm.com/doc): The official reference manual for Git.
* [**GitHub Docs**](https://docs.github.com/en): Guides for everything related to GitHub, including Actions and Pull Requests.
* [**npm Docs**](https://docs.npmjs.com/): Documentation for the Node Package Manager.

### **Docker: Container & Environment Errors**

---

#### **Port :5000 Already in Use (macOS)**
* **Keywords**: `Docker`, `macOS`
* **Problem**: `docker: Error response from daemon... address already in use`
* **Root Cause**: Another process on the host machine, often Apple's native AirPlay Receiver service (`ControlCe`), is already bound to port 5000.
* **Solution**:
    1.  Confirm which service is using the port: `lsof -i :5000`. Check for `ControlCe` in the results.
    2.  [Turn off `Airplay Receiver`](https://stackoverflow.com/questions/69868760/m1-mac-process-keeps-autogenerating-and-locks-my-port) by going to System Settings > General > AirDrop & Handoff, and disabling it.

#### **Container Exits Unexpectedly (Code 0)**
* **Keywords**: `Docker`
* **Problem**: The container starts and then immediately stops with the message `exited with code 0`.
* **Root Cause**: An exit code of `0` means the container's main command finished successfully. This is incorrect for a server, which should be a long-running process. It happens when the `ENTRYPOINT` or `CMD` runs a short-lived task (like a build script) and then has nothing left to do.
* **Solution**: Use an `entrypoint.sh` script to chain commands, ensuring the *last* command is a long-running process started with `exec` (e.g., `exec firebase emulators:start`). This replaces the shell process with the server process, keeping the container alive.

#### **Container Exits Unexpectedly (Code 1)**
* **Keywords**: `Docker`, `Node.js`
* **Problem**: Container exits with a `SyntaxError: Invalid or unexpected token` originating from the first line of `entrypoint.sh`.
* **Root Cause**: The official `node` Docker image defaults to using `node` as its entrypoint. If the `Dockerfile` only specifies a `CMD`, Docker attempts to run the shell script with the Node.js interpreter (`node ./entrypoint.sh`), which fails.
* **Solution**: Explicitly override the `ENTRYPOINT` in the `Dockerfile` to use a shell interpreter: `ENTRYPOINT ["sh", "./entrypoint.sh"]`.

#### **Container Exits Unexpectedly (Code 127)**
* **Keywords**: `Docker`, `Firebase`
* **Problem**: The container logs show `firebase: not found`, and the container exits with code `127`.
* **Root Cause**: Exit code `127` means "command not found." The shell executing `entrypoint.sh` does not know to look in the local `./node_modules/.bin` directory where `npm` installs executables like `firebase-tools`.
* **Solution**: Add the local binaries directory to the container's system `PATH` by adding this line to the `Dockerfile`: `ENV PATH /app/node_modules/.bin:$PATH`.

#### **Java Not Found in Container**
* **Keywords**: `Docker`, `Firebase`, `Java`
* **Problem**: `Could not spawn \`java -version\`. Please make sure Java is installed and on your system PATH.\`
* **Root Cause**: The minimal `node:alpine` Docker image does not include the Java Runtime Environment, which is a required dependency for the Firestore and Auth emulators.
* **Solution**: Add a command to the `Dockerfile` to install a version of the JRE compatible with your base image. For `node:alpine`, this is: `RUN apk add --no-cache openjdk17-jre`.

#### **JSON arguments recommended for ENTRYPOINT/CMD**
* **Keywords**: `Docker`
* **Problem**: A linter or tool shows a warning: `JSON arguments recommended for ENTRYPOINT/CMD`.
* **Root Cause**: This warning highlights the difference between Docker's "Shell Form" (`CMD command`) and "Exec Form" (`CMD ["executable", "param"]`). The Exec Form is preferred because it allows your application to directly receive shutdown signals (like `Ctrl+C`).
* **Solution**: Use an `entrypoint.sh` script to handle complex startup logic and call it from the `Dockerfile` using the recommended Exec Form: `ENTRYPOINT ["sh", "./entrypoint.sh"]`.

### **Firebase: CLI & Emulator Errors**

---

#### **`unknown option --host`**
* **Keywords**: `Firebase`, `Emulators`, `Docker`
* **Problem**: `unknown option '--host'` when starting emulators.
* **Root Cause**: The `firebase emulators:start` command doesn't accept a `--host` flag directly. This flag must be configured in `firebase.json`.
* **Solution**: In `firebase.json`, define the host and port for the emulators you are using. Then, use the simple `CMD ["firebase", "emulators:start"]` in your `Dockerfile`.
    ```json
    {
      "emulators": {
        "hosting": { "port": 5000, "host": "0.0.0.0" },
        "auth": { "port": 9099, "host": "0.0.0.0" }
      }
    }
    ```

#### **`zsh: command not found: firebase`**
* **Keywords**: `Firebase`, `CLI`
* **Problem**: The `firebase` command cannot be found in the terminal on the host machine.
* **Root Cause**: `firebase-tools` is installed inside the Docker container for the application to use, but it has not been installed globally on the host machine for project management.
* **Solution**: Install `firebase-tools` globally on your host machine: `npm install -g firebase-tools`.

#### **Unsupported engine on npm install**
* **Keywords**: `Firebase`, `npm`
* **Problem**: `npm warn EBADENGINE Unsupported engine` when installing `firebase-tools`.
* **Root Cause**: You are using a version of Node.js that is newer than what a dependency has officially declared support for. This is usually just a warning.
* **Solution**: Use a Node Version Manager (`nvm`) to switch to a stable, Long-Term Support (LTS) version of Node.js (e.g., 22, 20).

#### **Cannot Start Emulator Without Project**
* **Keywords**: `Firebase`, `Emulators`, `Docker`
* **Problem**: `Error: Cannot start the Authentication Emulator without a project`.
* **Root Cause**: The Firebase Emulators running inside the container do not know which Firebase project they are associated with. This link is created by a `.firebaserc` file.
* **Solution**: Run `firebase init` on the host machine. Choose "Use an existing project" and select the correct project. Decline to overwrite any existing files. This will generate the `.firebaserc` file, which must then be copied into the Docker image by rebuilding (`docker-compose up --build`).

#### **Live Site Not Found**
* **Keywords**: `Firebase`, `Hosting`
* **Problem**: Visiting the live URL (e.g., `your-project.web.app`) shows a "Site Not Found" page.
* **Root Cause**: `docker-compose up` only starts the emulators on your local machine; it does not deploy the site to the internet.
* **Solution**: The live site will only work after a successful deployment. With a CI/CD pipeline, this is achieved by merging a Pull Request to the `main` branch, which triggers the deployment action.

### **GitHub & Git: CI/CD and Workflow Errors**

---

#### **`npm run build` Fails in CI/CD**
* **Keywords**: `GitHub`, `Git`, `CI/CD`, `npm`
* **Problem**: The GitHub Actions workflow fails with the error `npm ERR! Missing script: "build"`.
* **Root Cause**: The workflow file is configured to execute `npm run build`, but a script named `"build"` has not been defined in the `package.json` file.
* **Solution**: Add a `"build"` script to `package.json`. It can be a placeholder (`"build": "echo 'No build step required.'"`) or a real command to inject secrets (`"build": "echo \"export const geminiApiKey = '${GEMINI_API_KEY}';\" > public/config.js"`).

#### **Merge Conflicts in Pull Request**
* **Keywords**: `GitHub`, `Git`
* **Problem**: The GitHub UI shows `This branch has conflicts that must be resolved`, and the merge button is disabled.
* **Root Cause**: The `main` branch has new changes that conflict with changes made on the feature branch.
* **Solution**: Resolve the conflicts on your local machine by merging the latest `main` branch into your feature branch (`git merge main`), fixing the conflict markers in your editor, and then committing and pushing the resulting merge commit. For a detailed guide, see your [Personal Project Workflow](https://github.com/sycstitch/guides/blob/main/dev/personal-workflow.md#5-handling-merge-conflicts-when-they-happen).

### **Browser: DevTools & Module Errors**

---

#### **MIME Type Mismatch Error**
* **Keywords**: `Git`, `Docker`, `Application`
* **Problem**: `Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html"`.
* **Root Cause**: This happens when a script in `index.html` tries to `import` another file (e.g., `import './config.js'`). The browser asks the server for that file, but the server can't find it in its public directory. As a fallback, the server sends the `index.html` page instead. The browser receives HTML when it expected JavaScript and throws the error.
* **Solution**: Ensure the file being imported exists in the correct public-facing directory where the server can find it. For local development, this may involve creating a build script (e.g., `npm run build:local`) that copies a private, git-ignored file into the public directory at runtime.

#### **Bare Module & Named Export Errors**
* **Keywords**: `Firebase`, `Application`
* **Problem**: The application script fails to run due to various module-related errors.
* **Solutions**:
    1.  **Bare Module Imports**: A `TypeError` (`Failed to resolve module specifier "firebase/app"`) was fixed by changing the import to use the full CDN URL, as browsers don't natively support bare module specifiers without a bundler.
    2.  **Named Export Mismatch**: A `SyntaxError` (`does not provide an export named 'API_KEY'`) was fixed by changing the import name (e.g., `import { geminiApiKey } ...`) to exactly match the variable name being exported from the module.

### **Application (`dialecto`): `feat/anonymous-translations`**

---

#### **Initial Authentication Failure**
* **Keywords**: `Firebase`, `Application`
* **Problem**: On first page load, new users were presented with a user-facing `"Authentication failed"` error.
* **Root Cause**: The script was executing fallback logic, initializing Firebase with placeholder `"DEMO"` credentials.
* **Solution**: Replaced the demo config with the correct Firebase project credentials.

#### **Could not authenticate. History will not be saved.**
* **Keywords**: `GitHub`, `CI/CD`, `Application`
* **Problem**: The deployed preview or live site shows this custom error message.
* **Root Cause**: This is an application-level error indicating the deployed code is trying to use a service (like Gemini) but is missing the required secret API key. The live site, built by a GitHub Action, does not have access to your local configuration files. It is using a placeholder config file that was checked into Git.
* **Solution**: Ensure that a CI/CD `build` step is correctly configured to inject the `GEMINI_API_KEY` from GitHub Secrets into a configuration file (`public/config.js`) that the deployed application can use. The file in the repository should only be a template (e.g., `export const geminiApiKey = '${GEMINI_API_KEY}'`), not contain a real key.

#### **Firestore Pathing Error**
* **Keywords**: `Firebase`, `Application`
* **Problem**: After fixing the auth key, the app threw `400 Bad Request` errors when trying to connect to Firestore.
* **Root Cause**: The Application ID (`appId`) used to construct the database path was a placeholder (`'default-app-id'`).
* **Solution**: Replaced the placeholder `appId` with the correct ID from the Firebase project.

#### **Firestore Database Connection Failure**
* **Keywords**: `Firebase`, `Application`
* **Problem**: Even with correct credentials, `400 Bad Request` errors from Firestore persisted.
* **Root Cause**: The Firestore database itself had never been created in the Firebase project console.
* **Solution**: Created the Firestore database in the Firebase console, starting it in "Test Mode".

#### **Final Translation API Call Failure**
* **Keywords**: `Application`
* **Problem**: The final translation call failed with a `ReferenceError: apiKey is not defined`.
* **Root Cause**: The functions calling the Gemini API were using the wrong variable name (`apiKey`) instead of the correctly imported `geminiApiKey`.
* **Solution**: Replaced the incorrect variable with the correct `geminiApiKey` variable where the Gemini API is called.






---

## (fix/firebase-duplicate-app):

- error
    ```bash
    Uncaught FirebaseError: Firebase: Firebase App named '[DEFAULT]' already exists with different options or config (app/duplicate-app).
        at initializeApp (api.ts:167:27)
        at main.js:22:13
    ```

1. research
    - [github issue](https://github.com/vercel/next.js/issues/1999)
        - github comment: the issue is due to calling the initialize method of firebase more than multiple times . me had this same issue . and i could fix it by restricting the initialize method call more than once . make the firebase configurations in one class and make it as singleton class .
        - github comment: I am new to firebase and a recent web developer. I had this issue. My issue was caused by linking my javascript file in both the head and in the body of my html file. I specifically had both firebase and js script tags in the html head and another js script tag at the end of the body tag. My fix was to delete all script tags from the head and put them at the bottom of the body.

        - i also saw these solutions:
            - [solution 1](https://github.com/vercel/next.js/issues/1999#issuecomment-326805233)
            - [solution 2](https://github.com/vercel/next.js/issues/1999#issuecomment-371721118)

        - but eh...judging from the first two comments, i figured it was more simple that. tbh, i could clearly see that i was both importing firebase and initializing the app twice (seen in next step). well i'd only have to remove one of them right? vamos.

2. investigate code
    - found the lines dealing with importing and initializing firebase
        - index.html:
            - (line 137) `import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";`
            - (line 149) `"app = initializeApp(firebaseConfig);"`
            - (line 511) `<script type="module" src="main.js"></script>`
        - main.js:
            - (line 7) import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
            - (line 22) const app = initializeApp(firebaseConfig);

3. so which implementation do i keep?
    the browser loads index.html first, which loads main.js after (line 511). so `initializeApp` was called once in index.html (line 149), then again when loading main.js that has the second call in it.

    well, i thought i should keep it in main.js and remove the import and initialization from index.html. when i first started with firebase, it gave me js code, the same code i have in main.js, so i assumed that's where they wanted me to keep it. i'd only keep it in index.html if i did allll my code in this one html file, right? plus it makes sense that main.js would be the central point for the application's setup, and index.html for the structure and loading that main script.

    actions i was sure of:
    - delete line 137: import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
    - delete line 149: app = initializeApp(firebaseConfig);

    actions i wasn't sure of:
    - what to do with the `app` variable in index.html (line 149) bc idk how to call the `app` variable if it's defined in main.js (basically how to call a variable that's in another file)

4. how do i call a variable that's in another file?
    - well in main.js i see this line: import { geminiApiKey } from '../config.js';. import receives the variable, so maybe the line `const app = initializeApp(firebaseConfig);` should have the keyword `export` in front?
        - [node.js documentation](https://nodejs.org/api/esm.html#import-statements) - checks out

5. sooo if `app` is should be in main.js, then maybe it's not the only one... 
    - of course `auth` and `db` should move to main.js as their variables won't change any time soon.
    - given that `app` is a constant in main.js, `auth` and `db` should be constants too.
    - `userId` on the other hand seems like it'd be dynamic and therefore stay in index.html (`let userId;`):
        - every user is different, so it's used to manage the user's session, as seen in multiple functions in index.html
        - don't see an import statement for any regarding userID

6. since those variables are being moved to main.js, the import statements will change.
    - initially i thought that moving the entire import statements would suffice, but geminiai brought up a good point - A file should only import the tools that it directly uses - a key point for modular code.
    - instead of move the entire statements, they'll be split like so:
        - main.js only *creates* the core services, so it only needs the 'getter' functions: initializeApp, getAnalytics, getAuth, and getFirestore
        - index.html *uses* the services to handle user interaction. it needs sign users in (signInAnonymously), listen for auth changes (onAuthStateChanged), and save data (addDoc)

7. update config.js inconsistency (wait...why do i have two different paths to config.js? which one makes the app work?)
    - spoiler alert, it was the one in index.html. When you are importing one file from another in the same directory, you use the relative path `./`.
    - even after that change, it should go into main.js anyway since it's dealing with app configuration and not user configuration.

8. full solution in order
### In `public/main.js`

1.  **Add imports** for the Firebase services you need to initialize:
    ```javascript
    import { getAuth } from "[https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js](https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js)";
    import { getFirestore } from "[https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js](https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js)";
    ```

2.  **Import then re-export the Gemini API key** from `config.js`.
    ```javascript
        import { geminiApiKey } from './config.js';
        export { geminiApiKey };
    ```
    - initially i tried combining both lines into one like below, i received a `geminiApiKey is not defined` console error, so i just split them for now.
        ```javascript
        export { geminiApiKey } from './config.js';
        ```


3.  **Initialize and export** all the core Firebase services:
    ```javascript
    export const app = initializeApp(firebaseConfig);
    export const analytics = getAnalytics(app); // This was already here
    export const auth = getAuth(app); // Add this line
    export const db = getFirestore(app); // Add this line
    ```

### In `public/index.html`

1.  **Delete** the old Firebase initialization code inside the main `<script>` tag. This includes:
    * The `import { initializeApp } ...` line.
    * The entire `try...catch` block that was initializing `app`, `auth`, and `db`.

2.  **Change the variable declaration** from `let app, auth, db, userId;` to just:
    ```javascript
    let userId;
    ```

3.  **Replace the old imports** with this clean block that gets everything you need from the right places:
    ```javascript
    // Get services and keys from our main setup file
    import { app, auth, db, geminiApiKey } from "./main.js";

    // Get functions from the Firebase SDK
    import { signInAnonymously, onAuthStateChanged } from "[https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js](https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js)";
    import { collection, addDoc, query, getDocs, serverTimestamp, limit, onSnapshot } from "[https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js](https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js)";
    ```


helpers.ts:333 
 GET https://www.googletagmanager.com/gtag/js?l=dataLayer&id=G-LKQJ0FS0Q2 net::ERR_BLOCKED_BY_CONTENT_BLOCKER
insertScriptTag	@	helpers.ts:333
_initializeAnalytics	@	initialize-analytics.ts:130
await in _initializeAnalytics		
factory	@	factory.ts:234
(anonymous)	@	index.ts:54
getOrInitializeService	@	provider.ts:318
initialize	@	provider.ts:242
initializeAnalytics	@	api.ts:127
getAnalytics	@	api.ts:95
(anonymous)	@	main.js:24


## other errors that pop up after a few minutes
1. error: GET https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/chann…pc&SID=x7dB0G-hK2XHpe218vFrRQ&AID=50&CI=1&TYPE=xmlhttp&zx=4v22djv555n2&t=1 net::ERR_QUIC_PROTOCOL_ERROR 200 (OK)
    webchannel_blob_es2018.js:52 
    GET https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/chann…pc&SID=x7dB0G-hK2XHpe218vFrRQ&AID=50&CI=1&TYPE=xmlhttp&zx=4v22djv555n2&t=1 net::ERR_QUIC_PROTOCOL_ERROR 200 (OK)
    e.send	@	webchannel_blob_es2018.js:52
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56

2. error: GET https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/chann…rpc&SID=x7dB0G-hK2XHpe218vFrRQ&AID=51&CI=1&TYPE=xmlhttp&zx=pv240xfgv0l&t=1 400 (Bad Request)
    webchannel_blob_es2018.js:52 
    GET https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/chann…rpc&SID=x7dB0G-hK2XHpe218vFrRQ&AID=51&CI=1&TYPE=xmlhttp&zx=pv240xfgv0l&t=1 400 (Bad Request)
    e.send	@	webchannel_blob_es2018.js:52
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.ga	@	webchannel_blob_es2018.js:56
    Promise.catch		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Sa	@	webchannel_blob_es2018.js:55
    Promise.then		
    e.send	@	webchannel_blob_es2018.js:53
    e.ea	@	webchannel_blob_es2018.js:60
    Jb	@	webchannel_blob_es2018.js:26
    fd	@	webchannel_blob_es2018.js:76
    e.Fa	@	webchannel_blob_es2018.js:75
    Da	@	webchannel_blob_es2018.js:14
    Promise.then		
    g	@	webchannel_blob_es2018.js:14
    ec	@	webchannel_blob_es2018.js:75
    Ub	@	webchannel_blob_es2018.js:77
    M.Y	@	webchannel_blob_es2018.js:65
    M.ca	@	webchannel_blob_es2018.js:31
    ab	@	webchannel_blob_es2018.js:25
    F	@	webchannel_blob_es2018.js:23
    Wc	@	webchannel_blob_es2018.js:62
    e.bb	@	webchannel_blob_es2018.js:63
    e.Ea	@	webchannel_blob_es2018.js:63
    Lc	@	webchannel_blob_es2018.js:57
    Mc	@	webchannel_blob_es2018.js:57
    e.Pa	@	webchannel_blob_es2018.js:55
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56
    Promise.then		
    Nc	@	webchannel_blob_es2018.js:56
    e.Pa	@	webchannel_blob_es2018.js:56

3. error: [2025-06-28T00:04:04.859Z]  @firebase/firestore: Firestore (10.12.2): WebChannelConnection RPC 'Listen' stream 0x8d89adad transport errored:
    [2025-06-28T00:04:04.859Z]  @firebase/firestore: Firestore (10.12.2): WebChannelConnection RPC 'Listen' stream 0x8d89adad transport errored: 
    jd {type: 'c', target: Y, g: Y, defaultPrevented: false, status: 1}
    defaultLogHandler	@	logger.ts:117
    warn	@	logger.ts:209
    __PRIVATE_logWarn	@	log.ts:76
    (anonymous)	@	webchannel_connection.ts:330
    (anonymous)	@	webchannel_connection.ts:299


## (feat/auth-providers) 
Date: 06/30/2025 - 

- 'Could not sign in with Google.' error when i clicked the button to sign in
    - fix: enabled google as an authentication method in firebase
- user upgrades to permanent user but ui remains the same as before login (still shows user id and 'sign in with google')
    - fix: displayName doesn't exist bc user isn't able to set it nor does the app set it for them.
        - will probably implement an update to automatically set the displayName as their first name like many apps do nowadays

for later:
- display user name from google account
    - try code below:
        // Ask for user's name and photo
        provider.addScope('profile');
- "could not sign into google" even though it seems to have logged in the user.
    - recreate: sign in, sign out, then back in
    - error:
        app.js:118 Error linking account: FirebaseError: Firebase: Error (auth/provider-already-linked).
            at createErrorInternal (assert.ts:171:7)
            at _assert (assert.ts:271:17)
            at _assertLinkedStatus (link_unlink.ts:86:23)
            at async linkWithCredential (credential.ts:101:10)
            at async HTMLButtonElement.handleSignIn (app.js:112:9)
    - user side:
        - "signed in as: <email>" displayed (expected)
        - anon id displayed (unexpected)
        - "sign out" button is displayed (expected)
    - code immediately tries to link anon id to google account without first checking if the account is already linked to one
        - should i 
            - change the initial sign in process by not assigning the user an anon id off the bat OR
            - do a check in the code
- 'popup' implementation looks more like a 'redirect'