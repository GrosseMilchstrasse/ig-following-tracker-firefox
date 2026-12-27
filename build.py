import os
import zipfile

FILES = [
    "_locales/en/messages.json",
    "about.html",
    "autoUpdate.js",
    "background.js",
    "contentScript.css",
    "contentScript.js",
    "icon16.png",
    "icon48.png",
    "icon128.png",
    "manifest.json",
    "toast.css",
]

OUTPUT = os.path.join("xpi-build", "instagram-following-tracker-1.0.0.xpi")
FIXED_TIME = (1980, 1, 1, 0, 0, 0)


def main():
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    if os.path.exists(OUTPUT):
        os.remove(OUTPUT)
    with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in FILES:
            info = zipfile.ZipInfo(path, date_time=FIXED_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(path, "rb") as src:
                archive.writestr(info, src.read())
    print("Built", OUTPUT)


if __name__ == "__main__":
    main()
