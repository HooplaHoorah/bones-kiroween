import { BonesStateMachine, KeyboardInputRouter, Announcement, CueScheduler } from '@bones/engine';
import { OrchardAudio } from './audio';
import { ORCHARD_CUES, ROUND_PATTERNS } from './cues';
import { createBoneOrchardConfig, OrchardEvidence } from './game';

const audio = new OrchardAudio();
const scheduler = new CueScheduler();
let stateMachine: BonesStateMachine<OrchardEvidence>;
let inputRouter: KeyboardInputRouter;
let playerSequence: string[] = [];
let assistMode = false;
let skipNextAnnouncement = false;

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

function getCurrentRound(): number {
  const stepId = stateMachine?.getCurrentStep()?.id || '';
  if (stepId.startsWith('round1')) return 1;
  if (stepId.startsWith('round2')) return 2;
  if (stepId.startsWith('round3')) return 3;
  return (stateMachine?.getEvidence()?.currentRound as number) || 1;
}

function getExpectedPattern(): string[] {
  const round = getCurrentRound();
  return ROUND_PATTERNS[round] || ROUND_PATTERNS[1];
}

function playPatternCues(): void {
  scheduler.cancel();
  if (playbackCompleteTimer) clearTimeout(playbackCompleteTimer);
  const pattern = getExpectedPattern();
  const round = getCurrentRound();
  const sequenceItems = pattern.map((cueId) => {
    const cue = ORCHARD_CUES[cueId];
    return {
      id: cue.id,
      cue,
      text: `${cue.name} (${cue.pitchWord}) [Key ${cue.keyLabel}]`,
      spokenText: `${cue.pitchWord} bell`,
    };
  });

  scheduler.playSequence(
    sequenceItems,
    800,
    (item, index) => {
      audio.playCue(item.id);
      captionDisplay.textContent = `[Pattern ${index + 1}/${pattern.length}] ${item.text}`;
      appendLog(`CUE ${index + 1}/${pattern.length}: ${item.text}`, 'cue');
    },
    () => {
      // The scheduler fires onComplete in the same tick as the last bell, which would hide the
      // last bell's caption. Keep it visible for one interval, then summarise the whole pattern.
      if (playbackCompleteTimer) clearTimeout(playbackCompleteTimer);
      const playbackStepId = stateMachine.getCurrentStep().id;
      playbackCompleteTimer = setTimeout(() => {
        if (stateMachine.getCurrentStep().id !== playbackStepId) return;
        const summary = pattern
          .map((id) => `${ORCHARD_CUES[id].name} (${ORCHARD_CUES[id].pitchWord})`)
          .join(', ');
        captionDisplay.textContent =
          `Round ${round} pattern complete: ${summary}. Press 1 when ready to enter your sequence, or 2 to replay.`;
      }, 800);
    }
  );
}

let playbackCompleteTimer: ReturnType<typeof setTimeout> | null = null;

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

  const currentStep = stateMachine?.getCurrentStep();
  if (currentStep && currentStep.id.includes('input')) {
    scheduler.cancel();
  }

  const textToSpeak = announcement.spokenText || announcement.text;
  updateLiveAnnouncer(textToSpeak);
  captionDisplay.textContent = announcement.text;
  appendLog(`SPOKEN: ${textToSpeak}`, 'speech');

  if (announcement.soundCue) {
    appendLog(`AUDIO CUE: ${announcement.soundCue.name}`, 'cue');
    if (
      announcement.soundCue.id === 'cue_pattern_round1' ||
      announcement.soundCue.id === 'cue_pattern_round2' ||
      announcement.soundCue.id === 'cue_pattern_round3'
    ) {
      playPatternCues();
    } else if (announcement.soundCue.id === 'cue_error_dissonance') {
      audio.playError();
    } else if (
      announcement.soundCue.id === 'cue_orchard_success' ||
      announcement.soundCue.id === 'cue_orchard_victory'
    ) {
      audio.playSuccess();
    }
  }

  renderChoices();
}

function renderChoices(): void {
  choicesContainer.innerHTML = '';
  const currentStep = stateMachine.getCurrentStep();

  if (
    currentStep.id === 'round1_input' ||
    currentStep.id === 'round2_input' ||
    currentStep.id === 'round3_input'
  ) {
    renderInputMode();
    return;
  }

  const choices = stateMachine.getAvailableChoices();
  if (choices.length === 0) {
    if (currentStep.isTerminal) {
      const victoryItem = document.createElement('li');
      victoryItem.textContent = 'Bone Orchard Cleared! All headstones ignite with azure flame.';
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
  choicesContainer.innerHTML = '';
  const cues = [ORCHARD_CUES.bell_low, ORCHARD_CUES.bell_mid, ORCHARD_CUES.bell_high];
  cues.forEach((cue) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', `Strike ${cue.name} (${cue.pitchWord}), Key ${cue.keyLabel}`);

    const badge = document.createElement('span');
    badge.className = 'key-hint';
    badge.textContent = `[${cue.keyLabel}]`;

    btn.appendChild(badge);
    btn.appendChild(document.createTextNode(`Strike ${cue.name} (${cue.pitchWord})`));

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
    const stepId = stateMachine.getCurrentStep().id;
    if (stepId === 'round1_input') {
      stateMachine.selectChoice('replay_pattern_help');
    } else if (stepId === 'round2_input') {
      stateMachine.selectChoice('replay_pattern_help2');
    } else if (stepId === 'round3_input') {
      stateMachine.selectChoice('replay_pattern_help3');
    }
  });
  replayLi.appendChild(replayBtnEl);
  choicesContainer.appendChild(replayLi);
}

function handleStrikeInput(cueId: string): void {
  audio.playCue(cueId);
  playerSequence.push(cueId);

  const cue = ORCHARD_CUES[cueId];
  const round = getCurrentRound();
  const pattern = getExpectedPattern();
  const stepNum = playerSequence.length;
  const statusMsg = `Struck ${cue.name} (${cue.pitchWord}) [${stepNum} of ${pattern.length}]`;
  const spokenMsg = `${cue.pitchWord} bell struck, ${stepNum} of ${pattern.length}`;

  captionDisplay.textContent = statusMsg;
  appendLog(`INPUT: ${statusMsg}`, 'cue');
  updateLiveAnnouncer(spokenMsg);

  if (playerSequence.length === pattern.length) {
    const isMatch = playerSequence.every((val, idx) => val === pattern[idx]);
    playerSequence = [];

    setTimeout(() => {
      if (isMatch) {
        if (round === 1) {
          stateMachine.selectChoice('round1_success');
        } else if (round === 2) {
          stateMachine.selectChoice('round2_success');
        } else if (round === 3) {
          stateMachine.selectChoice('round3_success');
        }
      } else {
        if (round === 1) {
          stateMachine.selectChoice('round1_retry');
        } else if (round === 2) {
          stateMachine.selectChoice('round2_retry');
        } else if (round === 3) {
          stateMachine.selectChoice('round3_retry');
        }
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
  if (startSection && startSection.style.display === 'none') return;
  audio.init();

  if (startSection) startSection.style.display = 'none';
  if (gameSection) {
    gameSection.style.display = 'block';
    gameSection.focus();
  }

  const config = createBoneOrchardConfig();
  stateMachine = new BonesStateMachine<OrchardEvidence>(config);
  stateMachine.getAnnouncer().subscribe(handleAnnouncement);

  function describeRoundAndControls(): void {
    const step = stateMachine.getCurrentStep();
    const round = getCurrentRound();
    const pattern = getExpectedPattern();
    if (step.id.includes('input')) {
      stateMachine.getAnnouncer().announce(
        `Round ${round} of 3. Enter the ${pattern.length}-bell pattern. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell. Press R to repeat the pattern. Press M to mute audio cues. Press X to restart.`,
        { priority: 'polite' }
      );
    } else if (step.id.includes('playback')) {
      stateMachine.getAnnouncer().announce(
        `Round ${round} of 3 pattern playback. ${step.description} Press 1 when ready to enter your sequence, or 2 to replay. Press M to mute audio cues. Press X to restart.`,
        { priority: 'polite' }
      );
    } else {
      stateMachine.lookAround();
    }
  }

  inputRouter = new KeyboardInputRouter(stateMachine, {
    onHelp: () => {
      stateMachine.getAnnouncer().announce(
        'Bone Orchard controls: Listen to the spirit bell sequence. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell. Press R to repeat the pattern. Press L to describe the round and controls. Press M to toggle audio cues. Press X to restart.',
        { priority: 'assertive' }
      );
    },
    onLook: describeRoundAndControls,
    onMute: toggleMute,
    onRestart: handleRestart,
  });

  inputRouter.attach(window);

  // R during playback always replays the pattern (not the last announcement, which may be L's description)
  const PLAYBACK_REPLAY_CHOICE: Record<string, string> = {
    round1_playback: 'replay_sequence',
    round2_playback: 'replay_sequence2',
    round3_playback: 'replay_sequence3',
  };

  // Custom key router intercept for input mode (1, 2, 3, and R) and R in playback
  window.addEventListener('keydown', (e) => {
    if (stateMachine) {
      const stepId = stateMachine.getCurrentStep().id;
      if ((e.key || '').toLowerCase() === 'a' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopImmediatePropagation();
        assistMode = !assistMode;
        const msg = assistMode
          ? 'Assist on: bell names will be spoken and shown'
          : 'Assist off';
        stateMachine.getAnnouncer().announce(msg, { priority: 'assertive' });
        return;
      }
      const replayChoice = PLAYBACK_REPLAY_CHOICE[stepId];
      if (replayChoice && ((e.key || '').toLowerCase() === 'r' || e.code === 'KeyR')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        playerSequence = [];
        stateMachine.selectChoice(replayChoice);
        return;
      }
      if (stepId === 'round1_input' || stepId === 'round2_input' || stepId === 'round3_input') {
        const key = (e.key || '').toLowerCase();
        const code = e.code || '';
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
        } else if (key === 'r' || code === 'KeyR') {
          e.preventDefault();
          e.stopImmediatePropagation();
          playerSequence = [];
          if (stepId === 'round1_input') stateMachine.selectChoice('replay_pattern_help');
          else if (stepId === 'round2_input') stateMachine.selectChoice('replay_pattern_help2');
          else if (stepId === 'round3_input') stateMachine.selectChoice('replay_pattern_help3');
        }
        if (['4','5','6'].includes(key) || ['Digit4','Digit5','Digit6','Numpad4','Numpad5','Numpad6'].includes(code)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return; // no live region, caption, or log update
        }
      }
    }
  }, true);

  lookBtn?.addEventListener('click', describeRoundAndControls);
  muteBtn?.addEventListener('click', toggleMute);
  repeatBtn?.addEventListener('click', () => {
    const stepId = stateMachine?.getCurrentStep()?.id || '';
    if (
      stepId === 'round1_input' ||
      stepId === 'round1_playback' ||
      stepId === 'round2_input' ||
      stepId === 'round2_playback' ||
      stepId === 'round3_input' ||
      stepId === 'round3_playback'
    ) {
      playerSequence = [];
      const replayChoice = PLAYBACK_REPLAY_CHOICE[stepId.replace('_input', '_playback')];
      if (stepId.endsWith('_input')) {
        stateMachine.selectChoice(
          stepId === 'round1_input' ? 'replay_pattern_help' : stepId === 'round2_input' ? 'replay_pattern_help2' : 'replay_pattern_help3'
        );
      } else if (replayChoice) {
        stateMachine.selectChoice(replayChoice);
      }
    } else {
      stateMachine.repeatLast();
    }
  });
  restartBtn?.addEventListener('click', handleRestart);

  appendLog('Bone Orchard session initialized. NVDA and keyboard ready.', 'info');
  stateMachine.start();
  gameSection?.focus();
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

startBtn?.focus();
