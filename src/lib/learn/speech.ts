"use client"

type RecognitionResult = { readonly length: number; [index: number]: { transcript: string } }
type RecognitionEvent = { results: { readonly length: number; [index: number]: RecognitionResult } }
type Recognition = {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionClass = new () => Recognition

const recognitionClass = (): RecognitionClass | undefined => {
  const w = window as unknown as Record<string, RecognitionClass | undefined>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export type SpeechMode = "recognise" | "record" | "none"

export function speechMode(): SpeechMode {
  if (recognitionClass()) return "recognise"
  return typeof MediaRecorder !== "undefined" && navigator.mediaDevices ? "record" : "none"
}

export type Heard = { kind: "text"; options: string[] } | { kind: "nothing" } | { kind: "blocked" } | { kind: "failed" }

/** Listens for one German sentence. Call `stop` when the learner taps again. */
export function listen(): { result: Promise<Heard>; stop: () => void } {
  const Class = recognitionClass()
  if (!Class) return { result: Promise.resolve({ kind: "failed" }), stop: () => {} }
  const recognition = new Class()
  recognition.lang = "de-DE"
  recognition.maxAlternatives = 5
  recognition.interimResults = false
  const result = new Promise<Heard>((resolve) => {
    let answer: Heard = { kind: "nothing" }
    const timer = setTimeout(() => recognition.stop(), 9000)
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1]
      answer = { kind: "text", options: Array.from({ length: last.length }, (_, i) => last[i].transcript) }
    }
    recognition.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") answer = { kind: "blocked" }
      else if (error !== "no-speech" && error !== "aborted") answer = { kind: "failed" }
    }
    recognition.onend = () => {
      clearTimeout(timer)
      resolve(answer)
    }
    try {
      recognition.start()
    } catch {
      clearTimeout(timer)
      resolve({ kind: "failed" })
    }
  })
  return { result, stop: () => recognition.stop() }
}

/** Fallback without recognition: record, then compare by ear. The recording never leaves the device. */
export async function record(): Promise<{ result: Promise<string>; stop: () => void } | null> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch {
    return null
  }
  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []
  const result = new Promise<string>((resolve) => {
    recorder.ondataavailable = (event) => chunks.push(event.data)
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      resolve(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })))
    }
  })
  recorder.start()
  const timer = setTimeout(() => recorder.state !== "inactive" && recorder.stop(), 9000)
  return {
    result,
    stop: () => {
      clearTimeout(timer)
      if (recorder.state !== "inactive") recorder.stop()
    },
  }
}
