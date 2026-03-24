import { mkdir } from 'node:fs/promises'
import path from 'node:path'



export function loggerAdap() {

  const timestamp = () => new Date().toISOString().replace(/[:.]/g, '-')
  const safeFileName = (value: string) => value.replace(/[^\w.-]+/g, '_')
  
  
  async function saveLog(
    logDir: string,
    fileBaseName: string,
    command: string,
    stdout: string,
    stderr: string,
    exitCode: number,
  ) {
  
    await mkdir(logDir, { recursive: true })
    const fileName = `${safeFileName(fileBaseName)}_${timestamp()}.log`
    const logPath = path.join(logDir, fileName)
  
    const logLines = [
      `Command: ${command}`,
      `Exit code: ${exitCode}`,
      `Timestamp: ${new Date().toISOString()}`,
      '--- stdout ---',
      stdout,
      '--- stderr ---',
      stderr,
    ].join('\n')
  
    await Bun.write(logPath, logLines)
    return logPath
  }


  return { saveLog }
}

