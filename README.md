# Türkçe Academy

Clickable activities, quizzes and progress check-ins for the *Türkçe for Everyday Life* course (lesson pages live in Notion).

- `alphabet.html`, `numbers.html`, `reader.html`, `harmony.html`, `flashcards.html`, `quiz.html`: activities (add `?l=N` for the lesson).
- `go.html?l=N&r=I`: opens a web resource and logs "I finished this".
- `done.html?l=N`: end-of-lesson check-in.
- Every activity emails results through Formspree. Put the form ID in `assets/config.js`.
- Lesson data: `lessons.json`. Hand-written quiz banks for other courses go in `banks/<name>.json`.

## Quizzes for other courses
- Ali (Junior AI Academy): `quiz.html?bank=ali&l=N&student=Ali`
- Khayelihle (Data Science Academy): `quiz.html?bank=khayelihle&l=N&student=Khayelihle`

Each lesson has 5 questions in `banks/<name>.json`. In each question the first option is the right one (`"answer": 0`); the page shuffles the options. The score is emailed through Formspree like the Turkish activities.

## Voice
All Turkish audio is recorded with the **Emel** voice (Turkish, female) from text-to-speech.online, saved in `assets/audio/NNN.mp3`. `assets/audio/index.json` maps each Turkish text to its clip. `App.say()` plays the clip; numbers are built from word clips (e.g. üç + yüz + kırk + beş + lira). Text with no clip falls back to the device's own Turkish voice. To add a phrase, generate it with Emel, add the mp3 and a line in index.json.
