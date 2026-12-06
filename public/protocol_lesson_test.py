"""Generate independent expected annotations and packed test waveforms."""
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--c', action='store_true', help='Generate C decoder test configurations')
args = parser.parse_args()
ROOT = Path(__file__).resolve().parent / ('cases_c' if args.c else 'cases')
def ann(ss, es, cls, text):
    return dict(start_sample=ss, end_sample=es, ann_class=cls,
                ann_type=7+cls, texts=[text])
def save(id, pins, options, samples, expected, suffix=''):
    folder = ROOT / (id+suffix)
    folder.mkdir(parents=True, exist_ok=True)
    if args.c:
        id += '_c'
    n = len(samples)
    packed = bytearray()
    for j in range(len(pins)):
        data = bytearray((n+7)//8)
        for i, levels in enumerate(samples):
            data[i//8] |= levels[j] << (i%8)
        packed.extend(data)
    (folder/'input.bin').write_bytes(packed)
    config = dict(decoder=id, samplerate=1000000, num_channels=len(pins),
                  sample_count=n, channels=dict(zip(pins, range(len(pins)))), options=options)
    (folder/'config.json').write_text(json.dumps(config), encoding='utf-8')
    (folder/'expected.json').write_text(json.dumps(dict(decoder=id, samplerate=1000000,
        num_annotations=len(expected), annotations=expected)), encoding='utf-8')

# UART: 100 kbaud, 10 samples/bit, start at 20, LSB-first 0x96, stop at 110.
for stop in (1,0):
    bits = [0]+[(0x96>>i)&1 for i in range(8)]+[stop]
    samples = [(1,)]*20+[(v,) for v in bits for _ in range(10)]+[(1,)]*20
    save('uart_lesson',['rx'],{'baudrate':100000}, samples,
         [ann(20,115,0 if stop else 1,'0x96' if stop else 'Invalid stop bit')],
         '_ok' if stop else '_bad_stop')

# SPI: 8 clock cycles, CS low, data stable around sampling edge.
for cpol in (0,1):
    for cpha in (0,1):
        for order in ('msb','lsb'):
            samples = [(cpol,0,1)]*10+[(cpol,0,0)]*10
            bits = [(0x96>>i)&1 for i in (range(7,-1,-1) if order=='msb' else range(8))]
            for i,bit in enumerate(bits):
                before = bits[i-1] if i and cpha else bit
                samples += [(cpol,before,0)]*5+[(1-cpol,bit,0)]*5
            samples += [(cpol,bits[-1],0)]*5+[(cpol,0,1)]*10
            first = 25+5*cpha
            save('spi_lesson',['clk','mosi','cs'],dict(cpol=cpol,cpha=cpha,bitorder=order),
                 samples,[ann(first,first+70,0,'0x96')],f'_{cpol}{cpha}_{order}')

# I2C: START, address 0x50 write, ACK, byte 0x2A, NACK, STOP.
samples = [(1,1)]*10
def hold(scl,sda):
    samples.extend([(scl,sda)]*5)
hold(1,0)
expected = [ann(10,10,0,'START')]
for value,cls,ack in [(0xA0,1,0),(0x2A,2,1)]:
    first = len(samples)+5
    for bit in range(7,-1,-1):
        v=(value>>bit)&1
        hold(0,v)
        hold(1,v)
    expected.append(ann(first,first+70,cls,'0x50 W' if cls==1 else '0x2A'))
    hold(0,ack)
    t=len(samples)
    hold(1,ack)
    expected.append(ann(t,t,3,'NACK' if ack else 'ACK'))
hold(0,0)
hold(1,0)
t=len(samples)
hold(1,1)
expected.append(ann(t,t,4,'STOP'))
save('i2c_lesson',['scl','sda'],{},samples,expected)
print(ROOT)
