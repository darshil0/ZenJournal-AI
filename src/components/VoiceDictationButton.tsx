import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface VoiceDictationButtonProps {
  onFinalTranscript: (text: string) => void;
  onInterimChange?: (text: string) => void;
  onError?: (message: string) => void;
}

export const VoiceDictationButton: React.FC<VoiceDictationButtonProps> = ({
  onFinalTranscript,
  onInterimChange,
  onError,
}) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = typeof window !== 'undefined' && Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleListening = () => {
    if (!supported) {
      onError?.('Voice dictation is not supported in this browser. Try Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      onInterimChange?.('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const piece = result[0]?.transcript || '';
        if (result.isFinal) {
          finalText += piece;
        } else {
          interim += piece;
        }
      }
      if (finalText.trim()) {
        onFinalTranscript(finalText.trim());
      }
      onInterimChange?.(interim.trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      onInterimChange?.('');
      if (event.error === 'not-allowed') {
        onError?.('Microphone permission denied. Please allow access to dictate.');
      } else if (event.error !== 'aborted') {
        onError?.('Voice dictation stopped unexpectedly.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      onInterimChange?.('');
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      onError?.('Could not start microphone dictation.');
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListening}
      aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
      title={
        supported
          ? isListening
            ? 'Stop voice dictation'
            : 'Voice dictation (speech-to-text)'
          : 'Voice dictation unavailable in this browser'
      }
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
        isListening
          ? 'bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400'
          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'
      }`}
    >
      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      <span className="hidden sm:inline">{isListening ? 'Stop' : 'Dictate'}</span>
    </button>
  );
};
