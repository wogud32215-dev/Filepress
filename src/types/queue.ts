export type FileStatus = 'pending' | 'compressing' | 'done' | 'error'

export interface QueueFile {
  id: string
  file: File
  status: FileStatus
  progress: number
  originalSize: number
  compressedSize?: number
  reductionPercent?: number
  alreadyOptimized?: boolean
  errorMessage?: string
  resultBlob?: Blob
}