"""페이지에서 쓰는 Phosphor 아이콘만 골라 작은 글꼴로 만든다(147KB → 몇 KB). 아이콘을 새로 쓰면 다시 돌린다.

npm pack @phosphor-icons/web@2.1.1 을 풀고:  py -3 tools/make_icons.py <package 폴더>
필요한 것: fonttools, brotli
"""
import re
import sys
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "vendor"


def main(package):
    regular = Path(package) / "src" / "regular"
    codes = dict(re.findall(r'\.ph\.(ph-[\w-]+):before\s*{\s*content:\s*"\\([0-9a-f]+)"', (regular / "style.css").read_text(encoding="utf-8")))
    used = sorted({n for p in (ROOT / "tools").glob("*.py") for n in re.findall(r"\bph-[a-z][a-z-]*[a-z]", p.read_text(encoding="utf-8")) if n in codes})
    subset.main([str(regular / "Phosphor.ttf"), "--unicodes=" + ",".join(codes[n] for n in used), "--flavor=woff2",
                 "--layout-features=", f"--output-file={OUT / 'phosphor.woff2'}"])
    css = ['/* Phosphor Icons 2.1.1 (MIT) · tools/make_icons.py가 만든다 */',
           '@font-face{font-family:Phosphor;src:url(phosphor.woff2) format("woff2");font-display:block}',
           '.ph{font-family:Phosphor!important;font-style:normal;font-weight:400;line-height:1;-webkit-font-smoothing:antialiased}']
    css += [f'.{n}::before{{content:"\\{codes[n]}"}}' for n in used]
    (OUT / "phosphor.css").write_text("\n".join(css) + "\n", encoding="utf-8", newline="\n")
    (OUT / "phosphor-LICENSE.txt").write_text((Path(package) / "LICENSE").read_text(encoding="utf-8"), encoding="utf-8", newline="\n")
    print("아이콘", len(used))


if __name__ == "__main__":
    main(sys.argv[1])
