function addPhotoMarkers(map, clusters, photos) {
  photos.forEach(function(photo) {
    var image = document.createElement("img");
    image.src = photo.url;
    image.alt = photo.filename;
    var markerImage = document.createElement("div");
    markerImage.className = "photo-marker";
    markerImage.append(image);
    var popup = document.createElement("div");
    var label = document.createElement("b");
    label.textContent = "File:";
    popup.append(label, " " + photo.filename);
    var tooltip = document.createElement("div");
    tooltip.textContent = photo.filename;
    var marker = L.marker(photo.location, {
      photoUrl: photo.url,
      photoTitle: photo.title,
      photoFilename: photo.filename,
      icon: L.divIcon({
        html: markerImage.outerHTML,
        iconSize: [46, 60],
        iconAnchor: [23, 57],
        className: "empty"
      })
    }).addTo(clusters);
    marker.bindPopup(popup, {
      maxWidth: "100%"
    });
    marker.bindTooltip(tooltip, {
      sticky: true
    });
    marker.on("click", function(event) {
      map.flyTo(event.latlng, Math.max(map.getZoom(), 15), {
        duration: 0.8
      });
    });
  });
}

function setupPhotoGrid(map, clusters) {
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var grid = document.getElementById("photo-grid");
  var gridItems = document.getElementById("photo-grid-items");
  var homeLink = document.querySelector(".map-home-link");
  var backToMap = document.getElementById("back-to-map");
  var backToPhotos = document.getElementById("back-to-photos");
  var shipCursor = document.getElementById("map-ship-cursor");
  var lightbox = document.getElementById("photo-lightbox");
  var enlargedPhoto = document.getElementById("enlarged-photo");
  var caption = document.getElementById("enlarged-photo-caption");
  var markers = [];
  var photoSelected = false;
  var photoReturnFocus = null;
  var navigationId = 0;
  var headingComplete = false;
  var labelTimelines = new Map();

  function animateMapLabel(control) {
    var previous = labelTimelines.get(control);
    if (previous) previous.kill();
    var label = control.querySelector(".map-label");
    var text = control.getAttribute("aria-label");
    label.textContent = "";
    if (reducedMotion.matches) {
      label.textContent = text;
      return;
    }
    var reels = RollingText.createText(label, text);
    var timeline = gsap.timeline({
      onComplete: function() {
        label.textContent = text;
        labelTimelines.delete(control);
      }
    });
    labelTimelines.set(control, timeline);
    RollingText.animate(timeline, reels);
  }

  function finishMapLabel(control) {
    var previous = labelTimelines.get(control);
    if (previous) {
      previous.kill();
      labelTimelines.delete(control);
    }
    control.querySelector(".map-label").textContent = control.getAttribute("aria-label");
  }

  function animateMapHeading() {
    if (headingComplete) return;
    var previous = labelTimelines.get(homeLink);
    if (previous) previous.kill();
    var label = homeLink.querySelector(".map-label");
    var left = homeLink.querySelector(".map-bracket-left");
    var right = homeLink.querySelector(".map-bracket-right");
    label.textContent = "A map of the photos you just saw!";
    homeLink.setAttribute("aria-label", label.textContent);
    gsap.set(label, {
      clearProps: "clipPath"
    });
    if (reducedMotion.matches) {
      gsap.set([left, right], {
        autoAlpha: 0
      });
      label.textContent = "Travel back home";
      homeLink.setAttribute("aria-label", label.textContent);
      headingComplete = true;
      return;
    }
    gsap.set([left, right], {
      autoAlpha: 1
    });
    var timeline = gsap.timeline({
      onComplete: function() {
        labelTimelines.delete(homeLink);
        gsap.set([left, right], {
          autoAlpha: 0
        });
        gsap.set(label, {
          clearProps: "clipPath"
        });
        headingComplete = true;
      }
    });
    labelTimelines.set(homeLink, timeline);
    timeline.fromTo(left, {
      left: "50%",
      xPercent: -100
    }, {
      left: "-0.35em",
      xPercent: 0,
      duration: 0.9,
      ease: "power2.out"
    }, 0);
    timeline.fromTo(right, {
      right: "50%",
      xPercent: 100
    }, {
      right: "-0.35em",
      xPercent: 0,
      duration: 0.9,
      ease: "power2.out"
    }, 0);
    timeline.fromTo(label, {
      clipPath: "inset(0 50%)"
    }, {
      clipPath: "inset(0 0%)",
      duration: 0.9,
      ease: "power2.out"
    }, 0);
    timeline.to([left, right], {
        autoAlpha: 0,
        duration: 0.25
      }).to([left, right], {
        autoAlpha: 1,
        duration: 0.2
      }, "+=1")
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
      .to(label, {
        clipPath: "inset(0 50%)",
        duration: 0.9,
        ease: "power2.inOut"
      }, "<").call(function() {
        label.textContent = "Travel back home";
        homeLink.setAttribute("aria-label", label.textContent);
      }).to(left, {
        left: "-0.35em",
        xPercent: 0,
        duration: 0.9,
        ease: "power2.out"
      })
      .to(right, {
        right: "-0.35em",
        xPercent: 0,
        duration: 0.9,
        ease: "power2.out"
      }, "<")
      .to(label, {
        clipPath: "inset(0 0%)",
        duration: 0.9,
        ease: "power2.out"
      }, "<").to([left, right], {
        autoAlpha: 0,
        duration: 0.25
      });
  }

  function finishMapHeading() {
    var previous = labelTimelines.get(homeLink);
    if (previous) {
      previous.kill();
      labelTimelines.delete(homeLink);
    }
    var label = homeLink.querySelector(".map-label");
    var brackets = homeLink.querySelectorAll(".map-heading-bracket");
    label.textContent = "Travel back home";
    homeLink.setAttribute("aria-label", label.textContent);
    gsap.set(brackets, {
      autoAlpha: 0
    });
    gsap.set(label, {
      clearProps: "clipPath"
    });
    headingComplete = true;
  }
  var mapContainer = map.getContainer();
  var pixelCanvas = document.createElement("canvas");
  pixelCanvas.width = pixelCanvas.height = 1;
  var pixelContext = pixelCanvas.getContext("2d", {
    willReadFrequently: true
  });
  var pixelAccessFailed = false;
  var shipMotion = gsap.to(shipCursor.firstElementChild, {
    y: -3,
    rotation: 4,
    duration: 0.9,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
    paused: true
  });

  function hideMapCursor() {
    mapContainer.classList.remove("map-custom-cursor-active");
    shipCursor.hidden = true;
    shipMotion.pause(0);
  }

  function isBlueTileAt(x, y) {
    if (!pixelContext || pixelAccessFailed) return false;
    var tiles = mapContainer.querySelectorAll(".leaflet-tile-loaded");
    for (var i = tiles.length - 1; i >= 0; i--) {
      var tile = tiles[i],
        rect = tile.getBoundingClientRect();
      if (!tile.complete || !tile.naturalWidth || !rect.width || !rect.height || x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
      var tileX = Math.floor((x - rect.left) * tile.naturalWidth / rect.width);
      var tileY = Math.floor((y - rect.top) * tile.naturalHeight / rect.height);
      try {
        pixelContext.clearRect(0, 0, 1, 1);
        pixelContext.drawImage(tile, tileX, tileY, 1, 1, 0, 0, 1, 1);
        var pixel = pixelContext.getImageData(0, 0, 1, 1).data;
        return pixel[3] > 0 && pixel[2] >= 140 && pixel[2] - pixel[0] >= 20 && pixel[1] - pixel[0] >= 12 && pixel[2] - pixel[1] >= 5;
      } catch (error) {
        if (error.name !== "SecurityError") throw error;
        pixelAccessFailed = true;
        console.warn("Cannot inspect map tile colors for the map cursor:", error);
        return false;
      }
    }
    return false;
  }
  if (!pixelContext) console.warn("Canvas is unavailable; the map will use the normal cursor.");
  mapContainer.addEventListener("pointermove", function(event) {
    if (event.pointerType === "touch" || event.buttons ||
      event.target.closest(".leaflet-control, .leaflet-marker-icon, .leaflet-popup, .leaflet-interactive") || !isBlueTileAt(event.clientX, event.clientY)) {
      hideMapCursor();
      return;
    }
    gsap.set(shipCursor, {
      x: event.clientX,
      y: event.clientY
    });
    if (shipCursor.hidden) {
      shipCursor.hidden = false;
      if (!reducedMotion.matches) shipMotion.play(0);
    }
    mapContainer.classList.add("map-custom-cursor-active");
  });
  mapContainer.addEventListener("pointerleave", hideMapCursor);
  map.on("movestart", hideMapCursor);

  function notifyMapState() {
    window.parent.postMessage({
      type: "photo-map-state",
      galleryOpen: grid.open,
      photoSelected: photoSelected
    }, "*");
  }

  function updateControls() {
    var mapWasVisible = !backToMap.hidden;
    var photosWereVisible = !backToPhotos.hidden;
    homeLink.hidden = photoSelected;
    backToMap.hidden = !photoSelected;
    backToPhotos.hidden = !photoSelected || !markers.length;
    if (photoSelected) {
      if (!mapWasVisible) animateMapLabel(backToMap);
      if (markers.length && !photosWereVisible) animateMapLabel(backToPhotos);
    } else finishMapHeading();
    notifyMapState();
  }

  function zoomToPhoto(marker) {
    var currentNavigation = ++navigationId;
    photoSelected = true;
    updateControls();
    grid.close();
    clusters.zoomToShowLayer(marker, function() {
      if (currentNavigation !== navigationId) return;
      var location = marker.getLatLng();
      var zoom = Math.max(map.getZoom(), 15);
      if (map.getZoom() === zoom && map.getCenter().equals(location)) {
        marker.openPopup();
        return;
      }
      map.once("moveend", function() {
        if (currentNavigation === navigationId) marker.openPopup();
      });
      map.flyTo(location, zoom, {
        duration: 0.8
      });
    });
  }

  function openGrid(animateBack = true) {
    hideMapCursor();
    gridItems.replaceChildren();
    markers.forEach(function(marker) {
      var button = document.createElement("button");
      var image = document.createElement("img");
      button.type = "button";
      button.className = "photo-grid-item";
      button.setAttribute("aria-label", "Show " + marker.options.photoTitle + " on the map");
      image.src = marker.options.photoUrl;
      image.alt = marker.options.photoTitle;
      button.append(image);
      button.addEventListener("click", function() {
        zoomToPhoto(marker);
      });
      gridItems.append(button);
    });
    grid.showModal();
    var closeButton = document.getElementById("close-photo-grid");
    if (animateBack) animateMapLabel(closeButton);
    else finishMapLabel(closeButton);
    notifyMapState();
  }
  document.getElementById("close-photo-grid").addEventListener("click", function() {
    grid.close();
  });
  grid.addEventListener("click", function(event) {
    if (event.target === grid) grid.close();
  });
  grid.addEventListener("close", notifyMapState);
  grid.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      grid.close();
    }
  });
  backToPhotos.addEventListener("click", function() {
    navigationId++;
    map.stop();
    map.closePopup();
    finishMapLabel(backToMap);
    finishMapLabel(backToPhotos);
    openGrid(false);
  });
  backToMap.addEventListener("click", function() {
    navigationId++;
    photoSelected = false;
    updateControls();
    map.stop();
    map.closePopup();
    map.fitBounds(clusters.getBounds(), {
      padding: [48, 48],
      animate: false
    });
  });
  lightbox.addEventListener("click", function(event) {
    if (event.target !== enlargedPhoto) lightbox.close();
  });
  lightbox.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      lightbox.close();
    }
  });
  lightbox.addEventListener("close", function() {
    map.closePopup();
    if (photoReturnFocus && photoReturnFocus.isConnected) photoReturnFocus.focus();
    else if (!backToMap.hidden) backToMap.focus();
    photoReturnFocus = null;
  });
  clusters.on("click", function(event) {
    if (!event.layer || !event.layer.options.photoUrl) return;
    navigationId++;
    photoSelected = true;
    updateControls();
    hideMapCursor();
    photoReturnFocus = event.layer.getElement();
    enlargedPhoto.src = event.layer.options.photoUrl;
    enlargedPhoto.alt = event.layer.options.photoTitle;
    caption.textContent = event.layer.options.photoTitle;
    lightbox.showModal();
    if (!reducedMotion.matches) gsap.fromTo(enlargedPhoto, {
      opacity: 0,
      scale: 0.6
    }, {
      opacity: 1,
      scale: 1,
      duration: 0.4,
      ease: "power2.out",
      overwrite: true
    });
  });
  clusters.on("clusterclick", function(event) {
    navigationId++;
    markers = event.layer.getAllChildMarkers();
    event.layer.unspiderfy();
    openGrid();
  });
  animateMapHeading();
}
