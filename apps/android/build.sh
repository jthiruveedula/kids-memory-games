#!/bin/sh
# Builds build/colouring-test.apk with the SDK's own tools. No Gradle, nothing downloaded.
# DEBUG=1 makes a debuggable build, so the page can be looked at from a computer.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
: "${JAVA_HOME:=/opt/homebrew/opt/openjdk@17}"
: "${ANDROID_HOME:=/opt/homebrew/share/android-commandlinetools}"
export JAVA_HOME
PATH="$JAVA_HOME/bin:$PATH"
tools="$ANDROID_HOME/build-tools/34.0.0"
jar="$ANDROID_HOME/platforms/android-34/android.jar"
out="$here/build"
work="$out/work"

# The version is the site's own, so it is set in one place only.
version=$(sed -n 's/.*name="version" content="\([0-9.]*\)".*/\1/p' "$root/coloring/index.html")
code=$(echo "$version" | awk -F. '{ print $1 * 10000 + $2 * 100 + $3 }')

# Only work/ is emptied. The signing key beside it must last, or an update cannot replace the app.
rm -rf "$work"
mkdir -p "$work/assets/www" "$work/res" "$work/gen" "$work/classes" "$work/dex"

# The pages, then the two Android-only files and the lines that load them.
node "$root/scripts/coloring-www.mjs" "$work/assets/www" > /dev/null
cp -R "$here/web" "$work/assets/www/__app"
page="$work/assets/www/coloring/index.html"
awk '/<script type="module"/ { print "  <link rel=\"stylesheet\" href=\"../__app/app.css\">"; print "  <script src=\"../__app/bridge.js\"></script>"; added = 1 }
     { print } END { exit !added }' "$page" > "$page.new"
mv "$page.new" "$page"

cp -R "$here/res/." "$work/res/"
mkdir -p "$work/res/drawable-nodpi"
cp "$root/images/icons/icon-512.png" "$work/res/drawable-nodpi/site_icon.png"

# Only DEBUG=1, so that a DEBUG left in the shell for something else cannot open a build up.
debug=
[ "${DEBUG:-}" != 1 ] || debug=--debug-mode

"$tools/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$tools/aapt2" link -o "$work/base.apk" -I "$jar" --manifest "$here/AndroidManifest.xml" -A "$work/assets" \
  --java "$work/gen" --min-sdk-version 29 --target-sdk-version 34 \
  --version-code "$code" --version-name "$version" $debug "$work/res.zip"
javac -Xlint:-options --release 11 -classpath "$jar" -d "$work/classes" \
  "$here"/src/app/whalecolouring/*.java "$work/gen/app/whalecolouring/R.java"
find "$work/classes" -name '*.class' -exec "$tools/d8" --release --lib "$jar" --min-api 29 --output "$work/dex" {} +
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"

# A throwaway key for test installs. It stays in build/, which git ignores.
key="$out/test-key.jks"
[ -f "$key" ] || keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias test \
  -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Colouring test' > /dev/null 2>&1
apk="$out/colouring-test.apk"
"$tools/apksigner" sign --ks "$key" --ks-pass pass:android --key-pass pass:android --out "$apk" "$work/aligned.apk"
"$tools/apksigner" verify "$apk"
rm -f "$apk.idsig"
echo "$apk  (version $version, code $code)"
