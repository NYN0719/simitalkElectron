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

const selectAddress = (addresses = []) => {
  // Prefer IPv4, non-loopback
  const ipv4 = addresses.find((addr) => addr && !addr.startsWith('127.') && addr.indexOf(':') === -1);
  if (ipv4) return ipv4;
  // Fallback to first address
  return addresses[0];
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

const ensureBonjour = () => {
  if (!bonjour) {
    bonjour = new BonjourCtor();
  }
};

const startHttpServer = async () => {
  if (httpServer) return httpServer;
  await new Promise((resolve, reject) => {
    httpServer = http.createServer((req, res) => {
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
    host: hostAddress,
    txt,
  });
  bonjourService.on('up', broadcastPeers);
  bonjourService.on('error', (err) => console.error('localsend publish error', err));
  return bonjourService;
};

const startBrowsing = () => {
  ensureBonjour();
  if (bonjourBrowser) return bonjourBrowser;
  bonjourBrowser = bonjour.find({ type: SERVICE_TYPE }, (service) => {
    try {
      if (service?.txt?.id === selfId) return;
      const address = service?.txt?.ip || selectAddress(service.addresses);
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
