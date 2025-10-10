import { EventEmitter } from "events";
// 检查网络状态
class NetworkService extends EventEmitter {
  private isOnline: boolean = true;
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private checkUrl: string = import.meta.env.VITE_API_URL; // 可以换成其他稳定的网站
  private checkIntervalTime: number = 5000; // 5秒检查一次

  constructor(checkUrl: string = import.meta.env.VITE_API_URL, checkIntervalTime: number = 5000) {
    super();
    this.checkUrl = checkUrl;
    this.checkIntervalTime = checkIntervalTime;
    this.stopChecking();
    this.init();
  }

  private init() {
      this.startChecking();
  }

  private async checkConnection(): Promise<boolean> {
    const maxRetries = 3;
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        const response = await fetch(this.checkUrl, {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-cache',
        });
        return true;
      } catch (error) {
        retryCount++;
        if (retryCount < maxRetries) {
          // 等待2秒后重试
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }
    
    // 3次重试都失败
    return false;
  }

  private async startChecking() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    this.checkInterval = setInterval(async () => {
      const isConnected = await this.checkConnection();
      if (isConnected !== this.isOnline) {
        this.isOnline = isConnected;
        this.emit('networkChanged', this.isOnline);
      }
    }, this.checkIntervalTime);
  }

  public isNetworkOnline(): boolean {
    return this.isOnline;
  }

  public stopChecking() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
}

export default NetworkService;