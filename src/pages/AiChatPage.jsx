import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  Mic,
  Send,
  StopCircle,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { aiAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import EveBot from '../components/ui/EveBot';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';

const COPY = {
  ru: {
    badge: 'Цифровой консультант',
    title: 'Спокойный разговор о выборе',
    subtitle: 'Спросите про вузы, программы, гранты, общежитие или следующий шаг. Ответы даются простым языком и без перегруза.',
    online: 'Готов к диалогу',
    listening: 'Слушаю...',
    speaking: 'Озвучиваю ответ...',
    thinking: 'Думаю над ответом...',
    welcome: 'Привет! Я цифровой консультант EduHub Ecosystem. Помогу сравнить варианты, объяснить разницу между программами и подготовиться к следующему шагу.',
    unsupported: 'Этот браузер не поддерживает голосовой ввод.',
    mute: 'Выключить озвучку',
    unmute: 'Включить озвучку',
    voiceOn: 'Озвучка включена',
    voiceOff: 'Озвучка выключена',
    voiceLabel: 'Голос помощника',
    voiceAuto: 'Автовыбор системы',
    enableMic: 'Нажмите и говорите',
    stopMic: 'Остановить запись',
    placeholder: 'Напишите сообщение...',
    placeholderListening: 'Слушаю... говорите свободно',
    footer: 'Enter отправляет сообщение, Shift+Enter переносит строку.',
    botIdle: 'Чем могу помочь сейчас?',
    botListening: 'Слушаю внимательно...',
    botThinking: 'Собираю ответ...',
    botSpeaking: 'Озвучиваю рекомендации...',
    apiError: 'Не удалось получить ответ от сервера. Попробуйте позже.',
    back: 'Назад',
    statusTitle: 'Что помогает сделать консультант',
    tips: [
      'Объясняет разницу между вузами и колледжами простыми словами.',
      'Помогает уточнить, какой путь ближе по интересам и ограничениям.',
      'Подсказывает, что стоит сравнить перед окончательным решением.',
    ],
    suggestions: [
      'Помоги выбрать вуз для IT в Алматы',
      'Чем колледж отличается от университета?',
      'На что смотреть при выборе общежития?',
    ],
    promptTitle: 'Быстрый старт',
    voiceErrorTitle: 'Голосовой режим недоступен',
  },
  kz: {
    badge: 'Цифрлық кеңесші',
    title: 'Таңдау туралы тыныш әңгіме',
    subtitle: 'ЖОО, бағдарлама, грант, жатақхана немесе келесі қадам туралы сұраңыз. Жауаптар қарапайым тілмен беріледі.',
    online: 'Диалогқа дайын',
    listening: 'Тыңдап тұрмын...',
    speaking: 'Жауапты оқып тұрмын...',
    thinking: 'Жауап дайындап жатырмын...',
    welcome: 'Сәлем! Мен EduHub Ecosystem цифрлық кеңесшісімін. Нұсқаларды салыстыруға, бағдарламалар арасындағы айырманы түсіндіруге және келесі қадамды анықтауға көмектесемін.',
    unsupported: 'Бұл браузер дауыстық енгізуді қолдамайды.',
    mute: 'Озвучканы өшіру',
    unmute: 'Озвучканы қосу',
    voiceOn: 'Озвучка қосулы',
    voiceOff: 'Озвучка өшірулі',
    voiceLabel: 'Көмекші дауысы',
    voiceAuto: 'Жүйелік автотаңдау',
    enableMic: 'Басып сөйлеңіз',
    stopMic: 'Жазуды тоқтату',
    placeholder: 'Хабарлама жазыңыз...',
    placeholderListening: 'Тыңдап тұрмын... еркін сөйлеңіз',
    footer: 'Enter хабарламаны жібереді, Shift+Enter жаңа жол ашады.',
    botIdle: 'Қазір қалай көмектесе аламын?',
    botListening: 'Мұқият тыңдап тұрмын...',
    botThinking: 'Жауап дайындап жатырмын...',
    botSpeaking: 'Ұсынысты оқып тұрмын...',
    apiError: 'Серверден жауап алу мүмкін болмады. Кейінірек қайталаңыз.',
    back: 'Артқа',
    statusTitle: 'Кеңесші не жасауға көмектеседі',
    tips: [
      'ЖОО мен колледж айырмасын қарапайым тілде түсіндіреді.',
      'Қызығушылық пен шектеулерге қарай келесі қадамды нақтылауға көмектеседі.',
      'Соңғы шешім алдында нені салыстыру керек екенін көрсетеді.',
    ],
    suggestions: [
      'Алматыда IT үшін ЖОО таңдауға көмектес',
      'Колледж бен университеттің айырмасы қандай?',
      'Жатақхана таңдағанда неге қарау керек?',
    ],
    promptTitle: 'Жылдам бастау',
    voiceErrorTitle: 'Дауыстық режим қолжетімсіз',
  },
  en: {
    badge: 'Digital advisor',
    title: 'A calmer conversation about your choice',
    subtitle: 'Ask about universities, programs, scholarships, dormitories, or your next step. Answers stay practical and easy to read.',
    online: 'Ready for a chat',
    listening: 'Listening...',
    speaking: 'Reading the answer...',
    thinking: 'Thinking through your question...',
    welcome: 'Hi! I am the EduHub Ecosystem digital advisor. I can help compare options, explain program differences, and make the next step feel clearer.',
    unsupported: 'This browser does not support speech input.',
    mute: 'Mute voice',
    unmute: 'Enable voice',
    voiceOn: 'Voice enabled',
    voiceOff: 'Voice disabled',
    voiceLabel: 'Assistant voice',
    voiceAuto: 'System auto-select',
    enableMic: 'Press and speak',
    stopMic: 'Stop recording',
    placeholder: 'Type a message...',
    placeholderListening: 'Listening... speak freely',
    footer: 'Press Enter to send, Shift+Enter for a new line.',
    botIdle: 'How can I help right now?',
    botListening: 'Listening carefully...',
    botThinking: 'Preparing a response...',
    botSpeaking: 'Reading recommendations...',
    apiError: 'Could not get a response from the server. Please try again later.',
    back: 'Back',
    statusTitle: 'What the advisor helps with',
    tips: [
      'Explains university and college differences in plain language.',
      'Helps you narrow the next step based on interests and constraints.',
      'Highlights what to compare before making a final decision.',
    ],
    suggestions: [
      'Help me choose an IT university in Almaty',
      'What is the difference between a college and a university?',
      'What should I compare before choosing a dormitory?',
    ],
    promptTitle: 'Quick start',
    voiceErrorTitle: 'Voice mode unavailable',
  },
};

const speechLocale = {
  ru: 'ru-RU',
  kz: 'kk-KZ',
  en: 'en-US',
};

const voiceStorageKey = (language) => `ai_assistant_voice_${language}`;

const voiceLanguagePriority = {
  ru: ['ru'],
  kz: ['kk', 'kz', 'ru'],
  en: ['en'],
};

const getStoredVoice = (language) => {
  if (typeof window === 'undefined') {
    return '';
  }
  return window.localStorage.getItem(voiceStorageKey(language)) || '';
};

const getVoicesForLanguage = (voices, language) => {
  const priorities = voiceLanguagePriority[language] || [language];
  const lowerVoices = voices.map((voice) => ({ voice, lang: voice.lang?.toLowerCase() || '' }));
  let matchedVoices = [];

  priorities.forEach((prefix) => {
    lowerVoices.forEach(({ voice, lang }) => {
      if (lang.startsWith(prefix) && !matchedVoices.some((item) => item.voiceURI === voice.voiceURI)) {
        matchedVoices.push(voice);
      }
    });
  });

  if (!matchedVoices.length) {
    matchedVoices = voices.slice();
  }

  return matchedVoices.sort((left, right) => {
    if (left.default !== right.default) {
      return Number(right.default) - Number(left.default);
    }
    if (left.localService !== right.localService) {
      return Number(right.localService) - Number(left.localService);
    }
    return left.name.localeCompare(right.name);
  });
};

const MessageBubble = ({ message }) => (
  <div className={cn('flex gap-4', message.role === 'user' && 'flex-row-reverse')}>
    <div
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-lg',
        message.role === 'user'
          ? 'bg-linear-to-br from-slate-900 to-slate-700 text-white'
          : 'student-icon-badge text-sky-700'
      )}
    >
      {message.role === 'user' ? <User className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
    </div>
    <div
      className={cn(
        'max-w-[88%] rounded-3xl px-4 py-4 text-sm leading-7 shadow-sm md:text-[15px]',
        message.role === 'user'
          ? 'rounded-tr-md bg-linear-to-br from-slate-900 to-slate-700 text-white'
          : 'rounded-tl-md border app-border bg-(--surface-solid) text-(--text)'
      )}
    >
      {message.content}
    </div>
  </div>
);

const VoicePicker = ({ copy, voices, selectedVoiceURI, onChange, className }) => (
  <label className={cn('student-hero-panel flex min-h-[76px] items-center gap-3 rounded-[1.45rem] px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-sm', className)}>
    <Volume2 className="h-4 w-4 shrink-0 text-sky-600" />
    <div className="min-w-0 flex-1">
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.voiceLabel}</div>
      <select
        value={selectedVoiceURI}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full cursor-pointer bg-transparent pr-2 text-sm font-semibold text-(--text) outline-none"
      >
        <option value="">{copy.voiceAuto}</option>
        {voices.map((voice) => (
          <option key={voice.voiceURI} value={voice.voiceURI}>
            {voice.name} ({voice.lang})
          </option>
        ))}
      </select>
    </div>
  </label>
);

const AiChatPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const copy = COPY[language] || COPY.ru;
  const voiceLocale = speechLocale[language] || 'ru-RU';
  const initialMessage = location.state?.initialMessage || '';
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(() => getStoredVoice(language));
  const [supportError, setSupportError] = useState(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthesisRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const selectedVoice = useMemo(
    () => availableVoices.find((voice) => voice.voiceURI === selectedVoiceURI) || null,
    [availableVoices, selectedVoiceURI]
  );

  const statusText = useMemo(() => {
    if (isListening) return copy.listening;
    if (isSpeaking) return copy.speaking;
    if (isLoading) return copy.thinking;
    return copy.online;
  }, [copy, isListening, isSpeaking, isLoading]);

  const botState = useMemo(() => {
    if (isListening) return copy.botListening;
    if (isLoading) return copy.botThinking;
    if (isSpeaking) return copy.botSpeaking;
    return copy.botIdle;
  }, [copy, isListening, isLoading, isSpeaking]);

  const visualBotState = useMemo(() => {
    if (isListening) return 'listening';
    if (isLoading) return 'thinking';
    if (isSpeaking) return 'speaking';
    return 'idle';
  }, [isListening, isLoading, isSpeaking]);

  const addMessage = (role, content) => {
    setMessages((prev) => [...prev, { id: Date.now() + Math.random(), role, content }]);
  };

  const speakText = (text) => {
    if (!voiceEnabled || !text || !synthesisRef.current) {
      return;
    }

    synthesisRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ''));
    utterance.lang = selectedVoice?.lang || voiceLocale;
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthesisRef.current.speak(utterance);
  };

  useEffect(() => {
    setSelectedVoiceURI(getStoredVoice(language));
  }, [language]);

  useEffect(() => {
    const synthesis = synthesisRef.current;
    if (!synthesis) {
      return undefined;
    }

    const loadVoices = () => {
      const voices = getVoicesForLanguage(synthesis.getVoices(), language);
      setAvailableVoices(voices);
    };

    loadVoices();
    synthesis.addEventListener?.('voiceschanged', loadVoices);

    return () => {
      synthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [language]);

  useEffect(() => {
    if (!selectedVoiceURI) {
      return;
    }

    if (availableVoices.some((voice) => voice.voiceURI === selectedVoiceURI)) {
      return;
    }

    setSelectedVoiceURI('');
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(voiceStorageKey(language));
    }
  }, [availableVoices, language, selectedVoiceURI]);

  useEffect(() => {
    const welcome = { id: 1, role: 'assistant', content: copy.welcome };
    const synthesis = synthesisRef.current;
    setMessages([welcome]);
    setSupportError(null);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupportError(copy.unsupported);
      return () => synthesis?.cancel();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = voiceLocale;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      setInput(Array.from(event.results).map((result) => result[0].transcript).join(''));
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'audio-capture') {
        setSupportError(copy.unsupported);
      }
      setIsListening(false);
    };
    recognitionRef.current = recognition;

    if (initialMessage) {
      setInput(initialMessage);
    }

    return () => {
      synthesis?.cancel();
      try {
        recognition.stop();
      } catch {
        // ignore stop errors on cleanup
      }
    };
  }, [copy, initialMessage, voiceLocale]);

  const handleVoiceSelection = (voiceURI) => {
    setSelectedVoiceURI(voiceURI);
    if (typeof window !== 'undefined') {
      if (voiceURI) {
        window.localStorage.setItem(voiceStorageKey(language), voiceURI);
      } else {
        window.localStorage.removeItem(voiceStorageKey(language));
      }
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const toggleListening = async () => {
    if (!recognitionRef.current) {
      setSupportError(copy.unsupported);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      return;
    }

    if (isSpeaking) {
      synthesisRef.current?.cancel();
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setSupportError(copy.unsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      recognitionRef.current.lang = voiceLocale;
      recognitionRef.current.start();
      setSupportError(null);
    } catch {
      setSupportError(copy.unsupported);
    }
  };

  const handleSendMessage = async (message = input) => {
    if (!message.trim() || isLoading) {
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
    }

    addMessage('user', message);
    setInput('');
    setIsLoading(true);

    try {
      const response = await aiAPI.chat({ question: message, language });
      const answer = response.data.answer || copy.apiError;
      addMessage('assistant', answer);
      speakText(answer);
    } catch {
      addMessage('assistant', copy.apiError);
      speakText(copy.apiError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <GraduationCap className="h-4 w-4 text-sky-600" />
              {copy.badge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
            <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(180px,0.85fr)_minmax(240px,1fr)_minmax(320px,1.35fr)]">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="student-hero-panel inline-flex min-h-[76px] items-center justify-center gap-2 rounded-[1.45rem] px-5 py-3 text-sm font-semibold text-(--text-soft) transition hover:-translate-y-0.5 hover:shadow-sm hover:text-(--text)"
              >
                <ArrowLeft className="h-4 w-4" />
                {copy.back}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next) {
                    synthesisRef.current?.cancel();
                  }
                }}
                className="student-hero-panel inline-flex min-h-[76px] items-center justify-center gap-2 rounded-[1.45rem] px-5 py-3 text-sm font-semibold text-(--text-soft) transition hover:-translate-y-0.5 hover:shadow-sm hover:text-(--text)"
                title={voiceEnabled ? copy.mute : copy.unmute}
              >
                {voiceEnabled ? <Volume2 className="h-4 w-4 text-sky-600" /> : <VolumeX className="h-4 w-4 text-rose-500" />}
                {voiceEnabled ? copy.voiceOn : copy.voiceOff}
              </button>

              <VoicePicker
                copy={copy}
                voices={availableVoices}
                selectedVoiceURI={selectedVoiceURI}
                onChange={handleVoiceSelection}
                className="min-w-0"
              />
            </div>
          </div>

          <div className="student-hero-panel rounded-[1.8rem] px-5 py-5 lg:min-w-[280px]">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">{copy.online}</div>
            <div className="mt-3 flex items-center gap-3 text-sm font-medium text-(--text)">
              <span
                className={cn(
                  'h-3 w-3 rounded-full',
                  isSpeaking || isListening || isLoading ? 'animate-pulse bg-emerald-500' : 'bg-sky-500'
                )}
              />
              {statusText}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
        <Card className="student-cta-card min-h-[520px] p-6">
          <div className="flex h-full flex-col justify-between gap-6">
            <div>
              <div className="rounded-[1.8rem] border app-border bg-(--surface-solid) p-5">
                <div className="grid gap-6 lg:grid-cols-[0.94fr_1.06fr] lg:items-center">
                  <div className="rounded-[1.7rem] border app-border bg-linear-to-br from-slate-50 via-white to-sky-50/80 px-4 py-5 shadow-inner shadow-sky-100/60">
                    <EveBot state={visualBotState} label={botState} />
                    <div className="mt-2 flex items-center justify-center gap-2 rounded-full bg-slate-950 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-lg shadow-slate-950/15">
                      <span
                        className={cn(
                          'h-2.5 w-2.5 rounded-full',
                          isSpeaking || isListening || isLoading ? 'animate-pulse bg-emerald-400' : 'bg-sky-400'
                        )}
                      />
                      {statusText}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{copy.badge}</div>
                        <h2 className="mt-3 text-2xl font-bold text-(--text)">{botState}</h2>
                      </div>
                      <div className="student-icon-badge rounded-2xl p-3">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-7 app-text-muted">{copy.subtitle}</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl student-subtle-panel px-4 py-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{copy.online}</div>
                    <div className="mt-2 text-sm font-semibold text-(--text)">{statusText}</div>
                  </div>
                  <div className="rounded-2xl student-subtle-panel px-4 py-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{copy.voiceLabel}</div>
                    <div className="mt-2 text-sm font-semibold text-(--text)">{voiceEnabled ? copy.voiceOn : copy.voiceOff}</div>
                  </div>
                  <div className="rounded-2xl student-subtle-panel px-4 py-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{copy.promptTitle}</div>
                    <div className="mt-2 text-sm font-semibold text-(--text)">{messages.length - 1 > 0 ? `${messages.length - 1}` : '0'}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{copy.statusTitle}</div>
                <div className="mt-3 space-y-2">
                  {copy.tips.map((tip) => (
                    <div key={tip} className="rounded-2xl student-subtle-panel px-4 py-3 text-sm app-text-soft">
                      {tip}
                    </div>
                  ))}
                </div>
              </div>

              {supportError && (
                <div className="rounded-3xl border border-amber-200 bg-amber-50/80 px-4 py-4 text-sm text-amber-700">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <div className="font-semibold">{copy.voiceErrorTitle}</div>
                      <div className="mt-1 leading-6">{supportError}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="student-cta-card min-h-[520px] p-0">
          <div className="flex h-full flex-col">
            <div className="border-b app-border px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold text-(--text)">{copy.promptTitle}</div>
                  <div className="mt-2 text-sm app-text-muted">{statusText}</div>
                </div>
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={Boolean(supportError)}
                  className={cn(
                    'relative inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg transition',
                    isListening
                      ? 'bg-red-500 shadow-red-500/20'
                      : 'bg-linear-to-br from-sky-500 to-cyan-500 shadow-sky-500/20 hover:-translate-y-0.5',
                    supportError && 'cursor-not-allowed opacity-50 grayscale'
                  )}
                  title={isListening ? copy.stopMic : copy.enableMic}
                >
                  {isListening && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-red-300" />}
                  {isListening ? <StopCircle className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {messages.length === 1 && !isLoading && (
                <div className="rounded-[1.6rem] student-notice px-5 py-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{copy.promptTitle}</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {copy.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setInput(suggestion)}
                        className="student-button-secondary rounded-full px-4 py-2 text-sm font-medium"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}

              {isLoading && (
                <div className="flex gap-4">
                  <div className="student-icon-badge flex h-11 w-11 items-center justify-center rounded-2xl text-sky-700">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-2 rounded-3xl rounded-tl-md border app-border bg-(--surface-solid) px-4 py-4 shadow-sm">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-sky-400" />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-sky-400" style={{ animationDelay: '0.2s' }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-sky-400" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="border-t app-border px-6 py-5">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={isListening ? copy.placeholderListening : copy.placeholder}
                    className="student-textarea min-h-[120px] rounded-[1.6rem] px-4 py-4 text-sm"
                    disabled={isLoading}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={!input.trim() || isLoading}
                  className={cn(
                    'inline-flex h-14 w-14 items-center justify-center rounded-2xl transition',
                    input.trim() && !isLoading
                      ? 'student-button-primary'
                      : 'cursor-not-allowed border app-border bg-(--surface-muted) text-(--muted)'
                  )}
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-xs app-text-muted">{supportError || copy.footer}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AiChatPage;
