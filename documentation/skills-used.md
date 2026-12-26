# Project "Dialecto": A Case Study in Modern Web Application Development

This document outlines the development process, technical architecture, and troubleshooting methodologies used to build the "Dialecto" web application. The project serves as a practical demonstration of skills in full-stack development, DevOps, CI/CD, and professional software engineering workflows.

## Project Summary

Dialecto is a specialized language translator with an initial focus on Dominican Spanish. The goal is to create a high-quality translation tool that also serves as a language-learning assistant. The application is built on the Firebase platform and is designed from the ground up using modern, professional development practices, including containerization with Docker and a complete CI/CD pipeline for automated testing and deployment.

## Key Accomplishments & Skills Demonstrated

### 1. DevOps & CI/CD (Continuous Integration/Continuous Deployment)

* **Containerization:** Containerized the entire Firebase local development environment using **Docker** and **Docker Compose**. This ensures a consistent, reproducible environment for any developer, eliminating "it works on my machine" issues.
* **End-to-End Automation:** Established a complete CI/CD pipeline using **GitHub Actions**.
    * **Preview Deployments:** Automatically deploys every Pull Request to a unique, shareable preview URL for testing and review.
    * **Production Deployments:** Automatically deploys the application to the live production environment upon merging to the `main` branch.
* **Secrets Management:** Moved the Gemini API key out of the browser. The key was originally injected at build time from **GitHub Repository Secrets**, which kept it out of source control but still shipped it to every visitor. Gemini calls now go through **Firebase AI Logic**, which keeps the key server-side, and **Firebase App Check** with reCAPTCHA Enterprise verifies each request.

### 2. Version Control & Collaboration Workflow

* **Professional Git Strategy:** Instituted a professional Git workflow using feature branches for all new work, ensuring the `main` branch remains stable and production-ready at all times.
* **Pull Request Lifecycle:** Mastered the full Pull Request lifecycle, from creation and review to resolving automated check failures.
* **Merge Conflict Resolution:** Successfully navigated and resolved complex merge conflicts using command-line tools, demonstrating a deep understanding of Git's merge mechanics.
* **Branch Protection:** Secured the `main` branch by implementing protection rules, requiring pull requests, passing status checks, and preventing force pushes to maintain repository integrity.
* **Issue Tracking:** Utilized GitHub Issues to document bugs, plan features, and create a clear, auditable history of work.

### 3. Full-Stack Application Architecture

* **Authentication Systems:** Designed and planned a phased, robust authentication strategy.
    * Started with a **Hybrid Anonymous/Permanent Account Model**, providing a frictionless initial user experience with a clear path to creating a permanent, cross-device account.
    * Architected future-state plans for multi-provider linking (Google, Apple, Email/Password) and secure account management features like re-authentication for sensitive actions.
* **Database Security:** Secured the Firestore database by writing and deploying **Firestore Security Rules**, ensuring users can only access and modify their own data.
* **Resilient Front-End:** Engineered the application to be resilient to backend service failures. For example, the core translation feature remains available to the user even if the connection to the history database is temporarily down.

### 4. Technical Deep Dive: A Troubleshooting Case Study

This project involved systematically diagnosing and resolving a series of complex, layered issues. A key example was troubleshooting the Docker container's startup sequence.

* **Situation:** After initial setup, the Docker container, which was intended to run a persistent server, would exit immediately after starting. This manifested with three different exit codes over the course of the investigation: `0`, `1`, and `127`.
* **Task:** Diagnose the root cause of each unexpected exit and implement a stable, production-quality startup sequence.
* **Action:**
    1.  **Exit Code 0 (Success):** Diagnosed that the container was running a short-lived command (`npm run build`) instead of the long-running server process. The immediate fix was to chain the commands: `CMD npm run build && firebase emulators:start`.
    2.  **Linter Warning & Exit Code 1 (`SyntaxError`):** The new `CMD` triggered a linter warning about improper OS signal handling. Implementing the recommended fix (`entrypoint.sh` script) revealed a new error: the `node` image's default entrypoint was trying to run the shell script as JavaScript. **Resolved** by explicitly overriding the `ENTRYPOINT` in the Dockerfile to use a shell interpreter: `ENTRYPOINT ["sh", "./entrypoint.sh"]`.
    3.  **Exit Code 127 (`command not found`):** With the script now running in a proper shell, the `firebase` command itself could not be found. **Resolved** by adding the local `node_modules/.bin` directory to the container's `PATH` environment variable (`ENV PATH ...`), a standard practice for Node.js containers.
* **Result:** The final outcome is a production-quality, containerized environment that starts reliably every time. The final solution is not only stable but also follows Docker best practices by handling OS signals gracefully for clean shutdowns, ensuring a professional and efficient local development experience.