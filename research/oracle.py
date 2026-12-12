"""先知对照。只读 agu-jiangyu 数据，标准输出写汇总 JSON。Python 3.9+。"""
import argparse
import base64
import json
import struct
import zlib
from math import isclose
from pathlib import Path
from statistics import fmean

REV = "669aa39e3fb2939f4d1f6f22e5ecca5651754472"


def read_object(path):
    text = path.read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(text[text.index("{"):])[0]


def eligible_codes(assets, idx, month):
    script = (assets / "ks" / "m" / (month + ".js")).read_text(encoding="utf-8")
    buf = zlib.decompress(base64.b64decode(script.split("'")[3]))
    stride = 4 + len(idx["pf"]) + len(idx["ext"]["pf"]) + len(idx["ext"]["ipf"])
    n, remainder = divmod(len(buf), stride)
    assert not remainder
    codes = [idx["co"][buf[i] + 256 * buf[n + i]][0]
             for i in range(n) if buf[2 * n + i]]
    assert len(set(codes)) == len(codes) == idx["ne"][idx["months"].index(month)]
    return set(codes)


def bounds(up, unknown):
    """已知选中的股票保留。任意缺失标签可加入时，组合均值的锐界。"""
    if not up:
        raise ValueError("需要至少一只已知利润上升的股票")
    def prefixes(values):
        total = sum(up)
        yield total / len(up)
        for k, v in enumerate(values, 1):
            total += v
            yield total / (len(up) + k)
    order = sorted(unknown)
    return min(prefixes(order)), max(prefixes(reversed(order)))


def compute(root, quality=None):
    assets = Path(root) / "assets"
    index = read_object(assets / "ks" / "index.js")
    atlas = read_object(assets / "data.js")
    q = quality if quality is not None else read_object(assets / "quality.js")
    years = q["fy1"] - q["fy0"] + 1
    fin = list(struct.iter_unpack(f"<{4 * years + 1}h", base64.b64decode(q["fin"])))
    tr = list(struct.iter_unpack(f"<{q['nt']}H", base64.b64decode(q["tr"])))
    assert len(fin) == len(tr) == len(atlas["co"])
    rows = []
    for y in range(2013, 2025):
        codes = eligible_codes(assets, index, f"{y}-12")
        j = y - 2000
        f = years + y - q["fy0"]
        assert 0 <= j < q["nt"] - 3 and years <= f < 2 * years - 1
        end = atlas["months"].index(f"{y+1}-12")
        up, other, unknown = [], [], []
        exited = 0
        for i, co in enumerate(atlas["co"]):
            if co[0] not in codes:
                continue
            gone = co[5] < end
            a, b = tr[i][j], tr[i][-1 if gone else j + 1]
            if min(a, b) == 0:
                continue
            exited += int(gone)
            r = 100 * (10 ** ((b - a) / 9000) - 1)
            now, nxt = fin[i][f:f+2]
            if -32768 in (now, nxt):
                unknown.append(r)
            elif nxt > now:  # 有符号对数编码单调，编码相同按未上升处理
                up.append(r)
            else:
                other.append(r)
        n = len(up) + len(other)
        base, oracle = fmean(up + other), fmean(up)
        full = fmean(up + other + unknown)
        low, high = bounds(up, unknown)
        assert low - 1e-8 <= oracle <= high + 1e-8
        assert isclose(oracle - base, len(other) / n * (oracle - fmean(other)),
                       abs_tol=1e-8)
        row = dict(year=y, eligible=len(codes), n=n, up=len(up), missing=len(unknown),
                   noPrice=len(codes)-n-len(unknown), exited=exited, base=base,
                   oracle=oracle, diff=oracle-base, full=full, low=low-full, high=high-full)
        rows.append({k: round(v, 8) for k, v in row.items()})
    return {"revision": REV, "rows": rows}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", help="解压后的 agu-jiangyu 仓库根目录")
    print(json.dumps(compute(parser.parse_args().root), ensure_ascii=False, indent=2))

