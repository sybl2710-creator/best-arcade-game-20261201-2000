import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const shots = JSON.parse(readFileSync('shots.json', 'utf-8'));
mkdirSync('screenshots', { recursive: true });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
  const verRes = await fetch('http://127.0.0.1:9222/json/version');
  const ver = await verRes.json();
  
  for (const shot of shots) {
    const url = `http://127.0.0.1:8095/${shot.query}`;
    console.log(`Capturing ${shot['file-name']} from ${url}...`);

    const wsClient = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { wsClient.onopen = res; wsClient.onerror = rej; });

    let id = 0;
    const pending = new Map();
    wsClient.addEventListener('message', (event) => {
      const m = JSON.parse(event.data.toString());
      if (m.id && pending.has(m.id)) {
        pending.get(m.id).res(m.result);
        pending.delete(m.id);
      }
    });

    async function send(method, params = {}) {
      const mid = ++id;
      return new Promise((res, rej) => {
        pending.set(mid, { res, rej });
        wsClient.send(JSON.stringify({ id: mid, method, params }));
        setTimeout(() => { pending.delete(mid); rej(new Error('timeout ' + method)); }, 30000);
      });
    }

    const created = await send('Target.createTarget', { url });
    const targetId = created.targetId;
    wsClient.close();

    // Find target debugger url
    let targetWsUrl;
    for (let i = 0; i < 30; i++) {
      const listRes = await fetch('http://127.0.0.1:9222/json');
      const list = await listRes.json();
      const t = list.find(item => item.id === targetId);
      if (t && t.webSocketDebuggerUrl) {
        targetWsUrl = t.webSocketDebuggerUrl;
        break;
      }
      await sleep(500);
    }
    if (!targetWsUrl) throw new Error('Target WebSocket URL not found for ' + shot['file-name']);

    const targetWs = new WebSocket(targetWsUrl);
    await new Promise((res, rej) => { targetWs.onopen = res; targetWs.onerror = rej; });

    let targetIdCounter = 0;
    const targetPending = new Map();
    targetWs.addEventListener('message', (event) => {
      const m = JSON.parse(event.data.toString());
      if (m.id && targetPending.has(m.id)) {
        targetPending.get(m.id).res(m.result);
        targetPending.delete(m.id);
      }
    });

    async function tSend(method, params = {}) {
      const mid = ++targetIdCounter;
      return new Promise((res, rej) => {
        targetPending.set(mid, { res, rej });
        targetWs.send(JSON.stringify({ id: mid, method, params }));
        setTimeout(() => { targetPending.delete(mid); rej(new Error('timeout ' + method)); }, 30000);
      });
    }

    await tSend('Page.enable');
    await tSend('Runtime.enable');
    await tSend('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    // Wait for __shotReady
    let ready = false;
    for (let i = 0; i < 50; i++) {
      await sleep(300);
      try {
        const r = await tSend('Runtime.evaluate', { expression: '({ready: !!window.__shotReady, err: window.__shotError})', returnByValue: true });
        if (r.result && r.result.value && r.result.value.ready) {
          ready = true;
          break;
        }
      } catch (e) {}
    }
    if (!ready) {
      console.warn('Warning: __shotReady not flagged for ' + shot['file-name'] + ', capturing anyway...');
    }
    await sleep(500);

    const shotData = await tSend('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    writeFileSync(`screenshots/${shot['file-name']}`, Buffer.from(shotData.data, 'base64'));
    console.log(`Wrote screenshots/${shot['file-name']}`);

    targetWs.close();
    await tSend('Target.closeTarget', { targetId }).catch(() => {});
  }
  console.log('All screenshots captured successfully.');
  process.exit(0);
}

main().catch(err => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
