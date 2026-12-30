from PIL import Image
from pathlib import Path
import json
import statistics

ROOT = Path("app/src/main/assets")

IDS = ["kuroko","kagami","aomine","akashi","kaneki"]
COUNTS = [7,8,8,4,5,8,6,6,6,8,8]
ATLAS = {}

for char in IDS:
    path = ROOT / "sprites" / (char+".png")
    image = Image.open(path).convert("RGBA")
    w,h = image.size

    alpha = image.getchannel("A").tobytes()

    threshold = 165 if char == "aomine" else 95
    mask = bytearray(v >= threshold for v in alpha)

    components = []

    for i in range(w*h):
        if not mask[i]:
            continue

        mask[i] = 0
        stack = [i]

        size = 0
        sx = sy = 0
        left,top,right,bottom = w,h,0,0

        while stack:
            pos = stack.pop()
            x = pos % w
            y = pos // w

            size += 1
            sx += x
            sy += y

            left = min(left,x)
            right = max(right,x)
            top = min(top,y)
            bottom = max(bottom,y)

            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    if dx == 0 and dy == 0:
                        continue

                    nx,ny = x+dx,y+dy

                    if not (0 <= nx < w and 0 <= ny < h):
                        continue

                    n = ny*w+nx

                    if mask[n]:
                        mask[n] = 0
                        stack.append(n)

        if size > 1000:
            components.append({
                "box":[left,top,right,bottom],
                "cx":sx/size,
                "cy":sy/size
            })

    if len(components) != 74:
        raise RuntimeError(
            f"{char}: expected 74 frames, found {len(components)}"
        )

    components.sort(key=lambda c:(c["cy"],c["cx"]))

    rows = []
    offset = 0

    for count in COUNTS:
        row = components[offset:offset+count]
        row.sort(key=lambda c:c["cx"])
        rows.append(row)
        offset += count

    reference = statistics.median(
        c["box"][3]-c["box"][1]+1 for c in rows[0]
    )

    frames = []

    for row in rows:
        output = []

        for c in row:
            l,t,r,b = c["box"]

            head_end = t + int((b-t)*0.48)
            total_x = 0
            total = 0

            for y in range(t,head_end+1):
                for x in range(l,r+1):
                    if alpha[y*w+x] >= 130:
                        total_x += x
                        total += 1

            anchor_x = (
                round(total_x/total)-l
                if total else (r-l)//2
            )

            width = r-l+1
            height = b-t+1

            output.append([
                l,t,width,height,anchor_x,height
            ])

        frames.append(output)

    ATLAS[char] = {
        "width":w,
        "height":h,
        "ref":reference,
        "frames":frames
    }

    print(char, ": 74 exact frames detected")

result = json.dumps(ATLAS,separators=(",",":"))

(ROOT/"atlas.json").write_text(result,encoding="utf-8")

(ROOT/"js/atlas-data.js").write_text(
    "window.MF_ATLAS="+result+";",
    encoding="utf-8"
)

print("Atlas complete: 370 frames")
