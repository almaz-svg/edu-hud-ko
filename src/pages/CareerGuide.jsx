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
import { careerAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';
import { formatRating } from '../utils/formatRating';

const COPY = {
  ru: {
    badge: 'Адаптивный профгид',
    title: 'AI Career Guide',
    subtitle: 'Вопросы и рекомендации подстраиваются под ваш профиль, чтобы путь выглядел понятнее и ближе к реальной жизни.',
    build: 'Соберите профиль',
    buildText: 'Пара минут контекста сделает вопросы заметно полезнее.',
    interests: 'Интересы',
    strengths: 'Сильные стороны',
    values: 'Ценности в работе',
    env: 'Предпочтительная среда',
    constraints: 'Ограничения и риски',
    notes: 'Что в вас уникального',
    depth: 'Глубина вопросов',
    questionCount: 'Количество вопросов',
    start: 'Запустить профгид',
    sending: 'Отправить ответ',
    restart: 'Пройти заново',
    current: 'Текущий вопрос',
    previous: 'Предыдущие ответы',
    resultBadge: 'Персональная рекомендация готова',
    resultLead: 'Мы собрали вероятные направления, полезные сигналы о вашем профиле и подходящие учреждения.',
    map: 'Ваша карьерная карта',
    professions: 'Рекомендуемые профессии',
    universities: 'Подходящие учреждения',
    noData: 'Нет данных',
    na: 'Нет данных',
    traits: 'Ключевые черты',
    motivators: 'Мотиваторы',
    watchouts: 'Риски',
    programs: 'программ',
    question: 'Вопрос',
    answer: 'Ответ',
    startError: 'Не удалось запустить профгид. Попробуйте еще раз.',
    answerError: 'Не удалось отправить ответ. Попробуйте еще раз.',
    placeholders: {
      interests: 'аналитика, биология, дизайн',
      strengths: 'коммуникация, логика, дисциплина',
      values: 'стабильность, доход, влияние',
      constraints: 'Мне нужен грант, хочу остаться в Алматы',
      notes: 'Личная история, внешкольный опыт, долгосрочная цель',
      answer: 'Опишите ответ конкретно. Чем точнее примеры, тем сильнее рекомендация.',
    },
    envs: {
      none: 'Не выбрано',
      focus: 'Глубокая концентрация',
      team: 'Командная работа',
      public: 'Публичная коммуникация',
      practice: 'Практика руками',
      research: 'Исследования',
    },
    levels: { easy: 'Легко', medium: 'Средне', hard: 'Глубоко' },
    cards: [
      { title: 'Адаптивные вопросы', text: 'Каждый следующий вопрос учитывает предыдущие ответы.' },
      { title: 'Гибкие рекомендации', text: 'Результат опирается на интересы, мотивы и ограничения.' },
      { title: 'Связка с каталогом', text: 'Рекомендации можно сразу перевести в реальные учреждения и программы.' },
    ],
  },
  kz: {
    badge: 'Бейімделетін кәсіп гиді',
    title: 'AI Career Guide',
    subtitle: 'Сұрақтар мен ұсыныстар сіздің профиліңізге бейімделіп, жолды нақтырақ көрсетеді.',
    build: 'Профиль құрастыру',
    buildText: 'Бірнеше минуттық контекст сұрақтарды әлдеқайда пайдалы етеді.',
    interests: 'Қызығушылықтар',
    strengths: 'Күшті жақтар',
    values: 'Жұмыс құндылықтары',
    env: 'Қалаған орта',
    constraints: 'Шектеулер мен тәуекелдер',
    notes: 'Сіздегі ерекше нәрсе',
    depth: 'Сұрақ тереңдігі',
    questionCount: 'Сұрақ саны',
    start: 'Кәсіп гидін бастау',
    sending: 'Жауап жіберу',
    restart: 'Қайта бастау',
    current: 'Ағымдағы сұрақ',
    previous: 'Алдыңғы жауаптар',
    resultBadge: 'Жеке ұсыныс дайын',
    resultLead: 'Мүмкін бағыттарды, профиль сигналдарын және сәйкес мекемелерді бір жерге жинадық.',
    map: 'Сіздің мансап картаңыз',
    professions: 'Ұсынылатын мамандықтар',
    universities: 'Сәйкес мекемелер',
    noData: 'Дерек жоқ',
    na: 'Дерек жоқ',
    traits: 'Негізгі сипаттар',
    motivators: 'Мотиваторлар',
    watchouts: 'Тәуекелдер',
    programs: 'бағдарлама',
    question: 'Сұрақ',
    answer: 'Жауап',
    startError: 'Кәсіп гидін іске қосу мүмкін болмады. Қайта көріңіз.',
    answerError: 'Жауапты жіберу мүмкін болмады. Қайта көріңіз.',
    placeholders: {
      interests: 'аналитика, биология, дизайн',
      strengths: 'коммуникация, логика, тәртіп',
      values: 'тұрақтылық, табыс, әсер',
      constraints: 'Маған грант керек, Алматыда қалғым келеді',
      notes: 'Жеке тарих, үйірмелер, ұзақ мерзімді мақсат',
      answer: 'Жауапты нақты сипаттаңыз. Неғұрлым нақты болса, ұсыныс соғұрлым күшті болады.',
    },
    envs: {
      none: 'Таңдалмаған',
      focus: 'Терең назар',
      team: 'Командалық жұмыс',
      public: 'Қоғамдық коммуникация',
      practice: 'Тәжірибелік жұмыс',
      research: 'Зерттеу',
    },
    levels: { easy: 'Жеңіл', medium: 'Орташа', hard: 'Терең' },
    cards: [
      { title: 'Бейімделетін сұрақтар', text: 'Әр келесі сұрақ алдыңғы жауаптарды ескереді.' },
      { title: 'Икемді ұсыныстар', text: 'Нәтиже қызығушылықтарға, мотивтерге және шектеулерге сүйенеді.' },
      { title: 'Каталогпен байланыс', text: 'Ұсыныстарды бірден нақты мекемелерге аударуға болады.' },
    ],
  },
  en: {
    badge: 'Adaptive career guide',
    title: 'AI Career Guide',
    subtitle: 'Questions and recommendations adapt to your profile so the path feels clearer and closer to real life.',
    build: 'Build your profile',
    buildText: 'A few minutes of context makes the interview much more useful.',
    interests: 'Interests',
    strengths: 'Strengths',
    values: 'Work values',
    env: 'Preferred environment',
    constraints: 'Constraints and risks',
    notes: 'What is unique about you',
    depth: 'Question depth',
    questionCount: 'Question count',
    start: 'Start career guide',
    sending: 'Send answer',
    restart: 'Restart',
    current: 'Current question',
    previous: 'Previous answers',
    resultBadge: 'Personal recommendation ready',
    resultLead: 'We collected likely directions, useful profile signals, and matching institutions in one place.',
    map: 'Your career map',
    professions: 'Recommended professions',
    universities: 'Matching institutions',
    noData: 'No data',
    na: 'No data',
    traits: 'Dominant traits',
    motivators: 'Motivators',
    watchouts: 'Watchouts',
    programs: 'programs',
    question: 'Question',
    answer: 'Answer',
    startError: 'Could not start the guide. Please try again.',
    answerError: 'Could not send the answer. Please try again.',
    placeholders: {
      interests: 'analytics, biology, design',
      strengths: 'communication, logic, discipline',
      values: 'stability, income, impact',
      constraints: 'I need a scholarship and want to stay in Almaty',
      notes: 'Personal story, extracurricular work, long-term goal',
      answer: 'Answer with specific examples. The clearer you are, the stronger the recommendation.',
    },
    envs: {
      none: 'Not selected',
      focus: 'Deep focus',
      team: 'Team collaboration',
      public: 'Public communication',
      practice: 'Hands-on practice',
      research: 'Research',
    },
    levels: { easy: 'Easy', medium: 'Medium', hard: 'Deep' },
    cards: [
      { title: 'Adaptive questions', text: 'Each next question takes previous answers into account.' },
      { title: 'Flexible recommendations', text: 'Recommendations reflect interests, motives, and limits.' },
      { title: 'Connected to catalog', text: 'You can move from advice to real institutions and programs.' },
    ],
  },
};

const initialProfile = {
  interests: '',
  strengths: '',
  work_values: '',
  preferred_environment: '',
  constraints: '',
  notes: '',
};

const splitTags = (value) => value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);

const ProfileField = ({ label, value, onChange, placeholder, multiline = false }) => (
  <div className="space-y-2">
    <label className="text-sm font-semibold text-[color:var(--text)]">{label}</label>
    {multiline ? (
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        placeholder={placeholder}
        className="student-textarea rounded-[1.6rem] px-4 py-3.5 text-sm"
      />
    ) : (
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="student-input rounded-[1.6rem] px-4 py-3.5 text-sm"
      />
    )}
  </div>
);

const SummaryCard = ({ title, items, empty }) => (
  <Card className="student-cta-card p-5">
    <h3 className="text-base font-semibold text-[color:var(--text)]">{title}</h3>
    <div className="mt-4 flex flex-wrap gap-2">
      {items?.length ? (
        items.map((item) => (
          <span key={item} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
            {item}
          </span>
        ))
      ) : (
        <span className="text-sm app-text-muted">{empty}</span>
      )}
    </div>
  </Card>
);

const FeatureCard = ({ title, text }) => (
  <Card className="student-cta-card p-5">
    <div className="student-icon-badge inline-flex rounded-2xl p-3">
      <Brain className="h-5 w-5" />
    </div>
    <h3 className="mt-4 font-semibold text-[color:var(--text)]">{title}</h3>
    <p className="mt-2 text-sm leading-6 app-text-muted">{text}</p>
  </Card>
);

const CareerGuide = () => {
  const navigate = useNavigate();
  const { language, localizeEntityField } = useLanguage();
  const copy = COPY[language] || COPY.ru;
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

  const startGuide = () => {
    startMutation.mutate({
      difficulty,
      questions_count: questionCount,
      language,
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
      <div className="space-y-8 pb-8">
        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 max-w-3xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Compass className="h-4 w-4 text-sky-600" />
              {copy.badge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
          <Card className="student-cta-card space-y-5 p-6">
            <div>
              <h2 className="text-2xl font-semibold text-[color:var(--text)]">{copy.build}</h2>
              <p className="mt-2 text-sm app-text-muted">{copy.buildText}</p>
            </div>

            <ProfileField
              label={copy.interests}
              value={profile.interests}
              onChange={(value) => setProfile((prev) => ({ ...prev, interests: value }))}
              placeholder={copy.placeholders.interests}
            />
            <ProfileField
              label={copy.strengths}
              value={profile.strengths}
              onChange={(value) => setProfile((prev) => ({ ...prev, strengths: value }))}
              placeholder={copy.placeholders.strengths}
            />
            <ProfileField
              label={copy.values}
              value={profile.work_values}
              onChange={(value) => setProfile((prev) => ({ ...prev, work_values: value }))}
              placeholder={copy.placeholders.values}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[color:var(--text)]">{copy.env}</label>
                <select
                  value={profile.preferred_environment}
                  onChange={(event) => setProfile((prev) => ({ ...prev, preferred_environment: event.target.value }))}
                  className="student-select rounded-[1.6rem] px-4 py-3.5 text-sm"
                >
                  <option value="">{copy.envs.none}</option>
                  <option value="deep focus">{copy.envs.focus}</option>
                  <option value="team collaboration">{copy.envs.team}</option>
                  <option value="public communication">{copy.envs.public}</option>
                  <option value="hands-on practice">{copy.envs.practice}</option>
                  <option value="research">{copy.envs.research}</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-[color:var(--text)]">{copy.depth}</label>
                <div className="grid grid-cols-3 gap-2">
                  {['easy', 'medium', 'hard'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={cn(
                        'rounded-2xl px-3 py-3 text-sm font-semibold transition',
                        difficulty === level
                          ? 'bg-[color:var(--accent-strong)] text-white'
                          : 'student-button-muted'
                      )}
                    >
                      {copy.levels[level]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ProfileField
              label={copy.constraints}
              value={profile.constraints}
              onChange={(value) => setProfile((prev) => ({ ...prev, constraints: value }))}
              placeholder={copy.placeholders.constraints}
              multiline
            />
            <ProfileField
              label={copy.notes}
              value={profile.notes}
              onChange={(value) => setProfile((prev) => ({ ...prev, notes: value }))}
              placeholder={copy.placeholders.notes}
              multiline
            />

            <div className="rounded-[1.6rem] student-subtle-panel px-4 py-4">
              <div className="text-sm font-semibold text-[color:var(--text)]">{copy.questionCount}</div>
              <select
                value={questionCount}
                onChange={(event) => setQuestionCount(Number(event.target.value))}
                className="student-select mt-3 rounded-2xl px-4 py-3 text-sm"
              >
                <option value={6}>6</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
                <option value={12}>12</option>
              </select>
            </div>

            {(startMutation.error || answerMutation.error) && (
              <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
                {copy.startError}
              </div>
            )}

            <button
              type="button"
              onClick={startGuide}
              disabled={startMutation.isPending}
              className="inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-4 text-base font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {startMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              {copy.start}
            </button>
          </Card>

          <div className="space-y-4">
            {copy.cards.map((item) => (
              <FeatureCard key={item.title} title={item.title} text={item.text} />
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
      <div className="space-y-6 pb-8">
        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8">
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-sky-600" />
                {copy.current}
              </div>
              <h1 className="mt-4 text-3xl font-bold text-[color:var(--text)] sm:text-4xl">{question}</h1>
            </div>
            <div className="student-hero-panel rounded-[1.6rem] px-5 py-4">
              <div className="text-sm font-semibold text-[color:var(--text)]">
                {copy.question} {currentStep} / {totalSteps}
              </div>
              <div className="mt-2 text-sm app-text-muted">{progress}%</div>
            </div>
          </div>
        </section>

        <div className="h-2 overflow-hidden rounded-full bg-[color:var(--surface-muted)]">
          <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_0.78fr]">
          <Card className="student-cta-card p-6">
            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={copy.placeholders.answer}
              disabled={answerMutation.isPending}
              className="student-textarea min-h-[220px] rounded-[1.8rem] px-5 py-4 text-sm"
            />

            {answerMutation.error && (
              <div className="mt-4 rounded-[1.5rem] border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
                {copy.answerError}
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={submitAnswer}
                disabled={!answer.trim() || answerMutation.isPending}
                className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {answerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {copy.sending}
              </button>
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="student-cta-card p-5">
              <div className="student-icon-badge inline-flex rounded-2xl p-3">
                <Brain className="h-5 w-5" />
              </div>
              <div className="mt-4 text-lg font-semibold text-[color:var(--text)]">{copy.previous}</div>
              <div className="mt-4 space-y-3">
                {history.length > 0 ? (
                  history.slice(-3).reverse().map((item, index) => (
                    <div key={`${item.question}-${index}`} className="rounded-[1.5rem] student-subtle-panel px-4 py-4">
                      <div className="text-sm font-semibold text-[color:var(--text)]">{item.question}</div>
                      <div className="mt-2 text-sm leading-6 app-text-muted">{item.answer}</div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[1.5rem] student-subtle-panel px-4 py-4 text-sm app-text-muted">
                    {copy.buildText}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'results' && results) {
    return (
      <div className="space-y-8 pb-8">
        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 max-w-4xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Star className="h-4 w-4 text-amber-500" />
              {copy.resultBadge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{copy.map}</h1>
            <p className="mt-4 text-sm leading-7 app-text-muted sm:text-base">{copy.resultLead}</p>
            <p className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-[color:var(--text-soft)]">{results.analysis}</p>
          </div>
        </section>

        {results.profile_summary && (
          <div className="grid gap-4 md:grid-cols-3">
            <SummaryCard title={copy.traits} items={results.profile_summary.dominant_traits || []} empty={copy.noData} />
            <SummaryCard title={copy.motivators} items={results.profile_summary.motivators || []} empty={copy.noData} />
            <SummaryCard title={copy.watchouts} items={results.profile_summary.watchouts || []} empty={copy.noData} />
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <Card className="student-cta-card p-6">
            <div className="flex items-center gap-2 text-[color:var(--text)]">
              <Briefcase className="h-5 w-5 text-violet-600" />
              <h2 className="text-xl font-semibold">{copy.professions}</h2>
            </div>

            <div className="mt-5 space-y-4">
              {results.suggested_professions?.map((profession) => (
                <div key={profession.name} className="rounded-[1.8rem] border app-border bg-[color:var(--surface-solid)] px-5 py-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-[color:var(--text)]">{profession.name}</h3>
                      <p className="mt-2 text-sm leading-6 app-text-muted">{profession.reason}</p>
                    </div>
                    {profession.fit_score != null && (
                      <div className="rounded-2xl bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700">
                        {profession.fit_score}%
                      </div>
                    )}
                  </div>

                  {profession.next_steps?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {profession.next_steps.map((step) => (
                        <span key={step} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                          {step}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="student-cta-card p-6">
            <div className="flex items-center gap-2 text-[color:var(--text)]">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              <h2 className="text-xl font-semibold">{copy.universities}</h2>
            </div>

            <div className="mt-5 space-y-4">
              {results.recommended_universities?.map((uni) => (
                <button
                  key={uni.id}
                  type="button"
                  onClick={() => navigate(`/university/${uni.id}`)}
                  className="w-full rounded-[1.8rem] border app-border bg-[color:var(--surface-solid)] px-5 py-5 text-left transition hover:-translate-y-0.5 hover:shadow-hover"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-[color:var(--text)]">{localizeEntityField(uni)}</h3>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm app-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {uni.city || copy.na}
                        </span>
                        <span>{uni.programs_count || 0} {copy.programs}</span>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                      {uni.rating ? formatRating(uni.rating, { empty: copy.na }) : copy.na}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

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
          className="student-button-secondary rounded-2xl px-5 py-3 text-sm font-semibold"
        >
          {copy.restart}
        </button>
      </div>
    );
  }

  return null;
};

export default CareerGuide;
