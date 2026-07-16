import { useCallback, useEffect, useRef, useState } from "react";

// Мінімальні типи для Web Speech API (немає у стандартному lib.dom).
type SpeechRecognitionResult = { 0: { transcript: string }; isFinal: boolean };
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResult };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Диктування через браузер: accumulates final transcript, підтримує мову (uk-UA/en-US).
// Якщо API недоступне (supported=false) — компонент показує ручне текстове поле.
export function useSpeechRecognition(lang: string) {
  const supported = getRecognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Зафіксований текст (final); проміжні результати додаються поверх при відображенні.
  const finalRef = useRef("");

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setError(null);
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) {
          finalRef.current += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      setTranscript((finalRef.current + interim).trimStart());
    };
    recognition.onerror = (e) => {
      setError(e.error === "not-allowed" ? "Microphone access denied" : `Speech error: ${e.error}`);
      setListening(false);
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [lang]);

  const reset = useCallback(() => {
    finalRef.current = "";
    setTranscript("");
    setError(null);
  }, []);

  // Дозволяємо редагувати текст вручну (і синхронізуємо finalRef).
  const setManualTranscript = useCallback((value: string) => {
    finalRef.current = value;
    setTranscript(value);
  }, []);

  // Прибираємо активне розпізнавання при демонтажі.
  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported, listening, transcript, error, start, stop, reset, setManualTranscript };
}
