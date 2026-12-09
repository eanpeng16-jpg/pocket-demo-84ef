const notice = document.querySelector('#notice');
const fileName = 'report.38ee9a0a.bin';

async function enableOffline() {
  const status = document.querySelector('#status');
  if (!('serviceWorker' in navigator)) {
    status.textContent = '断网前请保存离线文件';
    return;
  }
  const registration = await navigator.serviceWorker.register('./sw.js');
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve, reject) => {
      const onChange = () => {
        if (navigator.serviceWorker.controller) {
          clearTimeout(timer);
          navigator.serviceWorker.removeEventListener('controllerchange', onChange);
          resolve();
        }
      };
      const timer = setTimeout(() => {
        navigator.serviceWorker.removeEventListener('controllerchange', onChange);
        reject(new Error('offline control pending'));
      }, 8000);
      navigator.serviceWorker.addEventListener('controllerchange', onChange);
      onChange();
    });
  }
  if (registration.active) status.textContent = '离线可用 · 可收藏此页';
}

async function openReport() {
  const fragment = location.hash.slice(1);
  if (!/^[\w-]{43}$/.test(fragment)) {
    notice.textContent = '请从收藏夹打开完整的演示链接，或扫描原二维码。';
    return;
  }
  const rawKey = Uint8Array.from(atob(fragment.replace(/-/g, '+').replace(/_/g, '/') + '='), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, false, ['decrypt']);
  const response = await fetch('./' + fileName);
  if (!response.ok) throw new Error('download failed');
  const data = new Uint8Array(await response.arrayBuffer());
  const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
  const frame = document.querySelector('iframe');
  frame.srcdoc = new TextDecoder().decode(clear);
  document.querySelector('#save').href = URL.createObjectURL(new Blob([clear], {type: 'text/html;charset=utf-8'}));
  frame.hidden = false;
  notice.hidden = true;
  document.querySelector('header').hidden = false;
  enableOffline().catch(() => { document.querySelector('#status').textContent = '断网前请保存离线文件'; });
}
openReport().catch(() => { notice.textContent = '页面暂未打开。首次使用请联网，并从完整链接或原二维码进入。'; });
