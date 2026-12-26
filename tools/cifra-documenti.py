# Scrive data/documenti.bin (documenti fissi, cifrati) da un JSON tenuto fuori dal repository.
# Uso: CODICE=XXXX-XXXX-XXXX python tools/cifra-documenti.py /percorso/documenti.json
# Per aggiungerne altri: --leggi stampa il contenuto attuale in chiaro (non salvarlo nel repository).
import hashlib, json, os, re, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
F = os.path.join(os.path.dirname(__file__), '..', 'data', 'documenti.bin')
cod = re.sub('[^A-Z0-9]', '', os.environ['CODICE'].upper())
k = hashlib.pbkdf2_hmac('sha256', cod.encode(), b'big-in-japan/gruppo/2026', 600000, 56)
# --password: scrive data/ingresso.bin, così si entra anche con la password scelta dal gruppo (variabile PASSWORD, mai nel repository)
if sys.argv[1] == '--password':
    import base64
    w = hashlib.pbkdf2_hmac('sha256', re.sub('[^A-Z0-9]', '', os.environ['PASSWORD'].upper()).encode(), b'big-in-japan/gruppo/2026', 600000, 56); iv = os.urandom(12)
    o = {'chiave': base64.b64encode(k[:32]).decode(), 'ramo': k[32:].hex(), 'codice': cod}
    open(os.path.join(os.path.dirname(F), 'ingresso.bin'), 'wb').write(iv + AESGCM(w[:32]).encrypt(iv, json.dumps(o).encode(), None)); print('ingresso.bin scritto')
elif sys.argv[1] == '--ramo': print(k[32:].hex())
elif sys.argv[1] == '--leggi':
    b = open(F, 'rb').read(); print(AESGCM(k[:32]).decrypt(b[:12], b[12:], None).decode())
else:
    o = json.load(open(sys.argv[1])); iv = os.urandom(12)
    open(F, 'wb').write(iv + AESGCM(k[:32]).encrypt(iv, json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode(), None)); print(len(o), 'documenti')
