import { expect } from 'chai'
import * as fs from 'fs'
import * as util from 'util'
import * as path from 'path'
import * as os from 'os'
import { spy, assert } from 'sinon'
import { Reader } from './reader'

describe('#Reader', () => {
  let reader: Reader
  let executeWhenRead: () => void

  beforeEach(() => {
    reader = new Reader()
  })

  describe('#constructor', () => {
    it('should call promisify', async () => {
      expect(util).to.respondTo('promisify')
    })
  })

  describe('#readFeatureFilesFromFolder', () => {
    beforeEach(() => {
      executeWhenRead = () => { }
    })

    it('should read the initial folder', async () => {
      await reader.readFeatureFilesFromFolder('./fixtures/', executeWhenRead)

      expect(reader).to.respondTo('readDirAsync')
      expect(fs).to.respondTo('readdir')
    })

    it('should read folders recursively', async () => {
      await reader.readFeatureFilesFromFolder('./fixtures/', executeWhenRead)

      expect(path).to.respondTo('resolve')
      expect(reader).to.respondTo('statAsync')
      expect(reader).to.respondTo('readFeatureFilesFromFolder')
    })

    it('should manage error without thrown exception if folders does not exist', async () => {
      let readFeatureFilesFromFolderError

      try {
        await reader.readFeatureFilesFromFolder('./not-existing-folder', executeWhenRead)
      } catch (error) {
        readFeatureFilesFromFolderError = error
      }

      expect(readFeatureFilesFromFolderError).to.equal(undefined)
    })

    describe('with a project tree', () => {
      let projectFolder: string

      const createFile = (relativePath: string): void => {
        const filePath = path.join(projectFolder, relativePath)
        fs.mkdirSync(path.dirname(filePath), { recursive: true })
        fs.writeFileSync(filePath, 'Feature: f')
      }

      beforeEach(() => {
        projectFolder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gherkin-detailer-reader-')))

        createFile('zeta.feature')
        createFile('alpha.feature')
        createFile('sub/beta.feature')
        createFile('sub/deeper/gamma.feature')
        createFile('notes.feature.bak')
        createFile('readme.md')
        createFile('node_modules/pkg/hidden.feature')
        createFile('dist/ignored.feature')
        createFile('.git/ignored.feature')
        createFile('sub/node_modules/nested-hidden.feature')

        fs.symlinkSync(path.join(projectFolder, 'missing-target'), path.join(projectFolder, 'broken-link'))
        fs.symlinkSync(
          path.join(projectFolder, 'missing-target'),
          path.join(projectFolder, 'node_modules/pkg/broken-link')
        )
      })

      afterEach(() => {
        fs.rmSync(projectFolder, { recursive: true, force: true })
      })

      it('should return only .feature files, sorted, skipping excluded folders and broken symlinks', async () => {
        const onReadFilesFromFolder = spy()

        await reader.readFeatureFilesFromFolder(projectFolder, onReadFilesFromFolder)

        assert.calledOnceWithExactly(onReadFilesFromFolder, null, [
          path.join(projectFolder, 'alpha.feature'),
          path.join(projectFolder, 'sub/beta.feature'),
          path.join(projectFolder, 'sub/deeper/gamma.feature'),
          path.join(projectFolder, 'zeta.feature')
        ])
      })

      it('should not read inside excluded folders', async () => {
        const onReadFilesFromFolder = spy()
        const readDirSpy = spy(reader as any, 'readDirAsync')

        await reader.readFeatureFilesFromFolder(projectFolder, onReadFilesFromFolder)

        const readFolders = readDirSpy.getCalls().map(call => path.basename(call.args[0]))
        expect(readFolders).to.include.members(['sub', 'deeper'])
        expect(readFolders).not.to.include.members(['node_modules'])
        expect(readFolders).not.to.include.members(['dist'])
        expect(readFolders).not.to.include.members(['.git'])
      })

      it('should read every folder once when symlinks loop back to a parent folder', async () => {
        fs.symlinkSync('..', path.join(projectFolder, 'sub/up'))
        fs.symlinkSync('../..', path.join(projectFolder, 'sub/deeper/up'))
        const onReadFilesFromFolder = spy()

        await reader.readFeatureFilesFromFolder(projectFolder, onReadFilesFromFolder)

        assert.calledOnceWithExactly(onReadFilesFromFolder, null, [
          path.join(projectFolder, 'alpha.feature'),
          path.join(projectFolder, 'sub/beta.feature'),
          path.join(projectFolder, 'sub/deeper/gamma.feature'),
          path.join(projectFolder, 'zeta.feature')
        ])
      })

      it('should return the same list on every run', async () => {
        const runs = await Promise.all([1, 2, 3, 4, 5].map(async () => {
          const onReadFilesFromFolder = spy()
          await reader.readFeatureFilesFromFolder(projectFolder, onReadFilesFromFolder)
          return onReadFilesFromFolder.firstCall.args[1]
        }))

        runs.forEach(run => expect(run).to.deep.equal(runs[0]))
      })
    })

    it('should return an error and an empty list if the folder does not exist', async () => {
      const onReadFilesFromFolder = spy()

      await reader.readFeatureFilesFromFolder('./not-existing-folder', onReadFilesFromFolder)

      assert.calledOnce(onReadFilesFromFolder)
      expect(onReadFilesFromFolder.firstCall.args[0]).to.be.instanceOf(Error)
      expect(onReadFilesFromFolder.firstCall.args[1]).to.deep.equal([])
    })
  })

  describe('#readContentFeatureFile', () => {
    it('should read file content', async () => {
      const contentFile = await reader.readContentFeatureFile('./fixtures/features/copy-folder/copy.feature')

      expect(reader).to.respondTo('readFileAsync')
      expect(contentFile).not.to.equal('')
    })

    it('should return an empty string if file does not exist', async () => {
      const contentFile = await reader.readContentFeatureFile('./fake-file.txt')

      expect(reader).to.respondTo('readFileAsync')
      expect(contentFile).to.equal('')
    })
  })

  describe('#analyzeContentFeatureFile', () => {
    it('should filter out from content of a file empty useless spaces', () => {
      const contentFile = '  A\n\n B\nC\n  D '
      const analizyedContentFile = ['A', 'B', 'C', 'D']

      expect(reader.getRowsFeatureFile(contentFile)).to.deep.equal(analizyedContentFile)
    })

    it('should retrive an empty array', () => {
      const emptyFile = ''
      const analizyedEmptyFile: string[] = []

      expect(reader.getRowsFeatureFile(emptyFile)).to.deep.equal(analizyedEmptyFile)
    })
  })
})
