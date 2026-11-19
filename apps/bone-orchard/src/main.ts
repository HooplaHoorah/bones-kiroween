import { BonesStateMachine, KeyboardInputRouter, Announcement, CueScheduler } from '@bones/engine';
import { OrchardAudio } from './audio';
import { ORCHARD_CUES, ROUND_1_PATTERN } from './cues';
import { createBoneOrchardConfig, OrchardEvidence } from './game';

const audio = new OrchardAudio();
const scheduler = new CueScheduler();
let stateMachine: BonesStateMachine<OrchardEvidence>;
let inputRouter: KeyboardInputRouter;
let playerSequence: string[] = [];

const startSection = document.getElementById('start-section') as HTMLElement;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
const gameSection = document.getElementById('game-section') as HTMLElement;
const liveAnnouncer = document.getElementById('aria-live-announcer') as HTMLElement;
const captionDisplay = document.getElementById('caption-display') as HTMLElement;
const choicesContainer = document.getElementById('choices-container') as HTMLUListElement;
const eventLog = document.getElementById('event-log') as HTMLElement;
const lookBtn = document.getElementById('look-btn') as HTMLButtonElement;
const repeatBtn = document.getElementById('repeat-btn') as HTMLButtonElement;
const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;

function appendLog(text: string, type: 'speech' | 'cue' | 'info' = 'info'): void {
  const timeStr = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${timeStr}] ${text}`;
  eventLog.appendChild(entry);
  eventLog.scrollTop = eventLog.scrollHeight;
}

function playPatternCues(): void {
  scheduler.cancel();
  const sequenceItems = ROUND_1_PATTERN.map((cueId) => {
    const cue = ORCHARD_CUES[cueId];
    return {
      id: cue.id,
      cue: {
        id: cue.id,
        name: cue.name,
        pan: 0,
        directionalText: 'center' as const,
      },
      text: `Bell Cue: ${cue.name} [Key ${cue.keyLabel}]`,
      spokenText: cue.name,
    };
  });

  scheduler.playSequence(
    sequenceItems,
    800,
    (item, index) => {
      audio.playCue(item.id);
      captionDisplay.textContent = `[Pattern ${index + 1}/3] ${item.text}`;
      appendLog(`CUE ${index + 1}/3: ${item.text}`, 'cue');
    },
    () => {
      captionDisplay.textContent =
        'Pattern playback complete. Press 1 when ready to enter your sequence, or 2 to replay.';
    }
  );
}

let liveRegionTimer: ReturnType<typeof setTimeout> | null = null;

export function updateLiveAnnouncer(text: string): void {
  const el = document.getElementById('aria-live-announcer');
  if (!el) return;
  el.textContent = '';
  if (liveRegionTimer) {
    clearTimeout(liveRegionTimer);
  }
  liveRegionTimer = setTimeout(() => {
    el.textContent = text;
  }, 50);
}

function handleAnnouncement(announcement: Announcement): void {
  const roomTitleEl = document.getElementById('room-title');
  if (roomTitleEl && stateMachine) {
    roomTitleEl.textContent = stateMachine.getCurrentStep().title;
  }

  const textToSpeak = announcement.spokenText || announcement.text;
  updateLiveAnnouncer(textToSpeak);
  captionDisplay.textContent = announcement.text;
  appendLog(`SPOKEN: ${textToSpeak}`, 'speech');

  if (announcement.soundCue) {
    appendLog(`AUDIO CUE: ${announcement.soundCue.name}`, 'cue');
    if (announcement.soundCue.id === 'cue_pattern_round1') {
      playPatternCues();
    } else if (announcement.soundCue.id === 'cue_error_dissonance') {
      audio.playError();
    } else if (announcement.soundCue.id === 'cue_orchard_success') {
      audio.playSuccess();
    }
  }

  renderChoices();
}

function renderChoices(): void {
  choicesContainer.innerHTML = '';
  const currentStep = stateMachine.getCurrentStep();

  if (currentStep.id === 'round1_input') {
    renderInputMode();
    return;
  }

  const choices = stateMachine.getAvailableChoices();
  if (choices.length === 0) {
    if (currentStep.isTerminal) {
      const victoryItem = document.createElement('li');
      victoryItem.textContent = 'Bone Orchard Round 1 Solved! Ethereal flame burns brightly.';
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

function renderInputMode(): void {
  const cues = [ORCHARD_CUES.bell_low, ORCHARD_CUES.bell_mid, ORCHARD_CUES.bell_high];
  cues.forEach((cue) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', `Strike ${cue.name}, Key ${cue.keyLabel}`);

    const badge = document.createElement('span');
    badge.className = 'key-hint';
    badge.textContent = `[${cue.keyLabel}]`;

    btn.appendChild(badge);
    btn.appendChild(document.createTextNode(`Strike ${cue.name}`));

    btn.addEventListener('click', () => {
      handleStrikeInput(cue.id);
    });

    li.appendChild(btn);
    choicesContainer.appendChild(li);
  });

  const replayLi = document.createElement('li');
  const replayBtnEl = document.createElement('button');
  replayBtnEl.className = 'choice-btn';
  replayBtnEl.setAttribute('type', 'button');
  replayBtnEl.textContent = 'Replay Expected Pattern [R]';
  replayBtnEl.addEventListener('click', () => {
    playerSequence = [];
    stateMachine.selectChoice('replay_pattern_help');
  });
  replayLi.appendChild(replayBtnEl);
  choicesContainer.appendChild(replayLi);
}

function handleStrikeInput(cueId: string): void {
  audio.playCue(cueId);
  playerSequence.push(cueId);

  const cue = ORCHARD_CUES[cueId];
  const stepNum = playerSequence.length;
  const statusMsg = `Struck ${cue.name} (${stepNum} of 3)`;

  captionDisplay.textContent = statusMsg;
  appendLog(`INPUT: ${statusMsg}`, 'cue');
  liveAnnouncer.textContent = statusMsg;

  if (playerSequence.length === ROUND_1_PATTERN.length) {
    const isMatch = playerSequence.every((val, idx) => val === ROUND_1_PATTERN[idx]);
    playerSequence = [];

    setTimeout(() => {
      if (isMatch) {
        stateMachine.selectChoice('round1_success');
      } else {
        stateMachine.selectChoice('round1_retry');
      }
    }, 400);
  }
}

function toggleMute(): void {
  const isMuted = audio.toggleMute();
  if (muteBtn) {
    muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
    muteBtn.textContent = isMuted ? 'Unmute Audio (M)' : 'Mute Audio (M)';
  }
  const statusMsg = isMuted
    ? 'Audio cues muted. Captions and screen reader speech remain active.'
    : 'Audio cues unmuted.';
  stateMachine.getAnnouncer().announce(statusMsg, { priority: 'assertive' });
}

function handleRestart(): void {
  scheduler.cancel();
  playerSequence = [];
  stateMachine.restart();
  gameSection.focus();
}

function startGame(): void {
  if (startSection.style.display === 'none') return;
  audio.init();

  startSection.style.display = 'none';
  gameSection.style.display = 'block';
  gameSection.focus();

  const config = createBoneOrchardConfig();
  stateMachine = new BonesStateMachine<OrchardEvidence>(config);
  stateMachine.getAnnouncer().subscribe(handleAnnouncement);

  inputRouter = new KeyboardInputRouter(stateMachine, {
    onHelp: () => {
      stateMachine.getAnnouncer().announce(
        'Bone Orchard controls: Listen to the pattern sequence. Press 1 for Low Bell, 2 for Mid Bell, 3 for High Bell. Press R to replay the pattern. Press M to mute audio cues. Press X to restart.',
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

  // Custom key router intercept for input mode (1, 2, 3)
  window.addEventListener('keydown', (e) => {
    if (stateMachine && stateMachine.getCurrentStep().id === 'round1_input') {
      const key = e.key;
      const code = e.code;
      if (key === '1' || code === 'Digit1' || code === 'Numpad1') {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleStrikeInput('bell_low');
      } else if (key === '2' || code === 'Digit2' || code === 'Numpad2') {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleStrikeInput('bell_mid');
      } else if (key === '3' || code === 'Digit3' || code === 'Numpad3') {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleStrikeInput('bell_high');
      }
    }
  }, true);

  lookBtn?.addEventListener('click', () => stateMachine.lookAround());
  muteBtn?.addEventListener('click', toggleMute);
  repeatBtn?.addEventListener('click', () => {
    if (stateMachine.getCurrentStep().id === 'round1_input' || stateMachine.getCurrentStep().id === 'round1_playback') {
      playerSequence = [];
      playPatternCues();
    } else {
      stateMachine.repeatLast();
    }
  });
  restartBtn?.addEventListener('click', handleRestart);

  appendLog('Bone Orchard session initialized. NVDA and keyboard ready.', 'info');
  stateMachine.start();
  gameSection.focus();
}

startBtn.addEventListener('click', startGame);

window.addEventListener('keydown', (e) => {
  if (startSection.style.display !== 'none') {
    if (e.key === 'Enter' || e.key === ' ' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      startGame();
    }
  }
});

startBtn.focus();
