import type { VoiceCommandResult } from '@/types'

type ResultHandler = (payload: VoiceCommandResult) => void
type ErrorHandler = (error: string) => void

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

type SpeechRecognitionResultAlternative = {
  transcript: string
  confidence: number
}

type SpeechRecognitionEventPayload = {
  results: {
    length: number
    [index: number]: {
      length: number
      [index: number]: SpeechRecognitionResultAlternative
    }
  }
}

type SpeechRecognitionInstance = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  onresult: ((event: SpeechRecognitionEventPayload) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

const getRecognitionInstance = () => {
  if (typeof window === 'undefined') return null
  const globalWindow = window as Window &
    typeof globalThis & {
      webkitSpeechRecognition?: SpeechRecognitionConstructor
      SpeechRecognition?: SpeechRecognitionConstructor
    }
  const Constructor =
    globalWindow.SpeechRecognition || globalWindow.webkitSpeechRecognition

  if (!Constructor) return null
  return new Constructor()
}

class VoiceService {
  private recognition: SpeechRecognitionInstance | null = null
  private listening = false

  isSupported() {
    return typeof window !== 'undefined' && !!getRecognitionInstance()
  }

  stop() {
    if (this.recognition && this.listening) {
      this.recognition.stop()
      this.listening = false
    }
  }

  start(
    onResult: ResultHandler,
    onError?: ErrorHandler,
    options: { lang?: string; continuous?: boolean } = {},
  ) {
    if (!this.isSupported()) {
      onError?.('Speech recognition not supported on this device/browser.')
      return
    }

    this.recognition = getRecognitionInstance()
    if (!this.recognition) {
      onError?.('Unable to start speech recognition.')
      return
    }

    this.recognition.lang = options.lang ?? 'en-US'
    this.recognition.continuous = options.continuous ?? false
    this.recognition.interimResults = false
    this.recognition.maxAlternatives = 1

    this.recognition.onstart = () => {
      this.listening = true
    }

    this.recognition.onerror = (event) => {
      this.listening = false
      onError?.(event.error)
    }

    this.recognition.onresult = (event) => {
      const latestIndex = event.results.length - 1
      const alternatives = event.results[latestIndex]
      const best = alternatives?.[0]
      if (!best) return
      onResult({
        transcript: best.transcript.trim(),
        confidence: best.confidence,
      })
    }

    this.recognition.onend = () => {
      this.listening = false
    }

    this.recognition.start()
  }
}

export const voiceService = new VoiceService()
