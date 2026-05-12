import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  History,
  Loader2,
  Play,
  Upload,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import { careerValidatorAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const COPY = {
  ru: {
    badge: 'Валидатор карьеры',
    title: 'AI-собеседование по карьере',
    subtitle: 'Загрузите резюме и пройдите адаптивное интервью под целевую роль без ощущения экзамена.',
    upload: 'Загрузите или вставьте резюме',
    uploadText: 'Поддерживаются PDF и TXT. Можно вставить текст вручную, если файл пока не готов.',
    chooseFile: 'Выбрать файл',
    preparingFile: 'Подготавливаем резюме...',
    resumeInsights: 'Что найдено в резюме',
    suggestedRole: 'Предполагаемая роль',
    estimatedLevel: 'Предполагаемый уровень',
    detectedSkills: 'Найденные навыки',
    detectedSections: 'Найденные разделы',
    contacts: 'Контакты',
    warningsLabel: 'Что проверить',
    adjacentRoles: 'Смежные роли',
    useSuggestedRole: 'Использовать роль',
    addDetectedSkills: 'Добавить навыки',
    paste: 'Или вставьте текст резюме',
    continue: 'Продолжить',
    history: 'История',
    back: 'Назад',
    configure: 'Настройка интервью',
    configureText: 'Выберите роль, контекст и навыки, которые хотите проверить в первую очередь.',
    customRole: 'Своя целевая роль',
    priority: 'Приоритетные навыки',
    difficulty: 'Уровень',
    context: 'Контекст кандидата',
    role: 'Роль',
    start: 'Начать интервью',
    question: 'Вопрос',
    submit: 'Отправить',
    final: 'Финальный вердикт готов',
    verified: 'Подтвержденные навыки',
    roadmap: 'Roadmap',
    export: 'Экспорт PDF',
    openHistory: 'Открыть историю',
    historyTitle: 'История валидации',
    historyText: 'Сохраненные интервью и оценки готовности.',
    loading: 'Загрузка истории...',
    empty: 'Завершенных интервью пока нет.',
    open: 'Открыть',
    score: 'Оценка',
    tooShort: 'Резюме слишком короткое. Добавьте больше реального содержания.',
    readFileError: 'Не удалось прочитать файл.',
    uploadError: 'Не удалось подготовить резюме. Попробуйте другой файл или вставьте текст вручную.',
    startError: 'Не удалось запустить интервью. Проверьте данные и попробуйте еще раз.',
    answerError: 'Не удалось отправить ответ. Попробуйте еще раз.',
    historyError: 'Не удалось загрузить историю.',
    openError: 'Не удалось открыть выбранное интервью.',
    configTips: [
      'Уточните роль, если хотите проверить готовность под конкретную позицию.',
      'Добавьте приоритетные навыки, чтобы интервью стало ближе к реальным ожиданиям.',
      'Контекст помогает учитывать карьерный переход, город и тип компании.',
    ],
    difficultyLevels: { junior: 'junior', middle: 'middle', senior: 'senior' },
    placeholders: {
      paste: 'Вставьте полный текст резюме...',
      customRole: 'Например: ML Engineer, Finance Analyst',
      priority: 'Python, SQL, коммуникация со стейкхолдерами',
      context: 'Смена карьеры, желаемый город, тип компании, наличие портфолио',
      answer: 'Отвечайте с конкретными примерами, компромиссами и результатами.',
    },
  },
  kz: {
    badge: 'Мансап валидаторы',
    title: 'AI мансап сұхбаты',
    subtitle: 'Резюмені жүктеп, мақсатты рөлге бейімделген сұхбаттан емтихан сезімінсіз өтіңіз.',
    upload: 'Резюмені жүктеңіз немесе қойыңыз',
    uploadText: 'PDF және TXT қолдауы бар. Файл дайын болмаса, мәтінді қолмен енгізуге болады.',
    chooseFile: 'Файл таңдау',
    preparingFile: 'Резюме дайындалуда...',
    resumeInsights: 'Резюмеден табылғаны',
    suggestedRole: 'Болжамды рөл',
    estimatedLevel: 'Болжамды деңгей',
    detectedSkills: 'Табылған дағдылар',
    detectedSections: 'Табылған бөлімдер',
    contacts: 'Байланыстар',
    warningsLabel: 'Тексеру керек',
    adjacentRoles: 'Ұқсас рөлдер',
    useSuggestedRole: 'Рөлді қолдану',
    addDetectedSkills: 'Дағдыларды қосу',
    paste: 'Немесе резюме мәтінін қойыңыз',
    continue: 'Жалғастыру',
    history: 'Тарих',
    back: 'Артқа',
    configure: 'Сұхбат баптауы',
    configureText: 'Алдымен тексергіңіз келетін рөлді, контексті және дағдыларды таңдаңыз.',
    customRole: 'Өз рөліңіз',
    priority: 'Басым дағдылар',
    difficulty: 'Деңгей',
    context: 'Кандидат контексті',
    role: 'Рөл',
    start: 'Сұхбатты бастау',
    question: 'Сұрақ',
    submit: 'Жіберу',
    final: 'Қорытынды шешім дайын',
    verified: 'Расталған дағдылар',
    roadmap: 'Roadmap',
    export: 'PDF экспорт',
    openHistory: 'Тарихты ашу',
    historyTitle: 'Валидация тарихы',
    historyText: 'Сақталған сұхбаттар мен дайындық бағалары.',
    loading: 'Тарих жүктелуде...',
    empty: 'Аяқталған сұхбаттар жоқ.',
    open: 'Ашу',
    score: 'Баға',
    tooShort: 'Резюме тым қысқа. Нақты мазмұн қосыңыз.',
    readFileError: 'Файлды оқу мүмкін болмады.',
    uploadError: 'Резюмені дайындау мүмкін болмады. Басқа файлды таңдаңыз немесе мәтінді қолмен қойыңыз.',
    startError: 'Сұхбатты бастау мүмкін болмады. Қайта көріңіз.',
    answerError: 'Жауапты жіберу мүмкін болмады. Қайта көріңіз.',
    historyError: 'Тарихты жүктеу мүмкін болмады.',
    openError: 'Таңдалған сұхбатты ашу мүмкін болмады.',
    configTips: [
      'Нақты позицияны тексергіңіз келсе, рөлді нақтылаңыз.',
      'Сұхбат шынайы болуы үшін басым дағдыларды қосыңыз.',
      'Контекст мансап ауысуы, қала және компания түрін ескеруге көмектеседі.',
    ],
    difficultyLevels: { junior: 'junior', middle: 'middle', senior: 'senior' },
    placeholders: {
      paste: 'Резюме толық мәтінін осында қойыңыз...',
      customRole: 'Мысалы: ML Engineer, Finance Analyst',
      priority: 'Python, SQL, stakeholder communication',
      context: 'Мансап ауыстыру, қала, компания түрі, портфолио',
      answer: 'Нақты мысалдармен, trade-off және нәтижелермен жауап беріңіз.',
    },
  },
  en: {
    badge: 'Career Validator',
    title: 'Career Interview',
    subtitle: 'Upload a resume and run an adaptive interview for the target role without the feeling of an exam.',
    upload: 'Upload or paste your resume',
    uploadText: 'PDF and TXT are supported. You can also paste the text manually if the file is not ready yet.',
    chooseFile: 'Choose file',
    preparingFile: 'Preparing resume...',
    resumeInsights: 'What we found in the resume',
    suggestedRole: 'Suggested role',
    estimatedLevel: 'Estimated level',
    detectedSkills: 'Detected skills',
    detectedSections: 'Detected sections',
    contacts: 'Contacts',
    warningsLabel: 'Check these points',
    adjacentRoles: 'Adjacent roles',
    useSuggestedRole: 'Use suggested role',
    addDetectedSkills: 'Add detected skills',
    paste: 'Or paste resume text',
    continue: 'Continue',
    history: 'History',
    back: 'Back',
    configure: 'Configure interview',
    configureText: 'Choose the role, context, and skills you want to stress first.',
    customRole: 'Custom target role',
    priority: 'Priority skills',
    difficulty: 'Difficulty',
    context: 'Candidate context',
    role: 'Role',
    start: 'Start interview',
    question: 'Question',
    submit: 'Submit',
    final: 'Final verdict ready',
    verified: 'Verified skills',
    roadmap: 'Roadmap',
    export: 'Export PDF',
    openHistory: 'Open history',
    historyTitle: 'Validation history',
    historyText: 'Stored interviews and readiness scores.',
    loading: 'Loading history...',
    empty: 'No completed interviews yet.',
    open: 'Open',
    score: 'Score',
    tooShort: 'Resume is too short. Add more real content.',
    readFileError: 'Failed to read the file.',
    uploadError: 'Could not prepare the resume. Try another file or paste the text manually.',
    startError: 'Could not start the interview. Please try again.',
    answerError: 'Could not send the answer. Please try again.',
    historyError: 'Could not load history.',
    openError: 'Could not open the selected interview.',
    configTips: [
      'Specify the role if you want to test readiness for a concrete position.',
      'Add priority skills so the interview stays closer to real expectations.',
      'Context helps account for career changes, city, and company type.',
    ],
    difficultyLevels: { junior: 'junior', middle: 'middle', senior: 'senior' },
    placeholders: {
      paste: 'Paste the full resume text here...',
      customRole: 'Example: ML Engineer, Finance Analyst',
      priority: 'Python, SQL, stakeholder communication',
      context: 'Career switch, preferred city, target company type, portfolio context',
      answer: 'Answer with specific examples, tradeoffs, and outcomes.',
    },
  },
};

const ROLE_OPTIONS = [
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

const splitTags = (value) => value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);

const Field = ({ label, value, onChange, placeholder, multiline = false }) => (
  <div className="space-y-2">
    <label className="text-sm font-semibold text-(--text)">{label}</label>
    {multiline ? (
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={5}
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

const TipCard = ({ children }) => (
  <Card className="student-cta-card p-5">
    <div className="student-icon-badge inline-flex rounded-2xl p-3">
      <CheckCircle className="h-5 w-5" />
    </div>
    <p className="mt-4 text-sm leading-6 app-text-muted">{children}</p>
  </Card>
);

const formatDate = (value, language) => {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat(language === 'kz' ? 'kk-KZ' : language === 'ru' ? 'ru-RU' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
};

const CareerValidator = () => {
  const fileInputRef = useRef(null);
  const { language } = useLanguage();
  const copy = COPY[language] || COPY.ru;
  const [screen, setScreen] = useState('upload');
  const [resumeText, setResumeText] = useState('');
  const [analysisId, setAnalysisId] = useState(null);
  const [parsedDocument, setParsedDocument] = useState(null);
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
  const [openHistoryError, setOpenHistoryError] = useState('');
  const [isPreparingResume, setIsPreparingResume] = useState(false);

  const {
    data: historyData,
    isLoading: historyLoading,
    error: historyError,
  } = useQuery({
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
      setOpenHistoryError('');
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

  const normalizeResumeText = useCallback((text) => {
    const normalizedText = text.trim();
    if (normalizedText.length < 100) {
      throw new Error(copy.tooShort);
    }

    return normalizedText;
  }, [copy.tooShort]);

  const resolveUploadErrorMessage = useCallback((error) => {
    return error?.response?.data?.detail || error?.message || copy.uploadError;
  }, [copy.uploadError]);

  const handleResumeTextChange = (value) => {
    setResumeText(value);
    setAnalysisId(null);
    setParsedDocument(null);
    setUploadError('');
  };

  const applySuggestedRole = () => {
    const suggestedRole = parsedDocument?.resume_preview?.role_family?.trim();
    if (!suggestedRole) {
      return;
    }

    const matchedRole = ROLE_OPTIONS.find((role) => role.toLowerCase() === suggestedRole.toLowerCase());
    if (matchedRole) {
      setSelectedRole(matchedRole);
      setCustomRole('');
      return;
    }

    setCustomRole(suggestedRole);
  };

  const addDetectedSkills = () => {
    const detectedSkillNames = (parsedDocument?.resume_preview?.skills || []).map((skill) => skill.name).filter(Boolean);
    if (!detectedSkillNames.length) {
      return;
    }

    const merged = [...splitTags(prioritySkills), ...detectedSkillNames];
    const deduped = [...new Set(merged.map((item) => item.trim()).filter(Boolean))];
    setPrioritySkills(deduped.join(', '));
  };

  const parsePdf = useCallback(async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index);
      const textContent = await page.getTextContent();
      fullText += `${textContent.items.map((item) => item.str).join(' ')}\n`;
    }

    return fullText;
  }, []);

  const parseFileLocally = useCallback(async (file) => {
    const rawText = file.type === 'application/pdf' ? await parsePdf(file) : await file.text();

    return {
      analysisId: null,
      text: normalizeResumeText(rawText),
    };
  }, [normalizeResumeText, parsePdf]);

  const parseFileWithBackend = useCallback(async (file) => {
    // 1. Get presigned URL
    const presignedResponse = await filesAPI.getPresignedUploadUrl({
      filename: file.name,
      folder: 'documents',
      content_type: file.type || 'application/octet-stream',
    });
    
    const { upload_data, file_url } = presignedResponse.data;
    
    // 2. Upload file directly to S3
    const uploadFormData = new FormData();
    Object.entries(upload_data.fields).forEach(([key, value]) => {
      uploadFormData.append(key, value);
    });
    uploadFormData.append('file', file);
    
    const uploadResult = await fetch(upload_data.url, {
      method: 'POST',
      body: uploadFormData,
    });
    
    if (!uploadResult.ok) {
      throw new Error('Failed to upload file to storage.');
    }

    // 3. Trigger background parsing task
    const parseFormData = new FormData();
    parseFormData.append('file_url', file_url);
    parseFormData.append('filename', file.name);
    parseFormData.append('content_type', file.type || 'application/octet-stream');

    const initialResponse = await careerValidatorAPI.parseFile(parseFormData);
    const taskId = initialResponse.data?.task_id;
    let analysisId = initialResponse.data?.analysis_id;

    if (!taskId) {
       throw new Error('Failed to start document parsing task.');
    }

    // Polling logic
    let taskResult = null;
    let attempts = 0;
    while (attempts < 30) { // Max 30 seconds wait
      await new Promise(resolve => setTimeout(resolve, 1000));
      const statusResponse = await careerValidatorAPI.getTaskStatus(taskId);
      const status = statusResponse.data?.status;

      if (status === 'complete') {
        taskResult = statusResponse.data?.analysis;
        break;
      } else if (status === 'failed') {
        throw new Error('Document parsing task failed.');
      }
      attempts++;
    }

    if (!taskResult) {
       throw new Error('Document parsing timed out.');
    }

    const preparedText = taskResult?.normalized_text || taskResult?.extracted_text || '';

    return {
      analysisId: analysisId ?? null,
      text: normalizeResumeText(preparedText),
      meta: taskResult || null,
    };
  }, [normalizeResumeText]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    const input = event.target;
    if (!file) {
      return;
    }

    setUploadError('');
    setParsedDocument(null);
    setIsPreparingResume(true);

    try {
      let preparedResume;

      try {
        preparedResume = await parseFileWithBackend(file);
      } catch (backendError) {
        try {
          preparedResume = await parseFileLocally(file);
        } catch (localError) {
          throw localError?.message ? localError : backendError;
        }
      }

      setResumeText(preparedResume.text);
      setAnalysisId(preparedResume.analysisId);
      setParsedDocument(preparedResume.meta || null);
      setScreen('configure');
    } catch (error) {
      setUploadError(resolveUploadErrorMessage(error));
    } finally {
      setIsPreparingResume(false);
      if (input) {
        input.value = '';
      }
    }
  };

  const startInterview = () => {
    if (!resumeText.trim() || !currentRole) {
      return;
    }

    startMutation.mutate({
      target_profession: currentRole,
      difficulty,
      language,
      analysis_id: analysisId,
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
      <div className="space-y-8 pb-8">
        <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 max-w-3xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <BriefcaseBusiness className="h-4 w-4 text-sky-600" />
              {copy.badge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1fr_0.74fr]">
          <Card className="student-cta-card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold text-(--text)">{copy.upload}</h2>
                <p className="mt-2 text-sm app-text-muted">{copy.uploadText}</p>
              </div>
              <button
                type="button"
                onClick={() => setScreen('history')}
                className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
              >
                <History className="h-4 w-4" />
                {copy.history}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt"
              className="hidden"
              onChange={handleFileUpload}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPreparingResume}
              className="flex min-h-[148px] w-full flex-col items-center justify-center gap-3 rounded-[1.8rem] border-2 border-dashed app-border bg-(--surface-muted) px-6 py-8 text-sm font-semibold text-(--text-soft) transition hover:border-sky-400 hover:bg-(--surface-strong)"
            >
              {isPreparingResume ? <Loader2 className="h-6 w-6 animate-spin text-sky-600" /> : <Upload className="h-6 w-6 text-sky-600" />}
              {isPreparingResume ? copy.preparingFile : copy.chooseFile}
            </button>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-(--text)">{copy.paste}</label>
              <textarea
                value={resumeText}
                onChange={(event) => handleResumeTextChange(event.target.value)}
                rows={12}
                placeholder={copy.placeholders.paste}
                className="student-textarea rounded-[1.8rem] px-4 py-4 text-sm"
              />
            </div>

            {uploadError && (
              <div className="rounded-3xl border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
                {uploadError}
              </div>
            )}

            <button
              type="button"
              onClick={() => setScreen('configure')}
              disabled={resumeText.trim().length < 100 || isPreparingResume}
              className="student-button-primary inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {copy.continue}
              <ArrowRight className="h-4 w-4" />
            </button>
          </Card>

          <div className="space-y-4">
            {copy.configTips.map((tip) => (
              <TipCard key={tip}>{tip}</TipCard>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'configure') {
    const resumePreview = parsedDocument?.resume_preview;
    const detectedSections = parsedDocument?.detected_fields?.sections || [];
    const detectedUrls = parsedDocument?.detected_fields?.urls || [];
    const previewWarnings = [
      ...(parsedDocument?.warnings || []),
      ...(resumePreview?.suspicious_areas || []),
    ].filter(Boolean);

    return (
      <div className="space-y-6 pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('upload')}
            className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            {copy.back}
          </button>
          <div>
            <h2 className="text-3xl font-semibold text-(--text)">{copy.configure}</h2>
            <p className="mt-1 text-sm app-text-muted">{copy.configureText}</p>
          </div>
        </div>

        {parsedDocument ? (
          <Card className="student-cta-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-(--text)">{copy.resumeInsights}</h3>
                <p className="mt-2 text-sm app-text-muted">{parsedDocument.document_type}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {resumePreview?.role_family ? (
                  <button
                    type="button"
                    onClick={applySuggestedRole}
                    className="student-button-secondary rounded-2xl px-4 py-2 text-sm font-semibold"
                  >
                    {copy.useSuggestedRole}
                  </button>
                ) : null}
                {resumePreview?.skills?.length ? (
                  <button
                    type="button"
                    onClick={addDetectedSkills}
                    className="student-button-secondary rounded-2xl px-4 py-2 text-sm font-semibold"
                  >
                    {copy.addDetectedSkills}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {resumePreview?.role_family ? (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.suggestedRole}</div>
                  <div className="mt-2 text-sm font-semibold text-(--text)">{resumePreview.role_family}</div>
                </div>
              ) : null}

              {resumePreview?.estimated_level ? (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.estimatedLevel}</div>
                  <div className="mt-2 text-sm font-semibold text-(--text)">
                    {resumePreview.estimated_level}
                    {typeof resumePreview.experience_years === 'number' ? ` • ${resumePreview.experience_years}y` : ''}
                  </div>
                </div>
              ) : null}

              {(parsedDocument?.detected_fields?.email || parsedDocument?.detected_fields?.phone || detectedUrls.length) ? (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.contacts}</div>
                  <div className="mt-2 space-y-1 text-sm text-(--text)">
                    {parsedDocument?.detected_fields?.email ? <div>{parsedDocument.detected_fields.email}</div> : null}
                    {parsedDocument?.detected_fields?.phone ? <div>{parsedDocument.detected_fields.phone}</div> : null}
                    {detectedUrls.slice(0, 2).map((url) => (
                      <div key={url} className="truncate">{url}</div>
                    ))}
                  </div>
                </div>
              ) : null}

              {detectedSections.length ? (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.detectedSections}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {detectedSections.map((section) => (
                      <span key={section} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {section}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {resumePreview?.skills?.length ? (
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.detectedSkills}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {resumePreview.skills.map((skill) => (
                    <button
                      key={skill.name}
                      type="button"
                      onClick={() => setPrioritySkills((prev) => {
                        const merged = [...splitTags(prev), skill.name];
                        return [...new Set(merged.map((item) => item.trim()).filter(Boolean))].join(', ');
                      })}
                      className="student-pill rounded-full px-3 py-1 text-xs font-medium transition hover:opacity-80"
                    >
                      {skill.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {resumePreview?.adjacent_roles?.length ? (
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.adjacentRoles}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {resumePreview.adjacent_roles.map((role) => (
                    <span key={role} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {previewWarnings.length ? (
              <div className="mt-5 rounded-3xl border border-amber-200 bg-amber-50/80 px-4 py-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">{copy.warningsLabel}</div>
                <div className="mt-3 space-y-2 text-sm text-amber-900">
                  {[...new Set(previewWarnings)].map((item) => (
                    <div key={item}>{item}</div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        ) : null}

        <Card className="student-cta-card space-y-5 p-6">
          <div className="space-y-3">
            <label className="text-sm font-semibold text-(--text)">{copy.role}</label>
            <div className="grid gap-3 md:grid-cols-3">
              {ROLE_OPTIONS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={cn(
                    'rounded-3xl border px-4 py-4 text-left text-sm font-semibold transition',
                    selectedRole === role && !customRole.trim()
                      ? 'border-sky-400 bg-sky-50 text-sky-700'
                      : 'border-(--border) bg-(--surface-solid) text-(--text-soft) hover:bg-(--surface-muted)'
                  )}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <Field label={copy.customRole} value={customRole} onChange={setCustomRole} placeholder={copy.placeholders.customRole} />

          <div className="grid gap-4 md:grid-cols-2">
            <Field label={copy.priority} value={prioritySkills} onChange={setPrioritySkills} placeholder={copy.placeholders.priority} />

            <div className="space-y-2">
              <label className="text-sm font-semibold text-(--text)">{copy.difficulty}</label>
              <div className="grid grid-cols-3 gap-2">
                {['junior', 'middle', 'senior'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={cn(
                      'rounded-2xl px-4 py-3 text-sm font-semibold transition',
                      difficulty === level
                        ? 'bg-(--accent-strong) text-white'
                        : 'student-button-muted'
                    )}
                  >
                    {copy.difficultyLevels[level]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Field label={copy.context} value={candidateContext} onChange={setCandidateContext} placeholder={copy.placeholders.context} multiline />

          {startMutation.error && (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
              {copy.startError}
            </div>
          )}

          <button
            type="button"
            onClick={startInterview}
            disabled={!currentRole || startMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-cyan-600 to-sky-600 px-6 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {startMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            {copy.start}
          </button>
        </Card>
      </div>
    );
  }

  if (screen === 'interview' && currentQuestion) {
    const totalQuestions = sessionData?.total_questions || 10;
    const progress = Math.min(100, Math.round((questionIndex / totalQuestions) * 100));

    return (
      <div className="space-y-6 pb-8">
        <section className="student-hero rounded-4xl px-6 py-8 sm:px-8">
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <BriefcaseBusiness className="h-4 w-4 text-sky-600" />
                {currentRole}
              </div>
              <h1 className="mt-4 text-3xl font-bold text-(--text) sm:text-4xl">{currentQuestion.question_text}</h1>
            </div>

            <div className="student-hero-panel rounded-[1.7rem] px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-(--text)">
                <Clock className="h-4 w-4 text-sky-600" />
                <span className={cn(timeLeft <= 10 && 'text-rose-600')}>{timeLeft}s</span>
              </div>
              <div className="mt-2 text-sm app-text-muted">
                {copy.question} {questionIndex} / {totalQuestions}
              </div>
            </div>
          </div>
        </section>

        <div className="h-2 overflow-hidden rounded-full bg-(--surface-muted)">
          <div className="h-full bg-linear-to-r from-cyan-500 to-sky-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_0.72fr]">
          <Card className="student-cta-card p-6">
            <div className="student-badge rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em]">
              {currentQuestion.category}
            </div>

            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={copy.placeholders.answer}
              disabled={answerMutation.isPending}
              className="student-textarea mt-5 min-h-[220px] rounded-[1.8rem] px-5 py-4 text-sm"
            />

            {answerMutation.error && (
              <div className="mt-4 rounded-3xl border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
                {copy.answerError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-4">
              <div className="rounded-2xl student-subtle-panel px-4 py-3 text-sm font-medium text-(--text)">
                {timeTaken}s
              </div>
              <button
                type="button"
                onClick={() => submitAnswer(false)}
                disabled={!answer.trim() || answerMutation.isPending}
                className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {answerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                {copy.submit}
              </button>
            </div>
          </Card>

          <Card className="student-cta-card p-6">
            <div className="text-lg font-semibold text-(--text)">{copy.configure}</div>
            <div className="mt-4 space-y-3">
              <div className="rounded-3xl student-subtle-panel px-4 py-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.role}</div>
                <div className="mt-2 text-sm font-semibold text-(--text)">{currentRole}</div>
              </div>
              <div className="rounded-3xl student-subtle-panel px-4 py-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.difficulty}</div>
                <div className="mt-2 text-sm font-semibold text-(--text)">{difficulty}</div>
              </div>
              {prioritySkills && (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.priority}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {splitTags(prioritySkills).map((skill) => (
                      <span key={skill} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {candidateContext && (
                <div className="rounded-3xl student-subtle-panel px-4 py-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.context}</div>
                  <div className="mt-2 text-sm leading-6 app-text-soft">{candidateContext}</div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (screen === 'results' && verdict) {
    return (
      <div className="space-y-6 pb-8">
        <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 max-w-4xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              {copy.final}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{verdict.target_profession}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 app-text-muted">{verdict.overall_assessment}</p>
          </div>
        </section>

        <Card className="student-cta-card p-6">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.score}</div>
          <div className="mt-2 text-4xl font-bold text-(--text)">{verdict.readiness_score}%</div>
        </Card>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card className="student-cta-card p-6">
            <h2 className="text-xl font-semibold text-(--text)">{copy.verified}</h2>
            <div className="mt-4 space-y-3">
              {verdict.verified_skills.map((skill) => (
                <div key={skill.skill_name} className="rounded-[1.6rem] border app-border bg-(--surface-solid) px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold text-(--text)">{skill.skill_name}</div>
                    <div
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold',
                        skill.is_confirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      )}
                    >
                      {skill.verified_level}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-6 app-text-muted">{skill.evidence}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="student-cta-card p-6">
            <h2 className="text-xl font-semibold text-(--text)">{copy.roadmap}</h2>
            <div className="mt-4 space-y-3">
              {verdict.roadmap.map((step, index) => (
                <div key={`${step.topic}-${index}`} className="rounded-[1.6rem] border app-border bg-(--surface-solid) px-4 py-4">
                  <div className="text-sm font-semibold text-(--text)">
                    Step {step.step || index + 1}: {step.topic}
                  </div>
                  <div className="mt-2 text-sm app-text-muted">Duration: {step.duration}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(step.resources || []).map((resource) => (
                      <span key={resource} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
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
            className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
          >
            {exportMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {copy.export}
          </button>
          <button
            type="button"
            onClick={() => setScreen('history')}
            className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
          >
            <History className="h-4 w-4" />
            {copy.openHistory}
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'history') {
    return (
      <div className="space-y-6 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-(--text)">{copy.historyTitle}</h2>
            <p className="mt-1 text-sm app-text-muted">{copy.historyText}</p>
          </div>
          <button
            type="button"
            onClick={() => setScreen('upload')}
            className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            {copy.back}
          </button>
        </div>

        {historyLoading ? (
          <Card className="student-cta-card p-10 text-center text-sm app-text-muted">{copy.loading}</Card>
        ) : historyError ? (
          <Card className="student-cta-card p-10 text-center text-sm text-rose-700">{copy.historyError}</Card>
        ) : history.length === 0 ? (
          <Card className="student-cta-card p-10 text-center text-sm app-text-muted">{copy.empty}</Card>
        ) : (
          <div className="space-y-4">
            {openHistoryError && (
              <div className="rounded-3xl border border-rose-200 bg-rose-50/80 px-4 py-4 text-sm text-rose-700">
                {openHistoryError}
              </div>
            )}

            {history.map((item) => (
              <Card key={item.session_id} className="student-cta-card p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-(--text)">{item.profession || item.target_profession}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-sm app-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {item.date ? formatDate(item.date, language) : copy.empty}
                      </span>
                      <span>{item.difficulty}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-[1.4rem] student-subtle-panel px-4 py-3 text-right">
                      <div className="text-xs uppercase tracking-[0.18em] app-text-muted">{copy.score}</div>
                      <div className="mt-1 text-2xl font-bold text-(--text)">{item.readiness_score}%</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        setOpenHistoryError('');
                        try {
                          const response = await careerValidatorAPI.getVerdict(item.session_id);
                          setSessionData({ session_id: item.session_id });
                          setVerdict(response.data);
                          setScreen('results');
                        } catch {
                          setOpenHistoryError(copy.openError);
                        }
                      }}
                      className="student-button-primary rounded-2xl px-4 py-3 text-sm font-semibold"
                    >
                      {copy.open}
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

export default CareerValidator;
