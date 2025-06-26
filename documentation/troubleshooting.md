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