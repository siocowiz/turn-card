#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
: "${ANDROID_JAR:?}" "${BUILD_TOOLS:?}" "${ECJ_JAR:?}" "${SIGNING_DIR:?}"
mkdir -p build; builddir=$(mktemp -d build/run.XXXXXXXX); mkdir -p "$builddir"/{classes,dex}
python3 -B assemble.py "$builddir/assets"
"$BUILD_TOOLS/aapt2" compile --dir res -o $builddir/resources.zip
"$BUILD_TOOLS/aapt2" link -o $builddir/base.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A "$builddir/assets" $builddir/resources.zip
java -jar "$ECJ_JAR" -proc:none -8 -nowarn -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d $builddir/classes src/app/turncard/aid/*.java src/app/wizhub/mobile/*.java
mapfile -t files < <(find $builddir/classes -name '*.class' | sort)
"$BUILD_TOOLS/d8" --release --lib "$ANDROID_JAR" --min-api 26 --output $builddir/dex "${files[@]}"
(cd $builddir/dex; zip -q ../base.apk classes.dex)
"$BUILD_TOOLS/zipalign" -p -f 4 $builddir/base.apk $builddir/aligned.apk
testFile="build/Turn-Card-v$VERSION-TEST.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$SIGNING_DIR/turncard.p12" --ks-pass "file:$SIGNING_DIR/pass" --ks-key-alias turncard --out "$builddir/signed.apk" "$builddir/aligned.apk"
cert=$("$BUILD_TOOLS/apksigner" verify --print-certs "$builddir/signed.apk" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p')
if [ "$cert" != "f77e20ec7ea1968091d80e719331629460e8b88e0ae7c1fb63b7f0862ba357fb" ]; then
  echo "Signing certificate differs from the published Turn Card edition. Release blocked." >&2
  exit 1
fi
cp "$builddir/signed.apk" "$testFile"
"$BUILD_TOOLS/zipalign" -c 4 "$testFile"
releaseFile="build/Turn-Card-v$VERSION-unsigned.apk"
"$BUILD_TOOLS/aapt2" link -o "$builddir/production.apk" -I "$ANDROID_JAR" --manifest AndroidManifest-release.xml -A "$builddir/assets" "$builddir/resources.zip"
(cd "$builddir/dex"; zip -q ../production.apk classes.dex)
"$BUILD_TOOLS/zipalign" -p -f 4 "$builddir/production.apk" "$releaseFile"
"$BUILD_TOOLS/zipalign" -c 4 "$releaseFile"
