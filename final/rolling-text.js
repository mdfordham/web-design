window.RollingText = {
  createText(element, text, measurementRoot = element, cache = new Map()) {
    const fontSize = parseFloat(getComputedStyle(measurementRoot).fontSize);
    const radius = fontSize * 1.15 / (2 * Math.sin(Math.PI / 8));
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const randomLetter = () => alphabet[Math.floor(Math.random() * alphabet.length)];
    return this.create(element, text, measurementRoot, radius, randomLetter, cache);
  },

  create(element, text, measurementRoot, radius, randomLetter, cache) {
    const measure = (value) => {
      if (!cache.has(value)) {
        const sample = document.createElement("span");
        sample.className = "brandMeasure";
        sample.textContent = value;
        measurementRoot.append(sample);
        cache.set(value, sample.getBoundingClientRect().width + 1);
        sample.remove();
      }
      return cache.get(value);
    };

    return Array.from(text, (character) => {
      const slot = document.createElement("span");
      const reel = document.createElement("span");
      const target = character === " " ? "\u00a0" : character;
      const values = [...Array.from({ length: 7 }, randomLetter), target];
      const widths = values.map(measure);
      slot.className = "brandSlot";
      slot.style.width = `${Math.max(...widths)}px`;
      slot.style.flexBasis = slot.style.width;
      values.forEach((value, index) => {
        const face = document.createElement("span");
        face.className = "brandLetter";
        face.textContent = value;
        face.style.setProperty("--angle", `${index * 45}deg`);
        face.style.setProperty("--radius", `${radius}px`);
        reel.append(face);
      });
      reel.className = "brandReel";
      slot.append(reel);
      element.append(slot);
      return { reel, slot, width: widths.at(-1) };
    });
  },

  animate(timeline, reels, start = 0) {
    reels.forEach(({ reel, slot, width }, index) => {
      const duration = 0.75 + index * 0.014;
      const at = start + index * 0.025;
      const faces = [...reel.children];
      const neighbors = faces.slice(0, -1);
      timeline.fromTo(faces, { filter: "blur(1.4px)" }, {
        filter: "blur(0px)",
        duration: duration * 0.55,
        ease: "power1.out"
      }, at);
      timeline.to(reel, {
        rotationX: 1125,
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
      timeline.set(neighbors, { display: "none" }, at + duration);
      timeline.to(slot, {
        width: `${width}px`,
        flexBasis: `${width}px`,
        duration: 0.2,
        ease: "power2.in"
      }, at + duration - 0.2);
    });
  }
};
