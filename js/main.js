// @ts-check
// The remote: draws the buttons, sends their commands and shows what happens.
import { NoServiceError } from './ble.js';
import { ICONS } from './icons.js';
import { KEYS, STOP } from './keys.js';
import { Link } from './link.js';
/** @typedef {import('./keys.js').Key} Key */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const connect = /** @type {HTMLButtonElement} */ ($('connect'));
const showAll = /** @type {HTMLButtonElement} */ ($('show-all'));
const useSerial = /** @type {HTMLButtonElement} */ ($('use-serial'));

/** The button that is held to walk. @type {{key: Key, element: HTMLElement} | null} */
let held = null;
/** The link broke while the robot was walking, so it may still walk. */
let mayWalk = false;
let isBusy = false;

const MODE = 'digits';
/** Buttons 1–9 play the programs uploaded with the IDE instead of the factory motions. */
let playsPrograms = false;
try {
  playsPrograms = localStorage.getItem(MODE) === 'programs';
} catch {
  // no storage: start with the factory motions
}

const link = new Link(() => {
  if (held) mayWalk = true;
  letGo(false);
  if (mayWalk) say('Connection lost while walking. Hold the robot, then connect again to stop it', true);
  else say('Connection lost. Connect again', true);
  update();
});

/** @param {string} text @param {boolean} [isBad] */
function say(text, isBad = false) {
  $('status').textContent = text;
  $('status').classList.toggle('bad', isBad);
}

function update() {
  connect.disabled = isBusy;
  connect.textContent = isBusy ? 'Connecting\u2026' : link.isOpen ? 'Disconnect' : 'Connect robot';
  connect.classList.toggle('on', link.isOpen);
  showAll.hidden = isBusy || link.isOpen || !Link.hasBle;
  useSerial.hidden = isBusy || link.isOpen || !Link.hasSerial || !Link.hasBle;
  $('remote').classList.toggle('off', !link.isOpen);
}

/** What a button does now. @param {Key} key */
function meaning(key) {
  if (playsPrograms && key.program) return { action: `Your program ${key.label}`, press: key.program };
  return { action: key.action, press: key.press };
}

/** Show what the buttons do now. */
function label() {
  $('factory').setAttribute('aria-pressed', String(!playsPrograms));
  $('programs').setAttribute('aria-pressed', String(playsPrograms));
  $('remote').classList.toggle('programs', playsPrograms);
  for (const key of KEYS) {
    const element = $(`key-${key.id}`);
    const { action } = meaning(key);
    element.title = key.release ? `${action} (hold)` : action;
    element.setAttribute('aria-label', `${key.label}: ${element.title}`);
  }
}

/** @param {boolean} on */
function setPrograms(on) {
  playsPrograms = on;
  try {
    localStorage.setItem(MODE, on ? 'programs' : 'factory');
  } catch {
    // no storage: remembered until the page is closed
  }
  label();
  say(on ? 'Buttons 1\u20139 play the programs you uploaded' : 'Buttons 1\u20139 play factory motions');
}

/** @param {string} command */
async function send(command) {
  try {
    await link.send(command);
  } catch {
    // A broken link is reported by link itself.
  }
}

/** @param {Key} key @param {HTMLElement} element */
function press(key, element) {
  if (!link.isOpen) {
    say('Connect the robot first', true);
    return;
  }
  if (held) {
    // While walking only Stop is accepted, so that no motion is cut off by the release.
    if (key.press === STOP) letGo();
    return;
  }
  const { action, press: command } = meaning(key);
  element.classList.add('down');
  say(action);
  if (key.release) held = { key, element };
  else setTimeout(() => element.classList.remove('down'), 150);
  send(command);
}

/** Stop walking. @param {boolean} [tellRobot] */
function letGo(tellRobot = true) {
  if (!held) return;
  const { key, element } = held;
  held = null;
  element.classList.remove('down');
  if (!tellRobot) return;
  say('Stopped');
  send(/** @type {string} */ (key.release));
}

for (const [i, key] of KEYS.entries()) {
  const element = document.createElement('button');
  element.id = `key-${key.id}`;
  element.className = 'key';
  element.type = 'button';
  element.style.gridArea = `${Math.floor(i / 3) + 1} / ${(i % 3) + 1}`;
  if (ICONS[key.id]) element.innerHTML = ICONS[key.id];
  else element.textContent = key.label;

  element.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    // Keep getting events when the finger slides off the button.
    element.setPointerCapture(event.pointerId);
    press(key, element);
  });
  const up = () => {
    if (held?.element === element) letGo();
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
    element.addEventListener(name, up);
  }
  const isPressKey = (/** @type {KeyboardEvent} */ event) => event.key === 'Enter' || event.key === ' ';
  element.addEventListener('keydown', event => {
    if (!isPressKey(event)) return;
    event.preventDefault();
    if (!event.repeat) press(key, element);
  });
  element.addEventListener('keyup', event => {
    if (isPressKey(event)) up();
  });
  element.addEventListener('contextmenu', event => event.preventDefault());
  if (key.program) element.classList.add('digit');
  $('keys').append(element);
}
label();
$('factory').addEventListener('click', () => setPrograms(false));
$('programs').addEventListener('click', () => setPrograms(true));

// Never keep walking when the page is out of sight.
window.addEventListener('blur', () => letGo());
window.addEventListener('pagehide', () => letGo());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) letGo();
});

/** @param {import('./link.js').Way} way */
async function open(way) {
  isBusy = true;
  update();
  say('Choose the robot in the list');
  try {
    if (await link.connect(way)) {
      if (mayWalk) await send(STOP);
      mayWalk = false;
      say(link.name ? `Connected to ${link.name}` : 'Connected');
    } else {
      say('No robot chosen');
    }
  } catch (error) {
    if (error instanceof NoServiceError) say('This device does not take robot commands. Choose another one', true);
    else say('Could not connect. Check that the robot is on and no other phone or computer is using it', true);
  }
  isBusy = false;
  update();
}

connect.addEventListener('click', async () => {
  if (!link.isOpen) return open(Link.hasBle ? 'robot' : 'serial');
  letGo();
  await link.close();
  say('Disconnected');
  update();
});
showAll.addEventListener('click', () => open('all'));
useSerial.addEventListener('click', () => open('serial'));

update();
if (!window.isSecureContext) {
  connect.disabled = showAll.disabled = useSerial.disabled = true;
  say('Open this page with https, or on this computer with localhost', true);
} else if (!Link.hasBle && !Link.hasSerial) {
  connect.disabled = showAll.disabled = useSerial.disabled = true;
  say('This browser cannot reach the robot. Use Chrome, or Bluefy on iPhone', true);
}
