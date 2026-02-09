import { EventEmitter } from "events";
import { net } from "electron";

// 检查网络状态
class NetworkService extends EventEmitter {
  private isOnline: boolean = true;
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private checkUrl: string = import.meta.env.VITE_API_URL; // 可以换成其他稳定的网站
  private checkIntervalTime: number = 10000; // 改为10秒检查一次，更快响应网络变化

  constructor(checkUrl: string = import.meta.env.VITE_API_URL, checkIntervalTime: number = 10000) {
    super();
    this.checkUrl = checkUrl;
    this.checkIntervalTime = checkIntervalTime;
    this.stopChecking();
    this.init();
  }

  private async init() {
      // 初始化时立即检测一次网络状态
      const isConnected = await this.checkConnection();
      this.isOnline = isConnected;
      this.emit('networkChanged', this.isOnline);
      
      // 监听系统网络状态变化（Electron 原生支持）
      this.setupSystemNetworkListener();
      
      this.startChecking();
  }

  // 监听系统级网络状态变化
  private setupSystemNetworkListener() {
    // 监听在线状态变化
    const handleOnlineStatusChange = async () => {
      console.log('系统网络状态变化，重新检测...');
      const isConnected = await this.checkConnection();
      if (isConnected !== this.isOnline) {
        this.isOnline = isConnected;
        this.emit('networkChanged', this.isOnline);
      }
    };

    // Electron net 模块监听
    if (net && typeof net.isOnline === 'function') {
      // 定期检查系统网络状态
      setInterval(() => {
        const systemOnline = net.isOnline();
        if (!systemOnline && this.isOnline) {
          // 系统显示离线，立即更新状态
          this.isOnline = false;
          this.emit('networkChanged', false);
        } else if (systemOnline && !this.isOnline) {
          // 系统显示在线，但需要验证实际连接
          handleOnlineStatusChange();
        }
      }, 2000); // 每2秒检查一次系统状态
    }
  }

  private async checkConnection(): Promise<boolean> {
    const maxRetries = 2; // 减少重试次数，更快响应
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
        
        const response = await fetch(this.checkUrl, {
          method: 'GET',
          cache: 'no-cache',
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        return response.ok; // 检查响应状态
      } catch (error) {
        retryCount++;
        if (retryCount < maxRetries) {
          // 等待1秒后重试（减少等待时间）
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
    
    // 重试都失败
    console.log('网络检测失败：无法连接到服务器');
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