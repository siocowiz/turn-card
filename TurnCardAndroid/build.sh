#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
: "${ANDROID_JAR:?}" "${BUILD_TOOLS:?}" "${ECJ_JAR:?}" "${SIGNING_DIR:?}"
rm -rf build; mkdir -p build/classes build/dex
"$BUILD_TOOLS/aapt2" compile --dir res -o build/resources.zip
"$BUILD_TOOLS/aapt2" link -o build/base.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets build/resources.zip
java -jar "$ECJ_JAR" -proc:none -8 -nowarn -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d build/classes src/app/turncard/aid/*.java
mapfile -t files < <(find build/classes -name '*.class' | sort)
"$BUILD_TOOLS/d8" --release --lib "$ANDROID_JAR" --min-api 26 --output build/dex "${files[@]}"
(cd build/dex; zip -q ../base.apk classes.dex)
"$BUILD_TOOLS/zipalign" -p -f 4 build/base.apk build/aligned.apk
"$BUILD_TOOLS/apksigner" sign --ks "$SIGNING_DIR/turncard.p12" --ks-pass "file:$SIGNING_DIR/pass" --ks-key-alias turncard --out "build/Turn-Card-v$VERSION.apk" build/aligned.apk
"$BUILD_TOOLS/apksigner" verify --verbose "build/Turn-Card-v$VERSION.apk"
"$BUILD_TOOLS/zipalign" -c 4 "build/Turn-Card-v$VERSION.apk"
