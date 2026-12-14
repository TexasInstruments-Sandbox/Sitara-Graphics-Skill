"""End-to-end checks for the standalone board explorer exporter."""
from base64 import b64decode
import copy
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1] / "skills/sitara-board-explorer"
SCRIPT = ROOT / "scripts/render_explorer.py"
SAMPLE = ROOT / "assets/bbbw2/board.json"
EVM = ROOT / "assets/tmds62levm/board.json"
SVG = "{http://www.w3.org/2000/svg}"


class ExplorerTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.source = self.root / "board.json"
        self.board = json.loads(SAMPLE.read_text(encoding="utf-8"))
        self.photo = SAMPLE.with_name(self.board["image"]["file"]).read_bytes()
        (self.root / "board.png").write_bytes(self.photo)
        self.output = self.root / "test.html"

    def render(self, *flags, check=True, board=None, source=None):
        self.source.write_text(json.dumps(board or self.board), encoding="utf-8")
        return subprocess.run([sys.executable, SCRIPT, source or self.source, *flags],
                              cwd=self.root, capture_output=True, check=check)

    def test_matches_standalone_guide_and_source(self):
        self.render("--check")
        self.render("--output", self.output)
        html = self.output.read_text(encoding="utf-8")
        self.assertEqual(html.count("data:image/png;base64,"), 1)
        self.assertNotIn("@@GUIDE@@", html)
        manifest = re.search(r'<script id="manifest" type="application/json">(.*?)</script>', html)
        self.assertEqual(json.loads(manifest[1]), self.board)
        svg = self.root / "test.svg"
        self.render("--output", svg)
        content = svg.read_text(encoding="utf-8")
        self.assertIn(content, html)
        self.assert_guide(ET.fromstring(content), self.board, self.photo)

    def assert_guide(self, root, face, source_photo, offset=0):
        photo = root.find(SVG + "image")
        self.assertEqual(b64decode(photo.attrib["href"].split(",",1)[1]), source_photo)
        if "frame" in face["image"]:
            frame = face["image"]["frame"]
            clip = root.find(f".//{SVG}clipPath/{SVG}rect")
            for key, dimension in (("x", "width"), ("y", "height")):
                scale = float(photo.attrib[dimension]) / face["image"][dimension]
                self.assertAlmostEqual(float(clip.attrib[dimension]), frame[dimension] * scale, places=3)
                origin = float(photo.attrib[key]) + frame[key] * scale
                self.assertAlmostEqual(float(clip.attrib[key]), origin, places=3)
        groups = [g for g in root.iter(SVG+"g") if g.find(SVG+"circle") is not None]
        self.assertEqual(len(groups), len(face["components"]))
        legend = [node.text for node in root.findall(SVG+"text")]
        for n,(item,group) in enumerate(zip(face["components"],groups),offset + 1):
            self.assertEqual(group.find(SVG+"text").text, f"{n:02d}")
            self.assertIn(f"{n:02d}", legend)
            if "designator" in item:
                self.assertIn(f'{item["designator"]} · {item["name"]}', legend)
            self.assertIn(item.get("spec", item["category"]), legend)
            actual = re.fullmatch(r"translate\(([0-9.]+) ([0-9.]+)\)", group.attrib["transform"])
            self.assertIsNotNone(actual)
            for key, dimension, measured in zip(("x","y"),("width","height"),actual.groups()):
                expected = float(photo.attrib[key]) + (item[key] / face["image"][dimension]
                                                       * float(photo.attrib[dimension]))
                self.assertAlmostEqual(float(measured), expected, places=3)

    def test_two_sided_explorer_embeds_both_guides(self):
        board = json.loads(EVM.read_text(encoding="utf-8"))
        self.render("--output", self.output, source=EVM)
        html = self.output.read_text(encoding="utf-8")
        self.assertEqual(html.count("data:image/png;base64,"), 2)
        manifest = re.search(r'<script id="manifest" type="application/json">(.*?)</script>', html)
        self.assertEqual(json.loads(manifest[1]), board)
        self.assertTrue(board["start"])
        top, bottom = board["components"], board["bottom"]["components"]
        self.assertTrue({"U28", "U29", "U42"} <= {part.get("designator") for part in top})
        self.assertTrue({"U71", "J23"} <= {part.get("designator") for part in bottom})
        specs = {p["designator"]: p["spec"] for p in top}
        self.assertIn("2 GB", specs["U29"])
        self.assertIn("32 GB", specs["U42"])
        self.assertNotIn("U103", {p.get("designator") for p in top+bottom})
        self.assertTrue({part.get("related") for part in top} & {part["id"] for part in bottom})
        ids = set()
        for side, face, offset in (("top", board, 0), ("bottom", board["bottom"], len(top))):
            svg = self.root / f"{side}.svg"
            self.render("--side", side, "--output", svg, source=EVM)
            content = svg.read_text(encoding="utf-8")
            self.assertIn(content, html)
            root = ET.fromstring(content)
            photo = EVM.with_name(face["image"]["file"]).read_bytes()
            self.assert_guide(root, face, photo, offset)
            page_ids = {el.attrib["id"] for el in root.iter() if "id" in el.attrib}
            self.assertTrue(ids.isdisjoint(page_ids))
            self.assertIn("guide-photo" if side == "top" else "guide-bottom-photo", page_ids)
            if side == "bottom":
                links = root.findall(SVG+"a")
                self.assertEqual([a.attrib["href"] for a in links],
                                 [s["links"][0]["url"] for s in board["start"] if s.get("links")])
            ids.update(page_ids)

    def test_bare_underside_needs_no_marker(self):
        board = json.loads(EVM.read_text(encoding="utf-8"))
        for face in (board, board["bottom"]):
            name = face["image"]["file"]
            (self.root / name).write_bytes(EVM.with_name(name).read_bytes())
        board["bottom"]["components"] = []
        for part in board["components"]:
            part.pop("related", None)
        self.render("--output", self.output, board=board)
        html = self.output.read_text(encoding="utf-8")
        self.assertEqual(html.count("data:image/png;base64,"), 2)
        self.assertIn("Bottom view", html)

    def test_invalid_side_options(self):
        svg = self.root / "test.svg"
        for side, output in (("bottom", svg), ("left", svg), ("top", self.output)):
            with self.subTest(side=side, output=output):
                result = self.render("--side", side, "--output", output, check=False)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse(output.exists())

    def test_two_sided_validation(self):
        board = json.loads(EVM.read_text(encoding="utf-8"))
        bottom = board["bottom"]
        for face in (board, bottom):
            name = face["image"]["file"]
            (self.root / name).write_bytes(EVM.with_name(name).read_bytes())
        self.render("--check", board=board)
        duplicate = copy.deepcopy(board)
        duplicate["bottom"]["components"][0]["id"] = board["components"][0]["id"]
        repeated = dict(image=board["image"], components=[dict(board["components"][0], id="back")])
        bad_link = {"label": "SDK", "url": "javascript:alert(1)"}
        image = bottom["image"]
        frame = dict(x=1, y=0, width=image["width"], height=image["height"])
        cases = {
            "image object": dict(board, bottom=None),
            "separate photograph": dict(board, bottom=repeated),
            "unique lowercase component IDs": duplicate,
            "width": dict(board, bottom=dict(bottom, image=dict(image, frame=frame))),
            "HTTPS": dict(board, start=[dict(board["start"][0], links=[bad_link])]),
            "existing component": dict(board, start=[dict(board["start"][0], component="missing")]),
        }
        for error, invalid in cases.items():
            with self.subTest(error=error):
                result = self.render("--output", self.output, board=invalid, check=False)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(error, result.stderr.decode())
                self.assertFalse(self.output.exists())

    def test_photo_picker_and_existing_output_protection(self):
        png = self.root / "board.png"
        self.render("--locate", "--output", self.output, source=png)
        result = self.output.read_bytes()
        self.assertIn(self.board["image"]["sha256"].encode(), result)
        self.assertNotIn(b"@@IMAGE@@", result)
        self.assertNotEqual(self.render("--output", self.output, check=False).returncode,0)
        self.assertEqual(result, self.output.read_bytes())
        self.assertEqual(png.read_bytes(), self.photo)

    def test_invalid_maps_cannot_export(self):
        cases = (("id", "usb-host"), ("id", "bad id"), ("x", -1), ("x", 12.5),
                 ("y", self.board["image"]["height"]), ("detailWidth", 0), ("detailY", 50),
                 ("related","missing"), ("links",[{"label":"bad","url":"javascript:alert(1)"}]))
        for key,value in cases:
            with self.subTest(field=key,value=value):
                board = copy.deepcopy(self.board)
                board["components"][0][key] = value
                result = self.render("--output", self.output, check=False, board=board)
                self.assertNotEqual(result.returncode,0)
                self.assertFalse(self.output.exists())
        for key,value in (("width",100), ("sha256","0"*64), ("file","../board.png")):
            board = copy.deepcopy(self.board)
            board["image"][key] = value
            self.assertNotEqual(self.render("--check",check=False,board=board).returncode,0)

    def test_labels_are_literal_even_inside_script_and_svg(self):
        sample = '</script><img src="invalid">'
        self.board["name"] = 'Test A & B <part>'
        self.board["components"] = self.board["components"][:1]
        self.board["components"][0]["description"] = sample
        self.render("--output", self.output)
        html = self.output.read_text(encoding="utf-8")
        self.assertNotIn(sample,html)
        self.assertIn("Test A &amp; B &lt;part&gt;",html)
        data = json.loads(re.search(r'<script id="manifest" type="application/json">(.*?)</script>',html)[1])
        self.assertEqual(data["components"][0]["description"],sample)


if __name__ == "__main__":
    unittest.main()
