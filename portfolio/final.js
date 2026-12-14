const photoFiles = ["MC 5.jpeg", "MC 2.jpeg", "MC 3.jpeg", "mc 4.jpeg", "MC 6.jpeg", "MC 7.jpeg", "Cat.jpeg", "Cathedral.jpeg", "Decal.jpeg", "Door 2.jpeg", "Door.jpeg", "Fordham 1.jpeg", "Fordham 2.jpeg", "Fordham 4.jpeg", "Governors Island.jpeg", "Me at bridge .jpeg", "Meow wolf.jpeg", "Mexico City 1.jpeg", "Portugal.jpeg", "Skyline 1.jpeg", "Skyline.jpeg", "St 1.jpeg", "Street .jpeg", "Trees.jpeg", "Untermeyer.jpeg", "Yankee stadium.jpeg", "bean.jpeg", "Paris.jpeg"];
const photoStage = document.querySelector(".stage");
const subtitles = document.querySelector(".subtitles");
const nameButton = document.querySelector(".heading");
const nameText = document.querySelector(".name");
const menu = document.querySelector(".menu");
const compassControl = document.querySelector(".housing");
const compassButton = document.querySelector(".dial");
const compassNeedle = document.querySelector(".needle");
const compassNeedleOffset = -42;
const compassGlow = document.querySelector(".glow");
const surveyPrompt = document.querySelector(".survey");
const surveyPromptText = document.querySelector(".message");
const surveyCurve = document.querySelector("#arc");
const surveyPromptBrackets = surveyPrompt.querySelectorAll(".surround");
const nameLabel = "MJ Donawa";
const cards = photoFiles.map((filename) => {
  const label = filename.replace(/\.jpeg$/i, "").trim();
  const card = document.createElement("button");
  const image = document.createElement("img");
  card.type = "button";
  card.disabled = true;
  card.className = "photograph";
  card.setAttribute("aria-label", `View ${label}`);
  image.src = `photo-thumbnails/${filename}`;
  image.alt = label;
  image.draggable = false;
  const back = document.createElement("div");
  back.className = "reverse";
  card.append(image, back);
  photoStage.append(card);
  return card;
});
let isReady = false;
let isScattered = false;
let isAnimating = false;
let pinnedCard = null;
let activePreviewCard = null;
let previewOverlay = null;
let aboutCard = null;
let firstRollThisVisit = true;
let revealMenuAfterCard = false;
let compassPausedForPreview = false;
let scatterLayouts = [];
let scatterAnimation;
let surveyPromptAnimation;
let surveyAttention;
let surveyPromptDismissed = false;

function makeCompassClip(id, shape, attributes) {
  const namespace = "http://www.w3.org/2000/svg";
  const clip = document.createElementNS(namespace, "clipPath");
  const outline = document.createElementNS(namespace, shape);
  clip.id = id;
  gsap.set(outline, { attr: attributes });
  clip.append(outline);
  document.querySelector(".compass defs").append(clip);
}

makeCompassClip("silhouette", "path", {
  d: "M255 213 330 289 454 353 485 430 574 517 630 558 691 644 805 738 841 824 940 943 925 957 838 871 735 820 705 747 634 674 561 641 492 533 382 440 346 363 254 232Z"
});
makeCompassClip("pivot", "circle", { cx: 599, cy: 596, r: 64 });
gsap.set([".mask", ".needle use"], { clipPath: "url(#silhouette)" });
gsap.set(".compass .center", { clipPath: "url(#pivot)" });
gsap.set(surveyCurve, { attr: { d: "M 20 105 Q 320 105 620 105" } });
gsap.set(compassControl, {
  xPercent: -50,
  yPercent: -50,
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  autoAlpha: 0
});
gsap.set(compassButton, { autoAlpha: 0, scale: 0.6 });

function showCompassAndPrompt() {
  gsap.set(compassControl, { autoAlpha: 1 });
  showSurveyPrompt();
}

function getDisplayLayout(index) {
  const layout = scatterLayouts[index];
  if (cards[index] !== aboutCard) return layout;
  const scale = layout.scale * 2;
  const size = getCardSize();
  const angle = layout.rotation * Math.PI / 180;
  const width = (Math.abs(Math.cos(angle)) * size.width + Math.abs(Math.sin(angle)) * size.height) * scale;
  const height = (Math.abs(Math.sin(angle)) * size.width + Math.abs(Math.cos(angle)) * size.height) * scale;
  const maxX = Math.max(0, (window.innerWidth - width) / 2 - 8);
  const maxY = Math.max(0, (window.innerHeight - height) / 2 - 8);
  return {
    ...layout,
    x: gsap.utils.clamp(-maxX, maxX, layout.x),
    y: gsap.utils.clamp(-maxY, maxY, layout.y),
    scale,
    zIndex: 110
  };
}

function placePhotos() {
  scatterLayouts = getScatterLayouts();
  gsap.set(cards, {
    xPercent: -50,
    yPercent: -50,
    x: (index) => scatterLayouts[index].x,
    y: (index) => scatterLayouts[index].y,
    scale: (index) => scatterLayouts[index].scale,
    rotation: (index) => scatterLayouts[index].rotation,
    zIndex: (index) => scatterLayouts[index].zIndex,
    rotationY: 0,
    autoAlpha: 1
  });
  isReady = true;
  isScattered = true;
  isAnimating = false;
}

function scatterPhotos() {
  dismissPreview(false);
  gsap.killTweensOf(cards);
  isScattered = true;
  isAnimating = true;
  scatterLayouts = getScatterLayouts();
  scatterAnimation = gsap.to(cards, {
    x: (index) => getDisplayLayout(index).x,
    y: (index) => getDisplayLayout(index).y,
    scale: (index) => getDisplayLayout(index).scale,
    rotation: (index) => scatterLayouts[index].rotation,
    zIndex: (index) => getDisplayLayout(index).zIndex,
    rotationY: 0,
    autoAlpha: 1,
    duration: 0.9,
    ease: "power3.inOut",
    stagger: {
      each: 0.025,
      from: "random"
    },
    onComplete: () => {
      isAnimating = false;
    }
  });
}

function makeCardBack() {
  const image = document.createElement("img");
  image.className = "contact";
  image.src = "BC%20Name%202.png";
  image.alt = "MJ Donawa. Based in NYC. Fordham University: B.A. Urban Studies. Visual Arts and Economics Minor. +1 (832)-497-7279. Mdonawa1@fordham.edu. Interests: Urban Planning, Policy Research, Data Analysis, Architecture.";
  image.draggable = false;
  return image;
}

function showSurveyPrompt() {
  surveyPromptAnimation?.kill();
  surveyAttention?.kill();
  surveyPromptDismissed = false;
  surveyPrompt.classList.remove("attention");
  gsap.set(surveyPromptBrackets, { autoAlpha: 1 });
  gsap.set(surveyPromptText, { clipPath: "inset(-0.2em 50%)" });
  surveyPromptAnimation = gsap.timeline({
    onComplete: () => {
      surveyPrompt.disabled = false;
      surveyAttention = gsap.delayedCall(1, () => {
        surveyPrompt.classList.add("attention");
      });
    }
  }).fromTo(surveyPromptBrackets[0], {
    left: "50%",
    xPercent: -100
  }, {
    left: "-0.6em",
    xPercent: 0,
    duration: 0.7,
    ease: "power2.out"
  }, 0).fromTo(surveyPromptBrackets[1], {
    right: "50%",
    xPercent: 100
  }, {
    right: "-0.6em",
    xPercent: 0,
    duration: 0.7,
    ease: "power2.out"
  }, 0).to(surveyPromptText, {
    clipPath: "inset(-0.2em 0%)",
    duration: 0.7,
    ease: "power2.out"
  }, 0).fromTo(surveyPrompt, {
    autoAlpha: 0
  }, {
    autoAlpha: 1,
    duration: 0.2
  }, 0).to(surveyPromptBrackets, {
    autoAlpha: 0,
    duration: 0.3,
    ease: "power1.out"
  }, 0.95).to(surveyCurve, {
    attr: { d: "M 20 155 Q 320 -35 620 155" },
    duration: 0.85,
    ease: "power2.inOut"
  }, 1.05).call(startCompassSpin, [], 1.8).to(compassButton, {
    autoAlpha: 1,
    scale: 1,
    duration: 0.4,
    ease: "back.out(1.7)"
  }, 1.8).to(compassGlow, {
    opacity: 1,
    duration: 0.4
  }, 1.8);
}

function hideSurveyPrompt() {
  surveyPromptAnimation?.kill();
  surveyAttention?.kill();
  gsap.killTweensOf(surveyPrompt);
  surveyPromptDismissed = true;
  surveyPrompt.disabled = true;
  gsap.set(surveyPrompt, { autoAlpha: 0 });
}

function revealCard(card) {
  const index = cards.indexOf(card);
  const layout = isScattered
    ? getDisplayLayout(index)
    : { ...getStackLayout(index), scale: getStackScale() * 2 };
  card.dataset.cardFace = "about";
  card.setAttribute("aria-label", "View MJ Donawa's business card");
  card.querySelector(".reverse").replaceChildren(makeCardBack());
  card.classList.remove("flipped");
  gsap.timeline().to(card, {
    rotationY: 90,
    duration: 0.35,
    ease: "power2.in"
  }).call(() => card.classList.add("flipped")).set(card, {
    rotationY: -90
  }).to(card, {
    rotationY: 0,
    x: layout.x,
    y: layout.y,
    scale: layout.scale,
    zIndex: layout.zIndex,
    duration: 0.35,
    ease: "power2.out"
  });
}

function revealReturnAboutCard() {
  firstRollThisVisit = false;
  nameButton.disabled = false;
  subtitles.classList.add("ready");
  cards.forEach((card) => { card.disabled = false; });
  photoStage.classList.add("shadows");
  gsap.killTweensOf(compassGlow);
  gsap.set(compassGlow, { opacity: 0 });
  hideSurveyPrompt();
  revealAboutCard(false);
}

function resetSpecialCards() {
  dismissPreview(false);
  gsap.killTweensOf(cards);
  if (aboutCard && isScattered) {
    gsap.set(aboutCard, scatterLayouts[cards.indexOf(aboutCard)]);
  } else if (aboutCard) {
    const index = cards.indexOf(aboutCard);
    gsap.set(aboutCard, { ...getStackLayout(index), scale: getStackScale() });
  }
  cards.forEach((card) => {
    delete card.dataset.cardFace;
    card.classList.remove("flipped");
    card.setAttribute("aria-label", `View ${card.querySelector("img").alt}`);
    card.querySelector(".reverse").replaceChildren();
    gsap.set(card, {
      rotationY: 0
    });
  });
  aboutCard = null;
}

function revealAboutCard(openPreview = true, selectedCard = null) {
  if (!aboutCard) {
    const previousPhoto = sessionStorage.getItem("portfolioAboutPhoto");
    const availableCards = cards.filter((_, index) => photoFiles[index] !== previousPhoto);
    aboutCard = selectedCard ?? availableCards[Math.floor(Math.random() * availableCards.length)];
    sessionStorage.setItem("portfolioAboutPhoto", photoFiles[cards.indexOf(aboutCard)]);
    revealCard(aboutCard);
  }
  if (openPreview) {
    hideSurveyPrompt();
    if (activePreviewCard !== aboutCard) showPreview(aboutCard, true, true);
    else pinnedCard = aboutCard;
    previewOverlay.classList.add("pinned");
  }
}

function getCompassCard(angle) {
  const radians = angle * Math.PI / 180;
  const directionX = Math.sin(radians);
  const directionY = -Math.cos(radians);
  const previousPhoto = sessionStorage.getItem("portfolioAboutPhoto");
  const compass = compassButton.getBoundingClientRect();
  const available = cards.filter((_, index) => photoFiles[index] !== previousPhoto).map((card) => {
    const bounds = card.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2 - (compass.left + compass.width / 2);
    const y = bounds.top + bounds.height / 2 - (compass.top + compass.height / 2);
    return { card, match: (x * directionX + y * directionY) / (Math.hypot(x, y) || 1) };
  });
  const opposite = available.filter(({ match }) => match <= -0.5);
  if (opposite.length) return opposite[Math.floor(Math.random() * opposite.length)].card;
  return available.reduce((best, option) => option.match < best.match ? option : best).card;
}

function showPreview(card, flipIn = false, pin = false) {
  if (pin) pinnedCard = card;
  if (activePreviewCard === card && previewOverlay) return;
  dismissPreview(false);
  if (pin) pinnedCard = card;
  activePreviewCard = card;
  const preview = document.createElement("div");
  const bounds = card.getBoundingClientRect();
  const cardSize = getCardSize();
  const width = card.dataset.cardFace
    ? Math.min(cardSize.width * 1.12, 810, window.innerWidth * 0.94, window.innerHeight * 0.9 * 1050 / 600)
    : cardSize.width;
  const height = card.dataset.cardFace ? width * 600 / 1050 : cardSize.height;
  preview.className = "preview";
  const face = card.dataset.cardFace;
  if (face) {
    const previewBack = document.createElement("div");
    previewBack.className = "backing";
    previewBack.setAttribute("role", "group");
    previewBack.setAttribute("aria-label", "MJ Donawa's business card");
    previewBack.append(card.querySelector(".contact").cloneNode(true));
    preview.append(previewBack);
    preview.setAttribute("role", "group");
    preview.setAttribute("aria-label", "MJ Donawa's business card");
    gsap.set(preview, {
      rotationY: flipIn ? 90 : 0
    });
  } else {
    const image = card.querySelector("img");
    const previewImage = image.cloneNode();
    previewImage.src = `my_photos/${photoFiles[cards.indexOf(card)]}`;
    previewImage.alt = image.alt;
    preview.append(previewImage);
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", image.alt);
  }
  photoStage.append(preview);
  previewOverlay = preview;
  preview.addEventListener("click", () => dismissPreview());
  subtitles.classList.add("viewing");
  gsap.to([nameButton, ...(menu.children.length ? [menu] : []), compassButton, surveyPrompt], {
    autoAlpha: 0,
    duration: 0.18,
    ease: "power1.out"
  });
  gsap.set(preview, {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height
  });
  const previewTimeline = gsap.timeline().to(preview, {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width,
    height,
    duration: 0.55,
    ease: "power3.inOut"
  });
  if (face && flipIn) previewTimeline.to(preview, {
    rotationY: 0,
    duration: 0.7,
    ease: "power2.inOut"
  }, "-=0.2");
}

function dismissPreview(animate = true) {
  const preview = previewOverlay;
  const card = activePreviewCard;
  const revealMenu = revealMenuAfterCard && card === aboutCard;
  previewOverlay = null;
  activePreviewCard = null;
  pinnedCard = null;
  if (!preview) return;
  subtitles.classList.remove("viewing");
  gsap.to([nameButton, ...(menu.children.length ? [menu] : []), compassButton, ...(surveyPromptDismissed ? [] : [surveyPrompt])], {
    autoAlpha: 1,
    duration: animate ? 0.24 : 0.16,
    ease: "power1.out"
  });
  gsap.killTweensOf(preview);
  if (!animate || !card) {
    preview.remove();
    finishPreview(revealMenu);
    return;
  }
  const bounds = card.getBoundingClientRect();
  gsap.to(preview, {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height,
    duration: 0.3,
    ease: "power2.in",
    onComplete: () => {
      preview.remove();
      finishPreview(revealMenu);
    }
  });
}

function finishPreview(revealMenu) {
  if (revealMenu) {
    showMenuAfterCard();
  } else if (compassPausedForPreview) {
    compassPausedForPreview = false;
    startCompassSpin();
  }
}

function showMenuAfterCard() {
  revealMenuAfterCard = false;
  cards.forEach((card) => { card.disabled = false; });
  photoStage.classList.add("shadows");
  hideSurveyPrompt();
  if (compassPausedForPreview) {
    compassPausedForPreview = false;
    startCompassSpin();
  }
  animateExtraWords();
}

function restackPhotos() {
  dismissPreview(false);
  scatterAnimation?.kill();
  gsap.killTweensOf(cards);
  isReady = true;
  isScattered = false;
  isAnimating = true;
  pinnedCard = null;
  gsap.timeline({
    onComplete: () => {
      isAnimating = false;
    }
  }).to(cards, {
    x: (index) => getStackLayout(index).x,
    y: (index) => getStackLayout(index).y,
    scale: getStackScale() * 0.78,
    rotation: (index) => getStackLayout(index).rotation,
    rotationY: (index) => index % 2 === 0 ? 82 : -82,
    autoAlpha: 0.72,
    zIndex: (index) => getStackLayout(index).zIndex,
    duration: 0.42,
    ease: "power2.in",
    stagger: {
      each: 0.018,
      from: "edges"
    }
  }).to(cards, {
    scale: getStackScale(),
    rotationY: 0,
    autoAlpha: 1,
    duration: 0.62,
    ease: "power3.out",
    stagger: {
      each: 0.018,
      from: "center"
    }
  }, "-=0.08");
}
const menuOrigins = new Map([
  ["internships", "Internships"],
  ["map", "Interactive Map"],
  ["work", "Work"]
]);

function getHomeReturn() {
  const url = new URL(location.href);
  const origin = menuOrigins.get(url.searchParams.get("from"));
  if (origin) {
    url.searchParams.delete("from");
    history.replaceState({
      ...history.state,
      homeMenuSelection: origin
    }, "", url.href);
    return origin;
  }
  const navigation = performance.getEntriesByType("navigation")[0];
  const selected = history.state?.homeMenuSelection;
  return navigation?.type === "back_forward" && [...menuOrigins.values()].includes(selected) ? selected : null;
}

function restoreHome(selected) {
  const phrase = document.createElement("span");
  phrase.className = "phrase";
  renderCurvedName(phrase);
  nameText.replaceChildren(phrase);
  nameText.style.visibility = "visible";
  nameButton.setAttribute("aria-label", nameLabel);
  gsap.set(nameButton, {
    scale: 0.55
  });
  gsap.set(compassControl, {
    autoAlpha: 1
  });
  gsap.set(compassButton, { autoAlpha: 1, scale: 1 });
  gsap.set(compassNeedle, {
    rotation: 0
  });
  startCompassSpin();
  const fontReady = document.fonts?.ready ?? Promise.resolve();
  fontReady.then(() => {
    gsap.set(nameButton, {
      scale: 1
    });
    sizeNameButton();
    gsap.set(nameButton, {
      scale: 0.55
    });
    animateExtraWords(selected);
    placePhotos();
    revealReturnAboutCard();
  });
}
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  const selected = history.state?.homeMenuSelection;
  if (![...menuOrigins.values()].includes(selected)) return;
  resetSpecialCards();
  animateExtraWords(selected);
  revealReturnAboutCard();
});
cards.forEach((card) => {
  card.addEventListener("mouseenter", () => {
    if (!card.disabled && isReady && !isAnimating && !pinnedCard && !card.dataset.cardFace) showPreview(card);
  });
  card.addEventListener("mouseleave", () => {
    if (pinnedCard !== card && activePreviewCard === card) dismissPreview();
  });
  card.addEventListener("click", () => {
    if (card.disabled || !isReady || isAnimating) return;
    if (!isScattered) {
      scatterPhotos();
      return;
    }
    if (pinnedCard && pinnedCard !== card) dismissPreview(false);
    if (activePreviewCard !== card) showPreview(card);
    pinnedCard = card;
    previewOverlay.classList.add("pinned");
  });
});
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (target !== photoStage || !isReady || isAnimating) return;
  if (activePreviewCard) dismissPreview();
  if (!isScattered) scatterPhotos();
});
nameButton.addEventListener("click", () => {
  if (isReady && !isAnimating && isScattered) {
    restackPhotos();
  }
});

function compassTurn(angle, target) {
  return ((target - angle - compassNeedleOffset + 180) % 360 + 360) % 360 - 180;
}

window.addEventListener("pointermove", (event) => {
  if (!isReady || isAnimating || compassPausedForPreview || activePreviewCard ||
      gsap.getProperty(compassButton, "opacity") < 1) return;
  const bounds = compassButton.getBoundingClientRect();
  const dx = event.clientX - (bounds.left + bounds.width / 2);
  const dy = event.clientY - (bounds.top + bounds.height / 2);
  if (!dx && !dy) return;
  const angle = gsap.getProperty(compassNeedle, "rotation");
  const target = Math.atan2(dx, -dy) * 180 / Math.PI;
  const turn = compassTurn(angle, target);
  gsap.to(compassNeedle, { rotation: angle + turn, duration: 0.8, ease: "power2.out", overwrite: true });
});
surveyPrompt.addEventListener("click", () => {
  if (!isReady || isAnimating || !firstRollThisVisit) return;
  surveyAttention?.kill();
  nameButton.disabled = false;
  subtitles.classList.add("ready");
  dismissPreview(false);
  const angle = gsap.getProperty(compassNeedle, "rotation");
  const card = getCompassCard(angle + compassNeedleOffset);
  const compassBounds = compassButton.getBoundingClientRect();
  const cardBounds = card.getBoundingClientRect();
  const dx = cardBounds.left + cardBounds.width / 2 - (compassBounds.left + compassBounds.width / 2);
  const dy = cardBounds.top + cardBounds.height / 2 - (compassBounds.top + compassBounds.height / 2);
  const targetAngle = Math.atan2(dx, -dy) * 180 / Math.PI;
  const turn = compassTurn(angle, targetAngle);
  stopCompassSpin();
  compassPausedForPreview = true;
  firstRollThisVisit = false;
  isAnimating = true;
  revealMenuAfterCard = true;
  gsap.to(compassGlow, { opacity: 0, duration: 0.25, overwrite: true });
  gsap.to(compassNeedle, {
    rotation: angle + turn,
    duration: 1.5,
    ease: "power2.inOut",
    onComplete: () => {
      isAnimating = false;
      revealAboutCard(true, card);
    }
  });
});
const returnMenu = getHomeReturn();
if (returnMenu) {
  restoreHome(returnMenu);
} else {
  animateName();
  placePhotos();
}
