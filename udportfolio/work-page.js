const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const items = [...document.querySelectorAll(".projectItem")];
const panel = document.querySelector(".gridPanel");
const viewer = document.querySelector(".projectViewer");
const title = document.querySelector(".projectTitle");
const titleText = document.querySelector(".projectText");
const preview = document.querySelector(".projectPreview");
const projectImage = document.querySelector(".projectImage");
const nextButton = document.querySelector(".nextProject");
let active = null;
let titleAnimation = null;
let introAnimation = null;

function renderTitle() {
  if (titleAnimation) titleAnimation.kill();
  const text = items[active].getAttribute("aria-label");
  title.href = items[active].dataset.pdf;
  title.setAttribute("aria-label", text);
  titleText.replaceChildren();
  if (reducedMotion.matches) {
    titleText.textContent = text;
    return;
  }
  const cache = new Map();
  titleAnimation = gsap.timeline();
  text.split(" ").forEach((word, index) => {
    const element = document.createElement("span");
    element.className = "projectWord";
    titleText.append(element);
    const reels = RollingText.createText(element, word, title, cache);
    RollingText.animate(titleAnimation, reels, index * 0.1);
  });
}

function finishMoves() {
  document.querySelectorAll(".flyingImage").forEach((image) => {
    gsap.killTweensOf(image);
    image.remove();
  });
  items.forEach((item, index) => item.classList.toggle("is-selected", index === active));
  if (active === null) viewer.hidden = true;
  projectImage.style.visibility = "";
}

function flyImage(from, to, src, onComplete) {
  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  const image = document.createElement("img");
  image.className = "flyingImage";
  image.src = src;
  image.alt = "";
  Object.assign(image.style, {
    position: "fixed",
    zIndex: "22",
    pointerEvents: "none",
    objectFit: "contain",
    left: start.left + "px",
    top: start.top + "px",
    width: start.width + "px",
    height: start.height + "px"
  });
  document.body.append(image);
  gsap.to(image, {
    left: end.left,
    top: end.top,
    width: end.width,
    height: end.height,
    duration: reducedMotion.matches ? 0 : 0.65,
    ease: "power3.inOut",
    onComplete: () => {
      image.remove();
      onComplete();
    }
  });
}

function returnProject(index) {
  const image = items[index].querySelector("img");
  flyImage(projectImage, image, projectImage.src, () => {
    items[index].classList.remove("is-selected");
  });
}

function selectProject(index) {
  if (index === active) {
    closeProject();
    return;
  }
  finishMoves();
  const previous = active;
  const item = items[index];
  item.scrollIntoView({
    block: "nearest",
    inline: "nearest"
  });
  if (previous !== null) returnProject(previous);
  active = index;
  const image = item.querySelector("img");
  const name = item.getAttribute("aria-label");
  viewer.hidden = false;
  items.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  item.classList.add("is-selected");
  projectImage.src = image.src;
  projectImage.alt = name + " title page";
  projectImage.style.visibility = "hidden";
  preview.href = item.dataset.pdf;
  preview.setAttribute("aria-label", "Open " + name);
  renderTitle();
  flyImage(image, projectImage, image.src, () => {
    projectImage.style.visibility = "";
  });
}

function closeProject() {
  if (active === null) return;
  finishMoves();
  const previous = active;
  active = null;
  items[previous].setAttribute("aria-pressed", "false");
  if (titleAnimation) titleAnimation.kill();
  returnProject(previous);
  viewer.hidden = true;
}
items.forEach((item, index) => {
  item.addEventListener("click", () => selectProject(index));
});
nextButton.addEventListener("click", () => {
  if (active !== null) selectProject((active + 1) % items.length);
});
document.addEventListener("click", (event) => {
  if (active !== null && !event.target.closest(".projectItem, .projectTitle, .projectPreview, .nextProject, .workHome")) {
    closeProject();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && active !== null) {
    const previous = active;
    closeProject();
    items[previous].focus();
  }
});
window.addEventListener("resize", () => {
  if (introAnimation) introAnimation.progress(1);
  finishMoves();
  if (active !== null) renderTitle();
});
if (!reducedMotion.matches) {
  const top = items[0].getBoundingClientRect().top;
  const offsets = items.map((item, index) => top - item.getBoundingClientRect().top + index * 4);
  panel.inert = true;
  gsap.set(items, {
    position: "relative",
    zIndex: (index) => index + 1,
    x: (index) => index * 4,
    y: (index) => offsets[index]
  });
  introAnimation = gsap.timeline({
    onComplete: () => {
      gsap.set(items, {
        clearProps: "position,zIndex,transform"
      });
      panel.inert = false;
      introAnimation = null;
    }
  });
  introAnimation.from(".projectGrid", {
    x: -panel.clientWidth,
    duration: 0.85,
    ease: "power3.out"
  }).to(items, {
    x: 0,
    y: 0,
    duration: 1.4,
    stagger: {
      each: 0.4,
      from: "end"
    },
    ease: "power2.out"
  }, "+=0.25");
}
