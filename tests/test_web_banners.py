"""The portable HTML and clean PNG paths require only the standard library."""

import base64
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SKILL = Path(__file__).resolve().parents[1] / "skills/sitara-web-banners"
SCRIPT = SKILL / "scripts/render_banner.py"
ASSETS = SKILL / "assets/am625"


class Banner(HTMLParser):
    """Read back visible text independently of the renderer's coloring markup."""

    def __init__(self, output):
        super().__init__()
        self.titles, self.images, self.scripts = [], [], []
        self.rows = []
        self.current = None
        self.feed(output.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "header":
            self.current = self.titles
            self.current.append("")
        elif tag == "div" and "rows" not in dict(attrs).get("class", "").split():
            self.current = self.rows
            self.current.append("")
        elif tag == "img":
            self.images.append(dict(attrs)["src"])
        elif tag == "script":
            self.scripts.append(attrs)

    def handle_endtag(self, tag):
        if tag in ("header", "div"):
            self.current = None

    def handle_data(self, data):
        if self.current is not None:
            self.current[-1] += data


class BannerTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.html = self.root / "banner.html"

    def render(self, scene, output, *flags, check=True):
        return subprocess.run([sys.executable, SCRIPT, scene, "--output", output, *flags],
                              cwd=self.root, capture_output=True, check=check)

    def test_paired_examples_are_self_contained(self):
        for name in ("htop", "closeup", "python", "socketcan"):
            with self.subTest(name=name):
                scene = ASSETS / f"{name}.json"
                source = json.loads(scene.read_text(encoding="utf-8"))
                self.render(scene, self.html)
                banner = Banner(self.html)
                self.assertEqual(banner.titles, [panel["title"] for panel in source["panels"]])
                self.assertEqual(len(banner.titles), 2)
                self.assertEqual(banner.rows, [
                    row.get("output", row.get("prompt", "") + row.get("command", ""))
                    for panel in source["panels"] for row in panel["lines"]
                ])
                image, = banner.images
                self.assertTrue(image.startswith("data:image/png;base64,"))
                self.assertEqual(base64.b64decode(image.split(",", 1)[1]),
                                 (ASSETS / source["background"]).read_bytes())

    def test_single_panel_keeps_literal_text(self):
        scene = self.root / "session.json"
        title = "A & B <test>"
        command = "echo '<script>alert(1)</script>'"
        output = "  vcan0  181   [4]  <ready> & end  "
        panel = {"title": title, "lines": [{"prompt": ">>> ", "command": command},
                                          {"output": ""}, {"output": output}]}
        scene.write_text(json.dumps({"panels": [panel]}), encoding="utf-8")
        self.render(scene, self.html, "--layout", "closeup", "--background", ASSETS / "clean.png")
        banner = Banner(self.html)
        self.assertEqual(banner.scripts, [])
        self.assertEqual(banner.titles, [title])
        self.assertEqual(banner.rows, [">>> " + command, "", output])

    def test_clean_export_and_input_protection(self):
        scene = ASSETS / "closeup.json"
        output = self.root / "copy.png"
        self.render(scene, output, "--clean")
        original = (ASSETS / "clean.png").read_bytes()
        self.assertEqual(output.read_bytes(), original)
        result = self.render(scene, output, "--background", output, "--clean", check=False)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(output.read_bytes(), original)

    def test_refuses_clipped_windows_and_text(self):
        scene = self.root / "bad.json"
        for text, angle in (("x" * 200, "0"), ("test", "-80")):
            with self.subTest(angle=angle):
                panel = {"lines": [{"output": text}]}
                scene.write_text(json.dumps({"panels": [panel]}), encoding="utf-8")
                result = self.render(scene, self.html, "--layout", "closeup", "--angle", angle,
                                     "--background", ASSETS / "clean.png", check=False)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse(self.html.exists())


if __name__ == "__main__":
    unittest.main()
