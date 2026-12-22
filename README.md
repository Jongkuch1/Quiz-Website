# Quiz Master

Make a multiple-choice quiz, take it, and see which answers you missed. It runs in the browser with no account and no server.

**Live site:** https://jongkuch-quiz-master.vercel.app

## What it does

- **Try it straight away.** The home page opens with a question you can answer on the spot.
- **Three quizzes included:** Around Africa, Everyday science and English words.
- **Make your own.** Add as many questions as you like, each with four answers, and mark the right one.
- **Take a quiz** one question at a time. You can go back and change an answer before you finish.
- **Review.** After the last question you see your score, every question, your answer and the right answer.
- **Scores.** Every attempt is listed, newest first, until you clear the list.
- **Keyboard.** Press A to D or 1 to 4 to choose an answer.

## Design

The four answer letters are the look of the site. A is blue, B is raspberry, C is amber and D is green, both when you write a quiz and when you take one. Colour is never the only sign: each answer also shows its letter, and results say in words whether you were right. The typeface is [Lexend](https://fonts.google.com/specimen/Lexend), which was designed to be easy to read.

The layout works from small phones to wide screens.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The four sections: home, make a quiz, take a quiz, scores |
| `styles.css` | All styles |
| `script.js` | The included quizzes and the `QuizApp` class |

## Where the data lives

Your quizzes and scores are saved in your own browser, in `localStorage`, under the keys `quizzes` and `scores`. Nothing is sent anywhere. Clearing your browser data removes them, and they do not follow you to another device.

A saved quiz looks like this:

```json
{
  "id": 1766448000000,
  "title": "Capitals",
  "createdAt": "2026-12-22T20:00:00.000Z",
  "questions": [
    {
      "question": "What is the capital of Kenya?",
      "options": ["Kisumu", "Nairobi", "Mombasa", "Nakuru"],
      "correctAnswer": 1
    }
  ]
}
```

Text that people type is escaped before it is shown, so a quiz title cannot add code to the page.

## Run it

Clone the repository and open `index.html` in a browser.

## Hosting

The site is hosted on Vercel. Every push to `main` publishes `index.html`, `styles.css` and `script.js`.

## Author

Jongkuch Anyar
