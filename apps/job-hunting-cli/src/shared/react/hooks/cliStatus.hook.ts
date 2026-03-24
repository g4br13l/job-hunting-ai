import { useCallback, useState } from 'react'



export type CliExecutionStreamT = 'stdout' | 'stderr'

export type CliStatusT = {
  isRunning: boolean
  executionCompleted: boolean
  executionError: string | null
  statusMsg: string
  progressLines: string[]
  summaryLines: string[]
}

type CliStatusHookPropsT = {
  initialStatusMsg?: string
}

type CliStatusHookResT = {
  status: CliStatusT
  resetStatus: () => void
  setStatusMessage: (statusMsg: string) => void
  clearStatusResult: () => void
  startStatus: (statusMsg: string, initialProgressLines?: string[]) => void
  appendProgressLine: (chunk: string, streamType: CliExecutionStreamT) => void
  markCompletedStatus: (statusMsg: string, summaryLines?: string[]) => void
  markErrorStatus: (statusMsg: string, error: string) => void
}


const MAX_PROGRESS_LINES = 20

const makeInitialStatus = (initialStatusMsg = 'Waiting for input...'): CliStatusT => ({
  isRunning: false,
  executionCompleted: false,
  executionError: null,
  statusMsg: initialStatusMsg,
  progressLines: [],
  summaryLines: [],
})

const addChunkLines = (chunk: string, streamType: CliExecutionStreamT) => chunk
  .replace(/\r/g, '')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.length > 0)
  .map((line) => `${streamType === 'stdout' ? '•' : '⚠'} ${line}`)


  
/**
 * Centralized state machine for async CLI execution flows.
 * Use this hook to drive running/completed/error status plus streaming output lines.
 */
export function useCliStatus({
  initialStatusMsg,
}: CliStatusHookPropsT = {}): CliStatusHookResT {

  const [status, setStatus] =
    useState<CliStatusT>(() => makeInitialStatus(initialStatusMsg))

  // Resets status to the initial idle state.
  const resetStatus = useCallback(() => {
    setStatus(makeInitialStatus(initialStatusMsg))
  }, [initialStatusMsg])

  // Updates only the current status message while preserving execution state.
  const setStatusMessage = useCallback((statusMsg: string) => {
    setStatus((prev) => ({ ...prev, statusMsg }))
  }, [])

  // Clears completed/errored run metadata to prepare for a new flow.
  const clearStatusResult = useCallback(() => {
    setStatus((prev) => ({
      ...prev,
      executionCompleted: false,
      executionError: null,
      summaryLines: [],
    }))
  }, [])

  // Starts a new execution and optionally seeds initial progress lines.
  const startStatus = useCallback((statusMsg: string, initialProgressLines: string[] = []) => {
    setStatus({
      isRunning: true,
      executionCompleted: false,
      executionError: null,
      statusMsg,
      progressLines: initialProgressLines,
      summaryLines: [],
    })
  }, [])

  // Parses and appends progress output from stdout/stderr, keeping only the newest lines.
  const appendProgressLine = useCallback((chunk: string, streamType: CliExecutionStreamT) => {
    
    const lines = addChunkLines(chunk, streamType)
    if (lines.length === 0) return

    setStatus((prev) => {
      const next = [...prev.progressLines, ...lines]
      return {
        ...prev,
        progressLines: next.slice(-MAX_PROGRESS_LINES),
      }
    })
  }, [])

  // Finalizes a successful execution and stores completion summary lines.
  const markCompletedStatus = useCallback((statusMsg: string, summaryLines: string[] = []) => {
    setStatus((prev) => ({
      ...prev,
      isRunning: false,
      executionCompleted: true,
      statusMsg,
      summaryLines,
    }))
  }, [])

  // Marks execution as failed and records the failure message.
  const markErrorStatus = useCallback((statusMsg: string, error: string) => {
    setStatus((prev) => ({
      ...prev,
      isRunning: false,
      executionCompleted: false,
      executionError: error,
      statusMsg,
    }))
  }, [])

  return {
    status,
    resetStatus,
    setStatusMessage,
    clearStatusResult,
    startStatus,
    appendProgressLine,
    markCompletedStatus,
    markErrorStatus,
  }
}
