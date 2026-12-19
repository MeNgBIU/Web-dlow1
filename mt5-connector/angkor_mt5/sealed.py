"""One-time RSA-OAEP box. The browser seals the investor password to this key; only the slot can open it."""
import base64
import json
import uuid

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa

from .policy import Refused

OAEP = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)


class Box:
    def __init__(self):
        self.id = str(uuid.uuid4())
        self._key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        spki = self._key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
        self.public = base64.b64encode(spki).decode()

    def open(self, sealed, lease):
        """Decrypt once. The text is bound to one lease, so it cannot be replayed into another session."""
        key, self._key = self._key, None
        if key is None:
            raise Refused("sealed-invalid")
        try:
            data = json.loads(key.decrypt(base64.b64decode(sealed, validate=True), OAEP))
            password = data["password"]
            if data["lease"] != lease or not isinstance(password, str) or not 1 <= len(password) <= 64:
                raise ValueError
            return password
        except Exception:
            raise Refused("sealed-invalid") from None


def seal(public, lease, password):
    """What the browser does with WebCrypto. Used by the tests."""
    key = serialization.load_der_public_key(base64.b64decode(public))
    return base64.b64encode(key.encrypt(json.dumps({"lease": lease, "password": password}).encode(), OAEP)).decode()
