"""Read-only USB descriptor inspection. Requires pyusb and a libusb backend."""
import argparse
import usb.core
import usb.util

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--vid", type=lambda x:int(x,16), default=0x1a86)
    parser.add_argument("--pid", type=lambda x:int(x,16))
    args = parser.parse_args()
    match = {"idVendor":args.vid}
    if args.pid is not None:
        match["idProduct"] = args.pid
    devices = list(usb.core.find(find_all=True, **match))
    if not devices:
        print("No matching USB device")
        return
    for dev in devices:
        print(f"{dev.idVendor:04X}:{dev.idProduct:04X} bus={dev.bus} address={dev.address} speed={dev.speed}")
        try:
            for cfg in dev:
                for intf in cfg:
                    for ep in intf:
                        direction = "IN" if ep.bEndpointAddress & 0x80 else "OUT"
                        print(f"  config={cfg.bConfigurationValue} interface={intf.bInterfaceNumber} EP=0x{ep.bEndpointAddress:02X} {direction} type={ep.bmAttributes & 3} maxPacket={ep.wMaxPacketSize & 0x7ff}")
        except usb.core.USBError as exc:
            print(f"  descriptor access failed: {exc}")

if __name__ == "__main__":
    main()
