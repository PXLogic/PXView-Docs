"""Offline driver lab: sample packing, channel-block conversion and assertions."""
def pack_sample(bits):
    return sum(int(b) << i for i, b in enumerate(bits))

def split_to_cross(samples, channels, block_bytes=8):
    count = block_bytes * 8
    if len(samples) % count:
        raise ValueError("incomplete block")
    result = bytearray()
    for start in range(0, len(samples), count):
        for ch in range(channels):
            for i in range(0, count, 8):
                result.append(sum(((samples[start+i+b] >> ch) & 1) << b for b in range(8)))
    return result

def cross_to_split(data, channels, block_bytes=8):
    stride = channels * block_bytes
    if len(data) % stride:
        raise ValueError("incomplete block")
    result = []
    for start in range(0, len(data), stride):
        for s in range(block_bytes*8):
            result.append(sum(((data[start+ch*block_bytes+s//8] >> (s%8)) & 1) << ch for ch in range(channels)))
    return result

def main():
    assert pack_sample([1,0,1,0,0,0,0,1]) == 0x85
    samples = [i & 3 for i in range(64)]
    cross = split_to_cross(samples, 2)
    assert cross == bytes([0xAA]*8+[0xCC]*8)
    assert cross_to_split(cross, 2) == samples
    for channels in (2,8,16,32):
        for block_bytes in (8,16):
            samples = [i & ((1 << channels)-1) for i in range(block_bytes*16)]
            assert cross_to_split(split_to_cross(samples,channels,block_bytes),channels,block_bytes)==samples
    try:
        cross_to_split(b'\x00', 2)
    except ValueError:
        pass
    else:
        raise AssertionError("partial block accepted")
    print("PASS: bit packing, SPLIT/CROSS round trip, block widths, partial block")

if __name__ == "__main__":
    main()
