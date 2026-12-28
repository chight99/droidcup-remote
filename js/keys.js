// @ts-check
// The 21 buttons of the infrared remote and the command each one sends. The commands are those of
// the factory remote (page 1) and were seen in the factory phone app as well.
/**
 * press = sent when the button goes down
 * release = sent when it goes up; only for buttons that are held to keep walking
 * @typedef {{id: string, label: string, action: string, press: string, release?: string}} Key
 */

/** Factory motion n. times = 0 repeats until the next command. */
const motion = (/** @type {number} */ n, times = 1) => `$DKT:${n},${times}!`;

/** Half squat: how the robot stops walking. */
export const STOP = motion(5);
const walk = (/** @type {number} */ n) => ({ press: motion(n, 0), release: STOP });

/** Left to right, top to bottom. @type {Key[]} */
export const KEYS = [
  { id: 'power', label: 'Power', action: 'Stand straight', press: motion(2) },
  { id: 'menu', label: 'MENU', action: 'Mode sound', press: '#030P1502T0000!' },
  { id: 'mute', label: 'Mute', action: 'Sound on or off', press: '#030P1490T0000!' },
  { id: 'mode', label: 'MODE', action: 'Stretch', press: motion(1) },
  { id: 'plus', label: '+', action: 'Walk forward', ...walk(11) },
  { id: 'back', label: 'Back', action: 'Full squat', press: motion(12) },
  { id: 'previous', label: 'Previous', action: 'Turn left', ...walk(9) },
  { id: 'play', label: 'Play or pause', action: 'Stop', press: STOP },
  { id: 'next', label: 'Next', action: 'Turn right', ...walk(8) },
  { id: 'n0', label: '0', action: 'Come here', press: motion(24) },
  { id: 'minus', label: '\u2212', action: 'Walk backward', ...walk(10) },
  { id: 'ok', label: 'OK', action: 'Go away', press: motion(25) },
  { id: 'n1', label: '1', action: 'Salute', press: motion(4) },
  { id: 'n2', label: '2', action: 'Thank you', press: motion(3) },
  { id: 'n3', label: '3', action: 'Blow a kiss', press: motion(19) },
  { id: 'n4', label: '4', action: 'Show-off dance', press: motion(18) },
  { id: 'n5', label: '5', action: 'Roar at the sky', press: motion(21) },
  { id: 'n6', label: '6', action: 'Spread wings', press: motion(20) },
  { id: 'n7', label: '7', action: 'Rabbit dance', press: motion(26) },
  { id: 'n8', label: '8', action: 'Little Apple dance', press: motion(27) },
  { id: 'n9', label: '9', action: 'Sakura dance', press: motion(28) },
];
