function sizeNameButton() {
  const phrases = ["Urban Designer", nameLabel];
  const widths = phrases.map((phrase) => {
    const measure = document.createElement("span");
    measure.className = "measure";
    measure.textContent = phrase;
    nameButton.append(measure);
    const width = measure.getBoundingClientRect().width;
    measure.remove();
    return width;
  });
  nameButton.style.width = `${Math.ceil(Math.max(...widths))}px`;
  nameButton.style.textAlign = "center";
}

function startCompassSpin() {
  gsap.killTweensOf(compassNeedle);
  const rotation = gsap.getProperty(compassNeedle, "rotation");
  gsap.to(compassNeedle, {
    rotation: rotation + 12,
    duration: 2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });
}

function stopCompassSpin() {
  gsap.killTweensOf(compassNeedle);
}
let menuAnimation;

function animateExtraWords(selectedText = null) {
  menuAnimation?.kill();
  const returning = selectedText !== null;
  const cache = new Map();
  const links = {
    Internships: "page2.html",
    "Interactive Map": "page4.html",
    Work: "page3.html"
  };
  const words = Object.keys(links).map((text) => {
    const element = document.createElement("a");
    element.className = "link";
    element.setAttribute("aria-label", text);
    element.href = links[text];
    element.addEventListener("click", (event) => {
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) history.replaceState({
        ...history.state,
        homeMenuSelection: text
      }, "");
    });
    if (text === selectedText) {
      element.classList.add("plain");
      element.textContent = text;
      return {
        element,
        reels: null
      };
    }
    const reels = RollingText.createText(element, text, menu, cache);
    return {
      element,
      reels
    };
  });
  menu.replaceChildren(...words.map(({
    element
  }) => element));
  gsap.set(menu, {
    autoAlpha: 1
  });
  let rollIndex = 0;
  menuAnimation = gsap.timeline({
    onComplete: () => {
      menuAnimation = null;
    }
  });
  words.forEach(({
    element,
    reels
  }, wordIndex) => {
    if (!reels) {
      gsap.set(element, {
        autoAlpha: 1
      });
      return;
    }
    const start = returning ? rollIndex++ * 0.35 : wordIndex * 1.25;
    gsap.set(element, {
      autoAlpha: returning ? 1 : 0
    });
    if (!returning) menuAnimation.set(element, {
      autoAlpha: 1
    }, start);
    RollingText.animate(menuAnimation, reels, start);
    reels.forEach(({
      slot
    }, index) => menuAnimation.set(slot, {
      overflow: "visible"
    }, start + 0.75 + index * 0.039));
  });
}

const curvedNamePath = "M 28 210 Q 320 24 612 210";

function renderCurvedName(phrase, text = nameLabel, straight = false) {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  const path = document.createElementNS(namespace, "path");
  const label = document.createElementNS(namespace, "text");
  const textPath = document.createElementNS(namespace, "textPath");
  svg.setAttribute("viewBox", "0 0 640 240");
  svg.setAttribute("aria-hidden", "true");
  path.id = "curve";
  path.setAttribute("d", straight ? "M 28 150 Q 320 150 612 150" : curvedNamePath);
  textPath.setAttribute("href", "#curve");
  textPath.setAttribute("startOffset", "50%");
  textPath.textContent = text;
  label.setAttribute("text-anchor", "middle");
  label.append(textPath);
  svg.append(path, label);
  phrase.classList.add("curved");
  phrase.replaceChildren(svg);
  return path;
}

function animateNameArc(fontSize) {
  const straightName = nameText.firstElementChild;
  const phrase = document.createElement("span");
  phrase.className = "phrase curved";
  const path = renderCurvedName(phrase, nameLabel, true);
  nameText.append(phrase);
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  gsap.set(phrase, {
    y: 2.65 * fontSize + 5.4 * rootSize,
    autoAlpha: 0
  });
  gsap.timeline().to(straightName, {
    autoAlpha: 0,
    duration: 0.2,
    onComplete: () => straightName.remove()
  }, 0).to(phrase, {
    autoAlpha: 1,
    duration: 0.2
  }, 0).to(phrase, {
    y: 0,
    duration: 0.85,
    ease: "power2.inOut"
  }, 0).to(path, {
    attr: {
      d: curvedNamePath
    },
    duration: 0.85,
    ease: "power2.inOut"
  }, 0).call(showCompassAndPrompt, [], 1.1);
}

function animateName() {
  const firstPhrase = "Urban Designer";
  sizeNameButton();
  gsap.set(nameButton, {
    scale: 0.55
  });
  nameButton.setAttribute("aria-label", firstPhrase);
  nameText.textContent = firstPhrase;
  const fontReady = document.fonts?.ready ?? Promise.resolve();
  fontReady.then(() => {
    sizeNameButton();
    const fontSize = parseFloat(getComputedStyle(nameButton).fontSize);
    const phrase = document.createElement("span");
    phrase.className = "phrase";
    const text = document.createElement("span");
    text.textContent = firstPhrase;
    const leftBracket = document.createElement("span");
    const rightBracket = document.createElement("span");
    leftBracket.className = "bracket leftside";
    rightBracket.className = "bracket rightside";
    leftBracket.textContent = "[";
    rightBracket.textContent = "]";
    phrase.append(text, leftBracket, rightBracket);
    nameText.replaceChildren(phrase);
    function closeBrackets() {
      const distance = phrase.offsetWidth / 2 + fontSize * 0.18;
      gsap.set(leftBracket, { x: distance });
      gsap.set(rightBracket, { x: -distance });
    }
    closeBrackets();
    gsap.set(text, { clipPath: "inset(-0.2em 50%)" });
    nameText.style.visibility = "visible";
    gsap.timeline()
      .to([leftBracket, rightBracket], {
        x: 0,
        duration: 0.75,
        ease: "power2.inOut"
      }, 0.25)
      .to(text, { clipPath: "inset(-0.2em 0%)", duration: 0.75, ease: "power2.inOut" }, 0.25)
      .to(leftBracket, {
        x: () => phrase.offsetWidth / 2 + fontSize * 0.18,
        duration: 0.65,
        ease: "power2.inOut"
      }, 1.6)
      .to(rightBracket, {
        x: () => -phrase.offsetWidth / 2 - fontSize * 0.18,
        duration: 0.65,
        ease: "power2.inOut"
      }, 1.6)
      .to(text, { clipPath: "inset(-0.2em 50%)", duration: 0.65, ease: "power2.inOut" }, 1.6)
      .to(text, { autoAlpha: 0, duration: 0.15 }, 2.1)
      .call(() => {
        text.textContent = nameLabel;
        text.style.fontWeight = "700";
        text.style.fontSize = "1.175em";
        nameButton.setAttribute("aria-label", nameLabel);
        closeBrackets();
      }, [], 2.25)
      .to([leftBracket, rightBracket], {
        x: 0,
        duration: 0.75,
        ease: "power2.inOut"
      }, 2.45)
      .to(text, { clipPath: "inset(-0.2em 0%)", duration: 0.75, ease: "power2.inOut" }, 2.45)
      .to(text, { autoAlpha: 1, duration: 0.15 }, 2.45)
      .call(() => animateNameArc(fontSize), [], 3.8);
  });
}
