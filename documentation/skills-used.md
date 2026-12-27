# Project "Dialecto": A Case Study in Modern Web Application Development

This document outlines the development process, technical architecture, and troubleshooting methodologies used to build the "Dialecto" web application. The project serves as a practical demonstration of skills in full-stack development, DevOps, CI/CD, and professional software engineering workflows.

## Project Summary

Dialecto is a language translator that also serves as a language-learning assistant. My goal is to add real support for dialects such as AAVE and Dominican Spanish; today, any dialect handling comes from the Gemini model itself. The application is built on the Firebase platform and is designed from the ground up using modern, professional development practices, including a CI/CD pipeline for automated preview and production deployment.

## Key Accomplishments & Skills Demonstrated

### 1. DevOps & CI/CD (Continuous Integration/Continuous Deployment)

* **Right-Sizing the Tooling:** I containerized local development with **Docker** and **Docker Compose**, then removed it. The app is a static front end with Firebase doing the backend work, so `npm install` and `npm start` are enough to run it.
* **End-to-End Automation:** Established a complete CI/CD pipeline using **GitHub Actions**.
    * **Preview Deployments:** Automatically deploys every Pull Request to a unique, shareable preview URL for testing and review.
    * **Production Deployments:** Automatically deploys the application to the live production environment upon merging to the `main` branch.
* **Secrets Management:** Moved the Gemini API key out of the browser. The key was originally injected at build time from **GitHub Repository Secrets**, which kept it out of source control but still shipped it to every visitor. Gemini calls now go through **Firebase AI Logic**, which keeps the key server-side, and **Firebase App Check** with reCAPTCHA Enterprise verifies each request.

### 2. Version Control & Collaboration Workflow

* **Professional Git Strategy:** Instituted a professional Git workflow using feature branches for all new work, ensuring the `main` branch remains stable and production-ready at all times.
* **Pull Request Lifecycle:** Mastered the full Pull Request lifecycle, from creation and review to resolving automated check failures.
* **Merge Conflict Resolution:** Successfully navigated and resolved complex merge conflicts using command-line tools, demonstrating a deep understanding of Git's merge mechanics.
* **Issue Tracking:** Utilized GitHub Issues to document bugs, plan features, and create a clear, auditable history of work.

### 3. Full-Stack Application Architecture

* **Authentication Systems:** Designed and planned a phased, robust authentication strategy.
    * Started with a **Hybrid Anonymous/Permanent Account Model**, providing a frictionless initial user experience with a clear path to creating a permanent, cross-device account.
    * Architected future-state plans for multi-provider linking (Google, Apple, Email/Password) and secure account management features like re-authentication for sensitive actions.
* **Database Security:** Secured the Firestore database by writing and deploying **Firestore Security Rules**, ensuring users can only access and modify their own data.
* **Resilient Front-End:** Engineered the application to be resilient to backend service failures. For example, the core translation feature remains available to the user even if the connection to the history database is temporarily down.

### 4. Technical Deep Dive: A Troubleshooting Case Study

I used to run local development in Docker, and getting the container to stay up took a chain of fixes. I've since removed Docker from this project, but the debugging still applies.

* **Situation:** The container was meant to run a persistent server, but it exited right after starting, with three different exit codes over the course of the investigation: `0`, `1`, and `127`.
* **Task:** Find the cause of each exit and get a stable startup sequence.
* **Action:**
    1.  **Exit Code 0 (Success):** The container was running a short-lived command (`npm run build`) instead of the long-running server process. I chained the commands: `CMD npm run build && firebase emulators:start`.
    2.  **Linter Warning & Exit Code 1 (`SyntaxError`):** The new `CMD` triggered a linter warning about OS signal handling. Moving to an `entrypoint.sh` script exposed a new error: the `node` image's default entrypoint was running the shell script as JavaScript. I overrode it with `ENTRYPOINT ["sh", "./entrypoint.sh"]`.
    3.  **Exit Code 127 (`command not found`):** The shell couldn't find the `firebase` command, so I added `node_modules/.bin` to the container's `PATH`.
* **Result:** The container stayed up and shut down cleanly on OS signals.
* **What I learned:** A reproducible environment has to be worth its upkeep. This project has very little to reproduce, so the simpler setup is the better one.
