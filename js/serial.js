// @ts-check
// Classic Bluetooth link (Web Serial). The robot must be paired in the system settings first.

const BAUD = 115200;

export const isSupported = () => 'serial' in navigator;

/**
 * Let the user choose a port, then connect.
 * @param {() => void} onLost
 * @returns {Promise<import('./link.js').Connection>}
 */
export async function connect(onLost) {
  const port = await /** @type {any} */ (navigator).serial.requestPort();
  await port.open({ baudRate: BAUD });
  const writer = port.writable.getWriter();
  const reader = port.readable.getReader();
  let isClosed = false;

  // Reading is how a broken link is noticed. The robot itself does not answer over Bluetooth.
  (async () => {
    try {
      while (!(await reader.read()).done);
    } catch {
      // The link broke.
    }
    if (!isClosed) onLost();
  })();

  return {
    name: '',
    send: bytes => writer.write(bytes),
    async close() {
      isClosed = true;
      try {
        await reader.cancel();
        reader.releaseLock();
        await writer.close();
        writer.releaseLock();
        await port.close();
      } catch {
        // Already gone.
      }
    },
  };
}
