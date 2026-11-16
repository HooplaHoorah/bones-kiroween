import { BonesStateMachine, KeyboardInputRouter, Announcement } from '@bones/engine';
import { AudioManager } from './audio';
import { createEchoManorSpikeConfig, EchoManorEvidence } from './room';

const audio = new AudioManager();
let stateMachine: BonesStateMachine<EchoManorEvidence>;
let inputRouter: KeyboardInputRouter;

const startSection = document.getElementById('start-section') as HTMLElement;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
const gameSection = document.getElementById('game-section') as HTMLElement;
const liveAnnouncer = document.getElementById('aria-live-announcer') as HTMLElement;
const captionDisplay = document.getElementById('caption-display') as HTMLElement;
const choicesContainer = document.getElementById('choices-container') as HTMLUListElement;
const eventLog = document.getElementById('event-log') as HTMLElement;

function appendLog(text: string, type: 'speech' | 'cue' | 'info' = 'info'): void {
  const timeStr = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${timeStr}] ${text}`;
  eventLog.appendChild(entry);
  eventLog.scrollTop = eventLog.scrollHeight;
}

function handleAnnouncement(announcement: Announcement): void {
  // 1. Update single polite live region for NVDA / Screen reader
  // Changing innerText triggers NVDA speech without duplicate buffering
  liveAnnouncer.textContent = announcement.spokenText || announcement.text;

  // 2. Update visible captions
  captionDisplay.textContent = announcement.text;
  appendLog(`SPOKEN: ${announcement.spokenText || announcement.text}`, 'speech');

  // 3. Trigger sound cues
  if (announcement.soundCue) {
    appendLog(
      `AUDIO CUE: ${announcement.soundCue.name} (Pan: ${announcement.soundCue.directionalText || 'center'})`,
      'cue'
    );

    if (announcement.soundCue.id === 'cue_key_glint') {
      audio.playLeftKeyGlint();
    } else if (announcement.soundCue.id === 'cue_key_pickup') {
      audio.playKeyPickup();
    } else if (announcement.soundCue.id === 'cue_door_escape') {
      audio.playDoorEscape();
    }
  }

  // 4. Update available choices in UI
  renderChoices();
}

function renderChoices(): void {
  choicesContainer.innerHTML = '';
  const choices = stateMachine.getAvailableChoices();

  if (choices.length === 0) {
    if (stateMachine.getCurrentStep().isTerminal) {
      const victoryItem = document.createElement('li');
      victoryItem.textContent = 'Spike Completed! You have escaped the room.';
      victoryItem.style.color = '#ffd166';
      victoryItem.style.fontWeight = 'bold';
      victoryItem.style.padding = '1rem';
      choicesContainer.appendChild(victoryItem);
    }
    return;
  }

  choices.forEach((choice, index) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', `Option ${index + 1}: ${choice.label}`);

    const badge = document.createElement('span');
    badge.className = 'key-hint';
    badge.textContent = `[${index + 1}]`;

    btn.appendChild(badge);
    btn.appendChild(document.createTextNode(choice.label));

    btn.addEventListener('click', () => {
      stateMachine.selectChoiceByIndex(index);
    });

    li.appendChild(btn);
    choicesContainer.appendChild(li);
  });
}

function startGame(): void {
  audio.init();

  startSection.style.display = 'none';
  gameSection.style.display = 'block';

  const config = createEchoManorSpikeConfig();
  stateMachine = new BonesStateMachine<EchoManorEvidence>(config);
  stateMachine.getAnnouncer().subscribe(handleAnnouncement);

  inputRouter = new KeyboardInputRouter(stateMachine, {
    onHelp: () => {
      stateMachine.getAnnouncer().announce(
        'Echo Manor controls: Press 1 or 2 to choose your action. Press R to hear the room again. Press P to pause.',
        { priority: 'assertive' }
      );
    },
  });

  inputRouter.attach(window);

  appendLog('Echo Manor session initialized. NVDA and keyboard ready.', 'info');
  stateMachine.start();
}

startBtn.addEventListener('click', startGame);
