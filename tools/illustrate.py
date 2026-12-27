"""Draw episode illustrations with Qwen-Image 2.1 Turbo on the local sd-webui (port 7860).
usage: illustrate.py <episode dir> [name,name,...]   reads <ep>/illus/prompts.json [{"name","prompt"}], skips existing pngs.
"""
import base64, json, sys, time, urllib.request
from pathlib import Path

U = "http://127.0.0.1:7860"
STYLE = "，厚涂数字油画风格的历史纪录片插画，电影感构图，戏剧性光影，色调温暖略暗，细节丰富，没有文字，没有水印"


def post(path, body, t=1800):
    r = urllib.request.Request(U + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=t))


ep = Path(sys.argv[1])
jobs = json.loads((ep / "illus" / "prompts.json").read_text("utf-8"))
if len(sys.argv) > 2:   # only these pictures
    jobs = [j for j in jobs if j["name"] in sys.argv[2].split(",")]
post("/sdcpp/v1/models/load", {"recipe": "qwen-image-21-turbo", "models": {
    "diffusion_model": "diffusion_models/qwen_image_2.1_turbo_int8_convrot.safetensors",
    "llm": "text_encoders/Qwen3VL-8B-Instruct-Q8_0.gguf", "llm_vision": "text_encoders/mmproj-Qwen3VL-8B-Instruct-Q8_0.gguf",
    "vae": "vae/qwen_image_2.1_vae_bf16.safetensors"}})
for j in jobs:
    out = ep / "illus" / f"{j['name']}.png"
    if out.exists():
        continue
    t = time.time()
    d = post("/sdapi/v1/txt2img", {"prompt": j["prompt"] + STYLE, "width": 1344, "height": 768, "seed": j.get("seed", -1)})
    out.write_bytes(base64.b64decode(d["images"][0]))
    print(j["name"], round(time.time() - t), "s", flush=True)
