import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ClipboardCheck, 
  Clock, 
  BookOpen, 
  Plus, 
  Trash2, 
  Check, 
  ChevronRight, 
  Award, 
  HelpCircle,
  AlertCircle
} from 'lucide-react';

interface Question {
  q: string;
  a: string;
  options: string[];
}

interface Quiz {
  _id: string;
  title: string;
  subject: string;
  department: string;
  deadline: string;
  questions: Question[];
  submissions: {
    student_id: string;
    student_name: string;
    score: number;
    submittedAt: string;
  }[];
}

const Quizzes: React.FC = () => {
  const { profile } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);

  const getSafeSession = () => {
    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      if (sessionRaw && sessionRaw !== 'undefined') {
        return JSON.parse(sessionRaw);
      }
    } catch (e) {
      console.error('Error parsing session:', e);
    }
    return null;
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active quiz state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  // Creation form state
  const [showCreate, setShowCreate] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizSubject, setQuizSubject] = useState('');
  const [quizDeadline, setQuizDeadline] = useState('');
  const [newQuestions, setNewQuestions] = useState<Question[]>([
    { q: '', a: '', options: ['', '', '', ''] }
  ]);

  const fetchQuizzes = async () => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers['Authorization'] = session.access_token;
      }
      const response = await fetch('/api/quizzes', { headers });
      if (!response.ok) throw new Error('Failed to retrieve academic quizzes.');
      const data = await response.json();
      setQuizzes(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const handleStartQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentIdx(0);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setScore(null);
    setQuizFinished(false);
  };

  const handleSelectOption = (option: string) => {
    setSelectedAnswer(option);
  };

  const handleNextQuestion = () => {
    if (!activeQuiz || !selectedAnswer) return;

    const newAns = [...userAnswers, selectedAnswer];
    setUserAnswers(newAns);
    setSelectedAnswer(null);

    if (currentIdx + 1 < activeQuiz.questions.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      // Calculate score
      let calculatedScore = 0;
      activeQuiz.questions.forEach((question, idx) => {
        if (question.a === newAns[idx]) {
          calculatedScore += 1;
        }
      });
      submitQuizScore(activeQuiz._id, calculatedScore, newAns);
    }
  };

  const submitQuizScore = async (quizId: string, finalScore: number, answersList: string[]) => {
    try {
      const session = getSafeSession();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers['Authorization'] = session.access_token;
      }

      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          score: finalScore,
          answers: answersList
        })
      });

      if (!res.ok) throw new Error('Could not record score.');
      
      setScore(finalScore);
      setQuizFinished(true);
      fetchQuizzes();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Publisher utilities
  const handleAddFormQuestion = () => {
    setNewQuestions([...newQuestions, { q: '', a: '', options: ['', '', '', ''] }]);
  };

  const handleFormQuestionChange = (index: number, updatedField: string, value: string) => {
    const list = [...newQuestions];
    if (updatedField === 'q') list[index].q = value;
    if (updatedField === 'a') list[index].a = value;
    setNewQuestions(list);
  };

  const handleFormOptionChange = (qIndex: number, optIndex: number, value: string) => {
    const list = [...newQuestions];
    list[qIndex].options[optIndex] = value;
    setNewQuestions(list);
  };

  const handleRemoveFormQuestion = (index: number) => {
    if (newQuestions.length === 1) return;
    setNewQuestions(newQuestions.filter((_, i) => i !== index));
  };

  const handleCreateQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle || !quizSubject || !quizDeadline) {
      alert('Please fill out basic metadata.');
      return;
    }

    // Basic validation
    for (let i = 0; i < newQuestions.length; i++) {
      const qItem = newQuestions[i];
      if (!qItem.q || !qItem.a) {
        alert(`Question #${i + 1} requires questions text and specified correct answer.`);
        return;
      }
      if (qItem.options.some(opt => !opt)) {
        alert(`Question #${i + 1} is missing option values.`);
        return;
      }
      if (!qItem.options.includes(qItem.a)) {
        alert(`Correct answer for Question #${i + 1} must match one of the four options.`);
        return;
      }
    }

    try {
      const session = getSafeSession();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers['Authorization'] = session.access_token;
      }

      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: quizTitle,
          subject: quizSubject,
          department: profile?.department || 'Computer Science',
          deadline: quizDeadline,
          questions: newQuestions
        })
      });

      if (!res.ok) throw new Error('Failed to publish quiz.');
      
      setQuizTitle('');
      setQuizSubject('');
      setQuizDeadline('');
      setNewQuestions([{ q: '', a: '', options: ['', '', '', ''] }]);
      setShowCreate(false);
      fetchQuizzes();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header section */}
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Academic MCQ Quizzes</h2>
          <p className="text-xs text-slate-500">Practice tests & continuous department assessment</p>
        </div>
        {profile?.role !== 'student' && !activeQuiz && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-1 bg-emerald-600 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all active:scale-95"
          >
            {showCreate ? 'Back to List' : <><Plus size={16} /> New Quiz</>}
          </button>
        )}
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 flex items-center gap-2 text-xs">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* RENDER ACTIVE EXAM CHANGER */}
      <AnimatePresence mode="wait">
        {activeQuiz ? (
          <motion.div
            key="quiz-runner"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="bg-white border border-slate-150 rounded-3xl p-6 shadow-sm relative overflow-hidden"
          >
            {!quizFinished ? (
              <div className="space-y-6">
                {/* Progress Indicators */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-55 px-2.5 py-1 rounded-full uppercase">
                      {activeQuiz.subject}
                    </span>
                    <h3 className="text-lg font-bold text-slate-800 mt-2">{activeQuiz.title}</h3>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-400">
                      Question {currentIdx + 1} of {activeQuiz.questions.length}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 transition-all duration-300" 
                    style={{ width: `${((currentIdx + 1) / activeQuiz.questions.length) * 100}%` }}
                  />
                </div>

                {/* Question item */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-400 font-mono">QUESTION_Q:</span>
                  <p className="text-sm font-bold text-slate-800 mt-1">
                    {activeQuiz.questions[currentIdx].q}
                  </p>
                </div>

                {/* Options Grid */}
                <div className="grid grid-cols-1 gap-3">
                  {activeQuiz.questions[currentIdx].options.map((opt, oIdx) => {
                    const isSelected = selectedAnswer === opt;
                    return (
                      <button
                        key={oIdx}
                        onClick={() => handleSelectOption(opt)}
                        className={`w-full text-left p-4 rounded-xl border text-xs font-bold transition-all relative ${
                          isSelected 
                            ? 'border-emerald-500 bg-emerald-50/50 text-slate-800 ring-2 ring-emerald-500/10' 
                            : 'border-slate-150 bg-white hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`h-5 w-5 rounded-full border flex items-center justify-center transition-all ${
                            isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check size={12} />}
                          </div>
                          <span>{opt}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Actions bottom */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setActiveQuiz(null)}
                    className="text-xs font-bold text-slate-400 hover:text-slate-600 hover:underline"
                  >
                    Cancel & Quit
                  </button>
                  <button
                    onClick={handleNextQuestion}
                    disabled={!selectedAnswer}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 font-bold px-6 py-3 text-xs text-white rounded-xl transition-all disabled:opacity-40"
                  >
                    {currentIdx + 1 === activeQuiz.questions.length ? 'Submit Final Answers' : 'Next'}
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 space-y-6">
                <div className="mx-auto h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center border-4 border-white shadow-md">
                  <Award size={32} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-800">Quiz Completed Successfully!</h3>
                  <p className="text-xs text-slate-500 mt-1">Your continuous assessment score has been updated.</p>
                </div>

                <div className="max-w-xs mx-auto bg-slate-50 border border-slate-100 rounded-2xl p-4">
                  <p className="text-3xl font-black text-emerald-600 mt-1">
                    {score} / {activeQuiz?.questions.length}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                    Correct Answers ({(score || 0) / (activeQuiz?.questions.length || 1) * 100}%)
                  </p>
                </div>

                {/* REVIEW ACCORDION */}
                <div className="text-left max-w-md mx-auto space-y-2.5">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Review explanations</h4>
                  {activeQuiz?.questions.map((q, idx) => {
                    const didWin = q.a === userAnswers[idx];
                    return (
                      <div key={idx} className="bg-slate-50/50 border border-slate-100 rounded-xl p-3 text-xs">
                        <p className="font-bold text-slate-700">Q{idx+1}: {q.q}</p>
                        <p className={`mt-1 font-medium ${didWin ? 'text-emerald-600' : 'text-red-500'}`}>
                          • Your Answer: {userAnswers[idx]} {didWin ? '✔️' : '❌'}
                        </p>
                        {!didWin && (
                          <p className="text-emerald-600 font-medium">
                            • Correct: {q.a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setActiveQuiz(null)}
                    className="bg-slate-900 text-white font-bold px-6 py-3 rounded-xl text-xs transition-all hover:bg-slate-800 hover:shadow-lg"
                  >
                    Back to Quizzes Panel
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        ) : showCreate ? (
          /* CREATE QUIZ FORM */
          <motion.form
            key="quiz-creator"
            onSubmit={handleCreateQuizSubmit}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="bg-white border border-slate-150 rounded-3xl p-6 shadow-sm space-y-5"
          >
            <div className="border-b border-slate-50 pb-4">
              <h3 className="text-base font-bold text-slate-800">Publish Academic Assignment</h3>
              <p className="text-xs text-slate-400">Distribute to all students in {profile?.department || 'Computer Science'}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quiz Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unit 3 Linked Lists"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject Code Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS-3004"
                  value={quizSubject}
                  onChange={(e) => setQuizSubject(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Submission Deadline</label>
                <input
                  type="date"
                  required
                  value={quizDeadline}
                  onChange={(e) => setQuizDeadline(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            {/* Questions Builder */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                <h4 className="text-xs font-bold text-slate-700">MCQ Question List ({newQuestions.length})</h4>
                <button
                  type="button"
                  onClick={handleAddFormQuestion}
                  className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-100 hover:bg-emerald-100 transition"
                >
                  <Plus size={14} /> Add Question
                </button>
              </div>

              {newQuestions.map((q, qIndex) => (
                <div key={qIndex} className="bg-slate-50/50 border border-slate-200/60 rounded-2xl p-4 relative space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">QUESTION #{qIndex + 1}</span>
                    {newQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFormQuestion(qIndex)}
                        className="text-red-500 hover:text-red-700 text-xs font-semibold flex items-center gap-1"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Which of the following is not a linear data structure?"
                      value={q.q}
                      onChange={(e) => handleFormQuestionChange(qIndex, 'q', e.target.value)}
                      className="w-full text-xs font-bold p-3 border border-slate-200 rounded-xl bg-white outline-none focus:border-emerald-600"
                    />
                  </div>

                  {/* Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {q.options.map((opt, oIndex) => (
                      <div key={oIndex} className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-150">
                        <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-50 h-6 w-6 rounded flex items-center justify-center">
                          {String.fromCharCode(65 + oIndex)}
                        </span>
                        <input
                          type="text"
                          required
                          placeholder={`Option ${oIndex + 1}`}
                          value={opt}
                          onChange={(e) => handleFormOptionChange(qIndex, oIndex, e.target.value)}
                          className="flex-1 text-xs font-semibold text-slate-600 outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Correct Answer input */}
                  <div className="bg-emerald-50/20 border border-emerald-100/50 rounded-xl p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <HelpCircle size={14} className="text-emerald-600" />
                      <span className="text-[10px] font-bold text-slate-500">Correct Answer value:</span>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Ensure it EXACTLY matches one of the options above"
                      value={q.a}
                      onChange={(e) => handleFormQuestionChange(qIndex, 'a', e.target.value)}
                      className="border-b border-dashed border-emerald-400 bg-transparent text-xs font-bold text-emerald-700 outline-none w-52 text-right"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-4 py-2"
              >
                Go Back
              </button>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 font-bold px-6 py-2.5 text-xs text-white rounded-xl shadow-md transition active:scale-95"
              >
                Publish Assignment
              </button>
            </div>
          </motion.form>
        ) : (
          /* LIST THE AVAILABLE QUIZZES */
          <motion.div
            key="quiz-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {loading ? (
              <div className="col-span-2 text-center py-12 text-xs text-slate-400">Loading academic assessments...</div>
            ) : quizzes.length === 0 ? (
              <div className="col-span-2 text-center py-12 whitespace-normal border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
                <ClipboardCheck size={40} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-500">No quizzes available for your department yet.</p>
                <p className="text-[10px] text-slate-400 mt-1">Excellent! All your studies are up-to-date.</p>
              </div>
            ) : (
              quizzes.map((quiz) => {
                const mySubmission = quiz.submissions?.find(s => s.student_id === profile?.id || s.student_id === 'mock-student-id-1');
                const isOverdue = new Date(quiz.deadline) < new Date();

                return (
                  <div
                    key={quiz._id}
                    className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 hover:shadow-md transition-shadow relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[9px] font-mono font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-md uppercase">
                          {quiz.subject}
                        </span>
                        <h3 className="text-sm font-bold text-slate-800 mt-2">{quiz.title}</h3>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">{quiz.questions.length} Questions</p>
                      </div>

                      {mySubmission ? (
                        <div className="bg-emerald-50 text-emerald-700 px-3 py-1 bg-emerald-50/90 rounded-2xl border border-emerald-100 text-center">
                          <p className="text-xs font-black">{mySubmission.score} / {quiz.questions.length}</p>
                          <p className="text-[7px] font-bold uppercase tracking-wider">Submitted</p>
                        </div>
                      ) : isOverdue ? (
                        <span className="text-[8px] font-bold text-red-500 bg-red-50 px-2.5 py-1 border border-red-100 rounded-full">
                          Overdue
                        </span>
                      ) : (
                        <span className="text-[8px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 border border-blue-100 rounded-full">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                      <p className="flex items-center gap-1">
                        <Clock size={12} className="text-slate-300" />
                        Deadline: {quiz.deadline}
                      </p>
                      <p className="text-[9px] font-mono text-slate-400">{quiz.department}</p>
                    </div>

                    {!mySubmission && !isOverdue && profile?.role === 'student' && (
                      <button
                        onClick={() => handleStartQuiz(quiz)}
                        className="w-full flex items-center justify-center gap-1.5 bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs transition-all hover:bg-slate-800 active:scale-95"
                      >
                        <BookOpen size={14} /> Start Challenge
                      </button>
                    )}

                    {profile?.role !== 'student' && quiz.submissions.length > 0 && (
                      <div className="border-t border-slate-50 pt-3 mt-1 text-slate-500">
                        <p className="text-[8px] font-bold uppercase tracking-widest text-slate-400">Class submissions history ({quiz.submissions.length})</p>
                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                          {quiz.submissions.slice(0, 4).map((s, idx) => (
                            <div key={idx} className="bg-slate-50 hover:bg-slate-100 p-1.5 rounded-lg flex items-center justify-between gap-1">
                              <span className="text-[9px] font-bold text-slate-600 truncate">{s.student_name}</span>
                              <span className="text-[9px] font-mono font-black text-emerald-600">{s.score}/{quiz.questions.length}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Quizzes;
