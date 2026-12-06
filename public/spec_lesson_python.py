import sigrokdecode as srd

class Decoder(srd.Decoder):
    api_version = 3
    id = 'spec_lesson'
    name = 'Spec lesson'
    longname = 'Teaching framed serial protocol'
    desc = 'Decode command, length, payload and XOR checksum.'
    license = 'gplv2+'
    inputs = ['logic']
    outputs = []
    tags = ['Util']
    options = ()
    channels = (
        {'id': 'clk', 'name': 'CLK', 'desc': 'Clock'},
        {'id': 'data', 'name': 'DATA', 'desc': 'Data'},
        {'id': 'cs', 'name': 'CS', 'desc': 'Active-low frame select'},
    )
    annotations = (
        ('cmd', 'Command'), ('len', 'Length'), ('data', 'Payload'),
        ('check', 'Checksum'), ('frame', 'Frame'), ('error', 'Error'),
    )
    annotation_rows = (
        ('fields', 'Fields', (0, 1, 2, 3)),
        ('frames', 'Frames', (4, 5)),
    )

    def __init__(self):
        self.reset()

    def reset(self):
        self.out = None
        self.active = False

    def start(self):
        self.out = self.register(srd.OUTPUT_ANN)

    def begin_frame(self, t):
        self.active = True
        self.frame_ss = t
        self.bits = self.byte = self.index = self.length = self.check = 0
        self.bad = False

    def emit(self, ss, es, cls, text):
        self.put(ss, es, self.out, [cls, [text]])

    def accept_byte(self, ss, es, value):
        i = self.index
        self.index += 1
        if i == 0:
            self.emit(ss, es, 0, f'CMD: 0x{value:02X}')
            self.check = value
        elif i == 1:
            self.length = value
            self.emit(ss, es, 1, f'LEN: {value}')
            self.check ^= value
            if value > 4:
                self.bad = True
                self.emit(ss, es, 5, 'Invalid length')
        elif i < 2 + self.length:
            self.emit(ss, es, 2, f'DATA: 0x{value:02X}')
            self.check ^= value
        elif i == 2 + self.length:
            self.emit(ss, es, 3, f'XOR: 0x{value:02X}')
            if self.check != value:
                self.bad = True
                self.emit(ss, es, 5, 'Checksum mismatch')
        else:
            self.bad = True
            self.emit(ss, es, 5, 'Extra byte')

    def finish_frame(self, t):
        if not self.bad:
            if self.bits or self.index != self.length + 3:
                self.emit(self.frame_ss, t, 5, 'Truncated frame')
            else:
                self.emit(self.frame_ss, t, 4, 'Frame OK')
        self.active = False

    def decode(self):
        self.wait({})
        while True:
            clk, data, cs = self.wait([{2: 'e'}, {0: 'r', 2: 'l'}])
            t = self.samplenum
            if self.matched & 1:
                if cs:
                    if self.active:
                        self.finish_frame(t)
                else:
                    self.begin_frame(t)
                continue
            if not self.active or self.bad:
                continue
            if self.bits == 0:
                self.byte_ss = t
            self.byte = (self.byte << 1) | data
            self.bits += 1
            if self.bits == 8:
                self.accept_byte(self.byte_ss, t, self.byte)
                self.bits = self.byte = 0
