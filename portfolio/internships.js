const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.querySelector(".particleField");
const context = canvas.getContext("2d");
const page = document.querySelector(".internshipPage");
const introHeading = document.querySelector(".introHeading");
const logoButton = document.querySelector(".logoButton");
const bronxLogoButton = document.querySelector(".bronxLogoButton");
const logoArrows = [...document.querySelectorAll(".logoArrow")];
const photoPanel = document.querySelector(".photoPanel");
const bronxPanel = document.querySelector(".bronxPanel");
const bronxStats = [...document.querySelectorAll(".bronxStats li")];
const detailPanel = document.querySelector(".detailPanel");
const closeDetailsButton = document.querySelector(".closeDetails");
const description = document.querySelector(".internshipDescription");
const bronxDetails = document.querySelector(".bronxDetails");
const previewPanel = document.querySelector(".previewPanel");
const mapCaption = document.querySelector(".mapCaption");
const highlightCaption = document.querySelector(".highlightCaption");
const captionText = highlightCaption.querySelector(".captionText");
const highlightCaptionText = captionText.textContent;
const startGallery = document.querySelector(".startGallery");
const nextPhoto = document.querySelector(".nextPhoto");
const photos = [...document.querySelectorAll(".internshipPhoto")];
const photoVisual = document.querySelector(".photoVisual");
const photoVisualContent = document.querySelector(".photoVisualContent");
const enlargedPhoto = document.querySelector(".enlargedPhoto");
const highlights = {
  tower: {
    viewBox: "0 0 2048 1536",
    paths: ["M 1005 70 L 1192 51 L 1228 175 L 1244 1536 L 1002 1536 Z"]
  },
  arches: {
    viewBox: "0 0 1536 2048",
    paths: ["M 0 905 C 130 625 405 430 635 465 C 950 485 1210 700 1300 1110", "M 265 1190 C 300 860 440 675 690 681 C 890 680 1060 820 1100 1090", "M 360 1120 C 400 850 530 770 700 770 C 870 770 975 890 1005 1080"]
  },
  table: {
    viewBox: "0 0 1536 2048",
    paths: ["M 925 1120 L 1070 1125 L 1100 1280 L 1170 1460 L 1200 1900 Q 1150 2030 870 2048 L 385 2048 Q 300 2000 315 1900 L 570 1500 L 720 1310 L 865 1160 Z"]
  },
  benches: {
    viewBox: "0 0 2048 1536",
    paths: ["M 615 710 L 750 666 L 790 686 L 790 754 L 750 806 L 625 811 Z", "M 1145 645 L 1220 632 L 1280 650 L 1280 707 L 1140 717 Z", "M 1190 690 L 1280 683 L 1365 712 L 1360 820 L 1173 768 Z", "M 1520 756 L 1690 783 L 1847 830 L 1842 949 L 1495 885 Z", "M 0 1260 L 108 1290 L 246 1470 L 200 1536 L 0 1536 Z"]
  },
  soccer: {
    viewBox: "0 0 1536 2048",
    paths: ["M 345 889 L 735 889 L 735 1207 L 345 1207 Z", "M 325 1335 L 360 1306 L 405 1326 Z", "M 455 1294 L 493 1268 L 530 1290 Z", "M 555 1268 L 590 1240 L 625 1260 Z", "M 462 1345 C 570 1440 994 1440 1105 1345 L 1115 1540 Q 1090 1710 1000 1850 L 1090 2048 L 650 2048 L 630 1870 L 505 1810 Z", "M 35 1800 Q 110 1690 300 1685 L 475 1690 L 605 1850 L 90 1865 Q 35 1850 35 1800 Z", "M 1100 1690 L 1536 1700 L 1536 1910 L 1050 1890 Z"]
  }
};
const particleState = {
  condense: 0
};
const pointer = {
  x: 0,
  y: 0,
  active: false
};
let viewportWidth = 0;
let viewportHeight = 0;
let particles = [];
let selectedIndex = null;
let expanded = false;
let transitioning = false;
let activeInternship = null;
let particleTarget = introHeading;
let captionAnimation;
let highlightCaptionShown = false;
let arrowAnimation;

photos.forEach(photo => {
  const highlight = highlights[photo.dataset.highlight];
  if (!highlight) return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("photoHighlight");
  if (photo.dataset.highlight === "arches") svg.classList.add("lineHighlight");
  svg.setAttribute("viewBox", highlight.viewBox);
  svg.setAttribute("preserveAspectRatio", photo.dataset.highlight === "soccer" ? "xMidYMid meet" : "xMidYMid slice");
  svg.setAttribute("aria-hidden", "true");
  highlight.paths.forEach(shape => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", shape);
    svg.append(path);
  });
  photo.append(svg);
});

function resizeParticles() {
  viewportWidth = window.innerWidth;
  viewportHeight = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewportWidth * ratio);
  canvas.height = Math.round(viewportHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.max(900, Math.min(2400, Math.round(viewportWidth * viewportHeight / 600)));
  particles = Array.from({
    length: count
  }, () => {
    const baseX = Math.random();
    const baseY = Math.random();
    return {
      baseX,
      baseY,
      x: baseX * viewportWidth,
      y: baseY * viewportHeight,
      vx: 0,
      vy: 0,
      angle: Math.random() * Math.PI * 2,
      ring: Math.sqrt(Math.random()) * 1.25,
      size: 0.8 + Math.random() * 1.8
    };
  });
  if (reducedMotion.matches) drawParticles();
}

function getTextClearance() {
  const text = !bronxDetails.hidden ? bronxDetails : !description.hidden ? description : !previewPanel.hidden ? (!mapCaption.hidden ? mapCaption : !highlightCaption.hidden ? highlightCaption : null) : null;
  if (!expanded || !text) return null;
  const rect = text.getBoundingClientRect();
  const panel = detailPanel.getBoundingClientRect();
  const left = Math.max(rect.left, panel.left, 0);
  const right = Math.min(rect.right, panel.right, viewportWidth);
  const top = Math.max(rect.top, panel.top, 0);
  const bottom = Math.min(rect.bottom, panel.bottom, viewportHeight);
  if (left >= right || top >= bottom) return null;
  return {
    left: left - 16,
    right: right + 16,
    top: top - 16,
    bottom: bottom + 16,
    element: text
  };
}

function outsideText(x, y, rect, preferredSide = null) {
  if (!rect || x <= rect.left || x >= rect.right || y <= rect.top || y >= rect.bottom) return null;
  const distances = [x - rect.left, rect.right - x, y - rect.top, rect.bottom - y];
  const side = preferredSide ?? distances.indexOf(Math.min(...distances));
  if (side === 0) return {
    x: rect.left - 12,
    y,
    side
  };
  if (side === 1) return {
    x: rect.right + 12,
    y,
    side
  };
  if (side === 2) return {
    x,
    y: rect.top - 12,
    side
  };
  return {
    x,
    y: rect.bottom + 12,
    side
  };
}

function drawParticles() {
  context.clearRect(0, 0, viewportWidth, viewportHeight);
  const bothLogos = introHeading.hidden && !expanded && !logoButton.hidden && !bronxLogoButton.hidden;
  const targets = (bothLogos ? [logoButton, bronxLogoButton] : [particleTarget]).map(element => {
    const bounds = element.getBoundingClientRect();
    return {
      centerX: bounds.left + bounds.width / 2,
      centerY: bounds.top + bounds.height / 2,
      radiusX: element === introHeading ? Math.min(bounds.width * 0.38, viewportWidth * 0.32) : bounds.width * 0.55 + 35,
      radiusY: element === introHeading ? Math.max(bounds.height * 0.4, 40) : bounds.height * 0.55 + 35
    };
  });
  const frameFactor = reducedMotion.matches ? 1 : Math.min(gsap.ticker.deltaRatio(60), 2);
  const textClearance = getTextClearance();
  const pointerOverText = outsideText(pointer.x, pointer.y, textClearance) !== null;
  const time = gsap.ticker.time;
  context.save();
  if (textClearance) {
    context.beginPath();
    context.rect(0, 0, viewportWidth, viewportHeight);
    context.rect(textClearance.left, textClearance.top, textClearance.right - textClearance.left, textClearance.bottom - textClearance.top);
    context.clip("evenodd");
  }
  particles.forEach((particle, index) => {
    const target = targets[index % targets.length];
    const condensed = index < particles.length * 0.7 ? particleState.condense : 0;
    let targetX = particle.baseX * viewportWidth * (1 - condensed) + (target.centerX + Math.cos(particle.angle) * target.radiusX * particle.ring) * condensed;
    let targetY = particle.baseY * viewportHeight * (1 - condensed) + (target.centerY + Math.sin(particle.angle) * target.radiusY * particle.ring) * condensed;
    if (!reducedMotion.matches) {
      targetX += Math.sin(time * 0.55 + particle.angle) * 6;
      targetY += Math.cos(time * 0.43 + particle.angle * 1.7) * 6;
    }
    if (particle.clearanceElement !== textClearance?.element) {
      particle.clearanceElement = textClearance?.element;
      particle.clearanceSide = null;
    }
    const targetOutside = outsideText(targetX, targetY, textClearance, particle.clearanceSide);
    if (targetOutside) {
      particle.clearanceSide = targetOutside.side;
      targetX = targetOutside.x;
      targetY = targetOutside.y;
    }
    let forceX = (targetX - particle.x) * 0.012;
    let forceY = (targetY - particle.y) * 0.012;
    const dx = pointer.x - particle.x;
    const dy = pointer.y - particle.y;
    const distance = Math.hypot(dx, dy);
    const hovered = pointer.active && !pointerOverText && !reducedMotion.matches && distance < 190;
    if (hovered) {
      const pull = (1 - distance / 190) * 0.035;
      forceX += dx * pull;
      forceY += dy * pull;
    }
    const escape = outsideText(particle.x, particle.y, textClearance, particle.clearanceSide);
    if (escape) {
      particle.clearanceSide = escape.side;
      if (reducedMotion.matches) {
        particle.x = escape.x;
        particle.y = escape.y;
        particle.vx = 0;
        particle.vy = 0;
        forceX = 0;
        forceY = 0;
      } else {
        forceX = (escape.x - particle.x) * 0.08;
        forceY = (escape.y - particle.y) * 0.08;
      }
    }
    if (reducedMotion.matches && bothLogos) {
      particle.x = targetX;
      particle.y = targetY;
    } else if (!reducedMotion.matches) {
      particle.vx = (particle.vx + forceX * frameFactor) * Math.pow(0.88, frameFactor);
      particle.vy = (particle.vy + forceY * frameFactor) * Math.pow(0.88, frameFactor);
      const speed = Math.hypot(particle.vx, particle.vy);
      if (speed > 2.5) {
        particle.vx *= 2.5 / speed;
        particle.vy *= 2.5 / speed;
      }
      particle.x += particle.vx * frameFactor;
      particle.y += particle.vy * frameFactor;
    }
  });
  for (let color = 0; color < 2; color++) {
    context.beginPath();
    particles.forEach((particle, index) => {
      if ((index % 4 === 0) !== (color === 0)) return;
      context.moveTo(particle.x + particle.size, particle.y);
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    });
    context.fillStyle = color === 0 ? "rgba(255,255,255,.8)" : "rgba(103,180,255,.8)";
    context.fill();
  }
  context.restore();
}

function showLogoArrows() {
  arrowAnimation?.kill();
  logoArrows.forEach(arrow => {
    arrow.hidden = false;
  });
  arrowAnimation = gsap.timeline();
  logoArrows.forEach(arrow => {
    if (reducedMotion.matches) {
      gsap.set(arrow, {
        clearProps: "clipPath"
      });
      return;
    }
    arrowAnimation.fromTo(arrow, {
      clipPath: "inset(0 50%)"
    }, {
      clipPath: "inset(0 0%)",
      duration: 0.8,
      ease: "power2.out"
    }, 0);
  });
}

function hideLogoArrows() {
  arrowAnimation?.kill();
  logoArrows.forEach(arrow => {
    arrow.hidden = true;
  });
}

function offsetFrom(start, end) {
  return {
    x: start.left + start.width / 2 - end.left - end.width / 2,
    y: start.top + start.height / 2 - end.top - end.height / 2,
    scaleX: start.width / end.width,
    scaleY: start.height / end.height
  };
}

function openDetails() {
  if (transitioning || expanded) return;
  transitioning = true;
  expanded = true;
  activeInternship = "streetLab";
  logoButton.setAttribute("aria-expanded", "true");
  logoButton.setAttribute("aria-label", "Close Street Lab details");
  const start = logoButton.getBoundingClientRect();
  bronxLogoButton.hidden = true;
  hideLogoArrows();
  page.classList.add("expanded");
  photoPanel.hidden = false;
  description.hidden = false;
  startGallery.hidden = false;
  closeDetailsButton.hidden = false;
  photoPanel.scrollTop = 0;
  detailPanel.scrollTop = 0;
  const logoEnd = logoButton.getBoundingClientRect();
  const duration = reducedMotion.matches ? 0 : 0.85;
  particleTarget = detailPanel;
  if (reducedMotion.matches) drawParticles();
  gsap.to(particleState, {
    condense: 0.65,
    duration: reducedMotion.matches ? 0 : 1.2,
    ease: "power2.out"
  });
  const timeline = gsap.timeline({
    onComplete: () => {
      photoPanel.inert = false;
      transitioning = false;
    }
  });
  timeline.fromTo(logoButton, offsetFrom(start, logoEnd), {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    duration,
    ease: "power3.inOut",
    clearProps: "transform"
  }, 0);
  photos.forEach((photo, index) => {
    const end = photo.getBoundingClientRect();
    timeline.fromTo(photo, {
      ...offsetFrom(start, end),
      opacity: 0
    }, {
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      duration,
      ease: "power3.inOut",
      clearProps: "transform,opacity"
    }, reducedMotion.matches ? 0 : index * 0.04);
  });
  timeline.fromTo([description, startGallery], {
    opacity: 0
  }, {
    opacity: 1,
    duration: reducedMotion.matches ? 0 : 0.45,
    clearProps: "opacity"
  }, reducedMotion.matches ? 0 : 0.5);
}

function closeDetails() {
  if (transitioning || !expanded) return;
  if (activeInternship === "bronx") {
    closeBronxDetails();
    return;
  }
  transitioning = true;
  photoPanel.inert = true;
  if (selectedIndex !== null) {
    photos[selectedIndex].classList.remove("is-selected");
    photos[selectedIndex].setAttribute("aria-pressed", "false");
    selectedIndex = null;
    previewPanel.hidden = true;
  }
  description.hidden = true;
  startGallery.hidden = true;
  closeDetailsButton.hidden = true;
  const destination = logoButton.getBoundingClientRect();
  const panelBounds = photoPanel.getBoundingClientRect();
  const flying = photos.flatMap(photo => {
    const rect = photo.getBoundingClientRect();
    if (rect.bottom <= panelBounds.top || rect.top >= panelBounds.bottom) return [];
    const image = photo.querySelector("img").cloneNode();
    image.alt = "";
    Object.assign(image.style, {
      position: "fixed",
      zIndex: "10",
      pointerEvents: "none",
      objectFit: "cover",
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`
    });
    document.body.append(image);
    return [image];
  });
  gsap.set(photoPanel, {
    opacity: 0
  });
  particleTarget = logoButton;
  gsap.to(particleState, {
    condense: 1,
    duration: reducedMotion.matches ? 0 : 1.2,
    ease: "power2.inOut"
  });
  const finish = () => {
    flying.forEach(image => image.remove());
    photoPanel.hidden = true;
    gsap.set(photoPanel, {
      clearProps: "opacity"
    });
    const start = logoButton.getBoundingClientRect();
    page.classList.remove("expanded");
    bronxLogoButton.hidden = false;
    const end = logoButton.getBoundingClientRect();
    gsap.fromTo(logoButton, offsetFrom(start, end), {
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      duration: reducedMotion.matches ? 0 : 0.6,
      ease: "power3.inOut",
      clearProps: "transform",
      onComplete: () => {
        expanded = false;
        transitioning = false;
        activeInternship = null;
        logoButton.setAttribute("aria-expanded", "false");
        logoButton.setAttribute("aria-label", "Open Street Lab");
        showLogoArrows();
        if (reducedMotion.matches) drawParticles();
        logoButton.focus({
          preventScroll: true
        });
      }
    });
  };
  if (!flying.length || reducedMotion.matches) {
    finish();
    return;
  }
  gsap.to(flying, {
    left: destination.left,
    top: destination.top,
    width: destination.width,
    height: destination.height,
    opacity: 0,
    duration: 0.65,
    stagger: 0.04,
    ease: "power2.inOut",
    onComplete: finish
  });
}

function openBronxDetails() {
  if (transitioning || expanded) return;
  transitioning = true;
  expanded = true;
  activeInternship = "bronx";
  bronxLogoButton.setAttribute("aria-expanded", "true");
  bronxLogoButton.setAttribute("aria-label", "Close Bronx Lacrosse details");
  const start = bronxLogoButton.getBoundingClientRect();
  logoButton.hidden = true;
  hideLogoArrows();
  page.classList.add("expanded");
  bronxPanel.hidden = false;
  bronxDetails.hidden = false;
  closeDetailsButton.hidden = false;
  bronxPanel.scrollTop = 0;
  detailPanel.scrollTop = 0;
  const end = bronxLogoButton.getBoundingClientRect();
  const duration = reducedMotion.matches ? 0 : 0.85;
  particleTarget = detailPanel;
  if (reducedMotion.matches) drawParticles();
  gsap.to(particleState, {
    condense: 0.65,
    duration: reducedMotion.matches ? 0 : 1.2,
    ease: "power2.out"
  });
  const timeline = gsap.timeline({
    onComplete: () => {
      bronxPanel.inert = false;
      transitioning = false;
    }
  });
  timeline.fromTo(bronxLogoButton, offsetFrom(start, end), {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    duration,
    ease: "power3.inOut",
    clearProps: "transform"
  }, 0);
  timeline.fromTo(bronxPanel, {
    x: -40,
    autoAlpha: 0
  }, {
    x: 0,
    autoAlpha: 1,
    duration,
    ease: "power3.out",
    clearProps: "transform,opacity,visibility"
  }, 0);
  timeline.fromTo(bronxDetails, {
    autoAlpha: 0
  }, {
    autoAlpha: 1,
    duration: reducedMotion.matches ? 0 : 0.45,
    clearProps: "opacity,visibility"
  }, reducedMotion.matches ? 0 : 0.5);
  bronxStats.forEach((stat, index) => {
    const statAnimation = openBrackets(stat);
    if (statAnimation) timeline.add(statAnimation, 0.2 + index * 0.14);
  });
}

function closeBronxDetails() {
  transitioning = true;
  bronxPanel.inert = true;
  closeDetailsButton.hidden = true;
  bronxDetails.hidden = true;
  particleTarget = bronxLogoButton;
  gsap.to(particleState, {
    condense: 1,
    duration: reducedMotion.matches ? 0 : 1.2,
    ease: "power2.inOut"
  });
  gsap.to(bronxPanel, {
    x: -40,
    autoAlpha: 0,
    duration: reducedMotion.matches ? 0 : 0.45,
    ease: "power2.in",
    onComplete: () => {
      const start = bronxLogoButton.getBoundingClientRect();
      bronxPanel.hidden = true;
      gsap.set(bronxPanel, {
        clearProps: "transform,opacity,visibility"
      });
      page.classList.remove("expanded");
      logoButton.hidden = false;
      const end = bronxLogoButton.getBoundingClientRect();
      gsap.fromTo(bronxLogoButton, offsetFrom(start, end), {
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        duration: reducedMotion.matches ? 0 : 0.6,
        ease: "power3.inOut",
        clearProps: "transform",
        onComplete: () => {
          expanded = false;
          transitioning = false;
          activeInternship = null;
          bronxLogoButton.setAttribute("aria-expanded", "false");
          bronxLogoButton.setAttribute("aria-label", "Open Bronx Lacrosse");
          showLogoArrows();
          if (reducedMotion.matches) drawParticles();
          bronxLogoButton.focus({
            preventScroll: true
          });
        }
      });
    }
  });
}

function showOpening() {
  const text = "An Interactive Approach to Urban Design";
  if (reducedMotion.matches) {
    introHeading.textContent = text;
    gsap.delayedCall(1, showLogo);
    return;
  }
  const timeline = gsap.timeline({
    onComplete: showLogo
  });
  text.split(" ").forEach((word, index) => {
    const element = document.createElement("span");
    element.className = "introWord";
    element.setAttribute("aria-hidden", "true");
    introHeading.append(element);
    const reels = RollingText.createText(element, word, introHeading);
    const start = index * 0.12;
    RollingText.animate(timeline, reels, start);
    reels.forEach(({
      slot
    }, letter) => timeline.set(slot, {
      overflow: "visible"
    }, start + 0.75 + letter * 0.039));
  });
  timeline.to(particleState, {
    condense: 1,
    duration: 1.8,
    ease: "power2.inOut"
  }, 0);
  timeline.to(introHeading, {
    opacity: 0,
    duration: 0.5,
    ease: "power2.in"
  }, ">+=1");
}

function showLogo() {
  introHeading.hidden = true;
  particleTarget = logoButton;
  if (reducedMotion.matches) {
    particleState.condense = 1;
    drawParticles();
  }
  gsap.to([logoButton, bronxLogoButton], {
    autoAlpha: 1,
    duration: reducedMotion.matches ? 0 : 0.5,
    onComplete: () => {
      logoButton.disabled = false;
      bronxLogoButton.disabled = false;
      showLogoArrows();
    }
  });
}

function addFlight(timeline, start, end, source, flying) {
  const image = source.cloneNode();
  image.alt = "";
  Object.assign(image.style, {
    position: "fixed",
    zIndex: "20",
    pointerEvents: "none",
    objectFit: "contain",
    left: `${start.left}px`,
    top: `${start.top}px`,
    width: `${start.width}px`,
    height: `${start.height}px`
  });
  document.body.append(image);
  flying.push(image);
  timeline.to(image, {
    left: end.left,
    top: end.top,
    width: end.width,
    height: end.height,
    duration: reducedMotion.matches ? 0 : 0.65,
    ease: "power3.inOut"
  }, 0);
}

function openBrackets(element, animate = true) {
  const left = element.querySelector(".captionBracketLeft");
  const right = element.querySelector(".captionBracketRight");
  const text = element.querySelector(".captionText");
  gsap.set(element, {
    autoAlpha: 1
  });
  gsap.set([left, right], {
    autoAlpha: 1
  });
  if (reducedMotion.matches || !animate) {
    gsap.set(left, {
      left: "-0.6em",
      xPercent: 0
    });
    gsap.set(right, {
      right: "-0.6em",
      xPercent: 0
    });
    gsap.set(text, {
      clearProps: "clipPath"
    });
    gsap.set([left, right], {
      autoAlpha: 0
    });
    return null;
  }
  const timeline = gsap.timeline()
    .fromTo(left, {
      left: "50%",
      xPercent: -100
    }, {
      left: "-0.6em",
      xPercent: 0,
      duration: 0.8,
      ease: "power2.out"
    }, 0)
    .fromTo(right, {
      right: "50%",
      xPercent: 100
    }, {
      right: "-0.6em",
      xPercent: 0,
      duration: 0.8,
      ease: "power2.out"
    }, 0)
    .fromTo(text, {
      clipPath: "inset(0 50%)"
    }, {
      clipPath: "inset(0 0%)",
      duration: 0.8,
      ease: "power2.out"
    }, 0);
  timeline.set([left, right], {
    autoAlpha: 0
  });
  return timeline;
}

function showHighlightCaption(animate = true) {
  captionAnimation = openBrackets(highlightCaption, animate);
}

function selectPhoto(index) {
  if (transitioning || !expanded) return;
  if (index === selectedIndex) {
    returnPhoto();
    return;
  }
  transitioning = true;
  const previous = selectedIndex === null ? null : photos[selectedIndex];
  const photo = photos[index];
  const showHighlight = photo.dataset.highlight && !highlightCaptionShown;
  const caption = photo.dataset.caption || (showHighlight ? highlightCaptionText : "");
  if (showHighlight) highlightCaptionShown = true;
  const captionAlreadyOpen = previous && !highlightCaption.hidden && captionText.textContent === caption;
  const previousBounds = previous ? photoVisual.getBoundingClientRect() : null;
  const previousImage = previous ? enlargedPhoto.cloneNode() : null;
  photo.scrollIntoView({
    block: "nearest",
    inline: "nearest"
  });
  const start = photo.getBoundingClientRect();
  if (previous) {
    previous.classList.replace("is-selected", "is-returning");
    previous.setAttribute("aria-pressed", "false");
  }
  selectedIndex = index;
  photo.classList.add("is-selected");
  photo.setAttribute("aria-pressed", "true");
  description.hidden = true;
  startGallery.hidden = true;
  previewPanel.hidden = false;
  if (!previous) detailPanel.scrollTop = 0;
  mapCaption.hidden = !photo.classList.contains("mapPhoto");
  captionAnimation?.kill();
  highlightCaption.hidden = !caption;
  if (!highlightCaption.hidden) {
    captionText.textContent = caption;
    if (captionAlreadyOpen) showHighlightCaption(false);
    else gsap.set(highlightCaption, {
      autoAlpha: 0
    });
  }
  if (reducedMotion.matches) drawParticles();
  const source = photo.querySelector("img");
  enlargedPhoto.src = source.src;
  enlargedPhoto.alt = source.alt;
  photoVisual.classList.toggle("is-rotated", photo.hasAttribute("data-rotate"));
  photoVisual.classList.toggle("is-portrait", photo.hasAttribute("data-portrait"));
  nextPhoto.classList.toggle("afterChalk", photo.classList.contains("chalkPhoto"));
  photoVisual.querySelectorAll(".photoHighlight").forEach(element => element.remove());
  const highlight = photo.querySelector(".photoHighlight");
  photoVisual.setAttribute("aria-disabled", String(!highlight));
  photoVisual.setAttribute("aria-label", highlight ? "View original photo" : "Original photo");
  if (highlight) {
    const copy = highlight.cloneNode(true);
    copy.setAttribute("preserveAspectRatio", "xMidYMid meet");
    photoVisualContent.append(copy);
  }
  photoVisual.style.visibility = "hidden";
  const end = photoVisual.getBoundingClientRect();
  const flying = [];
  const timeline = gsap.timeline({
    onComplete: () => {
      flying.forEach(image => image.remove());
      if (previous) previous.classList.remove("is-returning");
      photoVisual.style.visibility = "";
      transitioning = false;
      if (!highlightCaption.hidden && !captionAlreadyOpen) showHighlightCaption();
    }
  });
  if (previous) addFlight(timeline, previousBounds, previous.getBoundingClientRect(), previousImage, flying);
  addFlight(timeline, start, end, source, flying);
}

function returnPhoto() {
  if (transitioning || selectedIndex === null) return;
  transitioning = true;
  const photo = photos[selectedIndex];
  const start = photoVisual.getBoundingClientRect();
  const source = enlargedPhoto.cloneNode();
  photo.scrollIntoView({
    block: "nearest",
    inline: "nearest"
  });
  const end = photo.getBoundingClientRect();
  photo.classList.replace("is-selected", "is-returning");
  photo.setAttribute("aria-pressed", "false");
  selectedIndex = null;
  previewPanel.hidden = true;
  description.hidden = false;
  startGallery.hidden = false;
  if (reducedMotion.matches) drawParticles();
  const flying = [];
  const timeline = gsap.timeline({
    onComplete: () => {
      flying.forEach(image => image.remove());
      photo.classList.remove("is-returning");
      transitioning = false;
      photo.focus({
        preventScroll: true
      });
    }
  });
  addFlight(timeline, start, end, source, flying);
}

logoButton.addEventListener("click", () => {
  if (expanded) closeDetails();
  else openDetails();
});
bronxLogoButton.addEventListener("click", () => {
  if (expanded) closeDetails();
  else openBronxDetails();
});
closeDetailsButton.addEventListener("click", closeDetails);
startGallery.addEventListener("click", () => selectPhoto(0));
photos.forEach((photo, index) => {
  photo.setAttribute("aria-pressed", "false");
  photo.addEventListener("click", () => selectPhoto(index));
});
photoVisual.addEventListener("click", () => {
  if (transitioning) return;
  const highlight = photoVisual.querySelector(".photoHighlight");
  if (!highlight) return;
  highlight.remove();
  photoVisual.setAttribute("aria-disabled", "true");
  photoVisual.setAttribute("aria-label", "Original photo");
  captionAnimation?.kill();
  highlightCaption.hidden = true;
  if (reducedMotion.matches) drawParticles();
});
nextPhoto.addEventListener("click", () => {
  if (selectedIndex !== null) selectPhoto((selectedIndex + 1) % photos.length);
});
document.addEventListener("click", event => {
  if (!(event.target instanceof Element) || event.target.closest(".logoButton,.bronxPanel,.bronxDetails,.internshipPhoto,.internshipDescription,.mapCaption,.highlightCaption,.photoVisual,.galleryArrow,.closeDetails,.homeLink")) return;
  if (selectedIndex !== null) returnPhoto();
  else closeDetails();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (selectedIndex !== null) returnPhoto();
    else closeDetails();
  }
});
window.addEventListener("pointermove", event => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
});
window.addEventListener("pointerout", event => {
  if (!event.relatedTarget) pointer.active = false;
});
detailPanel.addEventListener("scroll", () => {
  if (reducedMotion.matches) drawParticles();
});
window.addEventListener("resize", resizeParticles);
resizeParticles();
if (!reducedMotion.matches) gsap.ticker.add(drawParticles);
(document.fonts?.ready ?? Promise.resolve()).then(showOpening);
