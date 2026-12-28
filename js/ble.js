// @ts-check
// Bluetooth LE link (Web Bluetooth). No pairing is needed. This is the kind of Bluetooth that the
// factory phone app uses.

/** Names a robot can have in the list. */
const NAMES = ['droid', 'Droid', 'DROID', 'HC-'];

/**
 * "Serial port" services of common Bluetooth modules. A page may only use services that it names
 * here. FFE0 is the one of the HC modules.
 */
const SERVICES = [
  0xffe0,
  0xffe5,
  0xfff0,
  0xff00,
  0xae00,
  0xae30,
  0x18f0,
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
];
const PACKET = 20; // bytes that every module accepts in one message

export const isSupported = () => 'bluetooth' in navigator;

/** The connection worked, but the device has no serial service. */
export class NoServiceError extends Error {}

/** @param {any} server @returns {Promise<any>} the characteristic that takes the commands */
async function findOutput(server) {
  const services = await server.getPrimaryServices();
  const order = (/** @type {any} */ s) => (s.uuid.startsWith('0000ffe0') ? 0 : 1);
  services.sort((/** @type {any} */ a, /** @type {any} */ b) => order(a) - order(b));
  for (const service of services) {
    for (const c of await service.getCharacteristics()) {
      if (c.properties.writeWithoutResponse || c.properties.write) return c;
    }
  }
  throw new NoServiceError();
}

/**
 * Let the user choose a robot, then connect.
 * @param {boolean} showAll list every device, not only those with the name of a robot
 * @param {() => void} onLost
 * @returns {Promise<import('./link.js').Connection>}
 */
export async function connect(showAll, onLost) {
  const { bluetooth } = /** @type {any} */ (navigator);
  const device = await bluetooth.requestDevice({
    ...(showAll ? { acceptAllDevices: true } : { filters: NAMES.map(namePrefix => ({ namePrefix })) }),
    optionalServices: SERVICES,
  });
  const server = await device.gatt.connect();
  let output;
  try {
    output = await findOutput(server);
  } catch (error) {
    server.disconnect();
    throw error instanceof Error && error.name === 'NotFoundError' ? new NoServiceError() : error;
  }
  device.addEventListener('gattserverdisconnected', onLost, { once: true });

  /** @param {Uint8Array} part */
  const write = part =>
    output.properties.writeWithoutResponse
      ? output.writeValueWithoutResponse(part)
      : output.writeValueWithResponse(part);
  // The browser allows one message at a time, so each one waits for the one before.
  let last = Promise.resolve();
  return {
    name: device.name ?? '',
    send(bytes) {
      last = last
        .catch(() => {})
        .then(async () => {
          for (let i = 0; i < bytes.length; i += PACKET) await write(bytes.slice(i, i + PACKET));
        });
      return last;
    },
    async close() {
      device.removeEventListener('gattserverdisconnected', onLost);
      await last.catch(() => {});
      server.disconnect();
    },
  };
}
