import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'



type SaveFilePropsT<T extends string> = {
  content: T
  dir: string
  fileName: string
  extension?: 'json' | 'txt'
}


export async function saveFile<T extends string>({
  content,
  dir,
  fileName,
  extension = 'json',
}: SaveFilePropsT<T>) {

  const now = new Date()
  const dateTime = now.toISOString().replace(/[:.]/g, '-')
  const filePath = `${dir}/${fileName}-${dateTime}.${extension}`
  await mkdir(dir, { recursive: true })
  await writeFile(filePath, content, 'utf8')
  return content
}


export function jsonToString(json: object) {
  return JSON.stringify(json, null, 2)
}


export function normalizeFilePath(filePath: string) {

  filePath = filePath.replaceAll('\\', '/').trim()
  const { dir, name, base, ext, root } = path.parse(filePath)
  return { filePath, dir, name, base, ext, root }
}
