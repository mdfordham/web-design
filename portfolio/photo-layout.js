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
  const {
    width: cardWidth,
    height: cardHeight
  } = getCardSize();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  let title = nameText.querySelector(".curved text");
  let sample;
  if (!title) {
    sample = document.createElement("span");
    sample.className = "phrase";
    renderCurvedName(sample).id = "sample";
    sample.querySelector("textPath").setAttribute("href", "#sample");
    nameText.append(sample);
    title = sample.querySelector("text");
  }
  const titleBounds = title.getBoundingClientRect();
  sample?.remove();
  const compassBounds = compassControl.getBoundingClientRect();
  const surveyBounds = surveyPrompt.getBoundingClientRect();
  const menuBounds = menu.getBoundingClientRect();
  const menuSize = parseFloat(getComputedStyle(menu).fontSize);
  const menuWidth = menuSize * 11.5;
  const areas = [
    titleBounds,
    {
      left: Math.min(compassBounds.left, surveyBounds.left),
      right: Math.max(compassBounds.right, surveyBounds.right),
      top: Math.min(compassBounds.top, surveyBounds.top) - 10,
      bottom: Math.max(compassBounds.bottom, surveyBounds.bottom)
    },
    {
      left: viewportWidth / 2 - menuWidth / 2,
      right: viewportWidth / 2 + menuWidth / 2,
      top: menuBounds.top - 8,
      bottom: menuBounds.top + menuSize * 5.56
    }
  ];
  const gap = Math.max(2, Math.min(5, viewportWidth * 0.006));
  const random = Math.random;
  let scale = Math.min(Math.min(180, Math.max(60, viewportWidth * 0.14)) / cardWidth, viewportHeight * 0.2 / cardHeight, getStackScale());
  let placements = null;
  let envelopeWidth = 0;
  let envelopeHeight = 0;
  for (let scaleAttempt = 0; scaleAttempt < 40; scaleAttempt += 1) {
    envelopeWidth = cardWidth * scale * 1.14;
    envelopeHeight = cardHeight * scale * 1.26;
    const maxX = (viewportWidth - envelopeWidth) / 2 - 10;
    const maxY = (viewportHeight - envelopeHeight) / 2 - 10;
    const candidates = [];
    let failed = false;
    for (let index = 0; index < cards.length; index += 1) {
      let bestCandidate = null;
      let bestSpacing = -1;
      for (let attempt = 0; attempt < 450; attempt += 1) {
        const x = (random() * 2 - 1) * maxX;
        const y = (random() * 2 - 1) * maxY;
        const left = viewportWidth / 2 + x - envelopeWidth / 2 - gap;
        const right = viewportWidth / 2 + x + envelopeWidth / 2 + gap;
        const top = viewportHeight / 2 + y - envelopeHeight / 2 - gap;
        const bottom = viewportHeight / 2 + y + envelopeHeight / 2 + gap;
        if (areas.some((area) => left < area.right && right > area.left && top < area.bottom && bottom > area.top)) {
          continue;
        }
        let nearestSpacing = Infinity;
        const overlapsPhoto = candidates.some((position) => {
          const deltaX = Math.abs(x - position.x);
          const deltaY = Math.abs(y - position.y);
          nearestSpacing = Math.min(nearestSpacing, Math.hypot(deltaX / (envelopeWidth + gap), deltaY / (envelopeHeight + gap)));
          return deltaX < envelopeWidth + gap && deltaY < envelopeHeight + gap;
        });
        if (!overlapsPhoto && nearestSpacing > bestSpacing) {
          bestSpacing = nearestSpacing;
          bestCandidate = {
            x,
            y
          };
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
