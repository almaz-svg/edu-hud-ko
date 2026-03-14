import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  FileText,
  History,
  Loader2,
  Play,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { careerValidatorAPI } from '../api/axios';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const roleOptions = [
  'Software Engineer',
  'Frontend Engineer',
  'Data Analyst',
  'Product Manager',
  'UX/UI Designer',
  'Business Analyst',
  'Marketing Specialist',
  'DevOps Engineer',
  'QA Engineer',
];

function splitTags(value) {
  return value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

const CareerValidator = () => {
  const fileInputRef = useRef(null);
  const [screen, setScreen] = useState('upload');
  const [resumeText, setResumeText] = useState('');
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [customRole, setCustomRole] = useState('');
  const [difficulty, setDifficulty] = useState('middle');
  const [candidateContext, setCandidateContext] = useState('');
  const [prioritySkills, setPrioritySkills] = useState('');
  const [sessionData, setSessionData] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeTaken, setTimeTaken] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(1);
  const [verdict, setVerdict] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['resume-validator-history'],
    queryFn: () => careerValidatorAPI.getHistory().then((res) => res.data),
    enabled: screen === 'history',
  });

  const startMutation = useMutation({
    mutationFn: (payload) => careerValidatorAPI.start(payload),
    onSuccess: (response) => {
      const data = response.data;
      setSessionData(data);
      setCurrentQuestion(data.first_question);
      setQuestionIndex(1);
      setTimeLeft(data.first_question?.time_limit_seconds || 60);
      setTimeTaken(0);
      setAnswer('');
      setVerdict(null);
      setScreen('interview');
    },
  });

  const answerMutation = useMutation({
    mutationFn: (payload) => careerValidatorAPI.answer(payload),
    onSuccess: async (response) => {
      const data = response.data;
      if (data.is_interview_complete) {
        const verdictResponse = await careerValidatorAPI.getVerdict(sessionData.session_id);
        setVerdict(verdictResponse.data);
        setScreen('results');
        return;
      }

      setCurrentQuestion(data.next_question);
      setQuestionIndex((prev) => prev + 1);
      setTimeLeft(data.next_question?.time_limit_seconds || 60);
      setTimeTaken(0);
      setAnswer('');
    },
  });

  const exportMutation = useMutation({
    mutationFn: (sessionId) => careerValidatorAPI.exportPDF(sessionId),
    onSuccess: (response, sessionId) => {
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `career-validator-${sessionId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    },
  });

  const currentRole = customRole.trim() || selectedRole;

  const parsePdf = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index);
      const textContent = await page.getTextContent();
      fullText += `${textContent.items.map((item) => item.str).join(' ')}\n`;
    }

    return fullText;
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError('');
    try {
      let text = '';
      if (file.type === 'application/pdf') {
        text = await parsePdf(file);
      } else {
        text = await file.text();
      }

      if (text.trim().length < 100) {
        throw new Error('Resume is too short. Add more real content.');
      }

      setResumeText(text);
      setScreen('configure');
    } catch (error) {
      setUploadError(error.message || 'Failed to read the file.');
    }
  };

  const startInterview = () => {
    if (!resumeText.trim() || !currentRole) {
      return;
    }

    startMutation.mutate({
      target_profession: currentRole,
      difficulty,
      resume_text: resumeText,
      candidate_context: candidateContext || null,
      priority_skills: splitTags(prioritySkills),
    });
  };

  const submitAnswer = useCallback((auto = false) => {
    if (!sessionData?.session_id || !currentQuestion?.question_id || answerMutation.isPending) {
      return;
    }
    if (!auto && !answer.trim()) {
      return;
    }

    answerMutation.mutate({
      session_id: sessionData.session_id,
      question_id: currentQuestion.question_id,
      answer_text: auto ? answer.trim() || 'No answer provided before timeout.' : answer,
      time_taken_seconds: timeTaken,
    });
  }, [answer, answerMutation, currentQuestion, sessionData, timeTaken]);

  useEffect(() => {
    if (screen !== 'interview' || !currentQuestion || answerMutation.isPending) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          submitAnswer(true);
          return 0;
        }
        return prev - 1;
      });
      setTimeTaken((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [screen, currentQuestion, answerMutation.isPending, submitAnswer]);

  const history = historyData?.history || [];

  if (screen === 'upload') {
    return (
      <div className="mx-auto max-w-5xl space-y-8 py-8 animate-fade-in">
        <section className="rounded-3xl bg-linear-to-br from-cyan-700 via-sky-700 to-blue-600 px-6 py-8 text-white shadow-xl shadow-sky-900/20">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <Brain className="h-4 w-4" />
              Resume validator
            </div>
            <h1 className="text-4xl font-bold tracking-tight">AI Resume Interview</h1>
            <p className="text-base text-sky-50">
              Upload a resume, choose the role you are targeting, and run an adaptive interview with follow-up questions based on your actual profile.
            </p>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_0.7fr]">
          <Card className="space-y-5 border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Upload or paste your resume</h2>
                <p className="mt-1 text-sm text-slate-500">PDF or TXT is supported. Plain text paste works too.</p>
              </div>
              <button
                type="button"
                onClick={() => setScreen('history')}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <History className="h-4 w-4" />
                History
              </button>
            </div>

            <input ref={fileInputRef} type="file" accept=".pdf,.txt" className="hidden" onChange={handleFileUpload} />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 px-6 py-10 text-sm font-medium text-slate-700 transition hover:border-sky-400 hover:bg-sky-50"
            >
              <Upload className="h-5 w-5" />
              Choose resume file
            </button>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Or paste resume text</label>
              <textarea
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                rows={12}
                placeholder="Paste the full resume text here..."
                className="w-full rounded-3xl border border-slate-200 px-4 py-4 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              />
            </div>

            {uploadError && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">{uploadError}</div>}

            <button
              type="button"
              onClick={() => setScreen('configure')}
              disabled={resumeText.trim().length < 100}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </Card>

          <div className="space-y-4">
            {[
              { icon: Sparkles, title: 'Adaptive question flow', text: 'The first question comes from the backend and the rest continue from it.' },
              { icon: Target, title: 'Role-specific focus', text: 'You can set a custom role and priority skills to verify.' },
              { icon: FileText, title: 'Reusable results', text: 'Verdicts are saved in history and exportable to PDF.' },
            ].map((item) => (
              <Card key={item.title} className="border-slate-200 p-5 shadow-sm">
                <div className="mb-3 inline-flex rounded-2xl bg-sky-50 p-3 text-sky-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-500">{item.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'configure') {
    return (
      <div className="mx-auto max-w-5xl space-y-6 py-8 animate-fade-in">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('upload')}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div>
            <h2 className="text-3xl font-semibold text-slate-900">Configure interview</h2>
            <p className="text-sm text-slate-500">Set the role, context, and skills that matter for this candidate.</p>
          </div>
        </div>

        <Card className="space-y-5 border-slate-200 p-6 shadow-sm">
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-700">Choose a role family</label>
            <div className="grid gap-3 md:grid-cols-3">
              {roleOptions.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={cn(
                    'rounded-2xl border px-4 py-4 text-left text-sm font-medium transition',
                    selectedRole === role
                      ? 'border-sky-500 bg-sky-50 text-sky-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  )}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <Field
            label="Custom target role"
            value={customRole}
            onChange={setCustomRole}
            placeholder="Example: ML Engineer, Finance Analyst, Biomedical Researcher"
          />

          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Priority skills"
              value={prioritySkills}
              onChange={setPrioritySkills}
              placeholder="Python, SQL, stakeholder communication"
            />
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {['junior', 'middle', 'senior'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={cn(
                      'rounded-2xl px-4 py-3 text-sm font-medium transition',
                      difficulty === level
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Field
            label="Candidate context"
            value={candidateContext}
            onChange={setCandidateContext}
            placeholder="Career switch, target company type, preferred city, scholarship needs, portfolio context"
            multiline
          />

          <button
            type="button"
            onClick={startInterview}
            disabled={!currentRole || startMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-cyan-600 to-sky-600 px-6 py-4 text-sm font-semibold text-white transition hover:from-cyan-700 hover:to-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {startMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            Start interview
          </button>
        </Card>
      </div>
    );
  }

  if (screen === 'interview' && currentQuestion) {
    const totalQuestions = sessionData?.total_questions || 10;
    const progress = Math.min(100, Math.round((questionIndex / totalQuestions) * 100));

    return (
      <div className="mx-auto max-w-4xl space-y-6 py-8 animate-fade-in">
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            Question <span className="font-semibold text-slate-900">{questionIndex}</span> / {totalQuestions}
          </span>
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
            <Clock className="h-4 w-4" />
            <span className={cn(timeLeft <= 10 && 'text-red-600')}>{timeLeft}s</span>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-linear-to-r from-cyan-500 to-sky-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        <Card className="border-slate-200 p-8 shadow-sm">
          <div className="mb-6 flex items-start gap-4">
            <div className="rounded-2xl bg-sky-50 p-3 text-sky-600">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-500">{currentQuestion.category}</div>
              <h2 className="mt-2 text-2xl font-semibold leading-snug text-slate-900">{currentQuestion.question_text}</h2>
            </div>
          </div>

          <textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Answer with specific examples, tradeoffs, and outcomes."
            disabled={answerMutation.isPending}
            className="min-h-[200px] w-full rounded-3xl border border-slate-200 px-5 py-4 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 disabled:bg-slate-50"
          />

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-400">Time taken: {timeTaken}s</div>
            <button
              type="button"
              onClick={() => submitAnswer(false)}
              disabled={!answer.trim() || answerMutation.isPending}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {answerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Submit
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (screen === 'results' && verdict) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 py-8 animate-fade-in">
        <Card className="border-slate-200 p-6 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
            <CheckCircle className="h-4 w-4" />
            Final verdict ready
          </div>
          <h1 className="mt-4 text-3xl font-bold text-slate-900">{verdict.target_profession}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-600">{verdict.overall_assessment}</p>
          <div className="mt-4 rounded-3xl bg-slate-50 px-4 py-4">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Readiness score</div>
            <div className="mt-2 text-4xl font-bold text-slate-900">{verdict.readiness_score}%</div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Verified skills</h2>
            <div className="mt-4 space-y-3">
              {verdict.verified_skills.map((skill) => (
                <div key={skill.skill_name} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium text-slate-900">{skill.skill_name}</div>
                    <div className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold',
                      skill.is_confirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    )}>
                      {skill.verified_level}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{skill.evidence}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Roadmap</h2>
            <div className="mt-4 space-y-3">
              {verdict.roadmap.map((step, index) => (
                <div key={`${step.topic}-${index}`} className="rounded-2xl border border-slate-200 p-4">
                  <div className="text-sm font-semibold text-slate-900">Step {step.step || index + 1}: {step.topic}</div>
                  <div className="mt-2 text-sm text-slate-500">Duration: {step.duration}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(step.resources || []).map((resource) => (
                      <span key={resource} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {resource}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportMutation.mutate(sessionData.session_id)}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {exportMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setScreen('history')}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <History className="h-4 w-4" />
            Open history
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'history') {
    return (
      <div className="mx-auto max-w-5xl space-y-6 py-8 animate-fade-in">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900">Validation history</h2>
            <p className="text-sm text-slate-500">Stored interviews and readiness scores.</p>
          </div>
          <button
            type="button"
            onClick={() => setScreen('upload')}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        {historyLoading ? (
          <Card className="border-slate-200 p-10 text-center text-sm text-slate-500">Loading history...</Card>
        ) : history.length === 0 ? (
          <Card className="border-slate-200 p-10 text-center text-sm text-slate-500">No completed interviews yet.</Card>
        ) : (
          <div className="space-y-4">
            {history.map((item) => (
              <Card key={item.session_id} className="border-slate-200 p-5 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">{item.profession || item.target_profession}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {item.date ? new Date(item.date).toLocaleDateString() : 'Unknown date'}
                      </span>
                      <span>{item.difficulty}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-slate-50 px-4 py-3 text-right">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Score</div>
                      <div className="mt-1 text-2xl font-bold text-slate-900">{item.readiness_score}%</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const response = await careerValidatorAPI.getVerdict(item.session_id);
                        setSessionData({ session_id: item.session_id });
                        setVerdict(response.data);
                        setScreen('results');
                      }}
                      className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};

const Field = ({ label, value, onChange, placeholder, multiline = false }) => {
  const sharedProps = {
    value,
    onChange: (event) => onChange(event.target.value),
    placeholder,
    className:
      'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10',
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {multiline ? <textarea {...sharedProps} rows={5} /> : <input {...sharedProps} type="text" />}
    </div>
  );
};

export default CareerValidator;

