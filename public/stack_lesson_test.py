"""Generate a two-layer decoder test with independent expected annotations."""
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--c', action='store_true')
args = parser.parse_args()
suffix = '_c' if args.c else ''
folder = Path(__file__).resolve().parent / ('stack_case_c' if args.c else 'stack_case')
folder.mkdir(exist_ok=True)
samples = [(0, 0)] * 10
for value in (0x12, 0x34, 0x56):
    for i in range(7, -1, -1):
        bit = (value >> i) & 1
        samples.extend([(0, bit)] * 5 + [(1, bit)] * 5)
samples.extend([(0, 0)] * 10)
n = len(samples)
packed = bytearray()
for ch in range(2):
    data = bytearray((n + 7) // 8)
    for i, sample in enumerate(samples):
        data[i // 8] |= sample[ch] << (i % 8)
    packed.extend(data)
(folder / 'input.bin').write_bytes(packed)
config = dict(decoder='stack_word'+suffix, samplerate=1000000,
    num_channels=2, sample_count=n, channels={},
    stack=[dict(id='stack_byte'+suffix, channels={'clk':0,'data':1})])
(folder / 'config.json').write_text(json.dumps(config,indent=2),encoding='utf-8')
def ann(ss,es,text):
    return dict(start_sample=ss,end_sample=es,ann_class=0,ann_type=7,texts=[text])
expected = dict(decoder='stack_word'+suffix,samplerate=1000000,num_annotations=4,
    annotations=[ann(15,85,'0x12'),ann(95,165,'0x34'),
                 ann(15,165,'Word: 0x1234'),ann(175,245,'0x56')])
(folder/'expected.json').write_text(json.dumps(expected,indent=2),encoding='utf-8')
print(folder)
