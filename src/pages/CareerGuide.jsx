import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowRight,
  Brain,
  Briefcase,
  Compass,
  GraduationCap,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { careerAPI } from '../api/axios';

const initialProfile = {
  interests: '',
  strengths: '',
  work_values: '',
  preferred_environment: '',
  constraints: '',
  notes: '',
};

const difficultyOptions = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Deep' },
];

function splitTags(value) {
  return value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

const CareerGuide = () => {
  const navigate = useNavigate();
  const [screen, setScreen] = useState('intro');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(8);
  const [profile, setProfile] = useState(initialProfile);
  const [session, setSession] = useState(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]);
  const [results, setResults] = useState(null);

  const startMutation = useMutation({
    mutationFn: (payload) => careerAPI.start(payload),
    onSuccess: (response) => {
      const data = response.data;
      setSession(data);
      setQuestion(data.question);
      setHistory([]);
      setAnswer('');
      setScreen('quiz');
    },
  });

  const answerMutation = useMutation({
    mutationFn: (payload) => careerAPI.answer(payload),
    onSuccess: (response) => {
      const data = response.data;
      setHistory((prev) => [...prev, { question, answer }]);
      setAnswer('');

      if (data.is_finished) {
        setResults(data);
        setScreen('results');
        return;
      }

      setSession((prev) => ({ ...prev, ...data }));
      setQuestion(data.question);
    },
  });

  const handleProfileChange = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const startGuide = () => {
    startMutation.mutate({
      difficulty,
      questions_count: questionCount,
      profile: {
        interests: splitTags(profile.interests),
        strengths: splitTags(profile.strengths),
        work_values: splitTags(profile.work_values),
        preferred_environment: profile.preferred_environment || null,
        constraints: profile.constraints || null,
        notes: profile.notes || null,
      },
    });
  };

  const submitAnswer = () => {
    if (!answer.trim() || !session?.session_id) {
      return;
    }

    answerMutation.mutate({
      session_id: session.session_id,
      answer_text: answer,
    });
  };

  if (screen === 'intro') {
    return (
      <div className="mx-auto max-w-6xl space-y-8 py-8 animate-fade-in">
        <section className="rounded-3xl bg-linear-to-br from-violet-700 via-fuchsia-700 to-pink-600 px-6 py-8 text-white shadow-xl shadow-fuchsia-900/20">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <Compass className="h-4 w-4" />
              Adaptive career guide
            </div>
            <h1 className="text-4xl font-bold tracking-tight">AI Career Guide</h1>
            <p className="text-base text-fuchsia-50">
              The guide now adapts to your interests, strengths, work values, limits, and answers instead of forcing everyone through one rigid path.
            </p>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="space-y-5 border-slate-200 p-6 shadow-sm">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Build your profile</h2>
              <p className="mt-1 text-sm text-slate-500">
                Add a bit of context so the questions reflect your actual situation.
              </p>
            </div>

            <ProfileField
              label="Interests"
              placeholder="analytics, biology, design, robotics"
              value={profile.interests}
              onChange={(value) => handleProfileChange('interests', value)}
            />
            <ProfileField
              label="Strengths"
              placeholder="communication, logic, discipline, empathy"
              value={profile.strengths}
              onChange={(value) => handleProfileChange('strengths', value)}
            />
            <ProfileField
              label="Work values"
              placeholder="stability, income, creativity, impact"
              value={profile.work_values}
              onChange={(value) => handleProfileChange('work_values', value)}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Preferred environment</label>
                <select
                  value={profile.preferred_environment}
                  onChange={(event) => handleProfileChange('preferred_environment', event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                >
                  <option value="">Not selected</option>
                  <option value="deep focus">Deep focus</option>
                  <option value="team collaboration">Team collaboration</option>
                  <option value="public communication">Public communication</option>
                  <option value="hands-on practice">Hands-on practice</option>
                  <option value="research">Research</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Difficulty</label>
                <div className="grid grid-cols-3 gap-2">
                  {difficultyOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setDifficulty(option.value)}
                      className={cn(
                        'rounded-2xl px-3 py-3 text-sm font-medium transition',
                        difficulty === option.value
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ProfileField
              label="Constraints or risks"
              placeholder="I want to stay in Almaty, I need a scholarship, I want an international track"
              value={profile.constraints}
              onChange={(value) => handleProfileChange('constraints', value)}
              multiline
            />
            <ProfileField
              label="Anything unique about you"
              placeholder="Personal story, extracurricular work, long-term goal"
              value={profile.notes}
              onChange={(value) => handleProfileChange('notes', value)}
              multiline
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-4">
              <div>
                <div className="text-sm font-medium text-slate-900">Question depth</div>
                <div className="mt-1 text-xs text-slate-500">Choose how deep the interview should go.</div>
              </div>

              <select
                value={questionCount}
                onChange={(event) => setQuestionCount(Number(event.target.value))}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                <option value={6}>6 questions</option>
                <option value={8}>8 questions</option>
                <option value={10}>10 questions</option>
                <option value={12}>12 questions</option>
              </select>
            </div>

            <button
              type="button"
              onClick={startGuide}
              disabled={startMutation.isPending}
              className="inline-flex items-center justify-center gap-3 rounded-2xl bg-linear-to-r from-violet-600 to-fuchsia-600 px-6 py-4 text-base font-semibold text-white transition hover:from-violet-700 hover:to-fuchsia-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {startMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              Start personalized guide
            </button>
          </Card>

          <div className="space-y-4">
            {[
              { icon: Brain, title: 'Adaptive questions', text: 'Each new question takes your previous answers into account.' },
              { icon: Briefcase, title: 'Flexible recommendations', text: 'Recommendations are based on profile, motives, and constraints.' },
              { icon: GraduationCap, title: 'Linked institutions', text: 'The result maps professions to real programs from the catalog.' },
            ].map((item) => (
              <Card key={item.title} className="border-slate-200 p-5 shadow-sm">
                <div className="mb-3 inline-flex rounded-2xl bg-violet-50 p-3 text-violet-600">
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

  if (screen === 'quiz') {
    const currentStep = session?.current_step || 1;
    const totalSteps = session?.total_steps || questionCount;
    const progress = Math.min(100, Math.round((currentStep / totalSteps) * 100));

    return (
      <div className="mx-auto max-w-4xl space-y-6 py-8 animate-fade-in">
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            Question <span className="font-semibold text-slate-900">{currentStep}</span> / {totalSteps}
          </span>
          <span>{progress}%</span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-linear-to-r from-violet-500 to-fuchsia-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        <Card className="border-slate-200 p-8 shadow-sm">
          <div className="mb-6 flex items-start gap-4">
            <div className="rounded-2xl bg-violet-50 p-3 text-violet-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-500">Current prompt</div>
              <h2 className="mt-2 text-2xl font-semibold leading-snug text-slate-900">{question}</h2>
            </div>
          </div>

          <textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Write your answer in detail. The more specific you are, the stronger the recommendation will be."
            disabled={answerMutation.isPending}
            className="min-h-[180px] w-full rounded-3xl border border-slate-200 px-5 py-4 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50"
          />

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-400">Answer with concrete examples when possible.</div>
            <button
              type="button"
              onClick={submitAnswer}
              disabled={!answer.trim() || answerMutation.isPending}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {answerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send answer
            </button>
          </div>
        </Card>

        {history.length > 0 && (
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Previous answers</div>
            {history.slice(-3).reverse().map((item, index) => (
              <Card key={`${item.question}-${index}`} className="border-slate-200 p-4 shadow-sm">
                <div className="text-sm font-medium text-slate-800">Q: {item.question}</div>
                <div className="mt-2 text-sm text-slate-500">A: {item.answer}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (screen === 'results' && results) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 py-8 animate-fade-in">
        <section className="rounded-3xl bg-white px-6 py-8 shadow-sm ring-1 ring-slate-200">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
            <Star className="h-4 w-4" />
            Personalized recommendation ready
          </div>
          <h1 className="mt-4 text-4xl font-bold text-slate-900">Your career map</h1>
          <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-slate-600">{results.analysis}</p>
        </section>

        {results.profile_summary && (
          <div className="grid gap-4 md:grid-cols-3">
            <SummaryCard title="Dominant traits" items={results.profile_summary.dominant_traits || []} />
            <SummaryCard title="Motivators" items={results.profile_summary.motivators || []} />
            <SummaryCard title="Watchouts" items={results.profile_summary.watchouts || []} />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <Card className="border-slate-200 p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-slate-900">
              <Briefcase className="h-5 w-5 text-violet-600" />
              <h2 className="text-xl font-semibold">Recommended professions</h2>
            </div>

            <div className="space-y-4">
              {results.suggested_professions?.map((profession) => (
                <div key={profession.name} className="rounded-3xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{profession.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{profession.reason}</p>
                    </div>
                    {profession.fit_score != null && (
                      <div className="rounded-2xl bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700">
                        {profession.fit_score}% fit
                      </div>
                    )}
                  </div>

                  {profession.next_steps?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {profession.next_steps.map((step) => (
                        <span key={step} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                          {step}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-slate-200 p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-slate-900">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              <h2 className="text-xl font-semibold">Matching institutions</h2>
            </div>

            <div className="space-y-4">
              {results.recommended_universities?.map((uni) => (
                <button
                  key={uni.id}
                  type="button"
                  onClick={() => navigate(`/university/${uni.id}`)}
                  className="w-full rounded-3xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{uni.name_ru || uni.name}</h3>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {uni.city}
                        </span>
                        <span>{uni.programs_count || 0} programs</span>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                      {uni.rating ? `${uni.rating}/10` : 'Catalog'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setScreen('intro');
              setSession(null);
              setQuestion('');
              setAnswer('');
              setHistory([]);
              setResults(null);
            }}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Restart guide
          </button>
        </div>
      </div>
    );
  }

  return null;
};

const ProfileField = ({ label, value, onChange, placeholder, multiline = false }) => {
  const sharedProps = {
    value,
    onChange: (event) => onChange(event.target.value),
    placeholder,
    className:
      'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10',
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {multiline ? <textarea {...sharedProps} rows={4} /> : <input {...sharedProps} type="text" />}
    </div>
  );
};

const SummaryCard = ({ title, items }) => (
  <Card className="border-slate-200 p-5 shadow-sm">
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    <div className="mt-4 flex flex-wrap gap-2">
      {items.length > 0 ? (
        items.map((item) => (
          <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {item}
          </span>
        ))
      ) : (
        <span className="text-sm text-slate-400">No data</span>
      )}
    </div>
  </Card>
);

export default CareerGuide;
