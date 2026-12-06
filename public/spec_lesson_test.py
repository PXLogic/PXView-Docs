"""Independent test vectors for the framed teaching protocol."""
import argparse
import json
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--c',action='store_true')
args=parser.parse_args()
id='spec_lesson_c' if args.c else 'spec_lesson'
root=Path(__file__).resolve().parent/('spec_cases_c' if args.c else 'spec_cases')
def ann(ss,es,cls,text):
    return dict(start_sample=ss,end_sample=es,ann_class=cls,ann_type=7+cls,texts=[text])

# Explicit expected values, independent of decoder's parsing algorithm.
cases={
 'valid': ([0xA1,2,0x12,0x34,0x85], [(0,'CMD: 0xA1'),(1,'LEN: 2'),(2,'DATA: 0x12'),(2,'DATA: 0x34'),(3,'XOR: 0x85')], 'Frame OK'),
 'zero': ([0xA1,0,0xA1], [(0,'CMD: 0xA1'),(1,'LEN: 0'),(3,'XOR: 0xA1')], 'Frame OK'),
 'bad_checksum': ([0xA1,1,0x12,0], [(0,'CMD: 0xA1'),(1,'LEN: 1'),(2,'DATA: 0x12'),(3,'XOR: 0x00'),(5,'Checksum mismatch')], None),
 'bad_length': ([0xA1,5,0x12], [(0,'CMD: 0xA1'),(1,'LEN: 5'),(5,'Invalid length')], None),
 'truncated': ([0xA1,2,0x12], [(0,'CMD: 0xA1'),(1,'LEN: 2'),(2,'DATA: 0x12')], 'Truncated frame'),
 'extra': ([0xA1,0,0xA1,0x55], [(0,'CMD: 0xA1'),(1,'LEN: 0'),(3,'XOR: 0xA1'),(5,'Extra byte')], None),
}
def frame(samples,values,partial=0,close=True):
    start=len(samples)
    samples.extend([(0,0,0)]*10)
    for value in values:
        for i in range(7,-1,-1):
            bit=(value>>i)&1
            samples.extend([(0,bit,0)]*5+[(1,bit,0)]*5)
    for i in range(partial):
        samples.extend([(0,0,0)]*5+[(1,0,0)]*5)
    samples.extend([(0,0,0)]*5)
    end=len(samples)
    if close: samples.extend([(0,0,1)]*10)
    return start,end
def write_case(name,samples,expected):
    folder=root/name
    folder.mkdir(parents=True,exist_ok=True)
    n=len(samples)
    packed=bytearray()
    for ch in range(3):
        data=bytearray((n+7)//8)
        for i,s in enumerate(samples):
            data[i//8]|=s[ch]<<(i%8)
        packed.extend(data)
    (folder/'input.bin').write_bytes(packed)
    config=dict(decoder=id,samplerate=1000000,num_channels=3,sample_count=n,channels={'clk':0,'data':1,'cs':2})
    (folder/'config.json').write_text(json.dumps(config),encoding='utf-8')
    (folder/'expected.json').write_text(json.dumps(dict(decoder=id,samplerate=1000000,num_annotations=len(expected),annotations=expected)),encoding='utf-8')
def expected_fields(start,fields):
    out=[]
    i=-1
    for cls,text in fields:
        if cls!=5 or text=='Extra byte': i+=1
        ss=start+15+i*80
        out.append(ann(ss,ss+70,cls,text))
    return out
for name,(values,fields,result) in cases.items():
    samples=[(0,0,1)]*10
    start,end=frame(samples,values)
    expected=expected_fields(start,fields)
    if result: expected.append(ann(start,end,4 if result=='Frame OK' else 5,result))
    write_case(name,samples,expected)
# Missing bits, open capture, and recovery after invalid length.
samples=[(0,0,1)]*10
start,end=frame(samples,[0xA1,0],partial=4)
write_case('partial_bits',samples,expected_fields(start,[(0,'CMD: 0xA1'),(1,'LEN: 0')])+[ann(start,end,5,'Truncated frame')])
samples=[(0,0,1)]*10
start,end=frame(samples,[0xA1,0,0xA1],close=False)
write_case('capture_cut',samples,expected_fields(start,cases['zero'][1]))
samples=[(0,0,1)]*10
a,b=frame(samples,[0xA1,5,0x12])
c,d=frame(samples,[0xA1,0,0xA1])
write_case('recovery',samples,expected_fields(a,cases['bad_length'][1])+expected_fields(c,cases['zero'][1])+[ann(c,d,4,'Frame OK')])
print(root)
