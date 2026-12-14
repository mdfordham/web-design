const explore = document.querySelector(".explore");
const [left, right] = explore.querySelectorAll(".exploreBracket");
const text = explore.querySelector(".exploreText");
const closed = {
  clipPath: "inset(0 50%)"
};
const open = {
  clipPath: "inset(0 0%)",
  duration: 0.9,
  ease: "power2.out"
};
gsap.set([left, right], {
  autoAlpha: 0
});
const timeline = gsap.timeline({
    paused: true
  })
  .set(explore, {
    autoAlpha: 1
  }).set([left, right], {
    autoAlpha: 1
  })
  .fromTo(left, {
    left: "50%",
    xPercent: -100
  }, {
    left: "-0.6em",
    xPercent: 0,
    duration: 0.9,
    ease: "power2.out"
  }, 0)
  .fromTo(right, {
    right: "50%",
    xPercent: 100
  }, {
    right: "-0.6em",
    xPercent: 0,
    duration: 0.9,
    ease: "power2.out"
  }, 0)
  .fromTo(text, closed, open, 0)
  .to(text, {
    duration: 1.8
  })
  .to(left, {
    left: "50%",
    xPercent: -100,
    duration: 0.9,
    ease: "power2.inOut"
  })
  .to(right, {
    right: "50%",
    xPercent: 100,
    duration: 0.9,
    ease: "power2.inOut"
  }, "<")
  .to(text, {
    ...closed,
    duration: 0.9,
    ease: "power2.inOut"
  }, "<")
  .set(explore, {
    autoAlpha: 0
  });
document.addEventListener("menuLoaded", () => timeline.play());
document.addEventListener("homeRestored", () => {
  timeline.pause(0);
  gsap.set(explore, {
    autoAlpha: 0
  });
});
