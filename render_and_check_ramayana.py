import subprocess
import os

video_path = r"e:\Reels\RamayanaEpic_Master.mp4"
out_dir = r"e:\Reels"

# 1. Extract 4 frames: t=3s (f=90), t=12s (f=360), t=28s (f=840), t=38s (f=1140)
cmd = [
    "ffmpeg", "-y", "-i", video_path,
    "-vf", "select='eq(n\\,90)+eq(n\\,360)+eq(n\\,840)+eq(n\\,1140)'",
    "-vsync", "vfr",
    os.path.join(out_dir, "epic_frame_%d.png")
]

print("Running FFmpeg extraction:", " ".join(cmd))
res = subprocess.run(cmd, capture_output=True, text=True)
print("FFmpeg return code:", res.returncode)

for i in range(1, 5):
    p = os.path.join(out_dir, f"epic_frame_{i}.png")
    if os.path.exists(p):
        size = os.path.getsize(p)
        print(f"Extracted epic_frame_{i}.png ({size} bytes)")
    else:
        print(f"Warning: epic_frame_{i}.png not found")
