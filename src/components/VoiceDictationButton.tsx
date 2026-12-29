import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface VoiceDictationButtonProps {
  onFinalTranscript: (text: string) => void;
  onInterimChange?: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  onError?: (message: string) => void;
  resetKey?: string;
}

export const VoiceDictationButton: React.FC<VoiceDictationButtonProps> = ({
  onFinalTranscript,
  onInterimChange,
  onListeningChange,
  onError,
  resetKey,
}) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const callbacksRef = useRef({
    onFinalTranscript,
    onInterimChange,
    onListeningChange,
    onError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onFinalTranscript,
      onInterimChange,
      onListeningChange,
      onError,
    };
  }, [onFinalTranscript, onInterimChange, onListeningChange, onError]);

  const supported = typeof window !== 'undefined' && Boolean(getSpeechRecognitionCtor());

  const stopRecognition = useCallback((mode: 'stop' | 'abort' = 'abort') => {
    const instance = recognitionRef.current;
    recognitionRef.current = null;
    if (instance) {
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      try {
        if (mode === 'abort') {
          instance.abort();
        } else {
          instance.stop();
        }
      } catch {
        // Ignore errors if recognition already stopped
      }
    }
    setIsListening(false);
    callbacksRef.current.onListeningChange?.(false);
    callbacksRef.current.onInterimChange?.('');
  }, []);

  // Stop active dictation cleanly on unmount
  useEffect(() => {
    return () => {
      stopRecognition('abort');
    };
  }, [stopRecognition]);

  // Stop active dictation when switching journal entries to avoid cross-entry writes
  useEffect(() => {
    if (recognitionRef.current) {
      stopRecognition('abort');
    }
  }, [resetKey, stopRecognition]);

  const toggleListening = () => {
    if (!supported) {
      callbacksRef.current.onError?.(
        'Voice dictation is not supported in this browser. Try Chrome, Edge, or Safari.'
      );
      return;
    }

    if (isListening) {
      stopRecognition('stop');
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
        callbacksRef.current.onFinalTranscript(finalText.trim());
      }
      callbacksRef.current.onInterimChange?.(interim.trim());
    };

    recognition.onerror = (event) => {
      recognitionRef.current = null;
      setIsListening(false);
      callbacksRef.current.onListeningChange?.(false);
      callbacksRef.current.onInterimChange?.('');

      switch (event.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          callbacksRef.current.onError?.(
            'Microphone permission denied. Please allow microphone access to dictate.'
          );
          break;
        case 'audio-capture':
          callbacksRef.current.onError?.(
            'No microphone was found. Check your audio input device and try again.'
          );
          break;
        case 'no-speech':
          callbacksRef.current.onError?.(
            'No speech was detected. Click Dictate when you are ready to speak.'
          );
          break;
        case 'network':
          callbacksRef.current.onError?.(
            'Speech recognition needs a working network connection in this browser.'
          );
          break;
        case 'aborted':
          break;
        default:
          callbacksRef.current.onError?.('Voice dictation stopped unexpectedly.');
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      callbacksRef.current.onListeningChange?.(false);
      callbacksRef.current.onInterimChange?.('');
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      callbacksRef.current.onListeningChange?.(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      callbacksRef.current.onListeningChange?.(false);
      callbacksRef.current.onError?.('Could not start microphone dictation.');
    }
  };

  return (
    <button
      type="button"
      onClick={toggleListening}
      aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
      aria-pressed={isListening}
      title={
        supported
          ? isListening
            ? 'Stop voice dictation'
            : 'Voice dictation (real-time speech-to-text)'
          : 'Voice dictation unavailable in this browser'
      }
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
        isListening
          ? 'bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400'
          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'
      }`}
    >
      {isListening ? (
        <>
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <MicOff className="w-4 h-4" />
        </>
      ) : (
        <Mic className="w-4 h-4" />
      )}
      <span className="hidden sm:inline">{isListening ? 'Stop' : 'Dictate'}</span>
    </button>
  );
};
