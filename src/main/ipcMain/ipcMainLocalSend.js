import { ipcMain, BrowserWindow, app } from 'electron';
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { randomUUID } from 'crypto';
// bonjour-service is CommonJS; use require to avoid default interop issues
// bonjour-service may export as CJS class or default; normalize here
const BonjourModule = require('bonjour-service');
const BonjourCtor = BonjourModule?.default || BonjourModule;
import windowManager from '../utils/windowManager';

const SERVICE_TYPE = 'localsend';
let bonjour;
let bonjourBrowser;
let bonjourService;
let httpServer;
let httpPort;
const peers = new Map();
const selfId = randomUUID();
const pendingAccepts = new Map();

const getPrimaryIPv4 = () => {
  const nets = os.networkInterfaces() || {};
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return undefined;
};

const isPrivateIPv4 = (addr = '') => {
  if (addr.startsWith('10.')) return true;
  if (addr.startsWith('172.')) {
    const n = Number(addr.split('.')[1]);
    return n >= 16 && n <= 31;
  }
  if (addr.startsWith('192.168.')) return true;
  return false;
};

const inSame24 = (a = '', b = '') => {
  if (!a || !b) return false;
  return a.split('.').slice(0, 3).join('.') === b.split('.').slice(0, 3).join('.');
};

const selectAddress = (addresses = [], txtIp, localIp) => {
  const candidates = [];
  if (txtIp) candidates.push(txtIp);
  (addresses || []).forEach((addr) => candidates.push(addr));

  const sanitized = candidates.filter(
    (addr) =>
      addr &&
      addr.indexOf(':') === -1 && // IPv4 only
      !addr.startsWith('127.') &&
      !addr.startsWith('169.254.') &&
      addr !== '0.0.0.0'
  );

  // 1) same /24 as local preferred
  const sameNet = sanitized.find((addr) => inSame24(addr, localIp));
  if (sameNet) return sameNet;

  // 2) any private IPv4
  const priv = sanitized.find((addr) => isPrivateIPv4(addr));
  if (priv) return priv;

  // 3) fallback to first
  return sanitized[0];
};

const emitToLocalSendWindows = (channel, payload) => {
  BrowserWindow.getAllWindows().forEach((win) => {
    try {
      if (!win || win.isDestroyed()) return;
      const url = win.webContents?.getURL?.() || '';
      if (url.includes('#/localSend')) {
        win.webContents.send(channel, payload);
      }
    } catch (err) {
      console.warn('localsend emit failed', err);
    }
  });
};

const broadcastPeers = () => {
  const list = Array.from(peers.values());
  emitToLocalSendWindows('localsend-peers', list);
};

const requestAccept = async (payload) => {
  const id = payload?.id || randomUUID();
  const waitPromise = new Promise((resolve) => {
    pendingAccepts.set(id, resolve);
    setTimeout(() => {
      if (pendingAccepts.has(id)) {
        pendingAccepts.delete(id);
        resolve(false);
      }
    }, 20000);
  });
  emitToLocalSendWindows('localsend-incoming-request', { ...payload, id });
  return waitPromise;
};

const ensureBonjour = () => {
  if (!bonjour) {
    bonjour = new BonjourCtor();
  }
};

const startHttpServer = async () => {
  if (httpServer) return httpServer;
  await new Promise((resolve, reject) => {
    httpServer = http.createServer(async (req, res) => {
      const urlObj = new URL(req.url, 'http://localhost');

      if (req.method === 'GET' && urlObj.pathname === '/ping') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok: true, id: selfId, port: httpPort }));
        return;
      }

      if (req.method === 'POST' && urlObj.pathname === '/upload') {
        const name = decodeURIComponent(urlObj.searchParams.get('name') || 'file');
        const size = Number(urlObj.searchParams.get('size') || 0);
        const saveDir = app.getPath('downloads');
        let target = path.join(saveDir, name);
        let counter = 1;
        while (fs.existsSync(target)) {
          const parsed = path.parse(name);
          const candidate = `${parsed.name} (${counter})${parsed.ext}`;
          target = path.join(saveDir, candidate);
          counter += 1;
        }

        const reqId = randomUUID();
        const remote = req.socket?.remoteAddress;
        req.pause();

        const accepted = await requestAccept({
          id: reqId,
          name,
          size,
          remote,
        });

        if (!accepted) {
          res.writeHead(403, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ ok: false, reason: 'declined' }));
          req.destroy();
          return;
        }

        req.resume();

        const fileStream = fs.createWriteStream(target);
        req.pipe(fileStream);

        req.on('end', () => {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
          emitToLocalSendWindows('localsend-incoming', { name, size, path: target });
        });

        req.on('error', (err) => {
          console.error('localsend upload error', err);
          res.writeHead(500);
          res.end();
        });
        return;
      }

      res.writeHead(404);
      res.end();
    });

    httpServer.listen(0, () => {
      httpPort = httpServer.address().port;
      resolve();
    });

    httpServer.on('error', (err) => {
      console.error('localsend http server error', err);
      reject(err);
    });
  });
  return httpServer;
};

const advertiseService = async () => {
  ensureBonjour();
  if (bonjourService) return bonjourService;
  await startHttpServer();
  const hostName = os.hostname();
  const hostAddress = getPrimaryIPv4();
  const txt = { id: selfId, host: hostName, ip: hostAddress };
  bonjourService = bonjour.publish({
    name: `SimiTalk-${hostName}`,
    type: SERVICE_TYPE,
    port: httpPort,
    txt,
  });
  bonjourService.on('up', broadcastPeers);
  bonjourService.on('error', (err) => console.error('localsend publish error', err));
  return bonjourService;
};

const startBrowsing = () => {
  ensureBonjour();
  if (bonjourBrowser) return bonjourBrowser;
  const localIp = getPrimaryIPv4();
  bonjourBrowser = bonjour.find({ type: SERVICE_TYPE }, (service) => {
    try {
      if (service?.txt?.id === selfId) return;
      const address = selectAddress(service.addresses, service?.txt?.ip, localIp);
      if (!address) return;
      peers.set(service.txt?.id || service.name, {
        id: service.txt?.id || service.name,
        name: service.name,
        address,
        port: service.port,
        host: service.host,
      });
      broadcastPeers();
    } catch (err) {
      console.error('localsend browse error', err);
    }
  });
  bonjourBrowser.on('down', (service) => {
    const key = service?.txt?.id || service?.name;
    peers.delete(key);
    broadcastPeers();
  });
  bonjourBrowser.on('error', (err) => console.error('localsend browse error', err));
  return bonjourBrowser;
};

const ensureStarted = async () => {
  await advertiseService();
  startBrowsing();
  return { id: selfId, port: httpPort };
};

ipcMain.handle('open-local-send-window', async () => {
  const win = windowManager.createWindow(
    'localsend-window',
    {
      width: 760,
      height: 560,
      resizable: true,
      minimizable: true,
      maximizable: true,
      backgroundColor: '#f7f7f7',
    },
    'localSend'
  );
  win?.show();
  return { success: true, windowId: win?.id };
});

ipcMain.handle('localsend-init', async () => {
  await ensureStarted();
  return {
    id: selfId,
    port: httpPort,
    peers: Array.from(peers.values()),
  };
});

ipcMain.handle('localsend-list-peers', async () => {
  await ensureStarted();
  return {
    peers: Array.from(peers.values()),
  };
});

ipcMain.handle('localsend-accept', async (event, payload = {}) => {
  const { id, accept } = payload;
  if (!id) return { ok: false };
  const resolver = pendingAccepts.get(id);
  if (resolver) {
    pendingAccepts.delete(id);
    resolver(Boolean(accept));
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('localsend-send-file', async (event, payload = {}) => {
  const { peerId, filePath } = payload;
  if (!peerId || !filePath) {
    throw new Error('peerId and filePath are required');
  }
  await ensureStarted();
  const peer = peers.get(peerId);
  if (!peer) {
    throw new Error('peer not found');
  }
  const stat = fs.statSync(filePath);
  const fileName = path.basename(filePath);
  const targetUrl = new URL(`http://${peer.address}:${peer.port}/upload`);
  targetUrl.searchParams.set('name', fileName);
  targetUrl.searchParams.set('size', stat.size.toString());

  return await new Promise((resolve, reject) => {
    const req = http.request(
      targetUrl,
      {
        method: 'POST',
        headers: {
          'content-length': stat.size,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          if (res.statusCode === 200) {
            resolve({ ok: true });
          } else {
            reject(new Error(`remote responded ${res.statusCode}`));
          }
        });
      }
    );

    req.on('error', (err) => {
      reject(err);
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(req);
  });
});

ipcMain.handle('localsend-stop', async () => {
  try {
    bonjourService?.stop();
    bonjourBrowser?.stop();
    bonjour?.destroy();
    httpServer?.close();
  } catch (err) {
    console.error('localsend stop error', err);
  }
  return { ok: true };
});

app.on('will-quit', () => {
  bonjourService?.stop();
  bonjourBrowser?.stop();
  bonjour?.destroy();
  httpServer?.close();
});
