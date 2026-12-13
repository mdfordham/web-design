function getCardSize() {
  return {
    width: Math.min(window.innerWidth * 0.84, 960, window.innerHeight * 1.09),
    height: Math.min(window.innerWidth * 0.63, 720, window.innerHeight * 0.82)
  };
}

function getStackScale() {
  return Math.min(0.32, 180 / getCardSize().width);
}

function getStackLayout(index) {
  return {
    x: index === 0 ? 0 : Math.sin(index * 1.7) * 10,
    y: index === 0 ? 0 : Math.cos(index * 1.3) * 8,
    rotation: index === 0 ? 0 : ((index * 11) % 17) - 8,
    zIndex: index === 0 ? 100 : index + 1
  };
}

function getScatterLayouts() {
  const { width: cardWidth, height: cardHeight } = getCardSize();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const extrasHeight = parseFloat(getComputedStyle(brandExtras).fontSize) * 5.56;
  const extrasGap = parseFloat(getComputedStyle(brandElement).fontSize) * 0.4;
  const extrasClearance = parseFloat(getComputedStyle(brandExtras).fontSize) * 1.25;
  const lowerHeight = extrasGap + extrasHeight;
  const titleCenterX = viewportWidth / 2;
  const titleCenterY = viewportHeight * 0.48 - lowerHeight / 2 + extrasHeight / 2 + extrasClearance / 2;
  const titleWidth = brandElement.offsetWidth * 0.55;
  const titleHeight = brandElement.offsetHeight * 0.55 + lowerHeight + extrasClearance;
  const gap = Math.max(3, Math.min(8, viewportWidth * 0.008));
  const random = Math.random;
  let scale = Math.min(
    Math.min(180, Math.max(60, viewportWidth * 0.14)) / cardWidth,
    viewportHeight * 0.2 / cardHeight,
    getStackScale()
  );
  let placements = null;
  let envelopeWidth = 0;
  let envelopeHeight = 0;

  for (let scaleAttempt = 0; scaleAttempt < 40; scaleAttempt += 1) {
    envelopeWidth = cardWidth * scale * 1.28;
    envelopeHeight = cardHeight * scale * 1.28;
    const maxX = (viewportWidth - envelopeWidth) / 2 - 10;
    const maxY = (viewportHeight - envelopeHeight) / 2 - 10;
    const candidates = [];
    let failed = false;

    for (let index = 0; index < cards.length; index += 1) {
      let bestCandidate = null;
      let bestSpacing = -1;

      if (index < 2) {
        const side = index === 0 ? -1 : 1;
        const position = {
          x: side * (titleWidth + envelopeWidth) / 2 + side * gap,
          y: 0
        };
        if (Math.abs(position.x) <= maxX && Math.abs(position.y) <= maxY) {
          candidates.push(position);
          continue;
        }
      }

      for (let attempt = 0; attempt < 450; attempt += 1) {
        const x = (random() * 2 - 1) * maxX;
        const y = (random() * 2 - 1) * maxY;
        const overlapsTitle =
          Math.abs(x - (titleCenterX - viewportWidth / 2)) <
            (titleWidth + envelopeWidth) / 2 + gap &&
          Math.abs(y - (titleCenterY - viewportHeight / 2)) <
            (titleHeight + envelopeHeight) / 2 + gap;
        if (overlapsTitle) {
          continue;
        }

        let nearestSpacing = Infinity;
        const overlapsPhoto = candidates.some((position) => {
          const deltaX = Math.abs(x - position.x);
          const deltaY = Math.abs(y - position.y);
          nearestSpacing = Math.min(
            nearestSpacing,
            Math.hypot(deltaX / (envelopeWidth + gap), deltaY / (envelopeHeight + gap))
          );
          return deltaX < envelopeWidth + gap && deltaY < envelopeHeight + gap;
        });

        if (!overlapsPhoto && nearestSpacing > bestSpacing) {
          bestSpacing = nearestSpacing;
          bestCandidate = { x, y };
        }
      }

      if (!bestCandidate) {
        failed = true;
        break;
      }
      candidates.push(bestCandidate);
    }

    if (!failed) {
      placements = candidates;
      break;
    }

    scale *= 0.94;
  }

  if (!placements) {
    throw new Error("Unable to place all photos without overlap.");
  }

  return cards.map((_, index) => ({
    x: placements[index].x,
    y: placements[index].y,
    scale,
    rotation: random() * 24 - 12,
    zIndex: index + 1
  }));
}

