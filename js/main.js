// @ts-check
// The remote: draws the buttons, sends their commands and shows what happens.
import { NoServiceError } from './ble.js';
import { ICONS } from './icons.js';
import { KEYS } from './keys.js';
import { Link } from './link.js';
/** @typedef {import('./keys.js').Key} Key */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const connect = /** @type {HTMLButtonElement} */ ($('connect'));
const showAll = /** @type {HTMLButtonElement} */ ($('show-all'));
const useSerial = /** @type {HTMLButtonElement} */ ($('use-serial'));

let isBusy = false;

const link = new Link(() => {
  say('Connection lost. Connect again', true);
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
  element.classList.add('down');
  setTimeout(() => element.classList.remove('down'), 150);
  say(`Button ${key.label}`);
  send(key.command);
}

for (const [i, key] of KEYS.entries()) {
  const element = document.createElement('button');
  element.id = `key-${key.id}`;
  element.className = 'key';
  element.type = 'button';
  element.style.gridArea = `${Math.floor(i / 3) + 1} / ${(i % 3) + 1}`;
  element.setAttribute('aria-label', key.label);
  if (ICONS[key.id]) element.innerHTML = ICONS[key.id];
  else element.textContent = key.label;

  element.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    press(key, element);
  });
  element.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) press(key, element);
  });
  element.addEventListener('contextmenu', event => event.preventDefault());
  $('keys').append(element);
}

/** @param {import('./link.js').Way} way */
async function open(way) {
  isBusy = true;
  update();
  say('Choose the robot in the list');
  try {
    if (await link.connect(way)) {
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
