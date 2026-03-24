import { Box, Text } from 'ink'
import Spinner from 'ink-spinner'
import type { ReactNode } from 'react'
import type { CliStatusT } from '../../shared/react/hooks/cliStatus.hook'


/** Fits under title + spinner row inside a ~10-line-tall status panel (with border). */
const MAX_PROGRESS_LINES = 6

/** Success summaries: keep last N one-line rows. */
const MAX_SUMMARY_LINES = 6


type CliStatusPropsT = {
  status: CliStatusT
  statusTitle?: string
  showSummary?: (summaryLines: string[]) => ReactNode
}


export const CliStatus = ({
  status,
  statusTitle = 'Execution status:',
  showSummary,
}: CliStatusPropsT) => {

  const summaryLinesVisible = status.summaryLines.slice(-MAX_SUMMARY_LINES)

  const summary = summaryLinesVisible.length > 0
    ? (
      <Box flexDirection="column">
        {summaryLinesVisible.map((line, index) => (
          <Text key={`${line}-${index}`} dimColor wrap="truncate-end">
            {line}
          </Text>
        ))}
      </Box>
    )
    : null

  const progressLinesVisible = status.progressLines.slice(-MAX_PROGRESS_LINES)

  return (

    <Box
      flexDirection="column"
      height="100%"
      width="100%"
      minWidth={0}
      overflow="hidden"
    >

      <Text wrap="truncate-end">{statusTitle}</Text>

      {status.isRunning && (
        <Box flexDirection="column">
          <Text color="cyan" wrap="truncate-end">
            <Spinner type="dots12" /> {status.statusMsg}
          </Text>
          {progressLinesVisible.length > 0 && (
            <Box flexDirection="column">
              {progressLinesVisible.map((line, index) => (
                <Text key={`${line}-${index}`} dimColor wrap="truncate-end">
                  {line}
                </Text>
              ))}
            </Box>
          )}
        </Box>
      )}

      {!status.isRunning && status.executionCompleted && (
        <Box flexDirection="column">
          <Text color="green" wrap="truncate-end">✓ {status.statusMsg}</Text>
          {showSummary ? showSummary(summaryLinesVisible) : summary}
        </Box>
      )}

      {!status.isRunning && !status.executionCompleted && !status.executionError && (
        <Text dimColor wrap="truncate-end">{status.statusMsg}</Text>
      )}

      {status.executionError && (
        <Box flexDirection="column" width="100%" overflow="hidden">
          <Text color="red" wrap="wrap">
            ✗ {status.executionError}
          </Text>
        </Box>
      )}

    </Box>

  )
}
