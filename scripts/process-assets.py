#!/usr/bin/env python3
"""
Asset processing pipeline for Decodify — Rise of the Last Guardian (H2a–H2d).

Isolates individual poses from the 2172x724 raw RGBA pose sheets in
docs/character-art/ by alpha-channel connected x-segments, removes stray
neighbor pixels, normalizes scale and foot-pivot alignment into uniform frames,
and writes Phaser 3 JSON Hash atlases + visual contact-sheet previews under
public/assets/.
"""

import json
import os
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "docs" / "character-art"
OUT_DIR = ROOT / "public" / "assets"


def find_pose_segments(
    arr: np.ndarray, expected: int = 8, gap_tol: int = 3, min_width: int = 40
) -> List[Tuple[int, int]]:
    """Find contiguous horizontal pose segments using alpha > 15."""
    alpha = arr[:, :, 3] > 15
    col_has = alpha.any(axis=0)
    segs: List[Tuple[int, int]] = []
    in_seg = False
    start = 0
    gap = 0
    for x in range(len(col_has)):
        if col_has[x]:
            if not in_seg:
                in_seg = True
                start = x
            gap = 0
        else:
            if in_seg:
                gap += 1
                if gap > gap_tol:
                    end = x - gap
                    if end - start >= min_width:
                        segs.append((start, end))
                    in_seg = False
                    gap = 0
    if in_seg:
        end = len(col_has) - 1
        if end - start >= min_width:
            segs.append((start, end))

    if len(segs) != expected:
        raise RuntimeError(f"Expected {expected} pose segments, found {len(segs)}: {segs}")
    return segs


def crop_pose(im: Image.Image, x0: int, x1: int) -> Image.Image:
    """Crop x0..x1, zero out faint alpha noise (<=20), and trim to visible bounds."""
    sub = im.crop((x0, 0, x1 + 1, im.height))
    arr = np.array(sub)
    # Remove faint alpha artifacts/shadows so foot alignment is exact
    mask = arr[:, :, 3] > 20
    if not mask.any():
        return sub
    ys, xs = np.where(mask)
    y0, y1 = int(ys.min()), int(ys.max())
    x_min, x_max = int(xs.min()), int(xs.max())
    arr[arr[:, :, 3] <= 20, 3] = 0
    cleaned = Image.fromarray(arr, mode="RGBA")
    return cleaned.crop((x_min, y0, x_max + 1, y1 + 1))


def normalize_pose(
    pose: Image.Image,
    scale: float,
    frame_w: int,
    frame_h: int,
    foot_y: int,
    center_mode: str = "com",
    bottom_align: bool = True,
) -> Image.Image:
    """Scale pose uniformly and place into (frame_w, frame_h) aligned to foot_y."""
    nw = max(1, int(round(pose.width * scale)))
    nh = max(1, int(round(pose.height * scale)))
    # Clamp if wider than frame_w (e.g. wide sword slash or beam)
    if nw > frame_w - 2:
        fit = (frame_w - 2) / nw
        nw = frame_w - 2
        nh = max(1, int(round(nh * fit)))
    if nh > foot_y - 2 and bottom_align:
        fit = (foot_y - 2) / nh
        nh = foot_y - 2
        nw = max(1, int(round(nw * fit)))

    resized = pose.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))

    arr = np.array(resized)
    alpha = arr[:, :, 3] > 20
    if center_mode == "com" and alpha.any():
        xs = np.where(alpha)[1]
        cx = int(round(float(np.median(xs))))
        px = frame_w // 2 - cx
    else:
        px = (frame_w - nw) // 2

    px = max(0, min(frame_w - nw, px))
    if bottom_align:
        py = max(0, foot_y - nh)
    else:
        py = max(0, (frame_h - nh) // 2)

    canvas.paste(resized, (px, py), resized)
    return canvas


def build_atlas(
    frames: List[Tuple[str, Image.Image]],
    out_png: Path,
    out_json: Path,
    preview_png: Path,
    cols: int = 4,
) -> None:
    """Pack normalized frames into a spritesheet PNG + Phaser JSON Hash + preview."""
    out_png.parent.mkdir(parents=True, exist_ok=True)
    fw, fh = frames[0][1].size
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))
    atlas_frames: Dict[str, dict] = {}

    for idx, (name, img) in enumerate(frames):
        col = idx % cols
        row = idx // cols
        x = col * fw
        y = row * fh
        sheet.paste(img, (x, y))
        atlas_frames[name] = {
            "frame": {"x": x, "y": y, "w": fw, "h": fh},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": fw, "h": fh},
            "sourceSize": {"w": fw, "h": fh},
        }

    sheet.save(out_png)
    atlas_data = {
        "frames": atlas_frames,
        "meta": {
            "app": "decodify-process-assets",
            "version": "1.0",
            "image": out_png.name,
            "format": "RGBA8888",
            "size": {"w": sheet.width, "h": sheet.height},
            "scale": "1",
        },
    }
    out_json.write_text(json.dumps(atlas_data, indent=2) + "\n", encoding="utf-8")

    # Build a dark-checkerboard preview contact sheet scaled 2x for visual check
    scale_p = 2 if fw <= 96 else 1
    pw, ph = fw * scale_p, fh * scale_p
    preview = Image.new("RGBA", (cols * pw, rows * ph), (22, 28, 42, 255))
    draw = ImageDraw.Draw(preview)
    for idx, (name, img) in enumerate(frames):
        col = idx % cols
        row = idx // cols
        x = col * pw
        y = row * ph
        draw.rectangle([x, y, x + pw - 1, y + ph - 1], outline=(70, 90, 120, 255))
        up = img.resize((pw, ph), Image.Resampling.NEAREST)
        preview.paste(up, (x, y), up)
        draw.text((x + 3, y + 2), name, fill=(230, 240, 255, 255))
    preview.save(preview_png)


def extract_sheet_poses(filename: str, gap_tol: int = 3) -> List[Image.Image]:
    im = Image.open(ART_DIR / filename).convert("RGBA")
    arr = np.array(im)
    segs = find_pose_segments(arr, expected=8, gap_tol=gap_tol)
    return [crop_pose(im, x0, x1) for x0, x1 in segs]


def process_hero() -> None:
    run_poses = extract_sheet_poses("hero jump and run.png")
    atk_poses = extract_sheet_poses("hero attack.png")

    # Reference standing height from atk_poses[0] (idle) -> target 46px in 64x64
    scale = 46.0 / max(1, atk_poses[0].height)

    named_poses = [
        ("idle-0", atk_poses[0], "com"),
        ("run-0", run_poses[0], "com"),
        ("run-1", run_poses[1], "com"),
        ("run-2", run_poses[2], "com"),
        ("run-3", run_poses[3], "com"),
        ("takeoff-0", run_poses[4], "com"),
        ("jump-0", run_poses[5], "com"),
        ("fall-0", run_poses[6], "com"),
        ("land-0", run_poses[7], "com"),
        ("slash-0", atk_poses[7], "box"),
    ]
    frames = [
        (name, normalize_pose(p, scale, 64, 64, foot_y=60, center_mode=cm, bottom_align=True))
        for name, p, cm in named_poses
    ]
    out = OUT_DIR / "hero"
    build_atlas(frames, out / "hero.png", out / "hero.json", out / "preview.png", cols=5)
    print(f"[H2a] hero: {len(frames)} frames -> {out / 'hero.png'}")


def process_keeper() -> None:
    poses = extract_sheet_poses("npc1.png")
    scale = 44.0 / max(1, poses[0].height)
    names = ["idle-0", "idle-1", "talk-0", "talk-1", "work-0", "work-1", "point-0", "celebrate-0"]
    frames = [
        (name, normalize_pose(p, scale, 64, 64, foot_y=60, center_mode="com", bottom_align=True))
        for name, p in zip(names, poses)
    ]
    out = OUT_DIR / "keeper"
    build_atlas(frames, out / "keeper.png", out / "keeper.json", out / "preview.png", cols=4)
    print(f"[H2b] keeper: {len(frames)} frames -> {out / 'keeper.png'}")


def process_monsters() -> None:
    out = OUT_DIR / "monsters"

    # Mushroom (monster1.png)
    m1 = extract_sheet_poses("monster1.png")
    s1 = 36.0 / max(1, m1[0].height)
    n1 = ["idle-0", "walk-0", "walk-1", "walk-2", "walk-3", "attack-0", "hurt-0", "defeated-0"]
    f1 = [
        (name, normalize_pose(p, s1, 64, 64, foot_y=60, center_mode="com", bottom_align=True))
        for name, p in zip(n1, m1)
    ]
    build_atlas(f1, out / "mushroom.png", out / "mushroom.json", out / "mushroom-preview.png", cols=4)

    # Goblin (monster2.png)
    m2 = extract_sheet_poses("monster2.png")
    s2 = 42.0 / max(1, m2[0].height)
    n2 = ["idle-0", "walk-0", "walk-1", "walk-2", "walk-3", "attack-0", "hurt-0", "defeated-0"]
    f2 = [
        (name, normalize_pose(p, s2, 64, 64, foot_y=60, center_mode="com", bottom_align=True))
        for name, p in zip(n2, m2)
    ]
    build_atlas(f2, out / "goblin.png", out / "goblin.json", out / "goblin-preview.png", cols=4)

    # Flying Eye (monster3.png)
    m3 = extract_sheet_poses("monster3.png", gap_tol=3)
    s3 = 38.0 / max(1, m3[0].height)
    n3 = ["hover-0", "hover-1", "hover-2", "hover-3", "charge-0", "beam-0", "hurt-0", "defeated-0"]
    f3 = [
        (name, normalize_pose(p, s3, 64, 64, foot_y=44, center_mode="com", bottom_align=False))
        for name, p in zip(n3, m3)
    ]
    build_atlas(f3, out / "flying-eye.png", out / "flying-eye.json", out / "flying-eye-preview.png", cols=4)
    print(f"[H2b] monsters: mushroom, goblin, flying-eye -> {out}")


def process_boss() -> None:
    poses = extract_sheet_poses("boss.png")
    # ~4x hero height (hero ~46px -> boss ~186px) inside 224x224
    scale = 186.0 / max(1, poses[0].height)
    names = ["idle-0", "walk-0", "walk-1", "windup-0", "slam-0", "beam-0", "hurt-0", "defeated-0"]
    frames = [
        (name, normalize_pose(p, scale, 224, 224, foot_y=216, center_mode="com", bottom_align=True))
        for name, p in zip(names, poses)
    ]
    out = OUT_DIR / "boss"
    build_atlas(frames, out / "boss.png", out / "boss.json", out / "preview.png", cols=4)
    print(f"[H2c] boss: {len(frames)} frames -> {out / 'boss.png'}")


def draw_civilian(name: str, tunic: Tuple[int, int, int], hair: Tuple[int, int, int], bob: int) -> Image.Image:
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    skin = (242, 204, 172, 255)
    dark = (32, 36, 48, 255)
    tunic_a = (*tunic, 255)
    tunic_b = (max(0, tunic[0] - 35), max(0, tunic[1] - 35), max(0, tunic[2] - 35), 255)
    hair_a = (*hair, 255)

    # Feet
    d.rectangle([17, 41, 22, 46], fill=dark)
    d.rectangle([26, 41, 31, 46], fill=dark)
    # Body / tunic
    d.rounded_rectangle([16, 25 + bob, 32, 41], radius=4, fill=tunic_a, outline=dark)
    d.rectangle([17, 35 + bob, 31, 40], fill=tunic_b)
    # Arms
    d.rectangle([13, 27 + bob, 16, 37 + bob], fill=skin, outline=dark)
    d.rectangle([32, 27 + bob, 35, 37 + bob], fill=skin, outline=dark)
    # Head
    d.rounded_rectangle([16, 11 + bob, 32, 25 + bob], radius=5, fill=skin, outline=dark)
    # Hair
    d.rounded_rectangle([15, 9 + bob, 33, 17 + bob], radius=4, fill=hair_a, outline=dark)
    # Eyes
    d.rectangle([20, 18 + bob, 21, 20 + bob], fill=dark)
    d.rectangle([27, 18 + bob, 28, 20 + bob], fill=dark)
    return im


def process_npc_and_props() -> None:
    out = OUT_DIR / "npc"

    # 8 distinct civilians (48x48, 2 idle frames each)
    palette = [
        ("mira", (72, 168, 224), (110, 62, 36)),
        ("rowan", (96, 178, 92), (168, 108, 48)),
        ("luma", (196, 128, 224), (232, 214, 140)),
        ("ada", (232, 118, 96), (48, 40, 44)),
        ("bram", (214, 158, 68), (88, 56, 34)),
        ("cora", (92, 202, 194), (144, 52, 48)),
        ("dain", (128, 146, 222), (72, 72, 84)),
        ("elin", (228, 142, 186), (206, 152, 74)),
    ]
    civ_frames = []
    for cname, tunic, hair in palette:
        civ_frames.append((f"{cname}-0", draw_civilian(cname, tunic, hair, 0)))
        civ_frames.append((f"{cname}-1", draw_civilian(cname, tunic, hair, 1)))
    build_atlas(civ_frames, out / "civilians.png", out / "civilians.json", out / "civilians-preview.png", cols=4)

    # Cage frames (48x48): closed-0, open-0..2
    cage_frames = []
    for i, label in enumerate(["closed-0", "open-0", "open-1", "open-2"]):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        iron = (130, 145, 165, 255)
        edge = (45, 55, 70, 255)
        lift = i * 10
        # Top & bottom frame
        d.rectangle([4, 4, 44, 9], fill=iron, outline=edge)
        d.rectangle([4, 42, 44, 47], fill=iron, outline=edge)
        # Vertical bars (open upward)
        bar_bottom = max(10, 42 - lift)
        if bar_bottom > 10:
            for bx in [8, 16, 24, 32, 40]:
                d.rectangle([bx - 1, 9, bx + 1, bar_bottom], fill=iron, outline=edge)
        # Lock icon on closed
        if i == 0:
            d.rectangle([20, 21, 28, 29], fill=(245, 188, 66, 255), outline=edge)
        cage_frames.append((label, im))
    build_atlas(cage_frames, out / "cage.png", out / "cage.json", out / "cage-preview.png", cols=4)

    # FX frames (48x48): rescue-0..3, gravity-0..3, blast-0..2
    fx_frames = []
    for i in range(4):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        r = 6 + i * 5
        alpha = max(60, 240 - i * 50)
        d.ellipse([24 - r, 24 - r, 24 + r, 24 + r], outline=(126, 242, 208, alpha), width=3)
        fx_frames.append((f"rescue-{i}", im))
    for i in range(4):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        r = 8 + i * 4
        alpha = max(70, 245 - i * 45)
        d.ellipse([24 - r, 24 - r, 24 + r, 24 + r], outline=(168, 85, 247, alpha), width=3)
        d.ellipse([24 - r // 2, 24 - r // 2, 24 + r // 2, 24 + r // 2], fill=(192, 132, 252, alpha // 2))
        fx_frames.append((f"gravity-{i}", im))
    for i in range(3):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        r = 6 + i * 3
        d.ellipse([24 - r, 24 - r, 24 + r, 24 + r], fill=(56, 189, 248, 220))
        d.ellipse([24 - r // 2, 24 - r // 2, 24 + r // 2, 24 + r // 2], fill=(224, 242, 254, 255))
        fx_frames.append((f"blast-{i}", im))
    build_atlas(fx_frames, out / "fx.png", out / "fx.json", out / "fx-preview.png", cols=4)
    print(f"[H2d] npc/props: civilians, cage, fx -> {out}")


if __name__ == "__main__":
    process_hero()
    process_keeper()
    process_monsters()
    process_boss()
    process_npc_and_props()
    print("All asset atlases and previews generated successfully.")
