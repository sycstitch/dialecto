### running docker container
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
  COMMAND    PID         USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
  ControlCe 1170 willi.wonkah   10u  IPv4 0xde6b54db13dc672f      0t0  TCP *:commplex-main (LISTEN)
  ControlCe 1170 willi.wonkah   11u  IPv6 0x9d066be07464c448      0t0  TCP *:commplex-main (LISTEN)
  ```

solution: [turn off `Airplay Receiver`](https://stackoverflow.com/questions/69868760/m1-mac-process-keeps-autogenerating-and-locks-my-port)

#### unknown option --flag
error: `unknown option '--host'`

explanation: the `firebase emulators:start` command doesn't accept a `--host` flag. The `--host` option applies to `firebase serve`, but not to `emulators:start`.

solutions: 
(1) [our case] you're using other firebase emulators, local versions of firebase services (e.g., authentication, firestore, hosting)
--> stick with firebase emulator + bind to all iPv4 interfaces
1. update `firebase.json` with the firebase services you're using
  ```json
  {
    "hosting": {
      "public": "public",
      "ignore": [
        "firebase.json",
        "config.js",
        "**/.*",
        "**/node_modules/**"
      ]
    },
    "emulators": {
      "hosting": {
        "port": 5000,
        "host": "0.0.0.0"
      },
      "functions": {
        "port": 5001,
        "host": "0.0.0.0"
      },
      // Add other services as needed
    }
  }
  ```
2. update the CMD line in `Dockerfile`
  - include all emulators manually: `CMD ["firebase", "emulators:start", "--only", "hosting,functions,firestore"]`
  OR
  - draw from `firebase.json`: `CMD ["firebase", "emulators:start"]`

(2) [alternative] you're just serving static content (/public), serving locally
--> use `firebase serve` instead
1. update the CMD line in `Dockerfile`
  ```dockerfile
  CMD ["firebase", "serve", "--only", "hosting", "--host", "0.0.0.0"]
  ```


#### java is not in the path of the container
error: 
`Could not spawn `java -version`. Please make sure Java is installed and on your system PATH.`

explanation: Firebase needs Java for Firestore Auth Emulator but it’s missing in the Node Alpine image. (containers are separate environments from the host, so being in your host's path won't affect the container.)

solution: 
1. add the following to the Dockerfile before the CMD line
```dockerfile
RUN apk add --no-cache openjdk17-jre
```
2. builds images and run containers.
- run these two commands: `docker-compose build` (to rebuild the image) & `docker-compose up` (run the container)
- or this to do both: `docker-compose up --build`


### firebase errors
#### trying to authenticate the CLI with `firebase login`
##### zsh: command not found: firebase
explanation: the docker container has its own firebase-tools installation just to run the application, while the host needs one too to manage the project, authenticate you, and interact with the cloud.

solution: install firebase-tools on your host machine, then authenticate the CLI.


#### install firebase-tools (particularly on host)

error:
```bash
❯ npm install -g firebase-tools
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: 'superstatic@9.2.0',
npm warn EBADENGINE   required: { node: '18 || 20 || 22' },
npm warn EBADENGINE   current: { node: 'v24.2.0', npm: '11.3.0' }
npm warn EBADENGINE }
```

output explanation:
  - the "engine" is your runtime environment, which is Node.js. so your current version of Node.js is not officially supported by a package it's trying to install. in this case, the package is `superstatic@9.2.0`, a static web server that powers the Firebase Hosting emulator. as of june 2025, node.js v24 was just released this month, but `superstatic@9.2.0` was designed for and tested on Node.js versions 18, 20, or 22. These are the current LTS (Long-Term Support) versions, which are considered the most stable and are recommended for most development and production environments. the package maintainer hasn't tested their code against new major version yet.

solutions:
(1) [probably fine?] do nothing.
Since this is just a warning and the installation succeeded, you can probably proceed without issues. firebase-tools is a high-quality package, and it's very likely to work correctly. The warning will disappear on its own when you run npm install -g firebase-tools in the future, after the superstatic package gets updated.


(2) [recommended] use a node version manager (nvm)
- Provides maximum stability & allows you to easily install and switch between different versions of Node.js.

1. install nvm
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
```
*(You will need to close and reopen your terminal after installation.)*

2. install an LTS Version.
```bash
nvm install 22
```

3. use the LTS Version.
```bash
nvm use 22
```

4. Re-install firebase-tools. Now, when you run the install command again, you won't see the warning.
```bash
npm install -g firebase-tools
```


#### Cannot start the Authentication Emulator without a project
error: 
`dialecto | Error: Cannot start the Authentication Emulator without a project: run 'firebase init' or provide the --project flag`

explanation: 
The Firebase Emulator needs to know which Firebase project it's supposed to be emulating. It gets this information from configuration files that are created when you run firebase init. Your container is exiting because it can't find these configuration files. `firebase init` is a one-time setup command that you run on your host machine (your Mac) inside your project folder.

It creates the essential configuration files:
- `firebase.json`: You already have this. It defines your emulator settings, hosting rules, etc.
- `.firebaserc`: This is the missing piece. This file links your local folder to a specific Firebase Project ID on your Google account.

solution:
1. Initialize Firebase in Your Project Folder (on your Mac)
- Open your terminal on your Mac (not in Docker).
- cd into your project directory.
- Run the command:
  ```bash
  firebase init
  ```
- It will ask you a series of questions.
  - When it asks "Please select an option", choose "Use an existing project" and select the Firebase project you want to work with from the list.
  - When it asks what features you want to set up, make sure you select at least Emulators.
  - This will create a .firebaserc file in your directory. It will look something like this:
    ```json
    {
      "projects": {
        "default": "your-firebase-project-id"
      }
    }
    ```
2. Rebuild and Run Your Docker Container
- (so that `.firebaserc` file gets copied into it.)
- Run the same command you ran before. The --build flag is essential.
  ```bash
  docker-compose up --build
  ```

in the future, before building and running the container, run these 3 commands:
```bash
firebase login
```
```bash
firebase init
```
```bash
firebase deploy
```


#### Trying to access the site -> Site Not Found
explanation:
There are a few potential reasons:
- You haven't deployed an app yet.
- You may have deployed an empty directory.
- This is a custom domain, but we haven't finished setting it up yet.

in our case, it's the former. i did the github actions ci/cd pipeline on a separate branch from main, and main is where the live site draws from. The command docker-compose up only starts the emulators on the local machine. The local emulators and the live website are two completely separate environments.

solution:
The GitHub Actions CI/CD pipeline you configured will handle this. To make your live site work, you need to:
1. Make sure all your latest code is pushed to a feature branch on GitHub.
2. Open a Pull Request for that branch.
3. Merge the Pull Request into your main branch.


### github
#### github actions - failed pipeline
error: npm ERR! Missing script: "build"

explanation:
- What it means: Your GitHub Action workflow is running the command npm ci && npm run build as you instructed. It successfully ran npm ci, but when it tried to run npm run build, it looked inside your package.json file and could not find a script named "build".
- Why it happened: When we set up the action, we accepted the default command, which is a very common convention for web projects. However, a default package.json file doesn't automatically include a "build" script. You have to define what that command actually does.

solution: You need to edit your package.json file to tell it what to do when npm run build is called.
- as of rn, project structure is simple, so a placeholder build script will do.

1. On your local machine, open your package.json file.
2. In the "scripts" section, add a new line for the "build" script. We'll just have it echo (print) a message.
  - Ex line: `"build": "echo 'No build step required, skipping...'"`

### git
#### Committing is not possible because you have unmerged files.

explanation: 

solution:


### dialecto site
#### first opening the site
error: Could not authenticate. History will not be saved.

possible solution: bc i still don't have the gemini api key?
