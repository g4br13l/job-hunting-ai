import { isErrRes } from '@repo/infra/all'
import { Box } from 'ink'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { envConfig } from '../../../../../envConfig'
import {
  CliStatus,
} from '../../cli/components/cliStatus'
import type { CliLayoutContextT } from '../../cli/components/layout/layout.cli'
import { ReadOnlyField } from '../../cli/components/ui/readOnlyField'
import { SelectField } from '../../cli/components/ui/selectField'
import { TextField } from '../../cli/components/ui/textField'
import { useCliStatus } from '../../shared/react/hooks/cliStatus.hook'
import { conversionTypes, videoToTextCtrl, type ConversionTypeNameT, type TranscribeDiarizeResT } from './videoToText.ctrl'



type VideoToTextFlowStepT =
  | 'getVideoPath'
  | 'getConversionType'
  | 'getSummarizeSkillPath'
  | 'done'

const defaultWhisperModelPath = envConfig.WHISPER_MODEL_PATH

const requiresSummarizeSkill = (conversionTypeName?: ConversionTypeNameT) =>
  conversionTypeName?.includes('summarize') ?? false


type ErrEntryT = { name?: string, msg?: string }


function formatFirstErrResForUser(errors: ErrEntryT[] | undefined): string {
  const first = errors?.[0]
  if (!first) return 'Video to text conversion failed'
  const name = (first.name ?? '').trim()
  const msg = (first.msg ?? '').trim()
  if (!name && !msg) return 'Video to text conversion failed'
  if (!msg) return name
  if (!name) return msg
  const msgLooksLikeNoise =
    msg.length <= 4 && /^[^a-zA-Z0-9]*$/.test(msg)
  if (msgLooksLikeNoise) return name
  return `${name}: ${msg}`
}



export function VideoToTextCli() {

  const [videoPathInput, setVideoPathInput] = useState('')
  const [conversionTypeInput, setConversionTypeInput] = useState<ConversionTypeNameT>()
  const [summarizeSkillPathInput, setSummarizeSkillPathInput] = useState('')
  const [shouldRunConversion, setShouldRunConversion] = useState(false)
  const [flowStep, setFlowStep] = useState<VideoToTextFlowStepT>('getVideoPath')
  const {
    status,
    setStatusMessage,
    clearStatusResult,
    startStatus,
    appendProgressLine,
    markCompletedStatus,
    markErrorStatus,
  } = useCliStatus()

  const { focusArea } = useOutletContext<CliLayoutContextT>()

  const selectedConversionType = conversionTypes.find((item) => item.value === conversionTypeInput)
  const hasSummarizeSkill = requiresSummarizeSkill(conversionTypeInput)

  const handleSetVideoPath = (value: string) => {
    const [firstChar, lastChar] = [value[0], value[value.length - 1]]
    if (firstChar === '"' && lastChar === '"') value = value.slice(1, -1)
    setVideoPathInput(value)
    setShouldRunConversion(false)
    clearStatusResult()
    setStatusMessage('Video path captured.')
    setFlowStep('getConversionType')
  }

  const handleSetConversionType = (value: ConversionTypeNameT) => {
    setConversionTypeInput(value)
    setShouldRunConversion(false)
    clearStatusResult()
    setStatusMessage('Conversion type selected.')
    if (requiresSummarizeSkill(value)) {
      setFlowStep('getSummarizeSkillPath')
      return
    }
    setFlowStep('done')
    setShouldRunConversion(true)
  }

  const handleSetSummarizeSkillPath = (value: string) => {
    setSummarizeSkillPathInput(value)
    clearStatusResult()
    setStatusMessage('Summarize skill path captured.')
    setFlowStep('done')
    setShouldRunConversion(true)
  }


  useEffect(() => {

    if (!shouldRunConversion || !conversionTypeInput) return
    let isMounted = true

    
    const reportStatus = (conversionRes: Awaited<TranscribeDiarizeResT>) => {

      if (!isMounted) return
      appendProgressLine('Running transcription/diarization...', 'stdout')

      if (isErrRes(conversionRes)) {
        markErrorStatus(
          'Video to text conversion failed.',
          formatFirstErrResForUser(conversionRes._brand.errors),
        )
        return
      }
      if (!isMounted) return

      const summaryLines: string[] = [
        `• Video: ${videoPathInput}`,
        `• Conversion: ${selectedConversionType?.label ?? conversionTypeInput}`,
      ]
      if (conversionRes.value.OutputTranscriptFile) {
        summaryLines.push(`• Transcript: ${conversionRes.value.OutputTranscriptFile}`)
      }
      if (
        'OutputFormattedFile' in conversionRes.value &&
        conversionRes.value.OutputFormattedFile
      ) {
        summaryLines.push(`• Formatted: ${conversionRes.value.OutputFormattedFile}`)
      }
      if (hasSummarizeSkill && summarizeSkillPathInput) {
        summaryLines.push(`• Skill: ${summarizeSkillPathInput}`)
      }

      markCompletedStatus('Video to text conversion finished.', summaryLines)
    }


    const runConversion = async () => {
      try {

        startStatus('Running video to text conversion...', [
          '• Starting conversion...',
          '• Running ffmpeg to extract mono audio...',
        ])

        const videoToTextCtrlFn = videoToTextCtrl()

        const activeMode = selectedConversionType?.label ?? conversionTypeInput
        startStatus(`Running ${activeMode}...`, [
          '• Starting conversion...',
          `• Conversion mode: ${activeMode}`,
          '• Running ffmpeg to extract mono audio...',
        ])

        if (conversionTypeInput === 'transcription-diarize') {
          const conversionRes = await videoToTextCtrlFn.transcribeDiarize({
            videoFullPath: videoPathInput,
            onStdout: (chunk) => {
              if (isMounted) appendProgressLine(chunk, 'stdout')
            },
            onStderr: (chunk) => {
              if (isMounted) appendProgressLine(chunk, 'stderr')
            },
          })
          reportStatus(conversionRes)
          return
        }
        markErrorStatus(
          'Video to text conversion failed.',
          `Conversion mode not supported yet: ${conversionTypeInput}`,
        )

      }
      catch (err) {
        if (!isMounted) return
        markErrorStatus(
          'Video to text conversion failed.',
          err instanceof Error ? err.message : 'Video to text conversion failed',
        )
      }
    }

    void runConversion()

    return () => {
      isMounted = false
    }
  }, [
    appendProgressLine,
    conversionTypeInput,
    shouldRunConversion,
    markCompletedStatus,
    markErrorStatus,
    hasSummarizeSkill,
    startStatus,
    selectedConversionType,
    summarizeSkillPathInput,
    videoPathInput,
  ])


  return (

    <Box flexDirection="column" width="100%" paddingX={4} rowGap={1}>

      <ReadOnlyField
        label="Whisper model"
        value={defaultWhisperModelPath}
      />

      <TextField
        label="Video path"
        valueFilled={videoPathInput}
        onSubmitFn={handleSetVideoPath}
        isFocused={focusArea === 'content' && flowStep === 'getVideoPath'}
      />

      <SelectField
        label="Conversion type"
        items={[...conversionTypes]}
        onSelectFn={(item) => handleSetConversionType(item.value)}
        isFocused={focusArea === 'content' && flowStep === 'getConversionType'}
        valueFilled={conversionTypeInput}
      />

      {requiresSummarizeSkill(conversionTypeInput) && (
        <TextField
          label="Summarize skill path"
          valueFilled={summarizeSkillPathInput}
          onSubmitFn={handleSetSummarizeSkillPath}
          isFocused={focusArea === 'content' && flowStep === 'getSummarizeSkillPath'}
        />
      )}

      <Box
        borderStyle="round"
        borderColor="gray"
        paddingX={1}
        height={10}
        overflow="hidden"
        width="100%"
        minWidth={0}
        flexDirection="column"
      >
        <CliStatus status={status} />
      </Box>

    </Box>

  )
}
