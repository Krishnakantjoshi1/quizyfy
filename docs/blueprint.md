# **App Name**: Adaptive Quiz

## Core Features:

- Question Generation: Dynamically generate quiz questions using a free tier AI tool such as Cohere AI based on user's performance.
- Difficulty Adjustment: Adjust the difficulty of subsequent questions based on whether the user answered the current question correctly or incorrectly. The AI tool determines if concepts in questions are related. The AI will be used as a tool in this feature.
- Question Uniqueness: Ensure that questions are not repeated to the user throughout the quiz. Store prior questions in an other database such as Cloud SQL to use as part of the tool query.
- Quiz Interface: Present questions and answer options to the user with a clean, intuitive interface.
- Answer Submission: Allow users to select and submit their answers for each question.
- Scoring and Feedback: Provide immediate feedback on whether the user's answer was correct, and update the score.
- Quiz History: Capture user attempts and maintain quiz history.

## Style Guidelines:

- Primary color: A vibrant blue (#29ABE2) to represent knowledge and trust.
- Background color: Light gray (#F0F0F0), nearly white, for a clean and focused learning environment.
- Accent color: A lively orange (#FF9933) to highlight correct answers and important prompts.
- Body font: 'Inter', sans-serif, for a modern, readable appearance.
- Headline font: 'Space Grotesk', sans-serif, for titles.
- Use clean, simple icons to represent quiz sections and feedback.
- Employ a clear, single-column layout to maximize focus on each question.
- Incorporate subtle animations on question transitions and when revealing answers to enhance engagement.