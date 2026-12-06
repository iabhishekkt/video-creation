import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()
gemini_key = os.getenv("GEMINI_API_KEY", "")

prompt = """You are an elite Hollywood thriller director and master short-form viral storyteller (TikTok / YouTube Shorts / Instagram Reels).
Generate a gripping, original psychological sci-fi dilemma story for a 45-second animated Reel.

RULES:
1. HOOK: Must capture attention within the first 1.5 seconds. Deep moral stakes or mind-bending twist.
2. DENSITY: High narrative momentum. Every sentence reveals a new stake or consequence.
3. CHARACTERS: 1 protagonist (e.g. Leo, Alex, or Maya) facing an intense dilemma, plus an ominous device/voice/system.
4. PACING: Exactly 5 or 6 beats that flow naturally into a 45-second spoken script (~100 to 115 spoken words total).
5. CLIMAX: An impossible binary moral choice (Option A vs Option B) that forces the viewer into the comments to debate.
6. FORMAT: Respond in valid JSON matching this schema:
{
  "title": "Story Title",
  "series": "Series Name",
  "logline": "1-sentence logline",
  "beats": [
    {
      "beatId": "beat_01_hook",
      "purpose": "1.5s Hook",
      "narration": "Exact spoken text for this beat (natural, punchy)",
      "visualSceneType": "character_stage" or "device_lockscreen" or "infographic_counter" or "math_comparison_cards" or "binary_poll_ending",
      "characterExpression": "shocked" or "anxious" or "determined" or "curious",
      "hudState": {
        "col1": {"label": "TIME", "value": "11:59 PM"},
        "col2": {"label": "STAKE", "value": "CRITICAL"},
        "popBadge": "-€50,000" or similar
      },
      "sfx": "sub_thud" or "notification_chime" or "warning_alarm" or "cash_thud" or "heartbeat"
    }
  ],
  "poll": {
    "question": "What would you do?",
    "optionA": "Short description of Option A",
    "optionB": "Short description of Option B",
    "cta": "Comment A or B below"
  }
}
"""

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key={gemini_key}"
payload = {
    "contents": [{"parts": [{"text": prompt}]}],
    "generationConfig": {
        "temperature": 0.7,
        "response_mime_type": "application/json"
    }
}

print("Calling Gemini 3.6 Flash for Hollywood Director Script...")
r = requests.post(url, json=payload, timeout=30)
if r.status_code == 200:
    res = r.json()
    story_json = res["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(story_json)
    with open("generated_story.json", "w", encoding="utf-8") as f:
        json.dump(parsed, f, indent=2)
    print("SUCCESS! Generated story saved to generated_story.json")
    print("Title:", parsed.get("title"))
    print("Logline:", parsed.get("logline"))
    full_script = " ".join([b["narration"] for b in parsed.get("beats", [])])
    words = full_script.split()
    print(f"Total word count: {len(words)} words")
    print("Sample Hook:", parsed["beats"][0]["narration"])
else:
    print("Error:", r.status_code, r.text)
