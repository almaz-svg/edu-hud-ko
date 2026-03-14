import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Mic, Send, Sparkles, StopCircle, User, Volume2, VolumeX } from 'lucide-react';
import { aiAPI } from '../api/axios';
import EveBot from '../components/ui/EveBot';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';

const COPY = {
  ru: { title: 'AI ассистент', online: 'Онлайн', listening: 'Слушаю...', speaking: 'Говорю...', thinking: 'Думаю...', welcome: 'Привет! Я AI-помощник по платформе. Спросите про вузы, колледжи, программы, гранты и траектории выбора.', unsupported: 'Этот браузер не поддерживает голосовой ввод.', mute: 'Выключить звук', unmute: 'Включить звук', enableMic: 'Нажмите и говорите', stopMic: 'Остановить запись', placeholder: 'Напишите сообщение...', placeholderListening: 'Слушаю... говорите свободно', footer: 'Нажмите на микрофон для записи. Enter отправляет сообщение.', botIdle: 'Чем могу помочь?', botListening: 'Слушаю вас внимательно...', botThinking: 'Анализирую запрос...', botSpeaking: 'Отвечаю...', apiError: 'Не удалось получить ответ от сервера. Попробуйте позже.' },
  kz: { title: 'AI көмекші', online: 'Онлайн', listening: 'Тыңдап тұрмын...', speaking: 'Сөйлеп тұрмын...', thinking: 'Ойланып тұрмын...', welcome: 'Сәлем! Мен платформа бойынша AI көмекшімін. ЖОО, колледж, бағдарлама, грант және таңдау траекториясы жайлы сұраңыз.', unsupported: 'Бұл браузер дауыстық енгізуді қолдамайды.', mute: 'Дыбысты өшіру', unmute: 'Дыбысты қосу', enableMic: 'Басып сөйлеңіз', stopMic: 'Жазуды тоқтату', placeholder: 'Хабарлама жазыңыз...', placeholderListening: 'Тыңдап тұрмын... еркін сөйлеңіз', footer: 'Жазу үшін микрофонды басыңыз. Enter хабарламаны жібереді.', botIdle: 'Қалай көмектесе аламын?', botListening: 'Сізді мұқият тыңдап тұрмын...', botThinking: 'Сұранысты талдап жатырмын...', botSpeaking: 'Жауап беріп тұрмын...', apiError: 'Серверден жауап алу мүмкін болмады. Кейінірек қайталаңыз.' },
  en: { title: 'AI assistant', online: 'Online', listening: 'Listening...', speaking: 'Speaking...', thinking: 'Thinking...', welcome: 'Hi! I am your AI assistant for the platform. Ask about universities, colleges, programs, grants, and decision paths.', unsupported: 'This browser does not support speech input.', mute: 'Mute audio', unmute: 'Enable audio', enableMic: 'Press and speak', stopMic: 'Stop recording', placeholder: 'Type a message...', placeholderListening: 'Listening... speak freely', footer: 'Press the microphone to record. Enter sends the message.', botIdle: 'How can I help?', botListening: 'Listening carefully...', botThinking: 'Analyzing your question...', botSpeaking: 'Answering...', apiError: 'Could not get a response from the server. Please try again later.' },
};

const speechLocale = { ru: 'ru-RU', kz: 'kk-KZ', en: 'en-US' };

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
  const [supportError, setSupportError] = useState(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthesisRef = useRef(window.speechSynthesis);

  const statusText = useMemo(() => {
    if (isListening) return copy.listening;
    if (isSpeaking) return copy.speaking;
    if (isLoading) return copy.thinking;
    return copy.online;
  }, [copy, isListening, isSpeaking, isLoading]);

  const addMessage = (role, content) => setMessages((prev) => [...prev, { id: Date.now() + Math.random(), role, content }]);
  const speakText = (text) => {
    if (!voiceEnabled || !text || !synthesisRef.current) return;
    synthesisRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ''));
    utterance.lang = voiceLocale;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthesisRef.current.speak(utterance);
  };

  useEffect(() => {
    const welcome = { id: 1, role: 'assistant', content: copy.welcome };
    const synthesis = synthesisRef.current;
    setMessages([welcome]);
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSupportError(copy.unsupported);
      return undefined;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = voiceLocale;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => setInput(Array.from(event.results).map((result) => result[0].transcript).join(''));
    recognition.onerror = (event) => { if (event.error === 'not-allowed' || event.error === 'audio-capture') setIsListening(false); };
    recognitionRef.current = recognition;
    if (initialMessage) { setInput(initialMessage); }
    return () => { synthesis?.cancel(); try { recognition.stop(); } catch { /* ignore */ } };
  }, [copy, initialMessage, voiceLocale]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isLoading]);

  const toggleListening = async () => {
    if (!recognitionRef.current) return;
    if (isListening) { recognitionRef.current.stop(); return; }
    if (isSpeaking) synthesisRef.current?.cancel();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      recognitionRef.current.lang = voiceLocale;
      recognitionRef.current.start();
    } catch {
      setSupportError(copy.unsupported);
    }
  };

  const handleSendMessage = async (message = input) => {
    if (!message.trim() || isLoading) return;
    if (isListening) recognitionRef.current?.stop();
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

  return <div className="relative flex h-[calc(100vh-6rem)] flex-col overflow-hidden animate-fade-in"><div className="absolute left-0 top-0 -z-10 h-full w-full overflow-hidden pointer-events-none"><div className="absolute right-[-10%] top-[-10%] h-[500px] w-[500px] rounded-full bg-blue-200/20 blur-3xl" /><div className="absolute bottom-[-10%] left-[-10%] h-[500px] w-[500px] rounded-full bg-cyan-200/20 blur-3xl" /></div><div className="mb-6 flex items-center justify-between px-4 shrink-0"><div className="flex items-center gap-4"><button onClick={() => navigate(-1)} className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors hover:bg-slate-50"><ArrowLeft className="h-5 w-5 text-slate-600" /></button><div><h1 className="text-2xl font-bold text-slate-900">{copy.title}</h1><div className="flex items-center gap-2 text-sm text-slate-500"><span className={cn('h-2 w-2 rounded-full', isSpeaking || isListening ? 'bg-green-500 animate-pulse' : 'bg-slate-300')} />{statusText}</div></div></div><button onClick={() => { const next = !voiceEnabled; setVoiceEnabled(next); if (!next) synthesisRef.current?.cancel(); }} className={cn('rounded-xl p-3 transition-all', voiceEnabled ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400')} title={voiceEnabled ? copy.mute : copy.unmute}>{voiceEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}</button></div><div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-2"><div className="relative hidden flex-col items-center justify-center lg:flex"><div className="scale-125"><EveBot state={isListening ? 'listening' : isLoading ? 'processing' : isSpeaking ? 'speaking' : 'idle'} /></div><div className="mt-8 max-w-md text-center">{supportError ? <div className="flex items-center justify-center gap-2 text-red-500"><AlertCircle className="h-5 w-5" />{supportError}</div> : <><h3 className="mb-2 text-xl font-medium text-slate-800">{isListening ? copy.botListening : isLoading ? copy.botThinking : isSpeaking ? copy.botSpeaking : copy.botIdle}</h3><p className="text-sm text-slate-500">{voiceEnabled ? copy.unmute : copy.mute}</p></>}</div></div><div className="flex min-h-0 flex-col"><Card className="flex min-h-0 flex-1 flex-col overflow-hidden border-slate-200 bg-white/80 shadow-xl backdrop-blur-md"><div className="flex-1 space-y-6 overflow-y-auto p-6">{messages.map((msg) => <div key={msg.id} className={cn('flex gap-4', msg.role === 'user' && 'flex-row-reverse')}><div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md', msg.role === 'user' ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white' : 'border border-blue-100 bg-white text-blue-500')}>{msg.role === 'user' ? <User className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}</div><div className={cn('max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm shadow-sm md:text-base', msg.role === 'user' ? 'rounded-tr-none bg-gradient-to-r from-indigo-500 to-purple-600 text-white' : 'rounded-tl-none border border-slate-100 bg-white text-slate-700')}>{msg.content}</div></div>)}{isLoading && <div className="flex gap-4"><div className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-100 bg-white text-blue-500 shadow-md"><Sparkles className="h-5 w-5" /></div><div className="flex items-center gap-2 rounded-2xl rounded-tl-none border border-slate-100 bg-white p-4 shadow-sm"><div className="h-2 w-2 animate-bounce rounded-full bg-blue-400" /><div className="h-2 w-2 animate-bounce rounded-full bg-blue-400" style={{ animationDelay: '0.2s' }} /><div className="h-2 w-2 animate-bounce rounded-full bg-blue-400" style={{ animationDelay: '0.4s' }} /></div></div>}<div ref={messagesEndRef} /></div><div className="shrink-0 border-t border-slate-100 bg-white p-4"><div className="flex items-end gap-3"><button onClick={toggleListening} disabled={!!supportError} title={isListening ? copy.stopMic : copy.enableMic} className={cn('relative flex-shrink-0 rounded-2xl p-4 shadow-md transition-all duration-300', isListening ? 'bg-red-500 text-white shadow-red-200' : 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white hover:scale-105 hover:shadow-lg', supportError && 'cursor-not-allowed opacity-50 grayscale')}>{isListening && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-red-400" />}{isListening ? <StopCircle className="h-6 w-6" /> : <Mic className="h-6 w-6" />}</button><div className="relative flex-1 rounded-2xl border border-slate-200 bg-slate-50 transition-all focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100"><textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }} placeholder={isListening ? copy.placeholderListening : copy.placeholder} className="max-h-32 min-h-[50px] w-full resize-none border-none bg-transparent px-4 py-3 focus:ring-0" rows="1" disabled={isLoading} /></div><button onClick={() => handleSendMessage()} disabled={!input.trim() || isLoading} className={cn('flex-shrink-0 rounded-2xl p-4 shadow-md transition-all duration-300', input.trim() && !isLoading ? 'bg-slate-800 text-white hover:scale-105 hover:bg-slate-900' : 'cursor-not-allowed bg-slate-100 text-slate-300')}><Send className="h-6 w-6" /></button></div><p className="mt-2 text-center text-xs text-slate-400">{supportError || copy.footer}</p></div></Card></div></div></div>;
};

export default AiChatPage;


