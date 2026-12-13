import os
from urllib.parse import quote

import folium
from PIL import Image
from PIL.ExifTags import TAGS, GPSTAGS
from branca.element import MacroElement, Template
from folium.plugins import MarkerCluster
from folium.utilities import JsCode

GALLERY_TITLES = {
    "Cat.jpeg": "Fordham cat",
    "Decal.jpeg": "Subway detail",
    "Door 2.jpeg": "Adirondack coffee shop",
    "Door.jpeg": "Greenwich Doorstep",
    "Fordham 1.jpeg": "Fordham fall",
    "Fordham 2.jpeg": "Fordham spring",
    "Fordham 4.jpeg": "Fordham Lincoln Center",
    "Governors Island.jpeg": "Governors Island",
    "MC 2.jpeg": "Church",
    "MC 3.jpeg": "Friends talking",
    "mc 4.jpeg": "Church at the top of the hill",
    "MC 5.jpeg": "Mountains",
    "MC 6.jpeg": "Greenery",
    "Mexico City 1.jpeg": "Angels",
    "MC 7.jpeg": "Tile work",
    "Me at bridge .jpeg": "Brooklyn Bridge",
    "Meow wolf.jpeg": "Another world",
    "Portugal.jpeg": "Portugal",
    "Skyline 1.jpeg": "Central Park",
    "St 1.jpeg": "East Village",
    "Street .jpeg": "Sunset",
    "Trees.jpeg": "Spring",
    "Untermeyer.jpeg": "Untermeyer Gardens"
}

EUROPE_PHOTOS = {
    "Arena.jpeg", "Art.jpeg", "Barcelona.jpeg", "La Familia.jpeg",
    "Mallorca.jpeg", "Portugal Tram.jpeg", "Portugal.jpeg"
}
MEXICO_PHOTOS = {
    "Mexico City 1.jpeg", "MC 2.jpeg", "MC 3.jpeg", "mc 4.jpeg",
    "MC 5.jpeg", "MC 6.jpeg", "MC 7.jpeg"
}
EXTRA_PHOTOS = [
    "Arena.jpeg", "Art.jpeg", "Barcelona.jpeg", "La Familia.jpeg",
    "Mallorca.jpeg", "Portugal Tram.jpeg"
]
# La Familia has no GPS metadata; this is the user-provided landmark's location.
PHOTO_LOCATIONS = {"La Familia.jpeg": (41.40369, 2.17433)}


class ClusterPhotoGallery(MacroElement):
    _template = Template("""
        {% macro script(this, kwargs) %}
        setupPhotoGallery({{ this._parent._parent.get_name() }}, {{ this._parent.get_name() }});
        {% endmacro %}
    """)


class PhotoMarkers(MacroElement):
    _template = Template("""
        {% macro script(this, kwargs) %}
        addPhotoMarkers({{ this._parent._parent.get_name() }}, {{ this._parent.get_name() }}, [
        {% for photo in this.photos %}{{ photo|tojson }},
        {% endfor %}]);
        {% endmacro %}
    """)

    def __init__(self, photos):
        super().__init__()
        self.photos = photos


def get_exif_data(image_path):
    """Extracts raw EXIF data from an image file."""
    try:
        img = Image.open(image_path)
        exif = img._getexif()
        if not exif:
            return None
        
        exif_data = {}
        for tag, value in exif.items():
            decoded = TAGS.get(tag, tag)
            if decoded == "GPSInfo":
                gps_data = {}
                for t in value:
                    sub_decoded = GPSTAGS.get(t, t)
                    gps_data[sub_decoded] = value[t]
                exif_data[decoded] = gps_data
            else:
                exif_data[decoded] = value
        return exif_data
    except Exception:
        return None

def convert_to_degrees(value):
    """Converts the GPS coordinates stored in EXIF to float degrees."""
    degrees, minutes, seconds = map(float, value[:3])
    return degrees + minutes / 60 + seconds / 3600

def get_lat_lon(exif_data):
    """Extracts latitude and longitude as decimal degrees from raw EXIF data."""
    if not exif_data or "GPSInfo" not in exif_data:
        return None, None

    gps_info = exif_data["GPSInfo"]
    
    gps_latitude = gps_info.get("GPSLatitude")
    gps_latitude_ref = gps_info.get("GPSLatitudeRef")
    gps_longitude = gps_info.get("GPSLongitude")
    gps_longitude_ref = gps_info.get("GPSLongitudeRef")

    if gps_latitude and gps_latitude_ref and gps_longitude and gps_longitude_ref:
        lat = convert_to_degrees(gps_latitude)
        if gps_latitude_ref != "N":
            lat = 0 - lat

        lon = convert_to_degrees(gps_longitude)
        if gps_longitude_ref != "E":
            lon = 0 - lon

        return lat, lon
    return None, None

def create_photo_map(photo_folder, output_html="photo_map.html"):
    """Scans folder for photos, gathers coordinates, and renders an interactive map."""
    tiles = folium.TileLayer("OpenStreetMap", cross_origin="anonymous")
    mymap = folium.Map(location=[0, 0], zoom_start=2, tiles=tiles)
    marker_cluster = MarkerCluster(
        options={
            "disableClusteringAtZoom": 8,
            "zoomToBoundsOnClick": False,
            "showCoverageOnHover": False,
            "spiderLegPolylineOptions": {"weight": 0, "opacity": 0},
            "spiderfyShapePositions": JsCode(f"""
                function(count, centerPt) {{
                    var width = {mymap.get_name()}.getSize().x;
                    var spacing = Math.min(48, (width - 46) / Math.max(1, count - 1));
                    spacing = Math.max(32, spacing);
                    var rowWidth = (count - 1) * spacing;
                    var centerX = width / 2;
                    if (rowWidth + 46 <= width) {{
                        centerX = Math.max(
                            rowWidth / 2 + 23,
                            Math.min(centerPt.x, width - rowWidth / 2 - 23)
                        );
                    }}
                    var startX = centerX - rowWidth / 2;
                    return Array.from({{length: count}}, function(_, index) {{
                        return new L.Point(startX + index * spacing, centerPt.y);
                    }});
                }}
            """),
        }
    ).add_to(mymap)
    marker_cluster.default_js = [
        (
            "markerclusterjs",
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js",
        )
    ]
    marker_cluster.default_css = [
        (
            "markerclustercss",
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css",
        ),
        (
            "markerclusterdefaultcss",
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.css",
        ),
    ]
    marker_cluster.add_child(ClusterPhotoGallery())
    mymap.get_root().header.add_child(folium.Element("""
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/css2?family=Ultra&display=swap" rel="stylesheet">
        <link rel="stylesheet" href="rolling-text.css">
        <script src="gsap.min.js"></script>
        <script src="rolling-text.js?v=2"></script>
        <link rel="stylesheet" href="photo-map.css">
        <script src="photo-gallery.js?v=2"></script>
    """))
    mymap.get_root().html.add_child(folium.Element(
        '<div class="map-heading">'
        '<span class="map-heading-spacer" aria-hidden="true">A map of the photos you just saw!</span>'
        '<a class="map-home-link" href="index.html" target="_top" '
        'aria-label="A map of the photos you just saw!">'
        '<span class="map-bracket-left map-heading-bracket" aria-hidden="true">[</span>'
        '<span class="map-label" aria-hidden="true">A map of the photos you just saw!</span>'
        '<span class="map-bracket-right map-heading-bracket" aria-hidden="true">]</span></a></div>'
    ))
    mymap.get_root().html.add_child(folium.Element("""
        <button id="back-to-map" class="back-to-map" type="button" aria-label="Go back to map" hidden>
            <span class="map-label" aria-hidden="true">Go back to map</span>
        </button>
        <button id="back-to-gallery" class="back-to-gallery" type="button" aria-label="Go back to gallery" hidden>
            <span class="map-label" aria-hidden="true">Go back to gallery</span>
        </button>
        <div id="map-ship-cursor" class="map-custom-cursor" aria-hidden="true" hidden>
            <svg viewBox="0 0 40 40">
                <path d="M5 25h30l-5 8H11z" fill="#613c27" stroke="#fff" stroke-width="1.5"/>
                <path d="M19 6v19M20 7l10 15H20zM17 11 9 22h8z"
                      fill="#faf6e9" stroke="#5d4838" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M7 35q4-3 8 0t8 0 8 0" fill="none" stroke="#fff" stroke-width="1.5"/>
            </svg>
        </div>
        <dialog id="photo-lightbox" class="photo-lightbox" aria-labelledby="enlarged-photo-caption"
                aria-describedby="photo-lightbox-hint">
            <span id="photo-lightbox-hint" class="photo-lightbox-hint">Click outside the photo or press Escape to close.</span>
            <img id="enlarged-photo" alt="">
            <p id="enlarged-photo-caption"></p>
        </dialog>
        <section id="photo-gallery" class="photo-gallery" role="dialog" tabindex="-1"
                 aria-modal="true" aria-label="Photo gallery. Click the background or press Escape to return to the map." hidden>
            <div id="photo-gallery-grid" class="gallery-grid"></div>
            <div id="gallery-instruction" class="gallery-instruction" hidden>
                <div id="gallery-instruction-line" class="gallery-instruction-line"
                     aria-label="Click to find out where I am">
                    <span id="instruction-left-bracket" aria-hidden="true">[</span>
                    <span id="gallery-instruction-text" class="gallery-instruction-text" aria-hidden="true"></span>
                    <span id="instruction-right-bracket" aria-hidden="true">]</span>
                </div>
            </div>
            <button id="gallery-mode-toggle" class="gallery-mode-toggle" type="button"
                    role="switch" aria-checked="false" aria-label="Night mode" hidden>
                <span id="gallery-mode-thumb" class="gallery-mode-thumb" aria-hidden="true"></span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.9 13A8.4 8.4 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>
                </svg>
            </button>
            <div id="gallery-scrollbar-control" class="gallery-scrollbar" hidden>
                <input id="gallery-scrollbar" class="gallery-scrollbar-input" type="range"
                       min="0" max="0" value="0" aria-label="Scroll gallery horizontally">
            </div>
        </section>
    """))

    coordinates_list = []
    photos = []

    valid_extensions = (".jpg", ".jpeg", ".png")

    photo_sources = [(photo_folder, filename) for filename in os.listdir(photo_folder)]
    photo_sources.extend(("./images", filename) for filename in EXTRA_PHOTOS)
    for folder, filename in photo_sources:
        if os.path.splitext(filename)[0].casefold() in {
            "work 1", "work 2", "work 3", "work 4"
        }:
            continue
        if filename.lower().endswith(valid_extensions):
            file_path = os.path.join(folder, filename)
            exif = get_exif_data(file_path)
            lat, lon = get_lat_lon(exif)
            if lat is None or lon is None:
                lat, lon = PHOTO_LOCATIONS.get(filename, (None, None))

            if lat and lon:
                coordinates_list.append([lat, lon])
                image_url = f"{folder.rstrip('/')}/{quote(filename)}"
                photos.append({
                    "location": [lat, lon],
                    "url": image_url,
                    "title": GALLERY_TITLES.get(
                        filename,
                        os.path.splitext(filename)[0].strip()
                    ).replace(".", ""),
                    "filename": filename,
                    "region": (
                        "europe" if filename in EUROPE_PHOTOS else
                        "mexico" if filename in MEXICO_PHOTOS else "other"
                    )
                })
                print(f"Mapped: {filename} at ({lat}, {lon})")
            else:
                print(f"Skipped (No GPS data): {filename}")

    if coordinates_list:
        marker_cluster.add_child(PhotoMarkers(photos))
        mymap.fit_bounds(coordinates_list, padding=(48, 48))
        mymap.save(output_html)
        print(f"\nSuccess! Map saved as '{output_html}'. Open it in any browser.")
    else:
        print("\nNo photo GPS data found. Make sure photos are taken with location services turned on.")

if __name__ == "__main__":
    YOUR_PHOTO_FOLDER = "./my_photos" 
    create_photo_map(YOUR_PHOTO_FOLDER)
