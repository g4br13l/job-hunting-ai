import { consoleStreamAdap, loggerAdap, makeErrRes, makeOkRes, normalizeFilePath } from '@repo/infra/all'
import path from 'node:path'
import { envConfig } from '../../../../../envConfig'
import { terminalCommands } from './scripts/terminalCommands'
import { file, spawn, write } from 'bun'



function secToSrtTimestamp(sec: number) {
  const clamped = Math.max(0, sec)
  const totalMs = Math.round(clamped * 1000)
  const h = Math.floor(totalMs / 3600000)
  const m = Math.floor((totalMs % 3600000) / 60000)
  const s = Math.floor((totalMs % 60000) / 1000)
  const ms = totalMs % 1000
  return (
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},` +
    `${String(ms).padStart(3, '0')}`
  )
}



export function videoToTextService() {
  
  const tCommands = terminalCommands()
  const cStream = consoleStreamAdap()
  const logger = loggerAdap()

  const errorRes = (message: string, details?: string) =>
    makeErrRes({}, 'videoToAudioMonoErrorRes', [{ name: message, msg: details }])

  const okRes = (outputFile: string, stdout: string) =>
    makeOkRes({ outputFile, stdout }, 'videoToAudioMonoOkRes')

  function validateVideoExtension(videoFullPath: string): string | undefined {

    const VIDEO_CONTAINER_EXTENSIONS = new Set([
      '.3gp', '.avi', '.flv', '.m4v', '.mkv', '.mov', '.mp4', '.mpeg', '.mpg', '.webm', '.wmv',
    ])

    const AUDIO_ONLY_EXTENSIONS = new Set([
      '.aac', '.aiff', '.ape', '.flac', '.m4a', '.mp3', '.ogg', '.opus', '.wav', '.wma',
    ])

    const ext = path.extname(videoFullPath).toLowerCase()
    if (ext.length === 0) {
      return (
        'The path has no file extension. Use a video file with a known extension ' +
        '(e.g. .mp4, .mov, .mkv).'
      )
    }
    if (AUDIO_ONLY_EXTENSIONS.has(ext)) {
      return (
        `This path looks like an audio file (${ext}), not a video. ` +
        'Pick a video container (.mp4, .mov, .mkv, …). If you only have audio, ' +
        'mux it into a video file first, or use a different tool for raw audio.'
      )
    }
    if (!VIDEO_CONTAINER_EXTENSIONS.has(ext)) {
      return (
        `Unsupported extension ${ext}. Use one of: ` +
        `${[...VIDEO_CONTAINER_EXTENSIONS].sort().join(', ')}. ` +
        'If the file is video in another container, convert or rename to a supported type.'
      )
    }
    return undefined
  }


  type GenerateAudioFromVideoPropsT = {
    videoFullPath: string
    onStdout?: (value: string) => void
    onStderr?: (value: string) => void
  }

  async function videoToAudioMono({
    videoFullPath,
    onStdout,
    onStderr,
  }: GenerateAudioFromVideoPropsT) {
    try {

      videoFullPath = videoFullPath.replaceAll('\\', '/').trim()

      if (videoFullPath.length === 0) {
        return errorRes('videoFullPath cannot be empty')
      }

      const videoFileExists = await file(videoFullPath).exists()
      if (!videoFileExists) {
        return errorRes('Input video file does not exist', videoFullPath)
      }

      const extensionMessage = validateVideoExtension(videoFullPath)
      if (extensionMessage) {
        return errorRes('Invalid input file type', extensionMessage)
      }

      const { dir: videoPath, name: videoName } = path.parse(videoFullPath)
      const outputFile = `${videoPath}/${videoName}_audio_mono_16kHz.wav`
      const ffmpegCommand = tCommands.makeFfmpegVideoToAudioCommand(videoFullPath, outputFile)

      const ffmpegProc = spawn({ cmd: ffmpegCommand, stdout: 'pipe', stderr: 'pipe' })

      const [stdout, stderr] =
        await cStream.getProcOutput(ffmpegProc.stdout, ffmpegProc.stderr, onStdout, onStderr)

      const exitCode = await ffmpegProc.exited
      const ffmpegLogDir = path.join(process.cwd(), '.logs', 'ffmpeg-logs')
      await logger.saveLog(
        ffmpegLogDir,
        `${videoName}-ffmpeg`, 
        ffmpegCommand.join(' '),
        stdout, 
        stderr, 
        exitCode,
      )

      if (exitCode !== 0) {
        return errorRes(`ffmpeg exited with code ${exitCode}`, stderr)
      }
      if (videoName.length === 0 || !(await file(outputFile).exists())) {
        return errorRes('ffmpeg finished but output audio file was not created', outputFile)
      }

      return okRes(outputFile, stdout)
    }
    catch (err) {
      return errorRes(
        'Unexpected error while converting video to audio ',
        err instanceof Error ? err.message : 'Unknown error',
      )
    }
  }


  type TranscribeDiarizePropsT = {
    audioMonoFullPath: string
    outputDir?: string
    outputFileBaseName?: string
    onStdout?: (value: string) => void
    onStderr?: (value: string) => void
  }

  async function transcribeDiarize({
    audioMonoFullPath,
    outputDir,
    outputFileBaseName,
    onStdout,
    onStderr,
  }: TranscribeDiarizePropsT) {

    const { filePath: inpAudioFullPath, dir: inpAudioDir, name: inpAudioFileName } =
      normalizeFilePath(audioMonoFullPath)
    
    const [outAudioPath, outFileBaseName] = [
      outputDir || inpAudioDir,
      outputFileBaseName || inpAudioFileName,
    ]
    
    const transcriptPath = path.join(outAudioPath, `${outFileBaseName}_transcribed_diarized.json`)
    const hfToken = envConfig.HUGGING_FACE_TOKEN
    const fastWhisperCommand =
      tCommands.makeFastWhisperCommand(inpAudioFullPath, transcriptPath, hfToken)

    const whisperProc = spawn({
      cmd: fastWhisperCommand, stdout: 'pipe', stderr: 'pipe',
    })

    const [stdout, stderr] =
      await cStream.getProcOutput(whisperProc.stdout, whisperProc.stderr, onStdout, onStderr)

    const exitCode = await whisperProc.exited
    const terminalOutput = `${stdout}\n${stderr}`.trim()
    const fastWhisperLogDir = path.join(process.cwd(), '.logs', 'fast-whisper-Logs')
    await logger.saveLog(
      fastWhisperLogDir,
      `${outFileBaseName}-insanely-fast-whisper`,
      fastWhisperCommand.join(' '),
      stdout,
      stderr,
      exitCode,
    )

    if (exitCode !== 0 || !(await file(transcriptPath).exists())) {
      return makeErrRes({}, 'videoToTextErrRes', [
        {
          name: `insanely-fast-whisper exited with code ${exitCode}`,
          msg: terminalOutput || 'No output from command',
        },
      ])
    }

    return makeOkRes({
      audioFile: inpAudioFullPath,
      OutputTranscriptFile: transcriptPath,
      stdout: terminalOutput,
    }, 'videoToTextOkRes')
  }



  type TranscriptDataChunkT = {
    timestamp: [number, number | null]
    text: string
  }

  type TranscriptDataSpeakersT = {
    speaker: string
  } & TranscriptDataChunkT

  type TranscriptJsonDataT = {
    speakers: TranscriptDataSpeakersT[]
    chunks: TranscriptDataChunkT[]
  }

  type FormatTranscriptionPropsT = {
    transcriptionFullPath: string
    onStdout?: (value: string) => void
  }

  async function formatTranscription({
    transcriptionFullPath,
    onStdout,
  }: FormatTranscriptionPropsT) {
    try {

      onStdout?.('Format transcription started...')

      const {
        filePath: transcriptFullPath,
        dir: transcriptFullDir,
        name: transcriptFileName,
      } = normalizeFilePath(transcriptionFullPath)

      const outputFilePath =
        path.join(transcriptFullDir, `${transcriptFileName}_formatted.srt`)
      const transcriptFile = file(transcriptFullPath)

      if (!(await transcriptFile.exists())) {
        return errorRes('Input transcription JSON file does not exist', transcriptionFullPath)
      }
      const transcriptJsonData: TranscriptJsonDataT = await transcriptFile.json()
      let srtBody = ''
      onStdout?.('Formatting as SubRip (.srt)...')

      const segments = transcriptJsonData.speakers
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        if (seg == null) continue
        const startSec = seg.timestamp[0]
        let endSec = seg.timestamp[1]
        if (endSec == null) {
          const nextSeg = segments[i + 1]
          endSec = nextSeg != null ? nextSeg.timestamp[0] : startSec + 2
        }
        if (endSec <= startSec) {
          endSec = startSec + 0.2
        }
        const line = `${seg.speaker}: ${seg.text.trim()}`
        srtBody +=
          `${i + 1}\n` +
          `${secToSrtTimestamp(startSec)} --> ${secToSrtTimestamp(endSec)}\n` +
          `${line}\n\n`
      }

      await write(outputFilePath, srtBody)
      return okRes(outputFilePath, '')
    }
    catch (err) {
      return errorRes(
        'Unexpected error while formatting the json file with the transcription',
        err instanceof Error ? err.message : 'Unknown error',
      )
    }
  }



  return { videoToAudioMono, transcribeDiarize, formatTranscription }
}


// type VideoToTextServiceResT = ReturnType<typeof videoToTextService>
// export type VideoToAudioMonoResT = ReturnType<VideoToTextServiceResT['videoToAudioMono']>
