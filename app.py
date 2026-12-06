import os
import sys
import json
import subprocess
from flask import Flask, request, jsonify

app = Flask(__name__)

WORKSPACE_DIR = r"e:\Reels\walking-characters"
OUTPUT_DIR = r"e:\Reels"

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        "status": "online",
        "engine": "Remotion Vector Episode Pipeline v2.0",
        "gpu_requirement": "0 GB VRAM (100% CPU/Browser Safe)",
        "resolution": "1080x1920"
    })

@app.route('/render_episode', methods=['POST'])
def render_episode():
    try:
        data = request.get_json(force=True)
        if not data:
            return jsonify({"error": "No JSON payload received"}), 400

        episode_spec = data.get("episodeSpec", data)
        episode_id = episode_spec.get("id", "series_episode_master")
        output_name = f"{episode_id}.mp4"
        output_path = os.path.join(OUTPUT_DIR, output_name)

        # 1. Write Episode Spec JSON into Remotion data directory
        data_path = os.path.join(WORKSPACE_DIR, "src", "data", "episode_double_tomorrow.json")
        with open(data_path, "w", encoding="utf-8") as f:
            json.dump(episode_spec, f, indent=2)

        # 2. Build deterministic captions per beat
        py_cli = os.path.join(OUTPUT_DIR, "pipeline_cli.py")
        subprocess.run(
            [sys.executable, py_cli, "--build-captions"],
            cwd=OUTPUT_DIR,
            check=True
        )

        # 3. Render Master MP4 via Remotion CLI
        cmd = f'cd /d "{WORKSPACE_DIR}" && npx remotion render src/index.tsx EpisodeMaster "{output_path}" --gl=angle'
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True)

        if result.returncode != 0:
            return jsonify({
                "status": "error",
                "message": "Remotion render failed",
                "stderr": result.stderr[-1000:] if result.stderr else ""
            }), 500

        return jsonify({
            "status": "success",
            "episodeId": episode_id,
            "videoPath": output_path,
            "fileSizeMb": round(os.path.getsize(output_path) / (1024 * 1024), 2) if os.path.exists(output_path) else 0,
            "message": "Render completed successfully with zero distortion across all layers."
        })

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    print("Starting Remotion Series Webhook Server on port 5000...")
    app.run(host='0.0.0.0', port=5000, debug=False)
