### docker: running docker container
#### port :5000 already in use (mac users)
error:
```bash
docker: Error response from daemon: Ports are not available: exposing port TCP 0.0.0.0:5000 -> 127.0.0.1:0: listen tcp 0.0.0.0:5000: bind: address already in use
Run 'docker run --help' for more information
```

determine is this solution is for you:
- check what service is using the port:
  ```bash
  lsof -i :5000
  ```
- result:
  ```bash
  COMMAND    PID         USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
  ControlCe 1170 willi.wonkah   10u  IPv4 0xde6b54db13dc672f      0t0  TCP *:commplex-main (LISTEN)
  ControlCe 1170 willi.wonkah   11u  IPv6 0x9d066be07464c448      0t0  TCP *:commplex-main (LISTEN)
  ```

solution: [turn off `Airplay Receiver`](https://stackoverflow.com/questions/69868760/m1-mac-process-keeps-autogenerating-and-locks-my-port)

#### unknown option --flag
error: `unknown option '--host'`

explanation: the `firebase emulators:start` command doesn't accept a `--host` flag. The `--host` option applies to `firebase serve`, but not to `emulators:start`. The host for emulators should be configured in `firebase.json`.

solutions: 
(1) [our case] you're using other firebase emulators, local versions of firebase services (e.g., authentication, firestore, hosting)
--> stick with firebase emulator + bind to all iPv4 interfaces
1. update `firebase.json` with the firebase services you're using
  ```json
  {
    "emulators": {
      "hosting": {
        "port": 5000,
        "host": "0.0.0.0"
      },
      // ... other emulators
    }
  }
  ```
2. update the CMD line in `Dockerfile`
  - `CMD ["firebase", "emulators:start"]`

(2) [alternative] you're just serving static content (/public), serving locally
--> use `firebase serve` instead
1. update the CMD line in `Dockerfile`
  ```dockerfile
  CMD ["firebase", "serve", "--only", "hosting", "--host", "0.0.0.0"]
  ```


#### java is not in the path of the container
error: 
`Could not spawn \`java -version\`. Please make sure Java is installed and on your system PATH.`

explanation: Firebase needs Java for the Firestore and Auth Emulators but it’s missing in the minimal Node Alpine image. Containers are separate environments from the host, so Java on your host machine won't affect the container.

solution: 
1. add the following to the `Dockerfile`:
```dockerfile
RUN apk add --no-cache openjdk17-jre
```
2. Rebuild the image for the change to take effect:
```bash
docker-compose up --build
```

#### container builds then unexpectantly exits (code: 0)
error: 
```bash
[+] Running 3/3
 ✔ firebase                  Built
 ✔ Network dialecto_default  Created
 ✔ Container dialecto        Created
Attaching to dialecto
dialecto exited with code 0
```

explanation: 
An exit `code 0` means the container's main command finished its job successfully and had nothing left to do, so the container stopped. This is unexpected for a server, which should be a long-running process. This happens when the container's command is a short-lived task (like a build script) instead of the server-start command. This can happen if the `CMD` or `ENTRYPOINT` is not configured to run both the build and the final server command.

solution: 
The solution is to ensure the container first runs the build script and *then* starts the emulators. This is best achieved by using an `entrypoint.sh` script.

1.  In your `Dockerfile`, ensure the final command correctly calls the entrypoint script which handles both building and running.
    ```dockerfile
    # ... (other instructions)
    ENTRYPOINT ["sh", "./entrypoint.sh"]
    ```
2.  Ensure your `entrypoint.sh` script chains the commands, using `exec` for the final long-running process.
    ```sh
    #!/bin/sh
    set -e
    npm run build
    exec firebase emulators:start
    ```

#### JSON arguments recommended for ENTRYPOINT/CMD
error: A linter or tool shows a warning: `JSON arguments recommended for ENTRYPOINT/CMD to prevent unintended behavior related to OS signals`

explanation:
This warning highlights the difference between Docker's two ways of executing a command, focusing on how the container handles shutdown signals (`Ctrl+C` or `docker stop`).

1.  **Exec Form (Recommended):**
    * **Syntax:** `CMD ["executable", "param1"]` (a JSON array)
    * **Behavior:** Runs your application as the main process (PID 1), allowing it to directly receive shutdown signals and shut down gracefully.

2.  **Shell Form:**
    * **Syntax:** `CMD command1 && command2` (a plain string)
    * **Behavior:** Runs your command inside a shell (`/bin/sh -c`). The shell becomes the main process, which might not pass shutdown signals to your application, preventing a graceful shutdown.
    * **Why it's used:** It's necessary for shell features like command chaining (`&&`).

You get this warning when you use the Shell Form because you are trading graceful shutdowns for shell features.

solution:
The best practice is to use an `entrypoint.sh` script to get the best of both worlds.

* **Step 1: Create an `entrypoint.sh` file** to hold your startup logic. The `exec` command at the end is crucial—it replaces the shell process with your application's process, making it PID 1.
    ```sh
    #!/bin/sh
    set -e
    echo "Running build script..."
    npm run build
    echo "Starting main application..."
    exec firebase emulators:start
    ```

* **Step 2: Update your `Dockerfile`** to copy, make executable, and run this script using the "Exec Form". This satisfies the linter and ensures correct behavior.
    ```dockerfile
    COPY entrypoint.sh .
    RUN chmod +x ./entrypoint.sh
    ENTRYPOINT ["sh", "./entrypoint.sh"]
    ```

#### container builds then unexpectantly exits (code: 1)
error:
```bash
dialecto  | /app/entrypoint.sh:2
dialecto  | # The #!/bin/sh is required to tell the system this is a shell script.
dialecto  | ^
dialecto  | 
dialecto  | SyntaxError: Invalid or unexpected token
# ... (rest of Node.js stack trace)
dialecto exited with code 1
```

explanation:
The error is a `SyntaxError` from `Node.js`. This indicates that the `entrypoint.sh` script, which is a shell script, was being executed by the `node` interpreter instead of a shell interpreter (like `sh`). This happens because the official `node` Docker image's default `ENTRYPOINT` is `node`. If the `Dockerfile` only has a `CMD` instruction, Docker combines them to run `node ./entrypoint.sh`. Node.js cannot interpret shell script syntax (like `#` comments) and crashes.

solution:
The solution is to explicitly override the `Dockerfile`'s `ENTRYPOINT` to tell Docker to use a shell to execute the script. The `CMD` instruction should be removed as `ENTRYPOINT` now handles the entire command.

1.  In your `Dockerfile`, ensure the final execution instruction is `ENTRYPOINT`, not `CMD`.
    ```dockerfile
    ENTRYPOINT ["sh", "./entrypoint.sh"]
    ```


#### container builds then unexpectantly exits (code: 127)
error:
```bash
dialecto  | Running build script to generate config...
dialecto  | Starting Firebase emulators...
dialecto  | ./entrypoint.sh: exec: line 15: firebase: not found
dialecto exited with code 127
```

explanation:
Exit code `127` from a shell means "command not found". The `entrypoint.sh` script is now being run correctly by the `sh` interpreter, but that shell process cannot find the `firebase` executable in its `PATH`. `npm ci` installs executables into the local `./node_modules/.bin` directory, but this directory is not part of the system's default `PATH`. While `npm scripts` automatically find executables there, a direct shell script does not.

solution:
The solution is to permanently add the local `node_modules` bin directory to the container's `PATH` environment variable. This is a standard Docker practice for Node.js projects.

1.  In your `Dockerfile`, add the following `ENV` line, preferably near the top after the `WORKDIR` instruction.
    ```dockerfile
    # Add node_modules/.bin to the system's PATH
    ENV PATH /app/node_modules/.bin:$PATH
    ```
2.  With this change, any shell inside the container will now know to look in `/app/node_modules/.bin` for executables like `firebase` and will be able to run them directly.

### firebase errors
#### zsh: command not found: firebase
error: `zsh: command not found: firebase` when running `firebase login`

explanation: The Docker container has its own `firebase-tools` installation just to run the application. The host machine (your computer) needs its own separate installation to manage the project, authenticate you, and interact with the cloud.

solution: Install `firebase-tools` globally on your host machine.
```bash
npm install -g firebase-tools
```

#### Unsupported engine on npm install
error:
```bash
npm warn EBADENGINE Unsupported engine { ... }
```

explanation:
This warning appears when you are using a very new version of Node.js that a dependency of `firebase-tools` has not yet officially declared support for. It is just a warning, and the installation will likely work correctly.

solutions:
(1) **[Do Nothing]** If the install succeeds, you can probably proceed without issues.
(2) **[Recommended]** Use a Node Version Manager (nvm) to switch to a stable, Long-Term Support (LTS) version of Node (e.g., 22, 20, 18).
```bash
# Install nvm
curl -o- [https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh](https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh) | bash
# Close and reopen terminal
nvm install 22
nvm use 22
npm install -g firebase-tools
```

#### Cannot start Emulator without a project
error: 
`Error: Cannot start the Authentication Emulator without a project: run 'firebase init' or provide the --project flag`

explanation: 
The Firebase Emulators inside the container need to know which Firebase project they are supposed to be emulating. This is defined in a `.firebaserc` file, which is created by the `firebase init` command. This is a one-time setup step per project on your host machine.

solution:
1. Run `firebase init` from your project directory on your host machine.
2. Follow the prompts:
    - Choose **"Use an existing project"** and select your project from the list.
    - Select the features you need (e.g., Hosting, Emulators).
    - Say **NO** when asked to overwrite existing files like `firebase.json` or `index.html`.
3. This will create a `.firebaserc` file that links your folder to your Firebase project ID.
4. Rebuild your Docker image so this new file is copied into the container.
  ```bash
  docker-compose up --build
  ```

#### Live Site Not Found
error: Visiting the live URL (e.g., `your-project.web.app`) shows a "Site Not Found" page.

explanation:
This is expected if you haven't deployed yet. The `docker-compose up` command only starts the emulators on your **local machine**. It does not deploy your site to the internet. Your live URL will only work after you have successfully deployed your code to Firebase's servers.

solution:
With a CI/CD pipeline set up, the solution is to merge your changes to the main branch.
1. Push your feature branch to GitHub.
2. Open a Pull Request.
3. Get the checks to pass.
4. **Merge the Pull Request.** The merge will trigger the GitHub Action that deploys your site to the live URL.

### github & git
#### Checks failed during Pull Request
error: `npm ERR! Missing script: "build"` followed by `Error: Process completed with exit code 1.`

explanation:
The GitHub Action workflow is configured to run `npm ci && npm run build`. This error means that when `npm` looked inside your `package.json`, it could not find a script with the name `"build"`. You must define what this command does.

solution:
Add a `"build"` script to the `"scripts"` section of your `package.json` file.
* **If you have no build step (simple static site):** A placeholder script is sufficient.
  ```json
  "scripts": {
    "build": "echo 'No build step required. Skipping...'"
  }
  ```
* **If you need to inject secrets (like an API key):** The build script needs to perform an action. This example creates a `config.js` file using a secret from the CI environment.
  ```json
  "scripts": {
    "build": "echo \"export const API_KEY = '${GEMINI_API_KEY}';\" > public/config.js"
  }
  ```
After adding the script, commit and push the `package.json` changes to your branch. The GitHub Action will re-run automatically.

#### Merge Conflicts During Pull Request
error: The GitHub UI shows `This branch has conflicts that must be resolved` and the merge button is grayed out.

explanation:
This is a normal part of using Git. It happens when two branches (e.g., `main` and your feature branch) have made different changes to the same lines of the same file. Git doesn't know which change is correct, so it stops and asks a human to resolve the dispute. This commonly happens when your feature branch is based on an old version of the `main` branch.

solution:
Resolve the conflicts on your local machine, where you have better tools.
1.  **Commit any current work** on your branch: `git add .` and `git commit -m "wip: saving before merge"`.
2.  **Get the latest `main` branch:**
    ```bash
    git checkout main
    git pull origin main
    ```
3.  **Go back to your branch and start the merge:**
    ```bash
    git checkout your-feature-branch-name
    git merge main
    ```
4.  **Resolve Conflicts in VS Code:** Your terminal will now show an error. Open the project in VS Code. It will highlight the conflicting files.
    - Open each conflicting file.
    - Use the `Accept Current`, `Accept Incoming`, or `Accept Both` buttons provided by the editor for each conflict block. Manually edit the file if necessary to create the final correct version.
    - When a file is perfect, save it.
5.  **Mark as Resolved:** After fixing a file, you must tell Git it's resolved by staging it.
    ```bash
    git add .
    ```
6.  **Finalize the Merge:** Run `git commit`. A text editor will open with a default merge message. Simply save and close the editor to finalize the commit.
7.  **Push the Fix:** Push your now-resolved branch to GitHub.
    ```bash
    git push
    ```
    The conflict warning on the Pull Request will disappear.

### dialecto site
#### Could not authenticate. History will not be saved.
error: A custom error message appears on the live or preview site, indicating a failure to connect to a service like an AI/LLM API.

explanation:
This is an application-level error, not a Firebase error. It means the deployed application code is trying to use a service but is missing the required secret API key. The live site, built by a GitHub Action, has no access to your local configuration files.

(possible) solution:
Securely provide the API key to the application during the build process using GitHub Repository Secrets.
1.  **Add the Secret to GitHub:** Go to your repo's `Settings` > `Secrets and variables` > `Actions`. Create a `New repository secret` (e.g., `GEMINI_API_KEY`) and paste your key.
2.  **Update Application Code:** Modify your JavaScript to import the key from a file that will be generated during the build (e.g., `import { API_KEY } from './config.js'`).
3.  **Update `package.json` build script:** Create a script that generates the config file using the secret.
    ```json
    "build": "echo \"export const API_KEY = '${GEMINI_API_KEY}';\" > public/config.js"
    ```
4.  **Update Workflow `.yml` files:** In both `merge.yml` and `pull-request.yml`, pass the secret to the build step using an `env` block.
    ```yaml
    - run: npm ci && npm run build
      env:
        GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
    ```
5.  **Commit and Push:** Save all changes and push them to GitHub to trigger the workflow.