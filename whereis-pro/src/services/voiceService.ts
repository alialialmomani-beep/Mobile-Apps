import { v4 as uuid } from 'uuid'
import type { ItemLog, SpeechRecognitionInstance } from '../types'

const LOCATION_KEYWORDS = ['in', 'on', 'at', 'inside', 'near', 'by', 'into']

export interface VoiceParsingResult {
  item?: string
  location?: string
}

export interface VoiceListener {
  onResult: (transcript: string, isFinal: boolean) => void
  onError?: (message: string) => void
}

class VoiceService {
  private recognition: SpeechRecognitionInstance | null = null

  private getRecognition(): SpeechRecognitionInstance | null {
    if (this.recognition) return this.recognition

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition || undefined

    if (!SpeechRecognition) {
      return null
    }

    this.recognition = new SpeechRecognition()
    this.recognition.lang = 'en-US'
    this.recognition.continuous = false
    this.recognition.interimResults = true

    return this.recognition
  }

  startListening(listener: VoiceListener) {
    const recognition = this.getRecognition()

    if (!recognition) {
      listener.onError?.('Speech recognition is not supported on this device')
      return () => {}
    }

    type RecognitionResult = {
      0: { transcript: string }
      isFinal: boolean
    }

    type RecognitionEvent = Event & {
      results: ArrayLike<RecognitionResult>
    }

    recognition.onresult = (event: Event) => {
      const speechEvent = event as RecognitionEvent
      const transcript = Array.from(speechEvent.results)
        .map((result) => result[0]?.transcript || '')
        .join(' ')
        .trim()

      const lastResult = speechEvent.results[speechEvent.results.length - 1]
      listener.onResult(transcript, Boolean(lastResult?.isFinal))
    }

    recognition.onerror = (event: Event) => {
      const errorEvent = event as Event & { error?: string; message?: string }
      listener.onError?.(errorEvent.error || errorEvent.message || 'Voice recognition error')
    }

    recognition.start()

    return () => {
      recognition.stop()
    }
  }

  parseVoiceInput(transcript: string): VoiceParsingResult {
    const sanitized = transcript.toLowerCase()
    const tokens = sanitized.split(/\s+/)

    let locationIndex = -1
    tokens.forEach((token, index) => {
      if (locationIndex === -1 && LOCATION_KEYWORDS.includes(token)) {
        locationIndex = index
      }
    })

    if (locationIndex === -1 || locationIndex === tokens.length - 1) {
      return { item: sanitized.trim() }
    }

    const item = tokens.slice(0, locationIndex).join(' ').trim()
    const location = tokens.slice(locationIndex + 1).join(' ').trim()

    return {
      item,
      location,
    }
  }

  buildLog(transcript: string, fallbackLocation = 'unknown'): ItemLog {
    const { item, location } = this.parseVoiceInput(transcript)

    return {
      id: uuid(),
      item: (item || transcript || 'unknown item').trim(),
      location: (location || fallbackLocation).trim(),
      timestamp: new Date().toISOString(),
      source: 'voice',
      confidence: 1,
    }
  }
}

export const voiceService = new VoiceService()
