// @ts-check
// The Bluetooth link to the robot, by either of the two kinds of Bluetooth.
import * as ble from './ble.js';
import * as serial from './serial.js';
/** @typedef {{name: string, send: (bytes: Uint8Array) => Promise<void>, close: () => Promise<void>}} Connection */
/** robot = Bluetooth LE, robots only; all = Bluetooth LE, every device; serial = classic Bluetooth
 * @typedef {'robot' | 'all' | 'serial'} Way */

export class Link {
  static hasBle = ble.isSupported();
  static hasSerial = serial.isSupported();

  /** @type {Connection | null} */
  #connection = null;
  #onLost;

  /** @param {() => void} onLost called when the link breaks by itself */
  constructor(onLost) {
    this.#onLost = onLost;
  }

  get isOpen() {
    return this.#connection !== null;
  }

  get name() {
    return this.#connection?.name ?? '';
  }

  /**
   * @param {Way} way
   * @returns {Promise<boolean>} false = the user chose nothing
   */
  async connect(way) {
    let isLost = false;
    const lost = () => {
      isLost = true;
      if (!this.#connection) return;
      this.#connection = null;
      this.#onLost();
    };
    /** @type {Connection} */
    let connection;
    try {
      connection = await (way === 'serial' ? serial.connect(lost) : ble.connect(way === 'all', lost));
    } catch (error) {
      if (error instanceof Error && error.name === 'NotFoundError') return false;
      throw error;
    }
    if (isLost) throw new Error('lost');
    this.#connection = connection;
    return true;
  }

  /** @param {string} command */
  async send(command) {
    await this.#connection?.send(new TextEncoder().encode(command));
  }

  async close() {
    const connection = this.#connection;
    this.#connection = null;
    await connection?.close();
  }
}
