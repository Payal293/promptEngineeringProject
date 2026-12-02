import { useState } from 'react';

const ROLES = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer'];
const LEVELS = ['Easy', 'Medium', 'Hard'];

async function api(path, body) {
  const response = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function App() {
  const [page, setPage] = useState('home');
  const [role, setRole] = useState(ROLES[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

  async function startInterview() {
    setError(''); setLoading('Generating your first question…');
    try {
      const data = await api('question', { role, difficulty, questionNumber: 1 });
      setQuestions([data.question]); setAnswers([]); setAnswer(''); setFeedback(null); setReport(null); setPage('interview');
    } catch (e) { setError(e.message); }
    finally { setLoading(''); }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (!answer.trim()) { setError('Please write an answer before submitting.'); return; }
    setError(''); setLoading('Reviewing your answer…');
    try {
      const result = await api('evaluate', { role, difficulty, question: questions.at(-1), answer });
      setFeedback(result);
      setAnswers((current) => [...current, { question: questions.at(-1), answer: answer.trim(), ...result }]);
    } catch (e) { setError(e.message); }
    finally { setLoading(''); }
  }

  async function nextQuestion() {
    const nextNumber = questions.length + 1;
    setError(''); setLoading(nextNumber === 5 ? 'Preparing your final report…' : 'Preparing your next question…');
    try {
      if (nextNumber > 5) { setReport(await api('report', { role, results: answers })); setPage('report'); return; }
      const latest = answers.at(-1);
      const data = await api('question', { role, difficulty, questionNumber: nextNumber,
        previousPerformance: `Previous answer score: ${latest.score}/10. Strengths: ${latest.strengths.join('; ')}. Improvements: ${latest.improvements.join('; ')}.`, previousQuestions: questions });
      setQuestions((current) => [...current, data.question]); setAnswer(''); setFeedback(null);
    } catch (e) { setError(e.message); }
    finally { setLoading(''); }
  }

  async function finishInterview() {
    setError(''); setLoading('Preparing your final report…');
    try { setReport(await api('report', { role, results: answers })); setPage('report'); }
    catch (e) { setError(e.message); }
    finally { setLoading(''); }
  }

  function reset() { setPage('home'); setQuestions([]); setAnswers([]); setAnswer(''); setFeedback(null); setReport(null); setError(''); }
  const average = answers.length ? (answers.reduce((total, item) => total + item.score, 0) / answers.length).toFixed(1) : '0.0';

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={reset} aria-label="Interview Ready home"><span className="brand-mark">IR</span><span>Interview<span className="brand-light">Ready</span></span></button>
      {page !== 'home' && <button className="text-button" onClick={reset}>← Back to home</button>}
    </header>
    <main>
      {page === 'home' && <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><span className="live-dot" /> AI-POWERED PRACTICE</span>
          <h1>Walk into your next interview <span>ready.</span></h1>
          <p className="hero-description">Build confidence one question at a time. Get thoughtful feedback and practical tips, tailored to the role you want.</p>
          <div className="trust-row"><span>✦ Personal feedback</span><span>◷ 5 focused questions</span></div>
        </div>
        <section className="setup-card">
          <div className="card-heading"><div><span className="step-label">YOUR PRACTICE SESSION</span><h2>Set yourself up</h2></div><span className="card-icon">✳</span></div>
          <label htmlFor="role">Job role</label><select id="role" value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((item) => <option key={item}>{item}</option>)}</select>
          <label htmlFor="difficulty">Difficulty</label><div className="segmented" role="group" aria-label="Difficulty">{LEVELS.map((item) => <button type="button" key={item} onClick={() => setDifficulty(item)} className={difficulty === item ? 'selected' : ''}>{item}</button>)}</div>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="primary-button" onClick={startInterview} disabled={!!loading}>{loading || 'Start interview'} {!loading && <span>→</span>}</button>
          <p className="privacy-note">✧ No account needed. Just a little practice.</p>
        </section>
      </section>}

      {page === 'interview' && <section className="interview-layout">
        <div className="interview-top"><div><span className="eyebrow">{role.toUpperCase()} · {difficulty.toUpperCase()}</span><h1>Practice in progress</h1></div><span className="progress-count">Question <b>{questions.length}</b> of 5</span></div>
        <div className="progress-track"><span style={{ width: `${questions.length * 20}%` }} /></div>
        <article className="question-card"><span className="question-label">YOUR QUESTION</span><p>{questions.at(-1)}</p></article>
        {!feedback ? <form className="answer-card" onSubmit={submitAnswer}><label htmlFor="answer">Your answer</label><p className="field-hint">Take a moment to explain your thinking. A few clear sentences is a great start.</p><textarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer here…" rows="7" maxLength="10000" disabled={!!loading} /><div className="form-bottom"><span>{answer.length} characters</span><button className="primary-button" type="submit" disabled={!!loading}>{loading || 'Submit answer'} {!loading && <span>→</span>}</button></div></form> : <section className="feedback-card"><div className="feedback-heading"><div><span className="question-label">YOUR FEEDBACK</span><h2>A good step forward.</h2></div><div className="score-badge"><strong>{feedback.score}</strong><span>/ 10</span></div></div><div className="feedback-columns"><div className="feedback-block"><h3><span className="positive">✓</span> Strengths</h3><ul>{feedback.strengths.map((item, index) => <li key={index}>{item}</li>)}</ul></div><div className="feedback-block"><h3><span className="needs-work">↗</span> Room to grow</h3><ul>{feedback.improvements.map((item, index) => <li key={index}>{item}</li>)}</ul></div></div><div className="sample-answer"><h3>✦ A stronger answer might sound like</h3><p>{feedback.sampleAnswer}</p></div><div className="form-bottom next-row"><span className="field-hint">{questions.length < 5 ? `${5 - questions.length} question${questions.length === 4 ? '' : 's'} to go` : 'You’ve finished all 5 questions'}</span><button className="primary-button" onClick={questions.length < 5 ? nextQuestion : finishInterview} disabled={!!loading}>{loading || (questions.length < 5 ? 'Next question' : 'View final report')} {!loading && <span>→</span>}</button></div></section>}
        {error && <p className="error-message" role="alert">{error}</p>}{loading && <p className="loading-note" role="status">✳ {loading}</p>}
      </section>}

      {page === 'report' && <section className="report-layout"><div className="report-heading"><span className="eyebrow">SESSION COMPLETE</span><h1>You showed up. That matters.</h1><p>Here’s a little reflection on your {role} practice session.</p></div><div className="average-card"><span>YOUR AVERAGE SCORE</span><strong>{average}<small> / 10</small></strong><div className="progress-track"><span style={{ width: `${Number(average) * 10}%` }} /></div><span className="field-hint">Across {answers.length} questions · {difficulty} difficulty</span></div><div className="report-columns"><ReportList title="What you’re doing well" icon="✓" items={report?.overallStrengths} fallback="Keep building on the strengths from your answers." /><ReportList title="Good areas to focus on" icon="↗" items={report?.overallWeaknesses} fallback="Review the improvement notes from your answers." /></div><section className="recommendations"><h2>✦ Your next steps</h2><ul>{(report?.recommendations || ['Revisit the concepts you found challenging.', 'Practise explaining technical ideas out loud.', 'Try another mock interview when you feel ready.']).map((item, index) => <li key={index}>{item}</li>)}</ul></section><button className="primary-button report-again" onClick={reset}>Start another practice session <span>→</span></button></section>}
    </main>
    <footer>Made for learning, one question at a time <span>✳</span></footer>
  </div>;
}

function ReportList({ title, icon, items, fallback }) {
  return <section className="report-list"><h2><span>{icon}</span> {title}</h2><ul>{(items?.length ? items : [fallback]).map((item, index) => <li key={index}>{item}</li>)}</ul></section>;
}

export default App;
