// 使用示例：如何使用重新设计的 FileSliceDownloader

import FileSliceDownloader from './commonFileSliceDown';

// 示例1：开始新的下载
async function startNewDownload() {
  const downloader = new FileSliceDownloader({
    downloadId: 'download_001',
    fileUrl: 'https://example.com/largefile.zip',
    fileName: 'largefile.zip',
    downloadPath: 'downloads',
    downloadStartFunc: () => console.log('下载开始'),
    downloadingFunc: (progress: number) => console.log(`下载进度: ${progress}%`),
    downloadComplateFunc: (filePath: string) => console.log(`下载完成: ${filePath}`),
    downloadErrorFunc: (error: Error) => console.log(`下载错误: ${error.message}`)
  });

  try {
    await downloader.downloadFile();
  } catch (error) {
    console.error('下载失败:', error);
  }
}

// 示例2：暂停下载
async function pauseDownload(downloadId: string) {
  // 从 Map 中获取下载实例
  const { fileSliceDownloaderMap } = await import('../ipcMain/ipcMainFile');
  
  if (fileSliceDownloaderMap.has(downloadId)) {
    const downloader = fileSliceDownloaderMap.get(downloadId);
    if (downloader) {
      await downloader.pauseDownload(() => {
        console.log('下载已暂停');
      });
    }
  }
}

// 示例3：继续下载（推荐方式）
async function continueDownload(downloadId: string) {
  const success = await FileSliceDownloader.continueDownloadIfExists(downloadId);
  if (!success) {
    console.log('未找到可继续的下载，可能需要重新开始');
  }
}

// 示例4：检查下载进度
function checkDownloadProgress(downloadId: string) {
  const progress = FileSliceDownloader.getDownloadProgress(downloadId);
  if (progress) {
    console.log(`下载进度: ${progress.percentage}% (${progress.completed}/${progress.total})`);
  } else {
    console.log('未找到下载实例');
  }
}

// 示例5：完全取消下载
async function cancelDownload(downloadId: string) {
  const { fileSliceDownloaderMap } = await import('../ipcMain/ipcMainFile');
  
  if (fileSliceDownloaderMap.has(downloadId)) {
    const downloader = fileSliceDownloaderMap.get(downloadId);
    if (downloader) {
      await downloader.cancelDownload(() => {
        console.log('下载已完全取消');
      });
    }
  }
}

// 示例6：智能下载（自动检查是否可以继续）
async function smartDownload(downloadParams: {
  downloadId: string;
  fileUrl: string;
  fileName?: string;
  downloadPath?: string;
  downloadStartFunc?: Function;
  downloadingFunc?: Function;
  downloadComplateFunc?: Function;
  downloadErrorFunc?: Function;
}) {
  // 首先尝试继续现有下载
  const canContinue = await FileSliceDownloader.continueDownloadIfExists(downloadParams.downloadId);
  
  if (!canContinue) {
    // 如果没有可继续的下载，开始新下载
    console.log('开始新的下载');
    const downloader = new FileSliceDownloader(downloadParams);
    await downloader.downloadFile();
  }
}

export {
  startNewDownload,
  pauseDownload,
  continueDownload,
  checkDownloadProgress,
  cancelDownload,
  smartDownload
};