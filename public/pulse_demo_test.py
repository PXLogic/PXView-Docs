import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("--python", action="store_true", help="Generate Python decoder test configuration")
args = parser.parse_args()
decoder_id = "pulse_demo" if args.python else "pulse_demo_c"
case = Path(__file__).resolve().parent / "case"
case.mkdir(exist_ok=True)
n = 256
data = bytearray((n + 7) // 8)
for ss, es in [(100, 125), (160, 200), (240, n)]:
    for i in range(ss, es):
        data[i // 8] |= 1 << (i % 8)
(case / "input.bin").write_bytes(data)
(case / "config.json").write_text(json.dumps({
    "decoder": decoder_id,
    "samplerate": 1000000,
    "num_channels": 1,
    "sample_count": n,
    "channels": {"data": 0}
}, indent=2), encoding="utf-8")
(case / "expected.json").write_text(json.dumps({
    "decoder": decoder_id,
    "samplerate": 1000000,
    "num_annotations": 2,
    "annotations": [
        {"start_sample": 100, "end_sample": 125,
         "ann_class": 0, "ann_type": 7, "texts": ["25 samples"]},
        {"start_sample": 160, "end_sample": 200,
         "ann_class": 0, "ann_type": 7, "texts": ["40 samples"]}
    ]
}, indent=2), encoding="utf-8")
print(case)
