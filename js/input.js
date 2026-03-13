let leftActive = false;
let rightActive = false;
let onFlipperChange = null;
let onLaunchStart = null;
let onLaunchRelease = null;

function initInput(callbacks) {
  onFlipperChange = callbacks.onFlipperChange;
  onLaunchStart = callbacks.onLaunchStart;
  onLaunchRelease = callbacks.onLaunchRelease;

  const canvas = document.getElementById('game-canvas');
  const launchBtn = document.getElementById('launch-btn');

  canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
  canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
  canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });

  launchBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (onLaunchStart) onLaunchStart();
  }, { passive: false });

  launchBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (onLaunchRelease) onLaunchRelease();
  }, { passive: false });

  launchBtn.addEventListener('touchcancel', (e) => {
    e.preventDefault();
    if (onLaunchRelease) onLaunchRelease();
  }, { passive: false });

  launchBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (onLaunchStart) onLaunchStart();
  });

  launchBtn.addEventListener('mouseup', (e) => {
    e.preventDefault();
    if (onLaunchRelease) onLaunchRelease();
  });

  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
}

function handleTouchStart(e) {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    const side = getTouchSide(touch);
    if (side === 'left' && !leftActive) {
      leftActive = true;
      if (onFlipperChange) onFlipperChange('left', true);
    } else if (side === 'right' && !rightActive) {
      rightActive = true;
      if (onFlipperChange) onFlipperChange('right', true);
    }
  }
}

function handleTouchEnd(e) {
  e.preventDefault();
  let anyLeft = false;
  let anyRight = false;

  for (const touch of e.touches) {
    const side = getTouchSide(touch);
    if (side === 'left') anyLeft = true;
    if (side === 'right') anyRight = true;
  }

  if (leftActive && !anyLeft) {
    leftActive = false;
    if (onFlipperChange) onFlipperChange('left', false);
  }
  if (rightActive && !anyRight) {
    rightActive = false;
    if (onFlipperChange) onFlipperChange('right', false);
  }
}

function getTouchSide(touch) {
  const w = window.innerWidth;
  const x = touch.clientX;
  if (x < w * 0.45) return 'left';
  if (x > w * 0.55) return 'right';
  return 'center';
}

let launchHeld = false;

function handleKeyDown(e) {
  if (e.repeat) return;

  switch (e.code) {
    case 'ArrowLeft':
    case 'KeyZ':
      if (!leftActive) {
        leftActive = true;
        if (onFlipperChange) onFlipperChange('left', true);
      }
      break;
    case 'ArrowRight':
    case 'Slash':
      if (!rightActive) {
        rightActive = true;
        if (onFlipperChange) onFlipperChange('right', true);
      }
      break;
    case 'Space':
    case 'ArrowUp':
      e.preventDefault();
      if (!launchHeld) {
        launchHeld = true;
        if (onLaunchStart) onLaunchStart();
      }
      break;
  }
}

function handleKeyUp(e) {
  switch (e.code) {
    case 'ArrowLeft':
    case 'KeyZ':
      leftActive = false;
      if (onFlipperChange) onFlipperChange('left', false);
      break;
    case 'ArrowRight':
    case 'Slash':
      rightActive = false;
      if (onFlipperChange) onFlipperChange('right', false);
      break;
    case 'Space':
    case 'ArrowUp':
      if (launchHeld) {
        launchHeld = false;
        if (onLaunchRelease) onLaunchRelease();
      }
      break;
  }
}

function destroy() {
  document.removeEventListener('keydown', handleKeyDown);
  document.removeEventListener('keyup', handleKeyUp);
}

export { initInput, destroy };
