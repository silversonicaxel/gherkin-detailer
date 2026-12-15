import * as fs from 'fs'
import * as path from 'path'
import * as util from 'util'

export class Reader {
  private readDirAsync: (path: string) => Promise<string[]>
  private statAsync: (path: string) => Promise<fs.Stats>
  private realPathAsync: (path: string) => Promise<string>
  private readFileAsync: (path: string, options: { encoding: BufferEncoding; flag?: string }) => Promise<string>
  private foldersToExlcude: string[] = ['node_modules', 'dist', '.git']
  private extensionToRead = '.feature'

  constructor() {
    this.readDirAsync = util.promisify(fs.readdir)
    this.statAsync = util.promisify(fs.stat)
    this.realPathAsync = util.promisify(fs.realpath)
    this.readFileAsync = util.promisify(fs.readFile)
  }

  async readFeatureFilesFromFolder(
    folder: string,
    onReadFilesFromFolder: ((readError: Error | null, readFiles: string[]) => void)
  ): Promise<void> {
    let results: string[]

    try {
      results = await this.collectFeatureFiles(folder, new Set<string>())
    } catch (readFeatureFilesFromFolderError) {
      if (readFeatureFilesFromFolderError instanceof Error) {
        onReadFilesFromFolder(readFeatureFilesFromFolderError, [])
      } else {
        onReadFilesFromFolder(new Error('Unknown error in readFeatureFilesFromFolder'), [])
      }
      return
    }

    onReadFilesFromFolder(null, results.sort())
  }

  // Throws only if `folder` itself cannot be read: entries that cannot be read below it
  // (broken symlinks, missing permissions) are skipped.
  // Each folder is read once, by its real path, so symlinks that loop back to a parent are not followed again.
  private async collectFeatureFiles(folder: string, readFolders: Set<string>): Promise<string[]> {
    const realFolder = await this.realPathAsync(folder)
    if (readFolders.has(realFolder)) {
      return []
    }
    readFolders.add(realFolder)

    const readFilesList: string[] = await this.readDirAsync(folder)

    const readFilesPerEntry = await Promise.all(
      readFilesList.map(async(baseNameReadFile: string): Promise<string[]> => {
        const readFile = path.resolve(folder, baseNameReadFile)

        let stat: fs.Stats
        try {
          stat = await this.statAsync(readFile)
        } catch {
          return []
        }

        if (stat.isDirectory()) {
          if (this.foldersToExlcude.includes(baseNameReadFile)) {
            return []
          }

          try {
            return await this.collectFeatureFiles(readFile, readFolders)
          } catch {
            return []
          }
        }

        return readFile.endsWith(this.extensionToRead) ? [readFile] : []
      })
    )

    return readFilesPerEntry.flat()
  }

  async readContentFeatureFile(file: string): Promise<string> {
    try {
      return await this.readFileAsync(file, { encoding: 'utf8' })

    } catch {
      return ''
    }
  }

  getRowsFeatureFile(contentFile: string): string[] {
    let rowsFile = contentFile.split('\n')
    rowsFile = rowsFile
      .map(row => row.trim())
      .filter(row => !(row === ''))

    return rowsFile
  }
}
