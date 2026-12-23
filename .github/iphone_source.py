"""Writes apps.json, the source SideStore and AltStore read, from the newest stable release with an iPhone file.

Version, build and permissions come from the file itself: the stores refuse an app that differs from its source.
"""
import io, json, os, plistlib, re, urllib.request, zipfile

REPO, SITE, BUNDLE = "DaoeZ/notflix", "https://daoez.github.io", "com.notflix.mobile"


def get(url, **headers):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "notflix-site", **headers}), timeout=30)


class Remote(io.RawIOBase):
    """A file on the web that is read by pieces: the plists are a few KB of a 90 MB file."""
    def __init__(self, url, size):
        self.url, self.size, self.at = url, size, 0
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.at
    def seek(self, offset, whence=0):
        self.at = (0, self.at, self.size)[whence] + offset
        return self.at
    def readinto(self, buffer):
        end = min(self.at + len(buffer), self.size)
        if end <= self.at: return 0
        with get(self.url, Range=f"bytes={self.at}-{end - 1}") as r:
            assert r.status == 206, "the server ignored the range"
            data = r.read()
        buffer[:len(data)] = data
        self.at += len(data)
        return len(data)


def source(release, ipa, plists):
    app = next(p for p in plists if p["CFBundleIdentifier"] == BUNDLE)
    assert app["CFBundleShortVersionString"] == release["tag_name"], "the file is not from this release"
    privacy = {k: v for p in plists for k, v in p.items() if re.fullmatch(r"NS\w+UsageDescription", k)}
    say = ("A cinema for your iPhone and iPad. Notflix plays the Stremio add-ons you choose, with profiles, My list and downloads.\n\n"
           "Un cine para tu iPhone y tu iPad. Notflix reproduce los complementos de Stremio que tú eliges, con perfiles, Mi lista y descargas.")
    return {
        "name": "Notflix", "identifier": "io.github.daoez.notflix", "sourceURL": f"{SITE}/apps.json",
        "subtitle": "Free and open source", "description": say, "iconURL": f"{SITE}/assets/img/icon-192.png",
        "website": SITE, "tintColor": "#E50914",
        "apps": [{
            "name": "Notflix", "bundleIdentifier": BUNDLE, "developerName": "DaoeZ",
            "subtitle": "A cinema for your add-ons", "localizedDescription": say,
            "iconURL": f"{SITE}/assets/img/icon-192.png", "tintColor": "#E50914", "category": "entertainment",
            "screenshots": [f"{SITE}/assets/img/phone/{n}.jpg" for n in ("home", "details", "what-to-watch", "downloads")],
            "versions": [{
                "version": app["CFBundleShortVersionString"], "buildVersion": app["CFBundleVersion"],
                "date": release["published_at"], "localizedDescription": f"What's new / Novedades: {release['html_url']}",
                "downloadURL": ipa["browser_download_url"], "size": ipa["size"],
                "sha256": ipa["digest"].removeprefix("sha256:"), "minOSVersion": app["MinimumOSVersion"],
            }],
            "appPermissions": {"entitlements": [], "privacy": privacy},
        }],
        "news": [],
    }


def main():
    token = os.environ.get("GITHUB_TOKEN")
    with get(f"https://api.github.com/repos/{REPO}/releases?per_page=30", **({"Authorization": f"Bearer {token}"} if token else {})) as r:
        releases = json.load(r)
    release, ipa = next((r, a) for r in releases if not r["prerelease"] and not r["draft"] for a in r["assets"] if a["name"] == "Notflix.ipa")
    with zipfile.ZipFile(io.BufferedReader(Remote(ipa["browser_download_url"], ipa["size"]), 65536)) as z:
        plists = [plistlib.loads(z.read(n)) for n in z.namelist() if re.fullmatch(r"Payload/[^/]+\.app/(PlugIns/[^/]+\.appex/)?Info\.plist", n)]
    with open(os.path.join(os.path.dirname(__file__), "..", "apps.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(source(release, ipa, plists), f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
