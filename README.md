# Türkçe Academy

Clickable activities, quizzes and progress check-ins for the *Türkçe for Everyday Life* course (lesson pages live in Notion).

- `alphabet.html`, `numbers.html`, `reader.html`, `harmony.html`, `flashcards.html`, `quiz.html`: activities (add `?l=N` for the lesson).
- `go.html?l=N&r=I`: opens a web resource and logs "I finished this".
- `done.html?l=N`: end-of-lesson check-in.
- Every activity emails results through Formspree. Put the form ID in `assets/config.js`.
- Lesson data: `lessons.json`. Hand-written quiz banks for other courses go in `banks/<name>.json`.
