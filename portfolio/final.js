const photoFiles = ["MC 5.jpeg", "MC 2.jpeg", "MC 3.jpeg", "mc 4.jpeg", "MC 6.jpeg", "MC 7.jpeg", "Cat.jpeg", "Cathedral.jpeg", "Decal.jpeg", "Door 2.jpeg", "Door.jpeg", "Fordham 1.jpeg", "Fordham 2.jpeg", "Fordham 4.jpeg", "Governors Island.jpeg", "Me at bridge .jpeg", "Meow wolf.jpeg", "Mexico City 1.jpeg", "Portugal.jpeg", "Skyline 1.jpeg", "Skyline.jpeg", "St 1.jpeg", "Street .jpeg", "Trees.jpeg", "Untermeyer.jpeg", "Yankee stadium.jpeg", "bean.jpeg", "Paris.jpeg"];
const photoStage = document.querySelector(".photoStage");
const subtitles = document.querySelector(".subtitles");
const nameButton = document.querySelector(".nameButton");
const nameText = document.querySelector(".name");
const menu = document.querySelector(".menu");
const diceControl = document.querySelector(".diceControl");
const diceButton = document.querySelector(".diceButton");
const diceCube = document.querySelector(".diceCube");
const diceGlow = document.querySelector(".diceGlow");
const dicePrompt = document.querySelector(".dicePrompt");
const dicePromptText = document.querySelector(".dicePromptText");
const dicePromptBrackets = dicePrompt.querySelectorAll(".dicePromptBracket");
const nameLabel = "MJ Donawa";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const randomLetter = () => alphabet[Math.floor(Math.random() * alphabet.length)];
const cards = photoFiles.map((filename) => {
  const label = filename.replace(/\.jpeg$/i, "").trim();
  const card = document.createElement("button");
  const image = document.createElement("img");
  card.type = "button";
  card.className = "photoCard";
  card.setAttribute("aria-label", `View ${label}`);
  image.src = `photo-thumbnails/${filename}`;
  image.alt = label;
  image.draggable = false;
  const back = document.createElement("div");
  back.className = "photoCardBack";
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
let scatterLayouts = [];
let introAnimation;
let scatterAnimation;
let dicePromptAnimation;
let mapReturnAnimation;
let dicePromptDismissed = false;
buildDiceCube();
gsap.set(diceControl, {
  xPercent: -50,
  yPercent: -50,
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  rotationY: 0,
  autoAlpha: 0
});

function scatterPhotos() {
  dismissPreview(false);
  gsap.killTweensOf(cards);
  isScattered = true;
  isAnimating = true;
  scatterLayouts = getScatterLayouts();
  scatterAnimation = gsap.timeline({
    onComplete: () => {
      isAnimating = false;
    }
  }).to(cards, {
    x: (index) => scatterLayouts[index].x,
    y: (index) => scatterLayouts[index].y,
    scale: (index) => scatterLayouts[index].scale,
    rotation: (index) => scatterLayouts[index].rotation,
    zIndex: (index) => scatterLayouts[index].zIndex,
    rotationY: 0,
    autoAlpha: 1,
    duration: 0.9,
    ease: "power3.inOut",
    stagger: {
      each: 0.025,
      from: "random"
    }
  });
}

function makeCardBack() {
  const image = document.createElement("img");
  image.className = "businessCardImage";
  image.src = "BC%20Name%202.png";
  image.alt = "MJ Donawa. Based in NYC. Fordham University: B.A. Urban Studies. Visual Arts and Economics Minor. +1 (832)-497-7279. Mdonawa1@fordham.edu. Interests: Urban Planning, Policy Research, Data Analysis, Architecture.";
  image.draggable = false;
  return image;
}

function showDicePrompt(text) {
  dicePromptAnimation?.kill();
  dicePromptDismissed = false;
  dicePromptText.textContent = text;
  gsap.to(diceGlow, { opacity: 1, duration: 0.4, overwrite: true });
  gsap.set(dicePromptBrackets, {
    autoAlpha: 1
  });
  dicePromptAnimation = gsap.timeline().fromTo(dicePromptBrackets[0], {
    left: "50%",
    xPercent: -100
  }, {
    left: "-0.6em",
    xPercent: 0,
    duration: 0.7,
    ease: "power2.out"
  }, 0).fromTo(dicePromptBrackets[1], {
    right: "50%",
    xPercent: 100
  }, {
    right: "-0.6em",
    xPercent: 0,
    duration: 0.7,
    ease: "power2.out"
  }, 0).fromTo(dicePromptText, {
    clipPath: "inset(-0.3em 50%)"
  }, {
    clipPath: "inset(-0.3em 0%)",
    duration: 0.7,
    ease: "power2.out"
  }, 0).set(dicePromptText, {
    clearProps: "clipPath"
  }, 0.7).fromTo(dicePrompt, {
    autoAlpha: 0
  }, {
    autoAlpha: 1,
    duration: 0.2
  }, 0).to(dicePromptBrackets, {
    autoAlpha: 0,
    duration: 0.3,
    ease: "power1.out"
  }, 1.1);
}

function hideDicePrompt() {
  dicePromptAnimation?.kill();
  gsap.killTweensOf(dicePrompt);
  dicePromptDismissed = true;
  gsap.set(dicePrompt, { autoAlpha: 0 });
}

function revealCard(card) {
  card.dataset.cardFace = "about";
  card.setAttribute("aria-label", "View MJ Donawa's business card");
  card.querySelector(".photoCardBack").replaceChildren(makeCardBack());
  card.classList.remove("is-flipped");
  gsap.timeline().to(card, {
    rotationY: 90,
    duration: 0.35,
    ease: "power2.in"
  }).call(() => card.classList.add("is-flipped")).set(card, {
    rotationY: -90
  }).to(card, {
    rotationY: 0,
    duration: 0.35,
    ease: "power2.out"
  });
}

function revealReturnAboutCard(selected) {
  firstRollThisVisit = false;
  gsap.killTweensOf(diceGlow);
  gsap.set(diceGlow, { opacity: 0 });
  hideDicePrompt();
  revealAboutCard(false);
  if (selected === "Interactive Map" && sessionStorage.getItem("portfolioMapIntroShown") !== "true") {
    sessionStorage.setItem("portfolioMapIntroShown", "true");
    showMapReturnIntro();
  }
}

function resetSpecialCards() {
  dismissPreview(false);
  gsap.killTweensOf(cards);
  cards.forEach((card) => {
    delete card.dataset.cardFace;
    card.classList.remove("is-flipped");
    card.setAttribute("aria-label", `View ${card.querySelector("img").alt}`);
    card.querySelector(".photoCardBack").replaceChildren();
    gsap.set(card, {
      rotationY: 0
    });
  });
  aboutCard = null;
}

function revealAboutCard(openPreview = true) {
  if (!aboutCard) {
    const previousPhoto = sessionStorage.getItem("portfolioAboutPhoto");
    const availableCards = cards.filter((_, index) => photoFiles[index] !== previousPhoto);
    aboutCard = availableCards[Math.floor(Math.random() * availableCards.length)];
    sessionStorage.setItem("portfolioAboutPhoto", photoFiles[cards.indexOf(aboutCard)]);
    revealCard(aboutCard);
  }
  if (openPreview) {
    hideDicePrompt();
    if (activePreviewCard !== aboutCard) showPreview(aboutCard, true, true);
    else pinnedCard = aboutCard;
    previewOverlay.classList.add("pinned");
  }
}

function showMapReturnIntro() {
  showPreview(aboutCard, false, true);
  previewOverlay.classList.add("pinned");
  const preview = previewOverlay;
  const previewBack = preview.querySelector(".photoPreviewBack");
  const businessCard = previewBack.querySelector(".businessCardImage");
  const overlay = document.createElement("div");
  overlay.className = "mapReturnSlices";
  overlay.setAttribute("role", "img");
  overlay.setAttribute("aria-label", "Need a map?");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slices = Array.from({ length: 3 }, (_, index) => {
    const slice = document.createElement("div");
    slice.className = "mapReturnSlice";
    slice.style.backgroundPosition = `${index * 50}% center`;
    return slice;
  });
  overlay.append(...slices);
  businessCard.setAttribute("aria-hidden", "true");
  previewBack.append(overlay);
  const mapImage = new Image();
  mapImage.onload = () => {
    if (previewOverlay !== preview) return;
    mapReturnAnimation = gsap.timeline({
      onComplete: () => {
        overlay.remove();
        businessCard.removeAttribute("aria-hidden");
        mapReturnAnimation = null;
      }
    }).to(slices, {
      yPercent: (index) => index === 1 ? 100 : -100,
      rotationX: (index) => index === 1 ? -15 : 15,
      duration: reducedMotion ? 0 : 0.8,
      delay: 2.55,
      stagger: reducedMotion ? 0 : 0.12,
      ease: "power2.inOut"
    });
  };
  mapImage.onerror = () => {
    console.error("Could not load the map return card: NAM 2.png");
    overlay.remove();
    businessCard.removeAttribute("aria-hidden");
  };
  mapImage.src = "NAM%202.png";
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
  const width = card.dataset.cardFace ? Math.min(cardSize.width, 720) : cardSize.width;
  const height = card.dataset.cardFace ? Math.min(cardSize.height, width * 600 / 1050) : cardSize.height;
  preview.className = "photoPreview";
  const face = card.dataset.cardFace;
  if (face) {
    const previewBack = document.createElement("div");
    previewBack.className = "photoPreviewBack";
    previewBack.setAttribute("role", "group");
    previewBack.setAttribute("aria-label", "MJ Donawa's business card");
    previewBack.append(card.querySelector(".businessCardImage").cloneNode(true));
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
  subtitles.classList.add("previewOpen");
  gsap.to([nameButton, menu, diceButton, dicePrompt], {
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
  mapReturnAnimation?.kill();
  mapReturnAnimation = null;
  const preview = previewOverlay;
  const card = activePreviewCard;
  previewOverlay = null;
  activePreviewCard = null;
  pinnedCard = null;
  if (!preview) return;
  subtitles.classList.remove("previewOpen");
  gsap.to([nameButton, menu, diceButton, ...(dicePromptDismissed ? [] : [dicePrompt])], {
    autoAlpha: 1,
    duration: animate ? 0.24 : 0.16,
    ease: "power1.out"
  });
  gsap.killTweensOf(preview);
  if (!animate || !card) {
    preview.remove();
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
    onComplete: () => preview.remove()
  });
}

function restackPhotos() {
  dismissPreview(false);
  introAnimation?.kill();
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
  subtitles.classList.remove("intro");
  const phrase = document.createElement("span");
  phrase.className = "namePhrase";
  renderCurvedName(phrase);
  nameText.replaceChildren(phrase);
  nameText.style.visibility = "visible";
  nameButton.setAttribute("aria-label", nameLabel);
  gsap.set(nameButton, {
    scale: 0.55
  });
  gsap.set(diceControl, {
    autoAlpha: 1
  });
  gsap.set(diceCube, {
    y: -4,
    scale: 1,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    autoAlpha: 1
  });
  startDiceSpin();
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
    revealReturnAboutCard(selected);
  });
}
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  const selected = history.state?.homeMenuSelection;
  if (![...menuOrigins.values()].includes(selected)) return;
  resetSpecialCards();
  document.dispatchEvent(new Event("homeRestored"));
  animateExtraWords(selected);
  revealReturnAboutCard(selected);
});
cards.forEach((card) => {
  card.addEventListener("mouseenter", () => {
    if (isReady && !isAnimating && !pinnedCard && !card.dataset.cardFace) showPreview(card);
  });
  card.addEventListener("mouseleave", () => {
    if (pinnedCard !== card && activePreviewCard === card) dismissPreview();
  });
  card.addEventListener("click", () => {
    if (!isReady || isAnimating) return;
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
diceButton.addEventListener("click", () => {
  animateDiceRoll();
  if (!isReady || isAnimating) return;
  if (firstRollThisVisit) {
    firstRollThisVisit = false;
    gsap.to(diceGlow, { opacity: 0, duration: 0.25, overwrite: true });
    revealAboutCard();
    return;
  }
  const availableCards = activePreviewCard ? cards.filter((card) => card !== activePreviewCard) : cards;
  const randomCard = availableCards[Math.floor(Math.random() * availableCards.length)];
  if (activePreviewCard) dismissPreview(false);
  showPreview(randomCard);
  pinnedCard = randomCard;
  previewOverlay.classList.add("pinned");
});
if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  sessionStorage.removeItem("portfolioMapIntroShown");
}
const returnMenu = getHomeReturn();
if (returnMenu) {
  restoreHome(returnMenu);
} else {
  document.addEventListener("menuLoaded", () => {
    if (!firstRollThisVisit) return;
    showDicePrompt("Taking a gamble?");
  }, {
    once: true
  });
  animateDiceOnLoad();
  animateName();
  cards.forEach((card, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    gsap.set(card, {
      xPercent: -50,
      yPercent: -50,
      x: side * (window.innerWidth * 0.8 + 120),
      y: Math.sin(index * 1.4) * window.innerHeight * 0.12,
      scale: getStackScale(),
      rotation: side * (20 + (index % 4) * 4),
      rotationY: side * 82,
      autoAlpha: 0,
      zIndex: index + 1
    });
  });
  introAnimation = gsap.timeline({
    onComplete: () => {
      isReady = true;
      scatterPhotos();
    }
  }).to(cards, {
    x: (index) => Math.sin(index * 1.7) * 78,
    y: (index) => Math.cos(index * 1.15) * 24,
    scale: getStackScale() * 1.12,
    rotation: (index) => ((index * 13) % 31) - 15,
    rotationY: 0,
    autoAlpha: 1,
    duration: 0.5,
    ease: "power2.out",
    stagger: {
      each: 0.045,
      from: "random"
    }
  }).to(cards, {
    x: (index) => getStackLayout(index).x,
    y: (index) => getStackLayout(index).y,
    scale: getStackScale(),
    rotation: (index) => getStackLayout(index).rotation,
    rotationY: 0,
    autoAlpha: 1,
    zIndex: (index) => getStackLayout(index).zIndex,
    duration: 0.72,
    ease: "power3.inOut",
    stagger: {
      each: 0.018,
      from: "edges"
    }
  }, "-=0.08");
}
