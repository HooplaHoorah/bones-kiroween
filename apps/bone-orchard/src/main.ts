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
// True for the ~400 ms between the final strike and the result transition.
let finalStrikePending = false;
let pendingTransitionTimer: ReturnType<typeof setTimeout> | null = null;
let lastResultAnnouncement = '';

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
const assistBtn = document.getElementById('assist-btn') as HTMLButtonElement;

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

// Task 4.4: Assist-aware playback output
function playPatternCues(currentAssistMode: boolean): void {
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
      if (currentAssistMode) {
        const cue = ORCHARD_CUES[item.id];
        captionDisplay.textContent = `${cue.name} (${cue.pitchWord})`;
        appendLog(`CUE ${index + 1}/${pattern.length}: ${cue.name} (${cue.pitchWord})`, 'cue');
      } else {
        captionDisplay.textContent = `Bell ${index + 1} of ${pattern.length}`;
        appendLog(`Bell ${index + 1} of ${pattern.length} rang.`, 'cue');
      }
    },
    () => {
      if (playbackCompleteTimer) clearTimeout(playbackCompleteTimer);
      const playbackStepId = stateMachine.getCurrentStep().id;
      playbackCompleteTimer = setTimeout(() => {
        if (stateMachine.getCurrentStep().id !== playbackStepId) return;
        if (currentAssistMode) {
          const pitchList = pattern
            .map((id) => `${ORCHARD_CUES[id].name} (${ORCHARD_CUES[id].pitchWord})`)
            .join(', ');
          const summary = `Round ${round} pattern complete: ${pitchList}. Press 1 when ready, or R to replay.`;
          // Assist ON: bell names are spoken (live region) as well as captioned (ORCH-11, AC-16)
          captionDisplay.textContent = summary;
          updateLiveAnnouncer(summary);
          appendLog(`SPOKEN: ${summary}`, 'speech');
        } else {
          // Assist OFF: the "Press 1 when ready" prompt must reach screen readers too
          // (captions are aria-hidden). Sent as its own update only after playback has
          // ended, so it never merges with "Round N: listen to N bells."
          const prompt = `Round ${round} playback complete. Press 1 when ready, or R to replay.`;
          captionDisplay.textContent = prompt;
          updateLiveAnnouncer(prompt);
          appendLog(`SPOKEN: ${prompt}`, 'speech');
        }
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

// Task 4.7: Respect skipNextAnnouncement. After a merged final-bell update the live
// region has already said everything, so only the live-region write is skipped; the
// title, caption, event log, sound and choices still update (design.md).
function handleAnnouncement(announcement: Announcement): void {
  const skipLiveRegion = skipNextAnnouncement;
  skipNextAnnouncement = false;

  const roomTitleEl = document.getElementById('room-title');
  if (roomTitleEl && stateMachine) {
    roomTitleEl.textContent = stateMachine.getCurrentStep().title;
  }

  const currentStep = stateMachine?.getCurrentStep();
  if (currentStep && currentStep.id.includes('input')) {
    scheduler.cancel();
  }

  const soundCueId = announcement.soundCue?.id || '';
  const isPatternCue =
    soundCueId === 'cue_pattern_round1' ||
    soundCueId === 'cue_pattern_round2' ||
    soundCueId === 'cue_pattern_round3';

  const textToSpeak = announcement.spokenText || announcement.text;
  // The event log's SPOKEN line records exactly what is sent to the live region.
  let spokenToLiveRegion: string | null = null;
  if (!skipLiveRegion) {
    // Task 4.4: the live region announces the start of playback once, with no pitch
    // names regardless of mode.
    spokenToLiveRegion = isPatternCue
      ? `Round ${getCurrentRound()}: listen to ${getExpectedPattern().length} bells.`
      : textToSpeak;
    updateLiveAnnouncer(spokenToLiveRegion);
  }
  const isInputStepAnnouncement =
    !!currentStep &&
    currentStep.id.endsWith('_input') &&
    !!currentStep.spokenCue &&
    announcement.spokenText === currentStep.spokenCue;
  // Task 4.5: in input steps the caption shows the canonical prompt
  // ("Enter the N bells. 1 low, 2 middle, 3 high.") rather than the engine's list of
  // internal choices, which would advertise keys 4-6.
  captionDisplay.textContent = isInputStepAnnouncement ? currentStep!.spokenCue! : announcement.text;
  // When skipped, the merged final-bell text was already logged by handleStrikeInput.
  if (spokenToLiveRegion !== null) appendLog(`SPOKEN: ${spokenToLiveRegion}`, 'speech');

  if (announcement.soundCue) {
    appendLog(`AUDIO CUE: ${announcement.soundCue.name}`, 'cue');
    if (isPatternCue) {
      // Task 4.4: play the pattern with the current assist mode.
      playPatternCues(assistMode);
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
    renderInputMode(assistMode);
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

// Task 4.5: Assist-aware input mode rendering
function renderInputMode(currentAssistMode: boolean): void {
  choicesContainer.innerHTML = '';
  const cues = [ORCHARD_CUES.bell_low, ORCHARD_CUES.bell_mid, ORCHARD_CUES.bell_high];
  cues.forEach((cue) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.setAttribute('type', 'button');

    const badge = document.createElement('span');
    badge.className = 'key-hint';
    badge.textContent = `[${cue.keyLabel}]`;

    btn.appendChild(badge);

    if (currentAssistMode) {
      btn.setAttribute('aria-label', `Strike ${cue.name} (${cue.pitchWord}), Key ${cue.keyLabel}`);
      btn.appendChild(document.createTextNode(`Strike ${cue.name} (${cue.pitchWord}) [${cue.keyLabel}]`));
    } else {
      btn.setAttribute('aria-label', `Strike Bell ${cue.keyNumber}, Key ${cue.keyLabel}`);
      btn.appendChild(document.createTextNode(`Strike Bell ${cue.keyNumber} [${cue.keyLabel}]`));
    }

    btn.addEventListener('click', () => {
      handleStrikeInput(cue.id, assistMode);
    });

    li.appendChild(btn);
    choicesContainer.appendChild(li);
  });

  const replayLi = document.createElement('li');
  const replayBtnEl = document.createElement('button');
  replayBtnEl.className = 'choice-btn';
  replayBtnEl.setAttribute('type', 'button');
  replayBtnEl.setAttribute('aria-label', 'Hear the bells again (R)');
  replayBtnEl.textContent = 'Hear the bells again (R)';
  replayBtnEl.addEventListener('click', () => {
    if (finalStrikePending) return;
    playerSequence = [];
    const stepId = stateMachine.getCurrentStep().id;
    if (stepId === 'round1_input') {
      stateMachine.selectChoice('replay_sequence');
    } else if (stepId === 'round2_input') {
      stateMachine.selectChoice('replay_sequence2');
    } else if (stepId === 'round3_input') {
      stateMachine.selectChoice('replay_sequence3');
    }
  });
  replayLi.appendChild(replayBtnEl);
  choicesContainer.appendChild(replayLi);
}

// Task 4.6: Assist-aware strike input with merged final-bell announcement
function handleStrikeInput(cueId: string, currentAssistMode: boolean): void {
  // Ignore strikes (keys 1-3 and the strike buttons) while the merged final-bell
  // announcement is pending, so it can't be overwritten and no new attempt starts.
  if (finalStrikePending) return;
  audio.playCue(cueId);
  playerSequence.push(cueId);

  const cue = ORCHARD_CUES[cueId];
  const round = getCurrentRound();
  const pattern = getExpectedPattern();
  const stepNum = playerSequence.length;

  if (playerSequence.length < pattern.length) {
    // Non-final bell
    if (currentAssistMode) {
      captionDisplay.textContent = `Struck ${cue.name} (${cue.pitchWord}) [${stepNum} of ${pattern.length}]`;
      appendLog(`INPUT: Struck ${cue.name} (${cue.pitchWord}) [${stepNum} of ${pattern.length}]`, 'cue');
      updateLiveAnnouncer(`${cue.pitchWord} bell struck, ${stepNum} of ${pattern.length}`);
    } else {
      captionDisplay.textContent = `Bell ${stepNum} of ${pattern.length}`;
      appendLog(`Bell ${stepNum} of ${pattern.length} rang.`, 'cue');
      updateLiveAnnouncer(`Bell ${stepNum} of ${pattern.length}`);
    }
  } else {
    // Final bell — build merged announcement
    const isMatch = playerSequence.every((val, idx) => val === pattern[idx]);
    const N = pattern.length;

    // Narrative strings from game.ts spokenCue fields (without trailing period)
    const round1Narrative = 'The first headstone awakens with azure flame';
    const round2Narrative = 'Azure flame spreads across the headstones';
    const round3Narrative = 'All headstones ignite with azure flame';

    // Capitalise first letter of pitchWord for Assist ON prefix
    const pitchCap = cue.pitchWord.charAt(0).toUpperCase() + cue.pitchWord.slice(1);

    let mergedString: string;
    if (isMatch) {
      const isFinalRound = round === 3;
      let narrative: string;
      if (round === 1) narrative = round1Narrative;
      else if (round === 2) narrative = round2Narrative;
      else narrative = round3Narrative;

      if (isFinalRound) {
        if (currentAssistMode) {
          mergedString = `${pitchCap} bell, ${N} of ${N}. Ritual complete! ${narrative}. You have mastered the Bone Orchard. Press 1 to restart.`;
        } else {
          mergedString = `Bell ${N} of ${N}. Ritual complete! ${narrative}. You have mastered the Bone Orchard. Press 1 to restart.`;
        }
      } else {
        if (currentAssistMode) {
          mergedString = `${pitchCap} bell, ${N} of ${N}. Pattern correct! ${narrative}. Press 1 to begin Round ${round + 1}.`;
        } else {
          mergedString = `Bell ${N} of ${N}. Pattern correct! ${narrative}. Press 1 to begin Round ${round + 1}.`;
        }
      }
    } else {
      if (currentAssistMode) {
        mergedString = `${pitchCap} bell, ${N} of ${N}. Pattern incorrect. Listen again. Press 1 to hear Round ${round}.`;
      } else {
        mergedString = `Bell ${N} of ${N}. Pattern incorrect. Listen again. Press 1 to hear Round ${round}.`;
      }
    }

    // Single live-region update with the merged string, logged exactly as sent
    lastResultAnnouncement = mergedString;
    updateLiveAnnouncer(mergedString);
    appendLog(`SPOKEN: ${mergedString}`, 'speech');

    // Caption and log use bell-position-only text
    if (currentAssistMode) {
      captionDisplay.textContent = `${pitchCap} bell, ${N} of ${N}`;
      appendLog(`INPUT: ${pitchCap} bell, ${N} of ${N}`, 'cue');
    } else {
      captionDisplay.textContent = `Bell ${N} of ${N}`;
      appendLog(`Bell ${N} of ${N} rang.`, 'cue');
    }

    playerSequence = [];
    finalStrikePending = true;
    if (pendingTransitionTimer) clearTimeout(pendingTransitionTimer);

    pendingTransitionTimer = setTimeout(() => {
      pendingTransitionTimer = null;
      finalStrikePending = false;
      skipNextAnnouncement = true;
      if (isMatch) {
        if (round === 1) stateMachine.selectChoice('round1_success');
        else if (round === 2) stateMachine.selectChoice('round2_success');
        else stateMachine.selectChoice('round3_success');
      } else {
        if (round === 1) stateMachine.selectChoice('round1_retry');
        else if (round === 2) stateMachine.selectChoice('round2_retry');
        else stateMachine.selectChoice('round3_retry');
      }
    }, 400);
  }
}

// Task 4.2 / 5.3: one Assist toggle shared by key A and the Assist Mode button
function toggleAssist(): void {
  assistMode = !assistMode;
  assistBtn?.setAttribute('aria-pressed', assistMode ? 'true' : 'false');
  const msg = assistMode
    ? 'Assist on: bell names will be spoken and shown'
    : 'Assist off';
  stateMachine.getAnnouncer().announce(msg, { priority: 'assertive' });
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
  if (pendingTransitionTimer) {
    clearTimeout(pendingTransitionTimer);
    pendingTransitionTimer = null;
  }
  finalStrikePending = false;
  skipNextAnnouncement = false;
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

  // Task 4.8: Mention Assist mode in L (look) and H (help) text
  function describeRoundAndControls(): void {
    const step = stateMachine.getCurrentStep();
    const round = getCurrentRound();
    const pattern = getExpectedPattern();
    const assistSuffix = ` Press A to toggle Assist mode (currently ${assistMode ? 'on' : 'off'}).`;
    if (step.id.includes('input')) {
      stateMachine.getAnnouncer().announce(
        `Round ${round} of 3. Enter the ${pattern.length}-bell pattern. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell. Press R to repeat the pattern. Press M to mute audio cues. Press X to restart.${assistSuffix}`,
        { priority: 'polite' }
      );
    } else if (step.id.includes('playback')) {
      stateMachine.getAnnouncer().announce(
        `Round ${round} of 3 pattern playback. ${step.description} Press 1 when ready to enter your sequence, or R to replay. Press M to mute audio cues. Press X to restart.${assistSuffix}`,
        { priority: 'polite' }
      );
    } else {
      // Replicate lookAround() text and append the Assist suffix
      const availableChoices = stateMachine.getAvailableChoices();
      const choicesText = availableChoices
        .map((c, i) => `Press ${i + 1} to ${c.label}`)
        .join('. ');
      const baseText = choicesText
        ? `${step.description} Available choices: ${choicesText}`
        : step.description;
      stateMachine.getAnnouncer().announce(
        `${baseText}${assistSuffix}`,
        { priority: 'polite' }
      );
    }
  }

  inputRouter = new KeyboardInputRouter(stateMachine, {
    onHelp: () => {
      stateMachine.getAnnouncer().announce(
        'Bone Orchard controls: Listen to the spirit bell sequence. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell. Press R to repeat the pattern. Press L to describe the round and controls. Press M to toggle audio cues. Press X to restart. Press A to toggle Assist mode — when on, bell pitch names are spoken and captioned.',
        { priority: 'assertive' }
      );
    },
    onLook: describeRoundAndControls,
    onMute: toggleMute,
    onRestart: handleRestart,
  });

  inputRouter.attach(window);

  // R during playback always replays the pattern (not the last announcement)
  const PLAYBACK_REPLAY_CHOICE: Record<string, string> = {
    round1_playback: 'replay_sequence',
    round2_playback: 'replay_sequence2',
    round3_playback: 'replay_sequence3',
  };

  // Custom key router intercept for input mode (1, 2, 3, and R) and R in playback
  window.addEventListener('keydown', (e) => {
    if (stateMachine) {
      const stepId = stateMachine.getCurrentStep().id;

      // Task 4.2: Key A handler for Assist toggle
      if ((e.key || '').toLowerCase() === 'a' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggleAssist();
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

      if (
        (stepId === 'round1_success' ||
          stepId === 'round2_success' ||
          stepId === 'orchard_victory' ||
          stepId === 'round1_retry' ||
          stepId === 'round2_retry' ||
          stepId === 'round3_retry') &&
        ((e.key || '').toLowerCase() === 'r' || e.code === 'KeyR')
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (lastResultAnnouncement) {
          updateLiveAnnouncer(lastResultAnnouncement);
          appendLog(`SPOKEN: ${lastResultAnnouncement}`, 'speech');
        } else {
          stateMachine.repeatLast();
        }
        return;
      }

      if (stepId === 'round1_input' || stepId === 'round2_input' || stepId === 'round3_input') {
        const key = (e.key || '').toLowerCase();
        const code = e.code || '';
        if (key === '1' || code === 'Digit1' || code === 'Numpad1') {
          e.preventDefault();
          e.stopImmediatePropagation();
          handleStrikeInput('bell_low', assistMode);
        } else if (key === '2' || code === 'Digit2' || code === 'Numpad2') {
          e.preventDefault();
          e.stopImmediatePropagation();
          handleStrikeInput('bell_mid', assistMode);
        } else if (key === '3' || code === 'Digit3' || code === 'Numpad3') {
          e.preventDefault();
          e.stopImmediatePropagation();
          handleStrikeInput('bell_high', assistMode);
        } else if (key === 'r' || code === 'KeyR') {
          // Task 4.5: replay from input mode — transition to the matching playback step,
          // which triggers handleAnnouncement, which calls playPatternCues(assistMode).
          // Guarded for ~400 ms after the final strike so R never reopens a passed round.
          e.preventDefault();
          e.stopImmediatePropagation();
          if (finalStrikePending) return;
          playerSequence = [];
          if (stepId === 'round1_input') stateMachine.selectChoice('replay_sequence');
          else if (stepId === 'round2_input') stateMachine.selectChoice('replay_sequence2');
          else if (stepId === 'round3_input') stateMachine.selectChoice('replay_sequence3');
        }
        // Task 4.3: Block keys 4, 5, 6 during input phase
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
  assistBtn?.addEventListener('click', toggleAssist);
  repeatBtn?.addEventListener('click', () => {
    if (finalStrikePending) return;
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
        // Task 4.5: use the new replay_sequence IDs from playback steps
        const replayId = stepId === 'round1_input' ? 'replay_sequence'
          : stepId === 'round2_input' ? 'replay_sequence2'
          : 'replay_sequence3';
        stateMachine.selectChoice(replayId);
      } else if (replayChoice) {
        stateMachine.selectChoice(replayChoice);
      }
    } else if (
      (stepId === 'round1_success' ||
        stepId === 'round2_success' ||
        stepId === 'orchard_victory' ||
        stepId === 'round1_retry' ||
        stepId === 'round2_retry' ||
        stepId === 'round3_retry') &&
      lastResultAnnouncement
    ) {
      updateLiveAnnouncer(lastResultAnnouncement);
      appendLog(`SPOKEN: ${lastResultAnnouncement}`, 'speech');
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
