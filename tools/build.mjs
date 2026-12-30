/** Puts the parts into one script.js, as Kommo expects it, and packs dist/widget.zip. Nothing is minified. */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const PARTS = ["scope", "task", "key", "card", "panel", "view", "widget"];
const here = new URL("../", import.meta.url);

const texts = await Promise.all(PARTS.map((name) => readFile(new URL(`src/${name}.js`, here), "utf8")));
const body = texts.join("\n");
const script = `/* Automatio for Kommo cards. Source and licence (MIT): https://github.com/automatio-co/automatio-kommo */\ndefine([], function () {\n${body}\n});\n`;

const out = new URL("dist/widget/", here);
await rm(new URL("dist/", here), { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(new URL("widget/", here), out, { recursive: true });
await writeFile(new URL("script.js", out), script);
const PACK = `import os, sys, zipfile
with zipfile.ZipFile("../widget.zip", "w", zipfile.ZIP_DEFLATED) as pack:
    for folder, _, names in sorted(os.walk(".")):
        for name in sorted(names):
            path = os.path.relpath(os.path.join(folder, name), ".")
            pack.write(path, path.replace(os.sep, "/"))`;
execFileSync("python3", ["-I", "-c", PACK], { cwd: out });
