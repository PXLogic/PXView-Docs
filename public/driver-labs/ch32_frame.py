"""Offline CH32H417 frame exercise; no USB access."""
def command(cmd, payload=b""):
    if len(payload)>62:
        raise ValueError("payload too long")
    return bytes([cmd,len(payload)]) + payload + bytes(62-len(payload))

def response(frame, expected):
    if len(frame)<3 or len(frame)>32:
        raise ValueError("invalid response size")
    if frame[0]!=expected:
        raise ValueError("unexpected command")
    n=frame[1]
    if not 1<=n<=len(frame)-2:
        raise ValueError("invalid response length")
    if frame[2]!=0:
        raise ValueError("device error")
    return frame[3:2+n]

def main():
    f=command(0xa0,bytes([8,0]))
    assert len(f)==64 and f[:4]==bytes([0xa0,2,8,0])
    assert response(bytes([0xb0,1,0]),0xb0)==b""
    for bad in (bytes([0xb1,1,0]),bytes([0xb0,3,0]),bytes([0xb0,1,1]),bytes([0xb0,1])):
        try:
            response(bad,0xb0)
        except ValueError:
            pass
        else:
            raise AssertionError("bad response accepted")
    try:
        command(0xa0,bytes(63))
    except ValueError:
        pass
    else:
        raise AssertionError("oversize payload accepted")
    print("PASS: 64-byte command, response matching, lengths, status")

if __name__=="__main__":
    main()
