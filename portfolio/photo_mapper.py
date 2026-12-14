import json
import os
from pathlib import Path
from urllib.parse import quote
from PIL import Image
from PIL.ExifTags import TAGS, GPSTAGS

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
    "Paris.jpeg": "Paris (approximate)",
    "Portugal.jpeg": "Portugal",
    "Skyline 1.jpeg": "Central Park",
    "St 1.jpeg": "East Village",
    "Street .jpeg": "Sunset",
    "Trees.jpeg": "Spring",
    "Untermeyer.jpeg": "Untermeyer Gardens",
}
EUROPE_PHOTOS = {
    "Arena.jpeg",
    "Art.jpeg",
    "Barcelona.jpeg",
    "La Familia.jpeg",
    "Mallorca.jpeg",
    "Paris.jpeg",
    "Portugal Tram.jpeg",
    "Portugal.jpeg",
}
MEXICO_PHOTOS = {
    "Mexico City 1.jpeg",
    "MC 2.jpeg",
    "MC 3.jpeg",
    "mc 4.jpeg",
    "MC 5.jpeg",
    "MC 6.jpeg",
    "MC 7.jpeg",
}
EXTRA_PHOTOS = [
    "Arena.jpeg",
    "Art.jpeg",
    "Barcelona.jpeg",
    "La Familia.jpeg",
    "Mallorca.jpeg",
    "Portugal Tram.jpeg",
]
# These images have no GPS metadata; Paris uses an approximate city-center location.
PHOTO_LOCATIONS = {
    "La Familia.jpeg": (41.40369, 2.17433),
    "Paris.jpeg": (48.8566, 2.3522),
}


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
                value = {GPSTAGS.get(key, key): item for key, item in value.items()}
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
            lat = -lat
        lon = convert_to_degrees(gps_longitude)
        if gps_longitude_ref != "E":
            lon = -lon
        return lat, lon
    return None, None


def create_photo_map(photo_folder, output_html="photo_map.html"):
    """Update the existing map with photo locations from the image files."""
    template = Path(__file__).with_name("photo_map.html").read_text(encoding="utf-8")
    start = "        // Photo data starts here\n"
    end = "        // Photo data ends here"
    before, found_start, remainder = template.partition(start)
    previous_data, found_end, after = remainder.partition(end)
    if not found_start or not found_end:
        raise ValueError("Photo data markers are missing from photo_map.html")
    previous_photos = json.loads(previous_data)
    photo_order = {photo["url"]: index for index, photo in enumerate(previous_photos)}
    photos = []
    valid_extensions = (".jpg", ".jpeg", ".png")
    photo_sources = [(photo_folder, filename) for filename in os.listdir(photo_folder)]
    photo_sources.extend(("./images", filename) for filename in EXTRA_PHOTOS)
    for folder, filename in photo_sources:
        if os.path.splitext(filename)[0].casefold() in {
            "work 1",
            "work 2",
            "work 3",
            "work 4",
            "streetscape",
        }:
            continue
        if not filename.lower().endswith(valid_extensions):
            continue
        file_path = os.path.join(folder, filename)
        lat, lon = get_lat_lon(get_exif_data(file_path))
        if lat is None or lon is None:
            lat, lon = PHOTO_LOCATIONS.get(filename, (None, None))
        if lat is None or lon is None:
            print(f"Skipped (No GPS data): {filename}")
            continue

        region = "other"
        if filename in EUROPE_PHOTOS:
            region = "europe"
        elif filename in MEXICO_PHOTOS:
            region = "mexico"
        photos.append(
            {
                "location": [lat, lon],
                "url": f"{folder.rstrip('/')}/{quote(filename)}",
                "title": GALLERY_TITLES.get(
                    filename, os.path.splitext(filename)[0].strip()
                ).replace(".", ""),
                "filename": filename,
                "region": region,
            }
        )
        print(f"Mapped: {filename} at ({lat}, {lon})")
    if photos:
        photos.sort(key=lambda photo: photo_order.get(photo["url"], len(photo_order)))
        rows = [json.dumps(photo).replace("<", "\\u003c") for photo in photos]
        data = "        [\n        " + ",\n        ".join(rows) + "\n        ]\n"
        Path(output_html).write_text(before + start + data + end + after, encoding="utf-8")
        print(f"\nSuccess! Map saved as '{output_html}'. Open it in any browser.")
    else:
        print(
            "\nNo photo GPS data found. Make sure photos are taken with location services turned on."
        )


if __name__ == "__main__":
    create_photo_map("./my_photos")
