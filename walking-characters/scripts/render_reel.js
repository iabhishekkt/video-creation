#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

function generateTimestamp() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
}

async function main() {
  const args = process.argv.slice(2);
  const composition = args[0] || 'RobloxReel';
  const configPath = args[1] || 'configs/in-this-town.json';
  const outArg = args[2] || `e:\\Reels\\Roblox_InThisTown_Vertical_Reel.mp4`;

  console.log(`\n==============================================`);
  console.log(`🚀 AUTOMATED 9:16 ROBLOX REEL GENERATION PIPELINE`);
  console.log(`Composition: ${composition} (1080x1920 Vertical)`);
  console.log(`Config: ${configPath}`);
  console.log(`Output: ${outArg}`);
  console.log(`==============================================\n`);

  const timestamp = generateTimestamp();
  const audioDir = path.join(__dirname, '..', 'public', 'audio', timestamp);
  fs.mkdirSync(audioDir, { recursive: true });

  // 1. Generate Voiceover using Edge-TTS
  const audioCmd = `python "${path.join(__dirname, 'generateAudioEdge.py')}" "${configPath}" "${audioDir}"`;
  execSync(audioCmd, { stdio: 'inherit' });

  // 2. Prepare Config Props for Remotion
  const fullConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  const tempConfigPath = path.join(__dirname, '..', 'public', 'temp-config.json');
  fs.writeFileSync(tempConfigPath, JSON.stringify(fullConfig));

  const propsObj = {
    tempConfigPath: 'temp-config.json',
    audioTimestamp: timestamp
  };

  const propsFile = path.join(__dirname, '..', 'public', 'props.json');
  fs.writeFileSync(propsFile, JSON.stringify(propsObj));

  // 3. Render via Remotion WebGL (Headless Chromium)
  const rootDir = path.resolve(__dirname, '..');
  const outputPath = path.resolve(outArg);
  const renderCmd = `npx.cmd remotion render ${composition} "${outputPath}" --gl=angle --props="${propsFile}"`;
  console.log(`\n🎬 Rendering 9:16 Vertical Reel via Remotion WebGL...\n${renderCmd}\n`);
  execSync(renderCmd, { stdio: 'inherit', cwd: rootDir });

  console.log(`\n✨ SUCCESS! 9:16 Roblox Vertical Reel rendered at:\n${outputPath}\n`);
}

main().catch(err => {
  console.error('❌ Pipeline failed:', err);
  process.exit(1);
});
