const photoFiles = [
  "MC 5.jpeg", "MC 2.jpeg", "MC 3.jpeg", "mc 4.jpeg",
  "MC 6.jpeg", "MC 7.jpeg", "Cat.jpeg", "Cathedral.jpeg",
  "Decal.jpeg", "Door 2.jpeg", "Door.jpeg", "Fordham 1.jpeg",
  "Fordham 2.jpeg", "Fordham 4.jpeg", "Governors Island.jpeg", "Me at bridge .jpeg",
  "Meow wolf.jpeg", "Mexico City 1.jpeg", "Portugal.jpeg", "Skyline 1.jpeg",
  "Skyline.jpeg", "St 1.jpeg", "Street .jpeg", "Trees.jpeg",
  "Untermeyer.jpeg", "Yankee stadium.jpeg", "bean.jpeg", "streetscape.jpeg"
];

const photoStage = document.querySelector(".photoStage");
const brandGroup = document.querySelector(".brandGroup");
const brandElement = document.querySelector(".brandTitle");
const brandWriting = document.querySelector(".brandWriting");
const brandExtras = document.querySelector(".brandExtras");
const diceControl = document.querySelector(".diceControl");
const diceButton = document.querySelector(".diceButton");
const diceCube = document.querySelector(".diceCube");
const brandText = "MJ Donawa";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const randomLetter = () => alphabet[Math.floor(Math.random() * alphabet.length)];
const cards = photoFiles.map((filename) => {
  const label = filename.replace(/\.jpeg$/i, "").trim();
  const card = document.createElement("button");
  const image = document.createElement("img");

  card.type = "button";
  card.className = "photoCard";
  card.setAttribute("aria-label", `View ${label}`);
  image.src = `images/${filename}`;
  image.alt = label;
  image.draggable = false;
  card.append(image);
  photoStage.append(card);
  return card;
});
let isReady = false;
let isScattered = false;
let isAnimating = false;
let pinnedCard = null;
let activePreviewCard = null;
let previewOverlay = null;
let scatterLayouts = [];
let introAnimation;
let scatterAnimation;

buildDiceCube();
gsap.set(diceControl, {
  xPercent: -50, yPercent: -50, x: 0, y: 0,
  scale: 1, rotation: 0, rotationY: 0, autoAlpha: 0
});

function scatterPhotos() {
  dismissPreview(false);
  gsap.killTweensOf(cards);
  isScattered = true;
  isAnimating = true;
  scatterLayouts = getScatterLayouts();

  scatterAnimation = gsap.timeline({ onComplete: () => { isAnimating = false; } })
    .to(cards, {
      x: (index) => scatterLayouts[index].x,
      y: (index) => scatterLayouts[index].y,
      scale: (index) => scatterLayouts[index].scale,
      rotation: (index) => scatterLayouts[index].rotation,
      zIndex: (index) => scatterLayouts[index].zIndex,
      rotationY: 0, autoAlpha: 1, duration: 0.9, ease: "power3.inOut",
      stagger: { each: 0.025, from: "random" }
    });
}

function showPreview(card) {
  if (activePreviewCard === card && previewOverlay) return;

  dismissPreview(false);
  activePreviewCard = card;

  const image = card.querySelector("img");
  const preview = document.createElement("div");
  const bounds = card.getBoundingClientRect();
  const { width, height } = getCardSize();

  preview.className = "photoPreview";
  preview.setAttribute("role", "img");
  preview.setAttribute("aria-label", image.alt);
  const previewImage = image.cloneNode();
  previewImage.alt = "";
  preview.append(previewImage);
  photoStage.append(preview);
  previewOverlay = preview;
  preview.addEventListener("click", () => dismissPreview());

  gsap.to([brandGroup, diceControl], { autoAlpha: 0, duration: 0.18, ease: "power1.out" });
  gsap.set(preview, { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height });
  gsap.to(preview, {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width, height, duration: 0.55, ease: "power3.inOut"
  });
}

function dismissPreview(animate = true) {
  const preview = previewOverlay;
  const card = activePreviewCard;
  previewOverlay = null;
  activePreviewCard = null;
  pinnedCard = null;

  if (!preview) return;

  gsap.to([brandGroup, diceControl], {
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
    left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height,
    duration: 0.3, ease: "power2.in",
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

  gsap.timeline({ onComplete: () => { isAnimating = false; } })
    .to(cards, {
      x: (index) => getStackLayout(index).x,
      y: (index) => getStackLayout(index).y,
      scale: getStackScale() * 0.78,
      rotation: (index) => getStackLayout(index).rotation,
      rotationY: (index) => index % 2 === 0 ? 82 : -82,
      autoAlpha: 0.72,
      zIndex: (index) => getStackLayout(index).zIndex,
      duration: 0.42, ease: "power2.in",
      stagger: { each: 0.018, from: "edges" }
    })
    .to(cards, {
      scale: getStackScale(), rotationY: 0, autoAlpha: 1,
      duration: 0.62, ease: "power3.out",
      stagger: { each: 0.018, from: "center" }
    }, "-=0.08");
}

cards.forEach((card) => {
  card.addEventListener("mouseenter", () => {
    if (isReady && !isAnimating && !pinnedCard) showPreview(card);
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

brandElement.addEventListener("click", () => {
  if (isReady && !isAnimating && isScattered) {
    restackPhotos();
  }
});

diceButton.addEventListener("click", () => {
  animateDiceRoll();

  if (!isReady || isAnimating) return;

  const availableCards = activePreviewCard
    ? cards.filter((card) => card !== activePreviewCard)
    : cards;
  const randomCard = availableCards[Math.floor(Math.random() * availableCards.length)];
  if (activePreviewCard) dismissPreview(false);
  showPreview(randomCard);
  pinnedCard = randomCard;
  previewOverlay.classList.add("pinned");
});

animateDiceOnLoad();
animateBrand();
cards.forEach((card, index) => {
  const side = index % 2 === 0 ? -1 : 1;
  gsap.set(card, {
    xPercent: -50, yPercent: -50,
    x: side * (window.innerWidth * 0.8 + 120),
    y: Math.sin(index * 1.4) * window.innerHeight * 0.12,
    scale: getStackScale(),
    rotation: side * (20 + (index % 4) * 4),
    rotationY: side * 82, autoAlpha: 0, zIndex: index + 1
  });
});

introAnimation = gsap.timeline({
  onComplete: () => {
    isReady = true;
    scatterPhotos();
  }
})
  .to(cards, {
    x: (index) => Math.sin(index * 1.7) * 78,
    y: (index) => Math.cos(index * 1.15) * 24,
    scale: getStackScale() * 1.12,
    rotation: (index) => ((index * 13) % 31) - 15,
    rotationY: 0, autoAlpha: 1, duration: 0.5, ease: "power2.out",
    stagger: { each: 0.045, from: "random" }
  })
  .to(cards, {
    x: (index) => getStackLayout(index).x,
    y: (index) => getStackLayout(index).y,
    scale: getStackScale(),
    rotation: (index) => getStackLayout(index).rotation,
    rotationY: 0, autoAlpha: 1,
    zIndex: (index) => getStackLayout(index).zIndex,
    duration: 0.72, ease: "power3.inOut",
    stagger: { each: 0.018, from: "edges" }
  }, "-=0.08");
