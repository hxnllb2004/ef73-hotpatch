# -*- coding: utf-8 -*-
"""73efootball 在线热更补丁生成器（构建侧使用，不进 APK）。

用法：
  python3.12 make_patch.py <模块名> <改好的.py源文件> [更多 模块=文件 ...]
  python3.12 make_patch.py --from-apk /workspace/xxx.apk   # 从整包里提取全部已改模块作为初始补丁

产物：
  patches/<module>.bin      加密后的模块 blob（运行时同款 AES-GCM）
  manifest.json             版本 + 每个模块的 sha256/size
"""
import sys, os, io, json, hashlib, zipfile, marshal, argparse, time

sys.path.insert(0, "/tmp")
sys.path.insert(0, "/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d69-b4a2078d3000/game73/wb")
from rt106 import Runtime106

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
PATCH_DIR = os.path.join(REPO, "patches")
MANIFEST = os.path.join(REPO, "manifest.json")
OFFICIAL_RT = "/tmp/official_rt/efr/python/_protected_runtime.pyc"


def rt():
    return Runtime106(open(OFFICIAL_RT, "rb").read())


def overlay_payloads(apk):
    z = zipfile.ZipFile(apk)
    imy = zipfile.ZipFile(io.BytesIO(z.read("assets/chaquopy/app.imy")))
    ov = marshal.loads(imy.read("_protected_overlay.pyc")[16:])
    ns = {}
    exec(ov, ns)
    return dict(ns["PAYLOADS"])


def encrypt_code(r, name, code):
    """用运行时同款密钥把 code object 加密成 blob。"""
    return r._encrypt(name, code)


def compile_source(path, name):
    src = open(path, "rb").read()
    return compile(src, name + ".py", "exec")


def write_patch(name, blob):
    os.makedirs(PATCH_DIR, exist_ok=True)
    fn = os.path.join(PATCH_DIR, name + ".bin")
    open(fn, "wb").write(blob)
    return {
        "file": "patches/" + name + ".bin",
        "sha256": hashlib.sha256(blob).hexdigest(),
        "size": len(blob),
    }


def load_manifest():
    if os.path.isfile(MANIFEST):
        return json.load(open(MANIFEST, encoding="utf-8"))
    return {"schema": 1, "version": 0, "updated": "", "note": "", "modules": {}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("specs", nargs="*", help="模块名=源文件.py  或  模块名 源文件.py")
    ap.add_argument("--from-apk", help="从整包提取全部已改模块作为初始补丁")
    ap.add_argument("--bump", type=int, default=1, help="版本号增量")
    ap.add_argument("--note", default="", help="本次更新说明")
    args = ap.parse_args()

    r = rt()
    mf = load_manifest()

    if args.from_apk:
        pay = overlay_payloads(args.from_apk)
        for name, blob in pay.items():
            mf["modules"][name] = write_patch(name, blob)
        print("[from-apk] 已提取 %d 个模块" % len(pay))
    else:
        specs = args.specs
        if not specs:
            ap.error("至少给一个 模块=源文件.py")
        i = 0
        while i < len(specs):
            s = specs[i]
            if "=" in s:
                name, src = s.split("=", 1)
                i += 1
            else:
                name = s
                src = specs[i + 1]
                i += 2
            code = compile_source(src, name)
            blob = encrypt_code(r, name, code)
            mf["modules"][name] = write_patch(name, blob)
            print("[patch] %s <- %s (%d bytes)" % (name, src, len(blob)))

    mf["version"] = int(mf.get("version", 0)) + int(args.bump)
    mf["updated"] = time.strftime("%Y-%m-%d %H:%M:%S")
    mf["note"] = args.note or mf.get("note", "")
    mf["schema"] = 1
    json.dump(mf, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("[manifest] version=%d modules=%d -> %s" % (mf["version"], len(mf["modules"]), MANIFEST))

    # 同步生成网页弹窗用的 hotpatch.js（JSONP），并发布到 WorkBuddy 镜像目录
    announce = not bool(args.from_apk)     # 基线(from-apk)不弹窗；真正发更新时弹
    hotpatch_js = (
        "window.__WB_HOTPATCH__=%s;\n" % json.dumps({
            "schema": 1,
            "version": mf["version"],
            "announce": announce,
            "note": mf["note"],
            "updated": mf["updated"],
        }, ensure_ascii=False)
    )
    open(os.path.join(REPO, "hotpatch.js"), "w", encoding="utf-8").write(hotpatch_js)
    MIRROR_DIR = "/workspace/game73_download"
    if os.path.isdir(MIRROR_DIR):
        open(os.path.join(MIRROR_DIR, "hotpatch.js"), "w", encoding="utf-8").write(hotpatch_js)
        # 同步 manifest + 所有补丁到镜像（平铺）
        import shutil
        shutil.copy(MANIFEST, os.path.join(MIRROR_DIR, "manifest.json"))
        for name, meta in mf["modules"].items():
            shutil.copy(os.path.join(PATCH_DIR, name + ".bin"),
                        os.path.join(MIRROR_DIR, os.path.basename(meta["file"])))
    print("[publish] hotpatch.js version=%d announce=%s -> 镜像目录" % (mf["version"], announce))


if __name__ == "__main__":
    main()
