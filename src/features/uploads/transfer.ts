export async function transferToAzure(url: string, file: File, signal: AbortSignal, progress: (loaded: number) => void) {
  const { BlockBlobClient } = await import('@azure/storage-blob');
  const blob = new BlockBlobClient(url);
  await blob.uploadData(file, {
    abortSignal: signal, blockSize: 8 * 1024 ** 2, maxSingleShotSize: 8 * 1024 ** 2, concurrency: 4,
    blobHTTPHeaders: { blobContentType: file.type || 'application/octet-stream' },
    onProgress: ({ loadedBytes }) => progress(loadedBytes),
  });
}

export function simulateTransfer(file: File, signal: AbortSignal, progress: (loaded: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const start = performance.now();
    const abort = () => {
      window.clearInterval(timer);
      reject(new DOMException('Upload canceled', 'AbortError'));
    };
    const timer = window.setInterval(() => {
      const ratio = Math.min(1, (performance.now() - start) / 2400);
      progress(Math.round(file.size * ratio));
      if (ratio === 1) {
        window.clearInterval(timer);
        signal.removeEventListener('abort', abort);
        resolve();
      }
    }, 100);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
  });
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  const unit = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)) - 1);
  return `${(bytes / 1024 ** (unit + 1)).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}
