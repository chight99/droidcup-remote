// @ts-check
// The 21 buttons, the same as on the infrared remote, and the command each one sends.
/** @typedef {{id: string, label: string, command: string}} Key */

/** Left to right, top to bottom: the order in which the robot numbers its buttons, from 1. */
const BUTTONS = [
  ['power', 'Power'],
  ['menu', 'MENU'],
  ['mute', 'Mute'],
  ['mode', 'MODE'],
  ['plus', '+'],
  ['back', 'Back'],
  ['previous', 'Previous'],
  ['play', 'Play or pause'],
  ['next', 'Next'],
  ['n0', '0'],
  ['minus', '\u2212'],
  ['ok', 'OK'],
  ['n1', '1'],
  ['n2', '2'],
  ['n3', '3'],
  ['n4', '4'],
  ['n5', '5'],
  ['n6', '6'],
  ['n7', '7'],
  ['n8', '8'],
  ['n9', '9'],
];

/**
 * Plays the program that the Droidcup IDE uploaded to a button. Every button has its own place in
 * the robot's memory: 32 steps for buttons 1–12 and 64 for the digits 1–9 (buttons 13–21). The robot
 * cannot tell how many are used, so all are played; unused ones do nothing.
 * Keep in step with slotStart() and slotSize() in robot/remote.js of the Droidcup IDE.
 * @param {number} button 1–21
 */
function playCommand(button) {
  const isDigit = button >= 13;
  const size = isDigit ? 64 : 32;
  const first = isDigit ? 1472 + (button - 13) * size : 800 + (button - 1) * size;
  return `$DGT:${first}-${first + size - 1},1!`;
}

/** @type {Key[]} */
export const KEYS = BUTTONS.map(([id, label], i) => ({ id, label, command: playCommand(i + 1) }));
