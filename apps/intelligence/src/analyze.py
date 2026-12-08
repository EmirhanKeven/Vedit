import argparse
import json
import os
import sys
import warnings

warnings.filterwarnings("ignore")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Analyze an audio file and output beat map JSON.")
    parser.add_argument("--file", required=True, help="Absolute or relative path to the audio file.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    audio_path = os.path.abspath(args.file)

    if not os.path.isfile(audio_path):
        print(f"Audio file not found: {audio_path}", file=sys.stderr)
        return 1

    import librosa
    import numpy as np

    audio, sample_rate = librosa.load(audio_path, sr=None, mono=True)
    tempo, beat_frames = librosa.beat.beat_track(y=audio, sr=sample_rate)
    beat_times = librosa.frames_to_time(beat_frames, sr=sample_rate)

    if isinstance(tempo, np.ndarray):
        bpm_value = float(np.ravel(tempo)[0]) if tempo.size > 0 else 0.0
    else:
        bpm_value = float(tempo)

    result = {
        "bpm": bpm_value,
        "beatsSec": [float(value) for value in beat_times.tolist()],
    }

    sys.stdout.write(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
