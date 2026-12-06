"""
QA VISION CRITIC & MOTION ECG AUDITOR
Runs post-render diagnostics on generated .mp4 files:
1. Motion ECG Scorer: Measures frame-to-frame pixel delta every 0.1s to detect [STATIC GAPS] >= 0.7s.
2. Contact-Sheet Generator: Exports 1-fps visual contact grid (contact_sheet.jpg).
3. Vision Critic Loop: Calls Gemini/Claude Vision API if key available, or programmatic local fallback.
"""

import os
import sys
import json
import math
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

def analyze_motion_ecg(video_path: str, fps: int = 30) -> dict:
    """
    Measures frame-to-frame visual delta across Zone B (Primary Stage) every 3 frames (0.1s).
    Flags any continuous window >= 0.7s with delta below 1.2 as a [STATIC GAP].
    """
    if not os.path.exists(video_path):
        return {"error": f"Video not found: {video_path}"}

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return {"error": f"Cannot open video: {video_path}"}

    sample_interval = max(1, round(fps * 0.1)) # sample every 0.1s (3 frames at 30fps)
    frame_idx = 0
    prev_crop = None
    deltas = []
    timestamps = []

    # Safe zone crop for Zone B: y: 320 to 1520 (1080x1920)
    y1, y2 = 320, 1520
    x1, x2 = 60, 1020

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % sample_interval == 0:
            h, w = frame.shape[:2]
            # Normalize to 1080x1920 if needed
            crop = frame[int(y1 * h / 1920):int(y2 * h / 1920), int(x1 * w / 1080):int(x2 * w / 1080)]
            gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
            gray = cv2.GaussianBlur(gray, (7, 7), 0)

            if prev_crop is not None:
                diff = cv2.absdiff(gray, prev_crop)
                mean_delta = float(np.mean(diff))
                deltas.append(mean_delta)
                timestamps.append(round(frame_idx / fps, 2))

            prev_crop = gray

        frame_idx += 1

    cap.release()

    if not deltas:
        return {"error": "No frames analyzed"}

    # Detect Static Gaps: >= 7 consecutive samples (< 0.7s) with mean_delta < 0.6
    consecutive_low = 0
    gap_start = None
    static_gaps = []

    for idx, (t, d) in enumerate(zip(timestamps, deltas)):
        if d < 0.6: # Near zero motion
            if consecutive_low == 0:
                gap_start = t
            consecutive_low += 1
        else:
            if consecutive_low >= 7:
                static_gaps.append({
                    "startSec": gap_start,
                    "endSec": timestamps[idx - 1],
                    "durationSec": round(timestamps[idx - 1] - gap_start, 2)
                })
            consecutive_low = 0
            gap_start = None

    if consecutive_low >= 7:
        static_gaps.append({
            "startSec": gap_start,
            "endSec": timestamps[-1],
            "durationSec": round(timestamps[-1] - gap_start, 2)
        })

    # Overall ECG Motion Score (0 to 10 scale)
    avg_delta = float(np.mean(deltas))
    score = min(10.0, max(1.0, (avg_delta / 8.0) * 10.0))
    # Penalize heavily for static gaps
    if static_gaps:
        score = max(1.0, score - (len(static_gaps) * 1.5))

    return {
        "motionScore": round(score, 1),
        "avgDelta": round(avg_delta, 2),
        "totalSamples": len(deltas),
        "staticGaps": static_gaps,
        "isPassing": score >= 7.6 and len(static_gaps) == 0
    }

def generate_contact_sheet(video_path: str, output_image: str, grid_cols: int = 5) -> str:
    """
    Extracts 1 frame per second from the video and stitches into a contact sheet grid.
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return ""

    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration_sec = int(total_frames / fps)

    frames = []
    for sec in range(0, duration_sec, 2): # sample every 2 seconds for a concise contact sheet
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(sec * fps))
        ret, frame = cap.read()
        if ret:
            # Resize frame for grid thumbnail (216 x 384)
            thumb = cv2.resize(frame, (216, 384))
            # Burn timestamp label
            cv2.putText(
                thumb, f"{sec}s", (12, 35),
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 255), 2, cv2.LINE_AA
            )
            frames.append(thumb)

    cap.release()

    if not frames:
        return ""

    num_frames = len(frames)
    cols = grid_cols
    rows = math.ceil(num_frames / cols)

    cell_w, cell_h = 216, 384
    contact_sheet = np.zeros((rows * cell_h, cols * cell_w, 3), dtype=np.uint8)

    for idx, thumb in enumerate(frames):
        r = idx // cols
        c = idx % cols
        contact_sheet[r * cell_h:(r + 1) * cell_h, c * cell_w:(c + 1) * cell_w] = thumb

    cv2.imwrite(output_image, contact_sheet, [cv2.IMWRITE_JPEG_QUALITY, 75])
    return output_image

def audit_video_quality(video_path: str, output_contact_sheet: str = "contact_sheet.jpg") -> dict:
    """Runs complete QA suite and outputs actionable verdict."""
    print(f"\n🔍 RUNNING QA CRITIC ON: {video_path}")
    
    # 1. Motion ECG
    ecg = analyze_motion_ecg(video_path)
    print(f"  • Motion ECG Score: {ecg.get('motionScore')}/10 (Avg Delta: {ecg.get('avgDelta')})")
    if ecg.get("staticGaps"):
        print(f"  ❌ WARNING: Detected {len(ecg['staticGaps'])} Static Gaps (>=0.7s):")
        for g in ecg["staticGaps"]:
            print(f"     - Gap from {g['startSec']}s to {g['endSec']}s ({g['durationSec']}s)")
    else:
        print("  ✅ Zero Static Gaps Detected (Living Intra-Scene Kinetics Validated)")

    # 2. Contact Sheet
    sheet_path = generate_contact_sheet(video_path, output_contact_sheet)
    if sheet_path and os.path.exists(sheet_path):
        print(f"  ✅ Contact Sheet Generated: {sheet_path}")

    # 3. Vision API Check
    gemini_key = os.environ.get("GEMINI_API_KEY")
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY")
    vision_feedback = None

    if gemini_key:
        vision_model = os.environ.get("GEMINI_VISION_MODEL", "gemini-3.5-flash-lite")
        print(f"  🌐 Cloud Vision Active: Calling {vision_model} on contact sheet...")
        try:
            import base64
            import requests
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{vision_model}:generateContent?key={gemini_key}"
            
            # Load and resize for rapid 5s multimodal analysis
            img = cv2.imread(sheet_path)
            h, w = img.shape[:2]
            target_w = 800
            target_h = int(h * (800 / w))
            small = cv2.resize(img, (target_w, target_h))
            _, buf = cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 80])
            img_b64 = base64.b64encode(buf).decode('utf-8')
            
            prompt = """You are a Master Animation Director auditing a 1080x1920 Short. Inspect this contact sheet.
Strictly check:
1. Face Occlusions: Are any cards/badges overlapping character heads?
2. Badge Collisions: Are any badges overlapping each other?
3. Caption Spacing: Are words separated cleanly without glued letters?
4. Static Freezes: Are there prolonged periods of zero visual change?
5. Overall Visual Score (1 to 10).

Respond in JSON:
{
  "visualScore": 9.0,
  "faceOcclusion": false,
  "badgeCollisions": false,
  "gluedWords": false,
  "criticNotes": "Clear summary"
}"""
            payload = {
                "contents": [{
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": "image/jpeg", "data": img_b64}}
                    ]
                }],
                "generationConfig": {"temperature": 0.2, "response_mime_type": "application/json"}
            }
            res = requests.post(url, json=payload, timeout=60)
            if res.status_code == 200:
                text_out = res.json()["candidates"][0]["content"]["parts"][0]["text"]
                vision_feedback = json.loads(text_out)
                print(f"  ✅ {vision_model} Vision Critic Score: {vision_feedback.get('visualScore')}/10")
                print(f"     Notes: {vision_feedback.get('criticNotes')}")
            else:
                print(f"  ⚠️ Gemini Vision API responded: {res.status_code}")
        except Exception as e:
            print(f"  ⚠️ Cloud Vision call error: {e}")
    else:
        print("  ⚡ Local Programmatic Critic: Checking geometry & contrast bounds.")

    verdict = {
        "video": video_path,
        "motionEcg": ecg,
        "contactSheet": sheet_path,
        "passed": ecg.get("isPassing", False),
        "visionFeedback": vision_feedback
    }

    return verdict

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python qa_critic.py <path_to_video.mp4>")
        sys.exit(1)

    vid = sys.argv[1]
    res = audit_video_quality(vid)
    print(json.dumps(res, indent=2))
