import { isErrRes, makeOkRes } from '@repo/infra/all'
import type { ItemT } from '../../cli/components/ui/selectField'
import { videoToTextService } from './videoToText.service'



export const conversionTypes = [
  { value: 'transcription-diarize', label: 'Transcription and diarize' },
  // { value: 'transcription-diarize-summarize', label: 'Transcription, diarize and summarize' },
] as const satisfies ItemT<string>[]

export type ConversionTypeT = typeof conversionTypes[number]
export type ConversionTypeNameT = ConversionTypeT['value']


type VideoToTextCtrlPropsT = {
  // modelFullPath: string
  // conversionTypeName: ConversionTypeNameT
  videoFullPath: string
  summarizeSkillPath?: string
  onStdout?: (value: string) => void
  onStderr?: (value: string) => void
}


export function videoToTextCtrl() {

  const videoToTextServiceFn = videoToTextService()


  async function transcribeDiarize({
    videoFullPath,
    onStdout,
    onStderr,
  }: Omit<VideoToTextCtrlPropsT, 'summarizeSkillPath'>) {

    const genAudioRes =
      await videoToTextServiceFn.videoToAudioMono({ videoFullPath, onStdout, onStderr })
    
    if (isErrRes(genAudioRes)) return genAudioRes
  
    const transcriptionRes = await videoToTextServiceFn.transcribeDiarize({
      audioMonoFullPath: genAudioRes.value.outputFile,
      onStdout,
      onStderr,
    })
    if (isErrRes(transcriptionRes)) return transcriptionRes

    const formatRes = await videoToTextServiceFn.formatTranscription({
      transcriptionFullPath: transcriptionRes.value.OutputTranscriptFile,
      onStdout,
    })
    if (isErrRes(formatRes)) return formatRes

    return makeOkRes(
      {
        ...transcriptionRes.value,
        OutputFormattedFile: formatRes.value.outputFile,
      },
      'videoToTextOkRes',
    )
  }


  return { transcribeDiarize }
}

type VideoToTextCtrlResT = ReturnType<typeof videoToTextCtrl>
export type TranscribeDiarizeResT = ReturnType<VideoToTextCtrlResT['transcribeDiarize']>



// const res = await videoToTextCtrl({
//   modelFullPath:
//     'C:/ai/models/ggml-large-v3-turbo.bin',
//   videoFullPath:
//     String.raw`C:\Users\gabriel.lima\Videos\Captures\ApowerRec\job-interviews-2026\allanta-interview-with-elena-gutierrez\allanta-interview-with-elena-gutierrez.mp4`,
//   conversionTypeName:
//     'transcription',
  
  
// })

// console.log('res: ', res)
