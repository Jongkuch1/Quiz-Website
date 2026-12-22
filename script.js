/* Quiz Master: make multiple-choice quizzes, take them, and review the answers.
   Quizzes and scores live in this browser's localStorage. */

const LETTERS = ['A', 'B', 'C', 'D'];

const q = (question, options, correctAnswer) => ({ question, options, correctAnswer });

// Quizzes that come with the site. They are never written to localStorage.
const STARTER_QUIZZES = [
    {
        id: 'africa',
        title: 'Around Africa',
        questions: [
            q('Which African country covers the largest area?', ['Sudan', 'Algeria', 'Libya', 'Chad'], 1),
            q('Which African country has the most people?', ['Egypt', 'Ethiopia', 'Nigeria', 'Kenya'], 2),
            q('What is the highest mountain in Africa?', ['Mount Kilimanjaro', 'Mount Kenya', 'Ras Dashen', 'Mount Elgon'], 0),
            q('Which country became independent on 9 July 2011?', ['Eritrea', 'Namibia', 'Djibouti', 'South Sudan'], 3),
            q('In which city do the Blue Nile and the White Nile meet?', ['Cairo', 'Khartoum', 'Kampala', 'Addis Ababa'], 1)
        ]
    },
    {
        id: 'science',
        title: 'Everyday science',
        questions: [
            q('Which planet is closest to the Sun?', ['Venus', 'Mars', 'Mercury', 'Earth'], 2),
            q('Which gas do plants take in to make food?', ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'], 0),
            q('What is the chemical symbol for gold?', ['Go', 'Gd', 'Ag', 'Au'], 3),
            q('At sea level, water boils at what temperature?', ['90 °C', '100 °C', '110 °C', '120 °C'], 1),
            q('What force pulls objects towards the Earth?', ['Magnetism', 'Friction', 'Gravity', 'Pressure'], 2)
        ]
    },
    {
        id: 'english',
        title: 'English words',
        questions: [
            q('Which word means the opposite of “ancient”?', ['Modern', 'Historic', 'Distant', 'Fragile'], 0),
            q('Which word is closest in meaning to “brief”?', ['Bright', 'Short', 'Heavy', 'Early'], 1),
            q('Which sentence is correct?', ['Its raining again.', 'Its’ raining again.', 'Its going to rain.', 'It’s raining again.'], 3),
            q('What is the past tense of “teach”?', ['Teached', 'Taught', 'Tought', 'Teach'], 1)
        ]
    }
];

const TRY_IT = q('What is the capital of Kenya?', ['Kisumu', 'Nairobi', 'Mombasa', 'Nakuru'], 1);

/** Makes text safe to place inside HTML. Quiz titles, questions and answers are typed by people. */
function esc(text) {
    return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const store = {
    read(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : [];
        } catch (e) {
            return [];
        }
    },
    write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            return false;
        }
    }
};

function answerTiles(options, selected, disabled) {
    return `<div class="answers${selected === undefined ? '' : ' picked'}">${options.map((option, i) => `
        <button type="button" class="option-btn tile-${i}${selected === i ? ' selected' : ''}" data-answer="${i}" aria-pressed="${selected === i}"${disabled ? ' disabled' : ''}>
            <span class="letter">${LETTERS[i]}</span><span>${esc(option)}</span>
        </button>`).join('')}</div>`;
}

class QuizApp {
    constructor() {
        this.quizzes = store.read('quizzes');
        this.scores = store.read('scores');
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];

        this.homeEl = document.getElementById('homeSection');
        this.quizContent = document.getElementById('quizContent');
        this.questionsContainer = document.getElementById('questionsContainer');
        this.scoresList = document.getElementById('scoresList');

        document.getElementById('year').textContent = new Date().getFullYear();
        this.initEventListeners();
        this.addQuestion();
        this.showTryQuestion();
        this.showSection('homeSection');
    }

    initEventListeners() {
        document.getElementById('homeBtn').addEventListener('click', () => this.showSection('homeSection', true));
        document.getElementById('createBtn').addEventListener('click', () => this.showSection('createSection', true));
        document.getElementById('scoresBtn').addEventListener('click', () => this.showSection('scoresSection', true));

        document.addEventListener('click', e => {
            const go = e.target.closest('[data-go]');
            if (go) this.showSection(go.dataset.go, true);
        });

        this.homeEl.addEventListener('click', e => {
            const start = e.target.closest('[data-start]');
            const remove = e.target.closest('[data-delete]');
            if (start) this.startQuiz(start.dataset.start);
            if (remove) this.confirmThen(remove, 'Press again to delete', () => this.deleteQuiz(remove.dataset.delete));
        });

        document.getElementById('tryQuestion').addEventListener('click', e => {
            const btn = e.target.closest('.option-btn');
            if (btn) this.showTryQuestion(Number(btn.dataset.answer));
        });

        document.getElementById('addQuestion').addEventListener('click', () => {
            this.addQuestion();
            this.questionsContainer.lastElementChild.querySelector('.question-text').focus();
        });
        document.getElementById('createQuizForm').addEventListener('submit', e => {
            e.preventDefault();
            this.createQuiz();
        });
        this.questionsContainer.addEventListener('click', e => {
            if (e.target.closest('.remove-question')) {
                e.target.closest('.question-item').remove();
                this.numberQuestions();
            }
        });

        this.quizContent.addEventListener('click', e => {
            const option = e.target.closest('.option-btn');
            if (option) this.selectAnswer(Number(option.dataset.answer));
            if (e.target.closest('#nextQuestion')) this.step(1);
            if (e.target.closest('#previousQuestion')) this.step(-1);
            if (e.target.closest('#retakeQuiz')) this.startQuiz(String(this.currentQuiz.id));
        });

        // During a quiz, A to D or 1 to 4 picks an answer.
        document.addEventListener('keydown', e => {
            if (!document.getElementById('nextQuestion') || !this.isShowing('quizSection')) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const i = Math.max(LETTERS.indexOf(e.key.toUpperCase()), ['1', '2', '3', '4'].indexOf(e.key));
            if (i >= 0) this.selectAnswer(i);
        });

        this.scoresList.addEventListener('click', e => {
            const clear = e.target.closest('#clearScores');
            if (clear) this.confirmThen(clear, 'Press again to clear every score', () => {
                this.scores = [];
                store.write('scores', this.scores);
                this.displayScores();
            });
        });
    }

    /** Asks for a second press before doing something that cannot be undone. */
    confirmThen(button, question, action) {
        if (button.dataset.armed) {
            action();
            return;
        }
        const label = button.textContent;
        button.dataset.armed = 'true';
        button.textContent = question;
        setTimeout(() => {
            delete button.dataset.armed;
            button.textContent = label;
        }, 4000);
    }

    say(message) {
        const el = document.getElementById('status');
        el.textContent = message;
        el.hidden = false;
        clearTimeout(this.sayTimer);
        this.sayTimer = setTimeout(() => { el.hidden = true; }, 4000);
    }

    isShowing(sectionId) {
        return document.getElementById(sectionId).classList.contains('active');
    }

    showSection(sectionId, moveFocus) {
        document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === sectionId));
        const tabs = { homeSection: 'homeBtn', createSection: 'createBtn', scoresSection: 'scoresBtn' };
        document.querySelectorAll('.nav-btn').forEach(btn => {
            if (btn.id === tabs[sectionId]) btn.setAttribute('aria-current', 'page');
            else btn.removeAttribute('aria-current');
        });
        if (sectionId === 'homeSection') this.displayQuizzes();
        if (sectionId === 'scoresSection') this.displayScores();
        if (moveFocus) {
            window.scrollTo(0, 0);
            const heading = document.querySelector(`#${sectionId} h1`);
            if (heading) heading.focus({ preventScroll: true });
        }
    }

    /* ---- Home ---- */
    showTryQuestion(answer) {
        const right = answer === TRY_IT.correctAnswer;
        const result = answer === undefined
            ? 'Pick an answer to try it out.'
            : right ? 'Correct, it is Nairobi. Ready for a whole quiz?' : `Not ${TRY_IT.options[answer]}. Have another go.`;
        const box = document.getElementById('tryQuestion');
        box.innerHTML = `<h1 tabindex="-1">${esc(TRY_IT.question)}</h1>${answerTiles(TRY_IT.options, answer)}<p class="try-result" role="status">${esc(result)}</p>`;
        if (answer !== undefined) box.querySelector('.selected').focus({ preventScroll: true });
    }

    displayQuizzes() {
        const row = (quiz, own) => `
            <li class="quiz-row">
                <button type="button" class="quiz-card" data-start="${esc(quiz.id)}">
                    <strong>${esc(quiz.title)}</strong>
                    <span>${plural(quiz.questions.length, 'question')}${own ? ', made by you' : ''}</span>
                </button>
                ${own ? `<button type="button" class="text-btn" data-delete="${esc(quiz.id)}" aria-label="Delete ${esc(quiz.title)}">Delete</button>` : ''}
            </li>`;
        document.getElementById('quizList').innerHTML =
            [...this.quizzes].reverse().map(quiz => row(quiz, true)).join('') + STARTER_QUIZZES.map(quiz => row(quiz, false)).join('');
    }

    deleteQuiz(id) {
        this.quizzes = this.quizzes.filter(quiz => String(quiz.id) !== id);
        store.write('quizzes', this.quizzes);
        this.displayQuizzes();
        this.say('Quiz deleted');
    }

    /* ---- Make a quiz ---- */
    addQuestion() {
        this.questionSerial = (this.questionSerial || 0) + 1;
        const n = this.questionSerial;
        const item = document.createElement('fieldset');
        item.className = 'question-item';
        item.innerHTML = `
            <div class="question-head">
                <h2 id="question-title-${n}"></h2>
                <button type="button" class="text-btn remove-question">Remove</button>
            </div>
            <input type="text" class="question-text" aria-labelledby="question-title-${n}" required>
            <p class="hint">Write four answers and mark the right one.</p>
            ${LETTERS.map((letter, i) => `
            <div class="option-row tile-${i}">
                <span class="key" aria-hidden="true">${letter}</span>
                <input type="text" class="option" aria-label="Answer ${letter}" required>
                <label class="right"><input type="radio" name="correct-${n}" value="${i}" aria-label="${letter} is the right answer" required> Right</label>
            </div>`).join('')}`;
        item.setAttribute('aria-labelledby', `question-title-${n}`);
        this.questionsContainer.appendChild(item);
        this.numberQuestions();
    }

    numberQuestions() {
        const items = this.questionsContainer.querySelectorAll('.question-item');
        items.forEach((item, i) => {
            item.querySelector('h2').textContent = `Question ${i + 1}`;
            item.querySelector('.remove-question').hidden = items.length === 1;
        });
    }

    createQuiz() {
        const text = el => el.value.trim();
        const title = document.getElementById('quizTitle');
        const blank = [title, ...this.questionsContainer.querySelectorAll('input[type="text"]')].find(el => !text(el));
        if (blank) {
            blank.value = '';
            blank.reportValidity();
            return;
        }
        const questions = [...this.questionsContainer.querySelectorAll('.question-item')].map(item => q(
            text(item.querySelector('.question-text')),
            [...item.querySelectorAll('.option')].map(text),
            Number(item.querySelector('input[type="radio"]:checked').value)
        ));

        this.quizzes.push({ id: Date.now(), title: text(title), questions, createdAt: new Date().toISOString() });
        const kept = store.write('quizzes', this.quizzes);

        document.getElementById('createQuizForm').reset();
        this.questionsContainer.innerHTML = '';
        this.addQuestion();
        this.showSection('homeSection');
        const card = document.querySelector('.quiz-card');
        card.focus({ preventScroll: true });
        card.scrollIntoView({ block: 'center' });
        this.say(kept ? 'Quiz saved' : 'This browser is blocking storage, so the quiz will be lost when you close the page');
    }

    /* ---- Take a quiz ---- */
    startQuiz(quizId) {
        this.currentQuiz = [...this.quizzes, ...STARTER_QUIZZES].find(quiz => String(quiz.id) === quizId);
        if (!this.currentQuiz) return;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.showSection('quizSection');
        this.displayQuestion();
    }

    displayQuestion() {
        const { title, questions } = this.currentQuiz;
        const i = this.currentQuestionIndex;
        const last = i === questions.length - 1;
        this.quizContent.innerHTML = `
            <div class="quiz-top"><p>${esc(title)}</p><p>Question ${i + 1} of ${questions.length}</p></div>
            <div class="quiz-progress" aria-hidden="true"><div class="quiz-progress-bar" style="width: ${((i + 1) / questions.length) * 100}%"></div></div>
            <h1 tabindex="-1">${esc(questions[i].question)}</h1>
            ${answerTiles(questions[i].options, this.userAnswers[i])}
            <div class="actions">
                <button type="button" id="nextQuestion" class="btn"${this.userAnswers[i] === undefined ? ' disabled' : ''}>${last ? 'See my score' : 'Next question'}</button>
                ${i > 0 ? '<button type="button" id="previousQuestion" class="btn btn-plain">Back</button>' : ''}
                <button type="button" class="text-btn" data-go="homeSection">Leave quiz</button>
            </div>`;
        window.scrollTo(0, 0);
        this.quizContent.querySelector('h1').focus({ preventScroll: true });
    }

    selectAnswer(answer) {
        this.userAnswers[this.currentQuestionIndex] = answer;
        this.quizContent.querySelector('.answers').classList.add('picked');
        this.quizContent.querySelectorAll('.option-btn').forEach((btn, i) => {
            btn.classList.toggle('selected', i === answer);
            btn.setAttribute('aria-pressed', String(i === answer));
        });
        document.getElementById('nextQuestion').disabled = false;
    }

    step(by) {
        this.currentQuestionIndex += by;
        if (this.currentQuestionIndex < this.currentQuiz.questions.length) this.displayQuestion();
        else this.showResults();
    }

    showResults() {
        const { title, questions } = this.currentQuiz;
        const correct = questions.filter((question, i) => this.userAnswers[i] === question.correctAnswer).length;
        const score = Math.round((correct / questions.length) * 100);

        this.scores.push({ quizTitle: title, score, correctAnswers: correct, totalQuestions: questions.length, at: new Date().toISOString() });
        store.write('scores', this.scores);

        const answer = (question, i) => `${LETTERS[i]}, ${esc(question.options[i])}`;
        this.quizContent.innerHTML = `
            <h1 tabindex="-1">${esc(title)}</h1>
            <p class="score-display">${score}%</p>
            <p class="lead">You got ${correct} of ${plural(questions.length, 'question')} right.</p>
            <div class="actions">
                <button type="button" id="retakeQuiz" class="btn">Take it again</button>
                <button type="button" class="btn btn-plain" data-go="homeSection">Pick another quiz</button>
            </div>
            <ol class="review">${questions.map((question, i) => {
                const mine = this.userAnswers[i];
                const right = mine === question.correctAnswer;
                return `<li><h3>${esc(question.question)}</h3>${right
                    ? `<p class="good">Correct: ${answer(question, mine)}</p>`
                    : `<p class="bad">You said ${answer(question, mine)}</p><p>The answer is ${answer(question, question.correctAnswer)}</p>`}</li>`;
            }).join('')}</ol>`;
        window.scrollTo(0, 0);
        this.quizContent.querySelector('h1').focus({ preventScroll: true });
    }

    /* ---- Scores ---- */
    displayScores() {
        if (this.scores.length === 0) {
            this.scoresList.innerHTML = '<p class="lead">You have not finished a quiz yet. Your score will show up here when you do.</p><div class="actions"><button type="button" class="btn" data-go="homeSection">Pick a quiz</button></div>';
            return;
        }
        // Scores saved by the first version of the site have "date" and "time" text instead of "at".
        const when = s => s.at
            ? new Date(s.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
            : [s.date, s.time].filter(Boolean).join(', ');
        this.scoresList.innerHTML = `
            <ul class="score-list">${[...this.scores].reverse().map(s => `
                <li class="score-item">
                    <b>${esc(s.score)}%</b>
                    <div><h2>${esc(s.quizTitle)}</h2><p>${esc(s.correctAnswers)} of ${esc(s.totalQuestions)} right</p></div>
                    <time>${esc(when(s))}</time>
                </li>`).join('')}
            </ul>
            <div class="actions"><button type="button" id="clearScores" class="text-btn">Clear scores</button></div>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.quizApp = new QuizApp();
});
