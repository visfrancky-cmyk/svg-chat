import sys, json, random, numpy as np, soundfile as sf
ev_file, shift, dur, out, sfx = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
SR = 48000
def load(n):
    d, sr = sf.read(f"{sfx}/{n}.wav")
    return d.mean(axis=1) if d.ndim > 1 else d
snd = {n: load(n) for n in ("pop", "hit", "key", "success")}
gain = {"pop": 0.55, "hit": 0.6, "key": 0.45, "success": 0.55}
buf = np.zeros(int((dur + 1) * SR))
def put(name, t, g=1.0):
    i = int(max(0, t) * SR); x = snd[name] * gain[name] * g
    j = min(len(buf), i + len(x))
    if j > i: buf[i:j] += x[:j - i]
random.seed(7)
for e in json.load(open(ev_file)):
    t = e["t"] + shift
    if e["k"] == "type":
        x, end = t, t + e["dur"]
        while x < end:
            put("key", x, random.uniform(0.55, 1.0)); x += random.uniform(0.055, 0.11)
    else:
        put(e["k"], t)
peak = np.abs(buf).max() or 1
buf = buf / peak * 0.8
sf.write(out, buf[: int(dur * SR)], SR)
