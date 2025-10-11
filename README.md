# Adaptive AI Quiz Application

This is an intelligent, AI-powered quiz application built with Next.js and Google's Genkit. It dynamically generates questions, adapts their difficulty based on user performance, and provides real-time explanations, offering a personalized learning experience.

## Core Features

- **Dynamic Quiz Generation**: Questions are generated on-the-fly by an AI model on any topic the user provides.
- **Adaptive Difficulty**: The quiz adjusts the difficulty of the next question based on whether the user's previous answer was correct or incorrect.
- **AI-Powered Explanations**: After each question, the user receives an immediate, AI-generated explanation for the correct answer.
- **User Authentication**: Utilizes Firebase Anonymous Authentication to seamlessly track user progress and history without a manual sign-up process.
- **Quiz History**: All completed quizzes are saved to Firestore, allowing users to review their past performance and individual answers in a detailed report.

---

## Tech Stack

This project uses a modern, full-stack JavaScript architecture.

- **Framework**: [Next.js](https://nextjs.org/) (with App Router) for server-rendered React components and a robust application structure.
- **Generative AI**: [Genkit](https://firebase.google.com/docs/genkit) (with the Google Gemini model) for all AI-powered features, including question generation, difficulty adjustment, and explanations.
- **Backend & Database**: [Firebase](https://firebase.google.com/)
  - **Authentication**: Firebase Anonymous Authentication for session management.
  - **Firestore**: A NoSQL database used to store user quiz history.
- **UI & Styling**:
  - **React**: For building the user interface.
  - **TypeScript**: For static typing and improved code quality.
  - **[shadcn/ui](https://ui.shadcn.com/)**: A collection of beautifully designed, accessible UI components.
  - **[Tailwind CSS](https://tailwindcss.com/)**: A utility-first CSS framework for styling.
  - **[Lucide React](https://lucide.dev/)**: For icons.

---

## Project Structure

The project follows a structure conventional for Next.js applications using the App Router.

```
.
├── src
│   ├── ai                  # Genkit AI Flows
│   │   ├── flows           # Individual AI tasks (e.g., question generation)
│   │   └── genkit.ts       # Genkit initialization and configuration
│   │
│   ├── app                 # Next.js App Router (Pages and Layouts)
│   │   ├── history         # Quiz history pages
│   │   │   ├── [quizId]
│   │   │   │   └── page.tsx    # Detailed view of a single past quiz
│   │   │   └── page.tsx        # List view of all past quizzes
│   │   ├── quiz
│   │   │   ├── results
│   │   │   │   └── page.tsx    # Page to show immediate quiz results
│   │   │   └── page.tsx        # The main quiz interface
│   │   ├── globals.css     # Global styles and Tailwind CSS configuration
│   │   ├── layout.tsx      # Root layout for the entire application
│   │   └── page.tsx        # The application's homepage
│   │
│   ├── components          # Reusable React components
│   │   ├── ui              # Core UI components from shadcn/ui
│   │   ├── site-header.tsx # The main site navigation header
│   │   └── ...
│   │
│   ├── firebase            # Firebase configuration and hooks
│   │   ├── firestore       # Custom hooks for Firestore (useCollection, useDoc)
│   │   ├── client-provider.tsx # Client-side Firebase provider
│   │   ├── config.ts       # Firebase project configuration
│   │   ├── index.ts        # Main export for Firebase utilities
│   │   └── provider.tsx    # Core Firebase context provider
│   │
│   ├── hooks               # Custom React hooks (e.g., use-toast)
│   │
│   └── lib                 # Shared utilities, types, and constants
│       ├── mutations.ts    # Client-side data mutation functions (e.g., saving a quiz)
│       ├── types.ts        # TypeScript type definitions for the application
│       └── utils.ts        # Utility functions (e.g., `cn` for Tailwind classes)
│
├── docs
│   └── backend.json        # A JSON schema defining the database structure and entities
│
├── next.config.ts          # Next.js configuration file
├── tailwind.config.ts      # Tailwind CSS configuration file
└── tsconfig.json           # TypeScript configuration
```

---

## Technical Deep Dive & Logic

### 1. The Quiz Lifecycle

The core of the application is the quiz page (`src/app/quiz/page.tsx`).

1.  **Initiation**: When a user lands on the page, the component initiates an anonymous sign-in with Firebase Auth if no user is present.
2.  **First Question**: It calls the `generateQuizQuestion` AI flow (`src/ai/flows/generate-quiz-questions.ts`) with a summary of the user's (non-existent) performance and an optional topic. The AI returns a question, options, answer, topic, and difficulty.
3.  **User Answer**: The user selects an answer and submits.
4.  **Feedback & Explanation**: The app validates the answer. It then immediately calls the `generateExplanation` AI flow (`src/ai/flows/generate-explanation.ts`) to get a detailed explanation, which is displayed directly in the UI.
5.  **Next Question**: If the quiz isn't over, the app calls `generateQuizQuestion` again. This time, the prompt includes a summary of the user's performance on the previous question (e.g., "The user answered correctly to a medium-difficulty question on 'Biology'"). This allows the AI to adapt the next question's difficulty.
6.  **Completion**: Once the user has answered the total number of questions, the `handleFinishQuiz` function is called.

### 2. Saving Quiz Data

-   `handleFinishQuiz` (in `src/app/quiz/page.tsx`) orchestrates the saving process.
-   It calls `saveQuizAttempt` (from `src/lib/mutations.ts`), a client-side function that has access to the user's authentication context and the Firestore instance.
-   This function uses `addDoc` from the Firebase SDK to create a new document in the `/users/{userId}/quizzes/{quizId}` collection.
-   The document contains the final score, total questions, and a denormalized `attempts` array, which holds all the questions, user answers, and correctness for that quiz. This makes retrieving data for history pages very efficient.

### 3. AI Integration with Genkit

-   **Flows**: Each distinct AI task is encapsulated in a "flow" in the `src/ai/flows/` directory. These are server-side TypeScript functions defined with `ai.defineFlow`.
-   **Prompts**: Each flow uses a prompt defined with `ai.definePrompt`. These prompts are structured with Handlebars templating (`{{{...}}}`) to inject dynamic data (like user performance or a specific question).
-   **Structured Output**: The prompts instruct the AI to return data in a specific JSON format, which is defined using `zod` schemas. This ensures the data returned from the AI is predictable and type-safe.

### 4. Authentication and Security

-   **Anonymous Auth**: The app uses Firebase's anonymous authentication. This creates a temporary user account that persists across sessions, allowing quiz history to be saved without requiring the user to create an account with an email or password.
-   **Firestore Security Rules**: The `firestore.rules` file secures the database. The primary rule is `allow read, write: if request.auth.uid == userId;` on the `users/{userId}` path. This path-based ownership rule ensures that a user can only ever read or write data that exists under their own user ID, providing robust multi-tenancy and security.

---

## Getting Started

To run this project locally, you will need Node.js and an environment configured to connect to Firebase.

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Run the Development Server**:
    The application runs on port `9002` by default.
    ```bash
    npm run dev
    ```

3.  **Run Genkit**:
    To enable the AI features, you need to run the Genkit development server in a separate terminal.
    ```bash
    npm run genkit:dev
    ```

4.  **Open the App**:
    Navigate to [http://localhost:9002](http://localhost:9002) in your browser.
# quizyfy
