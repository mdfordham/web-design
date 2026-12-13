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
            photoRegion: photo.region,
            icon: L.divIcon({
                html: markerImage.outerHTML,
                iconSize: [46, 60],
                iconAnchor: [23, 57],
                className: "empty"
            })
        }).addTo(clusters);
        marker.bindPopup(popup, {maxWidth: "100%"});
        marker.bindTooltip(tooltip, {sticky: true});
        marker.on("click", function(event) {
            map.flyTo(event.latlng, Math.max(map.getZoom(), 15), {duration: 0.8});
        });
    });
}

function setupPhotoGallery(map, clusters) {
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var gallery = document.getElementById("photo-gallery");
    var galleryGrid = document.getElementById("photo-gallery-grid");
    var scrollbar = document.getElementById("gallery-scrollbar");
    var scrollbarControl = document.getElementById("gallery-scrollbar-control");
    var instruction = document.getElementById("gallery-instruction");
    var instructionLine = document.getElementById("gallery-instruction-line");
    var instructionText = document.getElementById("gallery-instruction-text");
    var leftBracket = document.getElementById("instruction-left-bracket");
    var rightBracket = document.getElementById("instruction-right-bracket");
    var modeToggle = document.getElementById("gallery-mode-toggle");
    var modeThumb = document.getElementById("gallery-mode-thumb");
    var homeLink = document.querySelector(".map-home-link");
    var backToMap = document.getElementById("back-to-map");
    var backToGallery = document.getElementById("back-to-gallery");
    var shipCursor = document.getElementById("map-ship-cursor");
    var photoLightbox = document.getElementById("photo-lightbox");
    var enlargedPhoto = document.getElementById("enlarged-photo");
    var photoCaption = document.getElementById("enlarged-photo-caption");
    var frames = [
        {src: "Gold%20Frame.png", aspect: "707 / 1000",
            photo: [19, 21, 62, 64], oval: true},
        {src: "Frame%205.png", aspect: "600 / 377",
            photo: [12, 19, 76, 62], landscape: true},
        {src: "Frame%203.png", aspect: "534 / 650",
            photo: [15, 13, 70, 74], oval: true},
        {src: "frame%202.png", aspect: "736 / 1067",
            photo: [17, 14, 66, 72]},
        {src: "Frame%204.png", aspect: "734 / 880",
            photo: [15, 9, 70, 82], oval: true}
    ];
    var layouts = {
        7: [
            [2, 12, 32, 0], [24, 11, 23, 1], [59, 12, 31, 2],
            [3, 48, 31, 3], [23, 42, 32, 4], [48, 50, 30, 0],
            [68, 47, 21, 1]
        ],
        8: [
            [2, 12, 30, 0], [1, 48, 29, 4], [24, 11, 22, 1],
            [24, 40, 30, 3], [44, 46, 30, 0], [57, 12, 30, 2],
            [80, 17, 30, 3], [65, 50, 21, 1]
        ],
        9: [
            [1, 12, 24, 0], [8, 38, 22, 4], [84, 49, 22, 2],
            [20, 11, 22, 1], [26, 39, 32, 3], [46, 43, 19, 4],
            [53, 11, 30, 2], [77, 16, 30, 3], [61, 54, 16, 1]
        ]
    };
    var returnFocus = null;
    var instructionTimeline = null;
    var instructionWords = [];
    var artworkObserver = null;
    var labelTimelines = new Map();
    var modeTimer = null;
    var nightMode = false;
    var headingComplete = false;
    var photoSelected = false;
    var navigationId = 0;
    var photoReturnFocus = null;
    var selectedPhotoRegion = null;

    function cancelInstruction() {
        if (instructionTimeline) instructionTimeline.kill();
        instructionTimeline = null;
        instructionWords.forEach(function(word) { word.remove(); });
        instructionWords = [];
        instruction.hidden = true;
        gsap.set([instructionText, leftBracket, rightBracket], {clearProps: "all"});
    }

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
        var timeline = gsap.timeline({onComplete: function() {
            label.textContent = text;
            labelTimelines.delete(control);
        }});
        labelTimelines.set(control, timeline);
        RollingText.animate(timeline, reels);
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
        gsap.set(label, {clearProps: "clipPath"});
        if (reducedMotion.matches) {
            gsap.set([left, right], {autoAlpha: 0});
            label.textContent = "Travel back home";
            homeLink.setAttribute("aria-label", label.textContent);
            headingComplete = true;
            return;
        }
        gsap.set([left, right], {autoAlpha: 1});
        var timeline = gsap.timeline({onComplete: function() {
            labelTimelines.delete(homeLink);
            gsap.set([left, right], {autoAlpha: 0});
            gsap.set(label, {clearProps: "clipPath"});
            headingComplete = true;
        }});
        labelTimelines.set(homeLink, timeline);
        timeline.fromTo(left, {left: "50%", xPercent: -100}, {
            left: "-0.35em", xPercent: 0, duration: 0.9, ease: "power2.out"
        }, 0);
        timeline.fromTo(right, {right: "50%", xPercent: 100}, {
            right: "-0.35em", xPercent: 0, duration: 0.9, ease: "power2.out"
        }, 0);
        timeline.fromTo(label, {clipPath: "inset(0 50%)"}, {
            clipPath: "inset(0 0%)", duration: 0.9, ease: "power2.out"
        }, 0);
        timeline.to([left, right], {autoAlpha: 0, duration: 0.25});
        timeline.to([left, right], {autoAlpha: 1, duration: 0.2}, "+=1");
        timeline.to(left, {left: "50%", xPercent: -100, duration: 0.9, ease: "power2.inOut"});
        timeline.to(right, {right: "50%", xPercent: 100, duration: 0.9, ease: "power2.inOut"}, "<");
        timeline.to(label, {clipPath: "inset(0 50%)", duration: 0.9, ease: "power2.inOut"}, "<");
        timeline.call(function() {
            label.textContent = "Travel back home";
            homeLink.setAttribute("aria-label", label.textContent);
        });
        timeline.to(left, {left: "-0.35em", xPercent: 0, duration: 0.9, ease: "power2.out"});
        timeline.to(right, {right: "-0.35em", xPercent: 0, duration: 0.9, ease: "power2.out"}, "<");
        timeline.to(label, {clipPath: "inset(0 0%)", duration: 0.9, ease: "power2.out"}, "<");
        timeline.to([left, right], {autoAlpha: 0, duration: 0.25});
    }

    var mapContainer = map.getContainer();
    var pixelCanvas = document.createElement("canvas");
    pixelCanvas.width = pixelCanvas.height = 1;
    var pixelContext = pixelCanvas.getContext("2d", {willReadFrequently: true});
    var pixelAccessFailed = false;
    var shipMotion = gsap.to(shipCursor.firstElementChild, {
        y: -3, rotation: 4, duration: 0.9, repeat: -1, yoyo: true,
        ease: "sine.inOut", paused: true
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
            var tile = tiles[i];
            var rect = tile.getBoundingClientRect();
            if (!tile.complete || !tile.naturalWidth || !rect.width || !rect.height ||
                x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
            var tileX = Math.floor((x - rect.left) * tile.naturalWidth / rect.width);
            var tileY = Math.floor((y - rect.top) * tile.naturalHeight / rect.height);
            try {
                pixelContext.clearRect(0, 0, 1, 1);
                pixelContext.drawImage(tile, tileX, tileY, 1, 1, 0, 0, 1, 1);
                var pixel = pixelContext.getImageData(0, 0, 1, 1).data;
                return pixel[3] > 0 && pixel[2] >= 140 && pixel[2] - pixel[0] >= 20 &&
                    pixel[1] - pixel[0] >= 12 && pixel[2] - pixel[1] >= 5;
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
            event.target.closest(".leaflet-control, .leaflet-marker-icon, .leaflet-popup, .leaflet-interactive") ||
            !isBlueTileAt(event.clientX, event.clientY)) {
            hideMapCursor();
            return;
        }
        gsap.set(shipCursor, {x: event.clientX, y: event.clientY});
        if (shipCursor.hidden) {
            shipCursor.hidden = false;
            if (!reducedMotion.matches) shipMotion.play(0);
        }
        mapContainer.classList.add("map-custom-cursor-active");
    });
    mapContainer.addEventListener("pointerleave", hideMapCursor);
    map.on("movestart", hideMapCursor);

    function exitInstruction() {
        scheduleNightMode();
        instructionTimeline = gsap.timeline({onComplete: finishInstruction});
        instructionWords.forEach(function(word, index) {
            var text = word.dataset.text;
            word.textContent = "";
            var reels = RollingText.createText(word, text);
            var roll = gsap.timeline({paused: true});
            RollingText.animate(roll, reels);
            roll.progress(1).reverse();
            var at = (instructionWords.length - index - 1) * 0.12;
            instructionTimeline.add(roll, at);
            instructionTimeline.to(word, {
                autoAlpha: 0, duration: 0.15
            }, at + roll.duration() - 0.15);
        });
        var halfWidth = instructionText.offsetWidth / 2;
        instructionTimeline.to(leftBracket, {x: halfWidth, duration: 0.5}, "-=0.15");
        instructionTimeline.to(rightBracket, {x: -halfWidth, duration: 0.5}, "<");
    }

    function animateInstruction() {
        cancelInstruction();
        var words = ["Click", "to", "find out", "where", "I am"];
        instruction.hidden = false;
        instructionText.textContent = words.join(" ");
        instructionLine.setAttribute("aria-label", instructionText.textContent);
        instructionLine.style.transform = "";
        var fontSize = Math.min(64, window.innerWidth / 15);
        instructionLine.style.fontSize = fontSize + "px";
        var width = instructionLine.getBoundingClientRect().width;
        if (width > window.innerWidth * 0.8) {
            instructionLine.style.fontSize = fontSize * window.innerWidth * 0.8 / width + "px";
        }
        instructionText.textContent = "";
        instructionTimeline = gsap.timeline();
        var solidifiedAt = 0;
        words.forEach(function(text, index) {
            var word = document.createElement("span");
            word.className = "gallery-instruction-word";
            word.dataset.text = text;
            instructionText.append(word);
            instructionWords.push(word);
            if (reducedMotion.matches) {
                word.textContent = text;
                return;
            }
            var reels = RollingText.createText(word, text);
            var at = 0.35 + index * 0.12;
            var completedAt = at + 0.75 + (text.length - 1) * 0.039;
            solidifiedAt = Math.max(solidifiedAt, completedAt);
            RollingText.animate(instructionTimeline, reels, at);
            instructionTimeline.call(function() { word.textContent = text; }, [], completedAt);
        });
        width = instructionLine.getBoundingClientRect().width;
        if (width > window.innerWidth * 0.9) {
            instructionLine.style.transform = "scale(" + window.innerWidth * 0.9 / width + ")";
        }
        if (reducedMotion.matches) {
            showModeToggle();
            instructionTimeline.call(finishInstruction, [], 2.5);
        } else {
            var halfWidth = instructionText.offsetWidth / 2;
            instructionTimeline.fromTo(leftBracket, {x: halfWidth}, {
                x: 0, duration: 0.7, ease: "power2.out"
            }, 0);
            instructionTimeline.fromTo(rightBracket, {x: -halfWidth}, {
                x: 0, duration: 0.7, ease: "power2.out"
            }, 0);
            instructionTimeline.fromTo(instructionText, {clipPath: "inset(0 50%)"}, {
                clipPath: "inset(0 0%)", duration: 0.7, ease: "power2.out"
            }, 0);
            instructionTimeline.call(showModeToggle, [], solidifiedAt);
            instructionTimeline.call(exitInstruction, [], "+=0.9");
        }
    }

    function observeArtwork() {
        var artwork = galleryGrid.querySelectorAll(".gallery-art");
        gsap.killTweensOf(artwork);
        if (artworkObserver) artworkObserver.disconnect();
        if (reducedMotion.matches) {
            gsap.set(artwork, {opacity: 1});
            artworkObserver = null;
            return;
        }
        var viewport = gallery.getBoundingClientRect();
        artwork.forEach(function(figure) {
            var rect = figure.getBoundingClientRect();
            gsap.set(figure, {opacity: rect.right > viewport.left &&
                rect.left < viewport.right ? 1 : 0});
        });
        artworkObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                gsap.to(entry.target, {
                    opacity: entry.isIntersecting ? 1 : 0,
                    duration: 0.4,
                    ease: "power2.out",
                    overwrite: true
                });
            });
        }, {root: gallery, rootMargin: "0px 10%"});
        artwork.forEach(function(figure) { artworkObserver.observe(figure); });
    }

    function updateWallLights(figure) {
        galleryGrid.querySelectorAll(".picture-light").forEach(function(light) {
            light.classList.remove("is-active");
        });
        if (!figure) return;
        var wall = figure.closest(".gallery-wall");
        wall.querySelector(".picture-light").classList.add("is-active");
    }

    function syncScrollbar() {
        var maxScroll = gallery.scrollWidth - gallery.clientWidth;
        scrollbarControl.hidden = maxScroll <= 0;
        scrollbar.max = maxScroll;
        scrollbar.value = gallery.scrollLeft;
    }

    function showModeToggle() {
        if (!nightMode && !gallery.hidden) modeToggle.hidden = false;
    }

    function scheduleNightMode() {
        if (nightMode || gallery.hidden || modeTimer !== null) return;
        showModeToggle();
        modeTimer = window.setTimeout(activateNightMode, 500);
    }

    function finishInstruction() {
        cancelInstruction();
        scheduleNightMode();
    }

    function activateNightMode() {
        if (nightMode || gallery.hidden) return;
        nightMode = true;
        window.clearTimeout(modeTimer);
        modeTimer = null;
        var focused = document.activeElement === modeToggle;
        modeToggle.disabled = true;
        modeToggle.setAttribute("aria-checked", "true");
        if (focused) gallery.focus({preventScroll: true});
        var duration = reducedMotion.matches ? 0 : 0.6;
        var distance = modeToggle.clientWidth - modeThumb.offsetWidth - 10;
        gsap.timeline({onComplete: function() { modeToggle.hidden = true; }})
            .to(gallery, {
                "--gallery-shade": 0.4,
                "--photo-brightness": 0.65,
                "--frame-brightness": 0.75,
                "--light-brightness": 0.65,
                duration: duration
            }, 0)
            .to(modeToggle, {backgroundColor: "#888", duration: duration}, 0)
            .to(modeThumb, {x: distance, backgroundColor: "#444", duration: duration}, 0);
    }
    modeToggle.addEventListener("click", activateNightMode);

    function notifyMapState() {
        window.parent.postMessage({
            type: "photo-map-state",
            galleryOpen: !gallery.hidden,
            photoSelected: photoSelected
        }, "*");
    }

    function showGallery() {
        gallery.hidden = false;
        homeLink.hidden = true;
        backToMap.hidden = true;
        backToGallery.hidden = true;
        notifyMapState();
    }

    function closeGallery(restoreFocus) {
        cancelInstruction();
        if (artworkObserver) {
            artworkObserver.disconnect();
            artworkObserver = null;
        }
        gsap.killTweensOf(galleryGrid.querySelectorAll(".gallery-art"));
        window.clearTimeout(modeTimer);
        modeTimer = null;
        modeToggle.hidden = true;
        gallery.hidden = true;
        homeLink.hidden = photoSelected;
        backToMap.hidden = !photoSelected;
        backToGallery.hidden = !photoSelected;
        if (!photoSelected) animateMapHeading();
        if (photoSelected) {
            animateMapLabel(backToMap);
            animateMapLabel(backToGallery);
        }
        notifyMapState();
        if (restoreFocus && returnFocus && returnFocus.isConnected &&
            typeof returnFocus.focus === "function") {
            returnFocus.focus();
        }
    }

    function openGallery(target, startSection) {
        hideMapCursor();
        var markers = clusters.getLayers().sort(function(a, b) {
            var order = {other: 0, europe: 1, mexico: 2};
            return order[a.options.photoRegion] - order[b.options.photoRegion];
        });
        var regionCounts = {};
        markers.forEach(function(marker) {
            if (marker.options.photoUrl && marker.options.photoTitle) {
                var region = marker.options.photoRegion;
                regionCounts[region] = (regionCounts[region] || 0) + 1;
            }
        });
        var previousRegion = null;
        var regionIndex = 0;
        var artwork = markers.map(function(marker) {
            var imageUrl = marker.options.photoUrl;
            var title = marker.options.photoTitle;
            if (!imageUrl || !title) {
                return null;
            }

            var region = marker.options.photoRegion;
            if (region !== previousRegion) {
                previousRegion = region;
                regionIndex = 0;
            }
            var slot = regionIndex % 9;
            var remaining = regionCounts[region] - (regionIndex - slot);
            var layout = layouts[Math.min(remaining, 9)] || layouts[7];
            var position = layout[slot];
            var frame = frames[position[3]];
            var figure = document.createElement("figure");
            var photo = document.createElement("img");
            var frameImage = document.createElement("div");
            var caption = document.createElement("figcaption");

            figure.className = "gallery-art";
            figure.dataset.photoFilename = marker.options.photoFilename;
            figure.dataset.region = region;
            figure.dataset.newScreen = slot === 0 ? "true" : "false";
            figure.setAttribute("role", "button");
            figure.tabIndex = 0;
            figure.setAttribute("aria-label", "Zoom to " + title + " on the map");
            figure.style.left = position[0] + "%";
            figure.style.top = (position[1] + 10) + "%";
            figure.style.height = position[2] + "%";
            figure.style.aspectRatio = frame.aspect;
            if (frame.oval) {
                figure.classList.add("is-oval");
            }
            photo.className = "art-photo";
            photo.style.left = frame.photo[0] + "%";
            photo.style.top = frame.photo[1] + "%";
            photo.style.width = frame.photo[2] + "%";
            photo.style.height = frame.photo[3] + "%";
            photo.src = imageUrl;
            photo.alt = title;
            photo.loading = "lazy";
            frameImage.className = "art-frame" + (frame.landscape ? " is-landscape" : "");
            frameImage.style.backgroundImage = 'url("./images/' + frame.src + '")';
            frameImage.setAttribute("aria-hidden", "true");
            caption.textContent = title;
            figure.append(photo, frameImage, caption);
            function zoomToPhoto() {
                var currentNavigation = ++navigationId;
                photoSelected = true;
                selectedPhotoRegion = marker.options.photoRegion;
                closeGallery(false);
                returnFocus = null;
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
                    map.flyTo(
                        location,
                        zoom,
                        {duration: 0.8}
                    );
                });
            }
            figure.addEventListener("click", zoomToPhoto);
            figure.addEventListener("keydown", function(event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    zoomToPhoto();
                }
            });
            regionIndex++;
            return figure;
        }).filter(Boolean);

        var panels = [];
        var hoveredFigure = null;
        var focusedFigure = null;
        artwork.forEach(function(figure) {
            if (figure.dataset.newScreen === "true") {
                var screen = document.createElement("div");
                screen.className = "gallery-screen";
                screen.dataset.region = figure.dataset.region;
                var panel = document.createElement("div");
                panel.className = "gallery-wall";
                var light = document.createElement("div");
                light.className = "picture-light";
                light.setAttribute("aria-hidden", "true");
                panel.append(light);
                screen.append(panel);
                panels.push(screen);
            }
            var wall = panels[panels.length - 1].firstElementChild;
            figure.addEventListener("pointerenter", function() {
                hoveredFigure = figure;
                updateWallLights(hoveredFigure);
            });
            figure.addEventListener("pointerleave", function() {
                if (hoveredFigure === figure) hoveredFigure = null;
                updateWallLights(hoveredFigure || focusedFigure);
            });
            figure.addEventListener("focus", function() {
                focusedFigure = figure;
                updateWallLights(hoveredFigure || focusedFigure);
            });
            figure.addEventListener("blur", function() {
                if (focusedFigure === figure) focusedFigure = null;
                updateWallLights(hoveredFigure || focusedFigure);
            });
            wall.append(figure);
        });
        galleryGrid.replaceChildren.apply(galleryGrid, panels);
        returnFocus = target && target.closest(".marker-cluster");
        showGallery();
        gallery.scrollTop = 0;
        var section = galleryGrid.querySelector('.gallery-screen[data-region="' + startSection + '"]');
        gallery.scrollLeft = startSection === "end" ? gallery.scrollWidth :
            section ? section.offsetLeft : 0;
        syncScrollbar();
        gallery.focus();
        observeArtwork();
        animateInstruction();
    }

    backToGallery.addEventListener("click", function() {
        navigationId++;
        map.stop();
        map.closePopup();
        if (!galleryGrid.children.length) {
            openGallery(null, selectedPhotoRegion === "europe" ? "europe" : null);
            returnFocus = backToGallery;
            return;
        }
        hideMapCursor();
        returnFocus = backToGallery;
        showGallery();
        syncScrollbar();
        gallery.focus({preventScroll: true});
        observeArtwork();
        scheduleNightMode();
    });

    scrollbar.addEventListener("input", function() {
        finishInstruction();
        gallery.scrollLeft = Number(scrollbar.value);
    });
    gallery.addEventListener("scroll", syncScrollbar);
    gallery.addEventListener("pointerdown", function(event) {
        if (!modeToggle.contains(event.target)) finishInstruction();
    });
    gallery.addEventListener("keydown", function(event) {
        if (!modeToggle.contains(event.target) || event.key === "Escape") finishInstruction();
    });
    window.addEventListener("resize", function() {
        if (!gallery.hidden) {
            finishInstruction();
            syncScrollbar();
        }
    });
    gallery.addEventListener("wheel", function(event) {
        finishInstruction();
        if (gallery.scrollWidth > gallery.clientWidth &&
            Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            gallery.scrollLeft += event.deltaY;
            event.preventDefault();
        }
    }, {passive: false});
    gallery.addEventListener("click", function(event) {
        if (event.target === gallery || event.target === galleryGrid ||
            event.target.classList.contains("gallery-screen") ||
            event.target.classList.contains("gallery-wall")) {
            closeGallery(true);
        }
    });
    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape" && !gallery.hidden) {
            closeGallery(true);
        }
    });

    backToMap.addEventListener("click", function() {
        navigationId++;
        photoSelected = false;
        backToMap.hidden = true;
        backToGallery.hidden = true;
        homeLink.hidden = false;
        animateMapHeading();
        notifyMapState();
        map.stop();
        map.closePopup();
        map.fitBounds(clusters.getBounds(), {padding: [48, 48]});
    });
    photoLightbox.addEventListener("click", function(event) {
        if (event.target !== enlargedPhoto) photoLightbox.close();
    });
    photoLightbox.addEventListener("keydown", function(event) {
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            photoLightbox.close();
        }
    });
    photoLightbox.addEventListener("close", function() {
        map.closePopup();
        if (photoReturnFocus && photoReturnFocus.isConnected) {
            photoReturnFocus.focus();
        } else if (!backToMap.hidden) {
            backToMap.focus();
        }
        photoReturnFocus = null;
    });
    clusters.on("click", function(event) {
        if (event.layer && event.layer.options.photoUrl) {
            navigationId++;
            photoSelected = true;
            selectedPhotoRegion = event.layer.options.photoRegion;
            homeLink.hidden = true;
            backToMap.hidden = false;
            backToGallery.hidden = false;
            animateMapLabel(backToMap);
            animateMapLabel(backToGallery);
            notifyMapState();
            hideMapCursor();
            photoReturnFocus = event.layer.getElement();
            enlargedPhoto.src = event.layer.options.photoUrl;
            enlargedPhoto.alt = event.layer.options.photoTitle;
            photoCaption.textContent = event.layer.options.photoTitle;
            photoLightbox.showModal();
            if (!reducedMotion.matches) {
                gsap.fromTo(enlargedPhoto, {opacity: 0, scale: 0.6}, {
                    opacity: 1, scale: 1, duration: 0.4, ease: "power2.out", overwrite: true
                });
            }
        }
    });
    clusters.on("clusterclick", function(event) {
        navigationId++;
        var target = event.originalEvent && event.originalEvent.target;
        var clusterMarkers = event.layer.getAllChildMarkers();
        var isMexicoCluster = clusterMarkers.length === 8 && clusterMarkers.some(function(marker) {
            return marker.options.photoFilename === "Mexico City 1.jpeg";
        });
        var isEuropeCluster = clusterMarkers.every(function(marker) {
            return marker.options.photoRegion === "europe";
        });
        event.layer.unspiderfy();
        openGallery(target, isMexicoCluster ? "end" : isEuropeCluster ? "europe" : null);
    });
    animateMapHeading();
}
