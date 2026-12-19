export async function verifyOfflineCache(prepare = false): Promise<boolean> {
  const controller = navigator.serviceWorker?.controller;
  if (!controller) return false;
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = (ready: boolean) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(ready);
    };
    const timer = window.setTimeout(() => finish(false), prepare ? 10000 : 2000);
    channel.port1.onmessage = event => finish(event.data?.ready === true);
    try {
      controller.postMessage(prepare ? 'QG_OFFLINE_PREPARE' : 'QG_OFFLINE_STATUS', [channel.port2]);
    } catch {
      finish(false);
    }
  });
}
