"""Tag Quest lessons: lock and unlock tag-quest/lessons.json (AES-256-GCM).
The lessons are private, so the plain text never goes into this public repo.
The key is in Supabase (First Project), table tq_key.

  TQ_KEY=<base64 key> python3 pack.py open  ../../tag-quest/lessons.json content.json
  TQ_KEY=<base64 key> python3 pack.py lock  content.json ../../tag-quest/lessons.json
"""
import base64, json, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
mode, src, dst = sys.argv[1:4]
box = AESGCM(base64.b64decode(os.environ["TQ_KEY"]))
if mode == "lock":
    iv = os.urandom(12)
    ct = box.encrypt(iv, open(src, "rb").read(), None)
    json.dump({"iv": base64.b64encode(iv).decode(), "ct": base64.b64encode(ct).decode()}, open(dst, "w"))
else:
    L = json.load(open(src))
    open(dst, "wb").write(box.decrypt(base64.b64decode(L["iv"]), base64.b64decode(L["ct"]), None))
