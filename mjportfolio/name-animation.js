function buildDiceCube() {
  const faces = [
    ["Front", [
      [1, 3],
      [2, 2],
      [3, 1]
    ]],
    ["Back", [
      [2, 2]
    ]],
    ["Right", [
      [1, 3],
      [3, 1]
    ]],
    ["Left", [
      [1, 1],
      [1, 3],
      [2, 2],
      [3, 1],
      [3, 3]
    ]],
    ["Top", [
      [1, 1],
      [1, 3],
      [3, 1],
      [3, 3]
    ]],
    ["Bottom", [
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 3],
      [2, 3],
      [3, 3]
    ]]
  ];
  faces.forEach(([position, pips]) => {
    const face = document.createElement("div");
    face.className = `diceFace face${position}`;
    pips.forEach(([row, column]) => {
      const pip = document.createElement("span");
      pip.className = "diePip";
      pip.style.gridRow = row;
      pip.style.gridColumn = column;
      face.append(pip);
    });
    diceCube.append(face);
  });
}

function sizeNameButton() {
  const phrases = ["Urban Designer", nameLabel];
  const widths = phrases.map((phrase) => {
    const measure = document.createElement("span");
    measure.className = "rollMeasure";
    measure.textContent = phrase;
    nameButton.append(measure);
    const width = measure.getBoundingClientRect().width;
    measure.remove();
    return width;
  });
  nameButton.style.width = `${Math.ceil(Math.max(...widths))}px`;
  nameButton.style.textAlign = "center";
}

function animateDiceOnLoad() {
  gsap.set(diceCube, {
    y: 18,
    scale: 0.4,
    rotationX: -130,
    rotationY: 105,
    rotationZ: -25,
    autoAlpha: 0
  });
  gsap.timeline({
    delay: 0.25
  }).to(diceControl, {
    autoAlpha: 1,
    duration: 0.08,
    ease: "none"
  }, 0).to(diceCube, {
    autoAlpha: 1,
    duration: 0.08,
    ease: "none"
  }).to(diceCube, {
    y: -4,
    scale: 1,
    rotationX: 720,
    rotationY: 720,
    rotationZ: 360,
    duration: 1.55,
    ease: "power3.out"
  }, 0).set(diceCube, {
    y: -4,
    scale: 1,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0
  }).call(startDiceSpin);
}

function startDiceSpin() {
  gsap.to(diceCube, {
    rotationX: 360,
    rotationY: 360,
    duration: 12,
    repeat: -1,
    ease: "none"
  });
}

function animateDiceRoll() {
  gsap.killTweensOf(diceCube);
  gsap.set(diceCube, {
    y: -4,
    scale: 1,
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0,
    autoAlpha: 1
  });
  gsap.timeline().to(diceCube, {
    y: -13,
    rotationX: 360,
    rotationY: 720,
    rotationZ: 360,
    duration: 0.68,
    ease: "power2.inOut"
  }).to(diceCube, {
    y: -4,
    duration: 0.2,
    ease: "bounce.out"
  }).set(diceCube, {
    rotationX: 0,
    rotationY: 0,
    rotationZ: 0
  }).call(startDiceSpin);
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
    element.className = "menuItem";
    element.setAttribute("aria-label", text);
    element.href = links[text];
    element.addEventListener("click", (event) => {
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) history.replaceState({
        ...history.state,
        homeMenuSelection: text
      }, "");
    });
    if (text === selectedText) {
      element.classList.add("menuItemPlain");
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
      if (!returning) document.dispatchEvent(new Event("menuLoaded"));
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

function animateName() {
  const firstPhrase = "Urban Designer";
  nameText.style.visibility = "hidden";
  nameButton.setAttribute("aria-label", firstPhrase);
  sizeNameButton();
  const fontReady = document.fonts?.ready ?? Promise.resolve();
  fontReady.then(() => {
    sizeNameButton();
    const first = Array.from(firstPhrase);
    const final = Array.from(nameLabel);
    const count = Math.max(first.length, final.length);
    const fontSize = parseFloat(getComputedStyle(nameButton).fontSize);
    const radius = fontSize * 1.15 / (2 * Math.sin(Math.PI / 8));
    const cache = new Map();
    const phrase = document.createElement("span");
    phrase.className = "namePhrase";
    phrase.setAttribute("aria-hidden", "true");

    function measure(character) {
      if (!character) return 0;
      if (character === " ") return fontSize * 0.28;
      if (!cache.has(character)) {
        const element = document.createElement("span");
        element.className = "rollMeasure";
        element.textContent = character;
        nameButton.append(element);
        cache.set(character, element.getBoundingClientRect().width + 1);
        element.remove();
      }
      return cache.get(character);
    }

    function setFaces(reel, current, target, initial = false) {
      const values = initial ? [...Array.from({
        length: 7
      }, randomLetter), target] : [current, ...Array.from({
        length: 6
      }, randomLetter), target];
      reel.replaceChildren(...values.map((value, index) => {
        const face = document.createElement("span");
        face.className = "rollLetter";
        face.textContent = value === " " ? "\u00a0" : value;
        face.style.setProperty("--angle", `${index * 45}deg`);
        face.style.setProperty("--radius", `${radius}px`);
        return face;
      }));
    }
    const firstWidths = first.map(measure);
    const finalWidths = final.map(measure);
    const slots = Array.from({
      length: count
    }, (_, index) => {
      const character = first[index] ?? "";
      const slot = document.createElement("span");
      const reel = document.createElement("span");
      setFaces(reel, "", character, true);
      const width = Math.max(firstWidths[index] ?? 0, ...[...reel.children].map((face) => measure(face.textContent.trim())));
      slot.className = "rollSlot";
      slot.style.width = `${width}px`;
      slot.style.flexBasis = `${width}px`;
      reel.className = "rollReel";
      slot.append(reel);
      phrase.append(slot);
      return {
        slot,
        reel,
        width
      };
    });
    nameText.replaceChildren(phrase);
    nameText.style.visibility = "visible";

    function spin(reel, slot, index, timeline, start, fromRotation, endRotation, fromWidth, targetWidth) {
      const duration = 0.75 + index * 0.014;
      const at = start + index * 0.025;
      const faces = [...reel.children];
      const neighbors = faces.slice(0, -1);
      const rollWidth = Math.max(fromWidth, targetWidth, ...faces.map((face) => measure(face.textContent.trim())));
      timeline.set(slot, {
        overflow: "hidden"
      }, at);
      if (rollWidth !== fromWidth) {
        timeline.fromTo(slot, {
          width: `${fromWidth}px`,
          flexBasis: `${fromWidth}px`
        }, {
          width: `${rollWidth}px`,
          flexBasis: `${rollWidth}px`,
          duration: 0.12,
          ease: "power1.out"
        }, at);
      }
      timeline.fromTo(faces, {
        filter: "blur(1.4px)"
      }, {
        filter: "blur(0px)",
        duration: duration * 0.55,
        ease: "power1.out"
      }, at);
      timeline.fromTo(reel, {
        rotationX: fromRotation
      }, {
        rotationX: endRotation,
        duration,
        ease: "power2.inOut"
      }, at);
      timeline.to(neighbors, {
        "--squash-x": 0.08,
        "--squash-y": 0.025,
        filter: "blur(2px)",
        duration: 0.2,
        ease: "power2.in"
      }, at + duration - 0.2);
      timeline.set(neighbors, {
        display: "none"
      }, at + duration);
      timeline.set(slot, {
        overflow: "visible"
      }, at + duration);
      timeline.to(slot, {
        width: `${targetWidth}px`,
        flexBasis: `${targetWidth}px`,
        duration: 0.2,
        ease: "power2.in"
      }, at + duration - 0.2);
    }
    const initialTimeline = gsap.timeline();
    slots.forEach(({
      slot,
      reel,
      width
    }, index) => {
      spin(reel, slot, index, initialTimeline, 0, 0, 1125, width, firstWidths[index] ?? 0);
    });
    initialTimeline.call(() => {
      subtitles.classList.remove("intro");
      const roll = gsap.timeline();
      roll.call(animateDiceRoll, [], 0);
      slots.forEach(({
        slot,
        reel,
        width
      }, index) => {
        const current = first[index] ?? "";
        const target = final[index] ?? "";
        setFaces(reel, current, target);
        gsap.set(reel, {
          rotationX: 1440
        });
        spin(reel, slot, index, roll, 0, 1440, 2205, firstWidths[index] ?? 0, finalWidths[index] ?? 0);
      });
      roll.call(() => nameButton.setAttribute("aria-label", nameLabel), [], 1.2);
      roll.to(nameButton, {
        scale: 0.55,
        duration: 0.45,
        ease: "power2.out"
      }, 1.2);
      roll.call(() => {
        phrase.textContent = nameLabel;
      }, [], 1.35);
      roll.call(animateExtraWords, [], 1.7);
    }, [], 1.8);
  });
}
