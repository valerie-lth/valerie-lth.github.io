"""Add a music clip to the site, or replace one with the same --id.

From a run of the game-music repo (reads request, caption and loop points from report.json):
  python tools/add_demo.py --id boss --title "Boss fight" --run path/to/data/outputs/demo_boss \
      --source "MIDI-LLM pipeline"
From loose files:
  python tools/add_demo.py --id calm --title "Forest" --wav a.wav --mid a.mid --request "..." --source "..."

Needs ffmpeg and `pip install pretty_midi`. Writes assets/audio/<id>.mp3 and updates assets/js/demos.js.
"""
import argparse, json, re, subprocess
from pathlib import Path
import pretty_midi

ROOT = Path(__file__).resolve().parents[1]
JS = ROOT / "assets/js/demos.js"

def load():
    return json.loads(re.search(r"= (\[.*\]);", JS.read_text(encoding="utf-8"), re.S).group(1)) if JS.exists() else []

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for a in ("id", "title", "source"): ap.add_argument("--" + a, required=True)
    for a in ("run", "wav", "mid", "request", "detail"): ap.add_argument("--" + a)
    a = ap.parse_args()
    start, length, request, detail = 0.0, None, a.request, a.detail
    if a.run:
        run = Path(a.run); rep = json.loads((run / "report.json").read_text(encoding="utf-8"))
        a.wav, a.mid = a.wav or run / "loop_mix.wav", a.mid or run / "best.mid"
        request, detail = request or rep["request"], detail or rep.get("caption")
        if rep.get("loop"): start, length = rep["loop"]["start"], rep["loop"]["seconds"]
    if not (a.wav and a.mid and request): ap.error("give --run, or --wav, --mid and --request")
    if length is None:
        length = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(a.wav)]))
    (ROOT / "assets/audio").mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(a.wav), "-ar", "44100", "-b:a", "112k", str(ROOT / f"assets/audio/{a.id}.mp3")], check=True)
    tracks = []
    for inst in pretty_midi.PrettyMIDI(str(a.mid)).instruments:
        name = "drums" if inst.is_drum else (inst.name or pretty_midi.program_to_instrument_name(inst.program)).replace("melody_", "").replace("_", " ")
        notes = [[round(n.start - start, 2), round(n.end - n.start, 2), n.pitch] for n in inst.notes if n.end > start and n.start < start + length]
        if notes: tracks.append({"name": name, "notes": notes})
    demo = {"id": a.id, "title": a.title, "request": request, "detail": detail or "", "source": a.source, "seconds": round(length, 2), "tracks": tracks}
    demos = load(); ids = [d["id"] for d in demos]
    if a.id in ids: demos[ids.index(a.id)] = demo
    else: demos.append(demo)
    JS.write_text("// Written by tools/add_demo.py\nwindow.MUSIC_DEMOS = " + json.dumps(demos, ensure_ascii=False, separators=(",", ":")).replace('{"id"', '\n{"id"') + ";\n", encoding="utf-8")
    print(f"{a.id}: {length:.1f} s, {sum(len(t['notes']) for t in tracks)} notes, {len(demos)} clips on the site")

main()
