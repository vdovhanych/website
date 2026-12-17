#!/bin/sh
# Print affected filenames only. ExifTool returns 2 if no files match -if.
set -eu
if [ "$#" -eq 0 ]; then
    set -- content static assets
fi

if exiftool -q -r -ext jpg -ext jpeg -ext png -ext webp -ext avif -ext heic -ext gif -ext tif -ext tiff \
    -if 'defined $GPSLatitude or defined $GPSLongitude or defined $GPSPosition' \
    -p '$Directory/$FileName' "$@"; then
    echo "Remove location metadata from the files listed above before committing." >&2
    exit 1
else
    status=$?
    [ "$status" -eq 2 ] || exit "$status"
fi
