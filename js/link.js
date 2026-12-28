// @ts-check
// Bluetooth link to the robot through the HC-06 module, with the Web Serial API of Chrome.

const BAUD = 115200;
/** Bluetooth service "serial port", offered by the HC-06. */
const SERIAL_PORT_SERVICE = '00001101-0000-1000-8000-00805f9b34fb';

export class Link {
  /** @type {any} */
  #port = null;
  /** @type {any} */
  #writer = null;
  /** @type {any} */
  #reader = null;
  #onLost;

  /** @param {() => void} onLost called when the link breaks by itself */
  constructor(onLost) {
    this.#onLost = onLost;
  }

  static get isSupported() {
    return 'serial' in navigator;
  }

  get isOpen() {
    return this.#writer !== null;
  }

  /**
   * Let the user choose a robot, then connect.
   * @param {boolean} showAll list every serial port, not only Bluetooth ones
   * @returns {Promise<boolean>} false = nothing was chosen
   */
  async connect(showAll) {
    const { serial } = /** @type {any} */ (navigator);
    const filters = showAll ? [] : [{ bluetoothServiceClassId: SERIAL_PORT_SERVICE }];
    let port;
    try {
      port = await serial.requestPort({ filters });
    } catch (error) {
      if (/** @type {Error} */ (error).name === 'NotFoundError') return false;
      throw error;
    }
    await port.open({ baudRate: BAUD });
    this.#port = port;
    this.#writer = port.writable.getWriter();
    this.#watch(port);
    return true;
  }

  /** Reading is how a broken link is noticed. The robot itself does not answer over Bluetooth. */
  async #watch(/** @type {any} */ port) {
    try {
      this.#reader = port.readable.getReader();
      while (!(await this.#reader.read()).done);
    } catch {
      // The link broke; handled below.
    }
    if (this.#port !== port) return; // closed on purpose
    await this.close();
    this.#onLost();
  }

  /** @param {string} command */
  async send(command) {
    await this.#writer?.write(new TextEncoder().encode(command));
  }

  async close() {
    const [port, writer, reader] = [this.#port, this.#writer, this.#reader];
    this.#port = this.#writer = this.#reader = null;
    try {
      await reader?.cancel();
      reader?.releaseLock();
      await writer?.close();
      writer?.releaseLock();
      await port?.close();
    } catch {
      // Already gone.
    }
  }
}
