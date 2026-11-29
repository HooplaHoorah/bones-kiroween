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

let liveRegionTimer: ReturnType<typeof setTimeout> | null = null;

export function updateLiveAnnouncer(text: string): void {
  const el = document.getElementById('aria-live-announcer');
  if (!el) return;
  // Clear region immediately so identical announcements (repeats via R)
  // force a new DOM mutation event for NVDA/Chromium
  el.textContent = '';
  if (liveRegionTimer) {
    clearTimeout(liveRegionTimer);
  }
  liveRegionTimer = setTimeout(() => {
    el.textContent = text;
  }, 50);
}

function handleAnnouncement(announcement: Announcement): void {
  // Visual room title only (static aria-label on game-section prevents double speaking)
  const roomTitleEl = document.getElementById('room-title');
  if (roomTitleEl && stateMachine) {
    roomTitleEl.textContent = stateMachine.getCurrentStep().title;
  }

  // 1. Update single polite live region for NVDA / Screen reader with clear-then-set
  const textToSpeak = announcement.spokenText || announcement.text;
  updateLiveAnnouncer(textToSpeak);

  // 2. Update visible captions
  captionDisplay.textContent = announcement.text;
  appendLog(`SPOKEN: ${textToSpeak}`, 'speech');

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
    } else if (announcement.soundCue.id === 'cue_latch_click') {
      audio.playRightLatchClick();
    } else if (announcement.soundCue.id === 'cue_collapse_crash') {
      audio.playCollapseCrash();
    } else if (announcement.soundCue.id === 'cue_gate_creak') {
      audio.playGateAscend();
    } else if (announcement.soundCue.id === 'cue_manor_victory') {
      audio.playManorVictory();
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
      victoryItem.textContent = 'Echo Manor Completed! You have escaped Echo Manor.';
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

const lookBtn = document.getElementById('look-btn') as HTMLButtonElement;
const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
const repeatBtn = document.getElementById('repeat-btn') as HTMLButtonElement;
const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;

function toggleMute(): void {
  const isMuted = audio.toggleMute();
  if (muteBtn) {
    muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
    muteBtn.textContent = isMuted ? 'Unmute Audio (M)' : 'Mute Audio (M)';
  }
  const statusMsg = isMuted ? 'Audio cues muted. Captions and screen reader speech remain active.' : 'Audio cues unmuted.';
  stateMachine.getAnnouncer().announce(statusMsg, { priority: 'assertive' });
}

function handleRestart(): void {
  stateMachine.restart();
}

function startGame(): void {
  if (startSection.style.display === 'none') return;
  audio.init();

  startSection.style.display = 'none';
  gameSection.style.display = 'block';
  // Move focus once into role="application" container on Begin to activate NVDA Focus Mode
  gameSection.focus();

  const config = createEchoManorSpikeConfig();
  stateMachine = new BonesStateMachine<EchoManorEvidence>(config);
  stateMachine.getAnnouncer().subscribe(handleAnnouncement);

  inputRouter = new KeyboardInputRouter(stateMachine, {
    onHelp: () => {
      stateMachine.getAnnouncer().announce(
        'Echo Manor controls: Press numbers to choose your action. Press R to hear the last announcement verbatim. Press L to look around and hear the room description and choices. Press M to toggle audio cues. Press X to restart.',
        { priority: 'assertive' }
      );
    },
    onLook: () => {
      stateMachine.lookAround();
    },
    onMute: toggleMute,
    onRestart: handleRestart,
  });

  inputRouter.attach(window);

  lookBtn?.addEventListener('click', () => stateMachine.lookAround());
  muteBtn?.addEventListener('click', toggleMute);
  repeatBtn?.addEventListener('click', () => stateMachine.repeatLast());
  restartBtn?.addEventListener('click', handleRestart);

  appendLog('Echo Manor session initialized. NVDA and keyboard ready.', 'info');
  stateMachine.start();
}

startBtn?.addEventListener('click', startGame);

window.addEventListener('keydown', (e) => {
  if (startSection && startSection.style.display !== 'none') {
    if (e.key === 'Enter' || e.key === ' ' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      startGame();
    }
  }
});

// Ensure initial focus on the start button for screen readers
startBtn?.focus();
