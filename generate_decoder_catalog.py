"""Generate public decoder metadata for the offline docs explorer."""
import ast
import json
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent
ROOT = DOCS.parent
BASE = ROOT / "libsigrokdecode"

def literal(node):
    try:
        return ast.literal_eval(node)
    except (ValueError, TypeError):
        return None

def strings(text):
    return [literal(ast.parse(x, mode="eval").body) for x in re.findall(r'"(?:\\.|[^"\\])*"', text)]

def fields(text, name):
    match = re.search(r"\." + name + r"\s*=\s*(\w+)", text)
    if not match or match[1] == "NULL":
        return None
    arr = re.search(r"\b" + re.escape(match[1]) + r"\s*\[\s*(?:\d+)?\s*\]\s*=\s*\{(.*?)\};", text, re.S)
    return arr[1] if arr else None

def c_rows(text, field, columns):
    body = fields(text, field)
    if body is None:
        return []
    rows = []
    for row in re.findall(r"\{([^{}]*)\}", body):
        vals = strings(row)
        if len(vals) >= columns:
            rows.append(vals)
    return rows

def c_decoder(target):
    path = BASE / "c_decoders" / (target + ".c")
    text = path.read_text(encoding="utf-8", errors="replace")
    def val(key):
        m = re.search(r"\." + key + r'\s*=\s*("(?:\\.|[^"\\])*")', text)
        return strings(m[1])[0] if m else ""
    channels = []
    for field, required in [("channels", True), ("optional_channels", False)]:
        for row in c_rows(text, field, 3):
            channels.append(dict(id=row[0], name=row[1], desc=row[2], required=required))
    opts = []
    for row in c_rows(text, "options", 2):
        opts.append(dict(id=row[0], desc=row[-1]))
    # Only literal defaults assigned to the declared option array are extracted.
    om = re.search(r"\.options\s*=\s*(\w+)", text)
    if om:
        for m in re.finditer(re.escape(om[1])+r"\[(\d+)\]\.def\s*=\s*g_variant_new_\w+\(([^;\n]+)\);", text):
            i = int(m[1])
            if i < len(opts):
                try:
                    v = ast.literal_eval(m[2])
                    if isinstance(v,(str,int,float,bool)): opts[i]["default"] = v
                except (ValueError,SyntaxError): pass
    return dict(kind="C", api=4, id=val("id") or target, name=val("name") or target,
                longname=val("longname"), desc=val("desc"), license=val("license"),
                source="libsigrokdecode/c_decoders/"+path.name, target=target,
                inputs=strings(fields(text,"inputs") or ""), outputs=strings(fields(text,"outputs") or ""),
                tags=strings(fields(text,"tags") or ""), channels=channels, options=opts,
                annotations=[r[-1] for r in c_rows(text,"ann_labels",2)],
                rows=[dict(id=r[0],desc=r[1]) for r in c_rows(text,"annotation_rows",2)])

def py_decoder(path):
    tree=ast.parse(path.read_text(encoding="utf-8-sig"))
    cls=next(n for n in tree.body if isinstance(n,ast.ClassDef) and n.name=="Decoder")
    vals={}
    for n in cls.body:
        if isinstance(n,ast.Assign):
            for k in n.targets:
                if isinstance(k,ast.Name): vals[k.id]=literal(n.value)
    def seq(key): return vals.get(key) or []
    channels=[]
    for key,required in [("channels",True),("optional_channels",False)]:
        for x in seq(key):
            if isinstance(x,dict): channels.append(dict(id=x.get("id",""),name=x.get("name",""),desc=x.get("desc",""),required=required))
    opts=[{k:x[k] for k in ("id","desc","default","values") if k in x} for x in seq("options") if isinstance(x,dict)]
    return dict(kind="Python",api=vals.get("api_version"),id=vals.get("id") or path.parent.name,
                name=vals.get("name") or path.parent.name,longname=vals.get("longname") or "",
                desc=vals.get("desc") or "",license=vals.get("license") or "",
                source="libsigrokdecode/decoders/"+path.parent.name+"/pd.py",
                inputs=seq("inputs"),outputs=seq("outputs"),tags=seq("tags"),channels=channels,options=opts,
                annotations=[r[1] for r in seq("annotations") if len(r)>1],
                rows=[dict(id=r[0],desc=r[1]) for r in seq("annotation_rows") if len(r)>1])

def runtime_metadata(data):
    """Optional read-only local MCP enrichment, restricted to unique public IDs."""
    import urllib.request
    from collections import Counter

    def call(name, args):
        payload = dict(jsonrpc="2.0", id=1, method="tools/call",
                       params=dict(name=name, arguments=args))
        req = urllib.request.Request("http://127.0.0.1:10110",
              data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as response:
            result = json.load(response)["result"]
        if result.get("isError"):
            raise RuntimeError("MCP request failed")
        return json.loads(result["content"][0]["text"])

    counts = Counter(x["id"] for x in data)
    available = call("list_analyzers", {})
    known = Counter(x["id"] for x in available)
    index = {x["id"]: x for x in available if known[x["id"]] == 1}
    updated = 0
    for d in data:
        i = d["id"]
        if counts[i] != 1 or i not in index:
            continue
        row = index[i]
        try:
            opts = call("get_analyzer_options", {"decoderId": i})
            channels = [dict(id=c["id"], name=c["name"], desc=c.get("desc", ""),
                             required=not c["is_optional"])
                        for c in row["channel_info"]]
            if len(channels) != len(opts["channels"]):
                continue
            # Never export availableSignals or session-specific information.
            d["channels"] = channels
            d["options"] = [{k:o[k] for k in ("id","desc","type","default","values") if k in o}
                            for o in opts["options"]]
            d["channelSource"] = "runtime"
            d["optionSource"] = "runtime"
            updated += 1
        except (KeyError, ValueError, TypeError, OSError, RuntimeError) as exc:
            print("Runtime metadata unavailable:", i, type(exc).__name__)
    print("Runtime metadata enriched:", updated, "/", len(data))


def main():
    targets=re.search(r"set\(C_DECODERS\s+([^)]*)\)",(ROOT/"CMake/decoders.cmake").read_text()).group(1).split()
    data=[c_decoder(t) for t in targets if (BASE/"c_decoders"/(t+".c")).is_file()]
    data.extend(py_decoder(p) for p in sorted((BASE/"decoders").glob("*/pd.py")))
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--runtime", action="store_true", help="Read public decoder metadata from running local PXView MCP")
    args = parser.parse_args()
    if args.runtime:
        runtime_metadata(data)
    for d in data:
        d.setdefault("channelSource", "source")
        d.setdefault("optionSource", "source")
        d["channelStatus"] = ("direct" if d["channels"] else
            "stacked" if d["inputs"] and all(x not in ("logic", "analog") for x in d["inputs"])
            else "unknown")
    data.sort(key=lambda x:(x["id"].lower(),x["kind"],x["source"]))
    (DOCS/"public/decoder-catalog.json").write_text(json.dumps({"decoders":data},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Generated",len(data),"public entries")

if __name__=="__main__":
    main()
