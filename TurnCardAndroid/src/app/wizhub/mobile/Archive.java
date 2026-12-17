package app.wizhub.mobile;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.nio.ByteBuffer;
import java.security.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Portable passphrase encryption for data-only exports. Side Note seals its own media. */
final class Archive {
  static byte[] crypt(boolean seal, byte[] data, char[] pass, String app) throws Exception {
    byte[] salt = new byte[16], nonce = new byte[12];
    if (seal) {
      SecureRandom random = new SecureRandom();
      random.nextBytes(salt);
      random.nextBytes(nonce);
    } else {
      ByteBuffer input = ByteBuffer.wrap(data);
      if (input.remaining() < 48 || input.getInt() != 0x57485a31)
        throw new GeneralSecurityException();
      input.get(salt).get(nonce);
    }
    PBEKeySpec spec = new PBEKeySpec(pass, salt, 600000, 256);
    Arrays.fill(pass, '\0');
    try {
      SecretKeyFactory factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
      SecretKey key = new SecretKeySpec(factory.generateSecret(spec).getEncoded(), "AES");
      Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
      aes.init(
          seal ? Cipher.ENCRYPT_MODE : Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, nonce));
      aes.updateAAD(("wizhub-v1/" + app).getBytes(UTF_8));
      if (!seal) return aes.doFinal(data, 32, data.length - 32);
      byte[] ciphertext = aes.doFinal(data);
      return ByteBuffer.allocate(ciphertext.length + 32)
          .putInt(0x57485a31)
          .put(salt)
          .put(nonce)
          .put(ciphertext)
          .array();
    } finally {
      spec.clearPassword();
    }
  }
}
