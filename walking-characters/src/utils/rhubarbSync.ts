import visemesShot3 from '../data/visemes_shot3.json';
import visemesShot4 from '../data/visemes_shot4.json';
import visemesShot5 from '../data/visemes_shot5.json';
import { PuppetViseme } from '../components/vector/ViralPuppet';

export interface MouthCue {
  start: number;
  end: number;
  value: string;
}

export function mapRhubarbCueToViseme(cue: string): PuppetViseme {
  switch (cue) {
    case 'A':
      return 'idle'; // Closed mouth (M, B, P)
    case 'B':
      return 'teeth_grit'; // Slightly open teeth (consonants)
    case 'C':
      return 'wide_ee'; // Wide open EE / I
    case 'D':
      return 'open_ah'; // Fully open AA / AO
    case 'E':
      return 'round_oh'; // Round O
    case 'F':
      return 'round_oh'; // Puckered U / W
    case 'G':
      return 'tremble_frown'; // F / V bite
    case 'H':
      return 'open_ah'; // Wide L / tongue
    case 'X':
    default:
      return 'idle'; // Silence
  }
}

export function getAlexViseme(frame: number): PuppetViseme {
  // Shot 3 runs from frame 246 to 445 (offset 8.2s in master audio)
  if (frame >= 246 && frame <= 445) {
    const timeInShot = (frame - 246) / 30;
    const cues = visemesShot3.mouthCues as MouthCue[];
    const match = cues.find((c) => timeInShot >= c.start && timeInShot < c.end);
    if (match) {
      return mapRhubarbCueToViseme(match.value);
    }
  }
  return 'idle';
}

export function getSamViseme(frame: number): PuppetViseme {
  // Shot 4 runs from frame 456 to 660 (offset 15.2s in master audio)
  if (frame >= 456 && frame <= 660) {
    const timeInShot = (frame - 456) / 30;
    const cues = visemesShot4.mouthCues as MouthCue[];
    const match = cues.find((c) => timeInShot >= c.start && timeInShot < c.end);
    if (match) {
      return mapRhubarbCueToViseme(match.value);
    }
  }
  return 'idle';
}

export function getMiaViseme(frame: number): PuppetViseme {
  // Shot 5 runs from frame 666 to 820 (offset 22.2s in master audio)
  if (frame >= 666 && frame <= 820) {
    const timeInShot = (frame - 666) / 30;
    const cues = visemesShot5.mouthCues as MouthCue[];
    const match = cues.find((c) => timeInShot >= c.start && timeInShot < c.end);
    if (match) {
      return mapRhubarbCueToViseme(match.value);
    }
  }
  return 'idle';
}
