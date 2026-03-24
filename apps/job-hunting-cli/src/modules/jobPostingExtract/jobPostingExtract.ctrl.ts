import type { SpinnerResult } from '@clack/prompts'
import { jobPostingExtractService } from './jobPostingExtract.service'



export const extractionDepth = [
  { value: 'pageOnly', label: 'Extract only a page' } as const,
  { value: 'subpages', label: 'Extract page and subpages' } as const,
]

export type ExtractionDepthItemT = typeof extractionDepth[number]
export type ExtractionDepthValueT = ExtractionDepthItemT['value']



type JobPostingExtractCtrlPropsT = {
  extDepthValue: ExtractionDepthValueT
  url: string
  onProgress?: (msg: string) => void
}


export async function jobPostingExtractCtrl({
  extDepthValue,
  url,
  onProgress,
}: JobPostingExtractCtrlPropsT) {

  const spinner = {
    start: (msg?: string) => onProgress?.(msg ?? 'Starting...'),
    stop: (msg?: string) => onProgress?.(msg ?? 'Done'),
    message: (msg?: string) => onProgress?.(msg ?? ''),
  } as unknown as SpinnerResult

  if (extDepthValue === 'subpages') {
    return await jobPostingExtractService().extractPageAndSubPages(url, spinner)
  }

  const single = await jobPostingExtractService().extractPage(url, spinner)
  return [single]

}
