# Technical verification

## Media engine
Tests use actual FFmpeg.wasm 0.12.10 bytes fetched from the pinned CDN in a Worker-like Node VM. Outputs were checked with ffprobe.

```text
PASS video-converter webm 118431 bytes 4.020000 vp8,vorbis
PASS video-converter mp4 162027 bytes 4.017007 h264,aac
PASS video-converter avi 222504 bytes 4.066667 mpeg4,mp3
PASS video-converter mov 162078 bytes 4.017007 h264,aac
PASS video-converter mkv 161649 bytes 4.040000 h264,aac
PASS trim-video mp4 85159 bytes 2.000000 h264,aac
PASS cut-video mp4 129451 bytes 3.017007 h264,aac
PASS merge-video mp4 366160 bytes 8.000000 h264,aac
PASS compress-video mp4 124940 bytes 4.017007 h264,aac
PASS crop-video mp4 148867 bytes 4.017007 h264,aac
PASS resize-video mp4 251345 bytes 4.017007 h264,aac
PASS rotate-video mp4 157888 bytes 4.017007 h264,aac
PASS mute-video mp4 52354 bytes 4.000000 h264
PASS video-speed mp4 96229 bytes 2.133333 h264,aac
PASS reverse-video mp4 166039 bytes 4.017007 h264,aac
PASS video-to-audio mp3 65348 bytes 4.048980 mp3
PASS video-to-gif gif 129275 bytes 2.000000 gif
PASS gif-to-video mp4 39557 bytes 2.000000 h264
PASS video-frame png 15654 bytes  png
PASS video-watermark mp4 131543 bytes 4.017007 h264,aac
PASS video-filters mp4 114983 bytes 4.017007 h264,aac
PASS video-add-audio mp4 153548 bytes 4.000000 h264,aac
PASS media-info json 3379 bytes 4.000000 h264,aac
PASS audio-converter mp3 48945 bytes 3.030204 mp3
PASS audio-converter aac 47894 bytes 3.178445 aac
PASS audio-converter ogg 13618 bytes 3.000000 vorbis
PASS audio-converter flac 46499 bytes 3.000000 flac
PASS trim-audio wav 132378 bytes 1.500000 pcm_s16le
PASS merge-audio mp3 97010 bytes 6.034286 mp3
PASS audio-volume mp3 48945 bytes 3.030204 mp3
PASS audio-speed mp3 33062 bytes 2.037551 mp3
PASS audio-normalize mp3 48813 bytes 3.024000 mp3
PASS reverse-audio wav 264678 bytes 3.000000 pcm_s16le
PASS audio-fade wav 264678 bytes 3.000000 pcm_s16le
SUMMARY 34 passed 0 failed

```

## Chromium browser
Search, favorites, themes, RTL, mobile overflow, browser media export with cached CDN copies:

```text
home tiles 66 title Pink PDF Plus — Free PDF, Video, Image & Audio Tools
search results 1
arabic direction rtl
mobile horizontal overflow False
word counter Words: 4
Characters: 26
Characters without spaces: 23
Lines: 1
Estimated reading time: 0.0 min
PASS image-rotate test-image-rotate.png 563
PASS pdf-page-numbers test-pdf-page-numbers.pdf 6218
PASS video-converter test-video-converter.webm 118431
JS errors []

```

Additional new image, PDF and smart tools (real downloadable results):

```text
PASS word-counter browser-word-counter.txt 94
PASS case-converter browser-case-converter.txt 11
PASS json-formatter browser-json-formatter.json 12
PASS csv-to-json browser-csv-to-json.json 59
PASS base64-tool browser-base64-tool.txt 16
PASS url-encoder browser-url-encoder.txt 23
PASS hash-generator browser-hash-generator.txt 64
PASS password-generator [random password not logged] 24 characters
PASS duplicate-lines browser-duplicate-lines.txt 3
PASS unix-timestamp browser-unix-timestamp.txt 101
PASS image-rotate browser-test-image-rotate.png 563
PASS image-flip browser-test-image-flip.png 526
PASS image-filter browser-test-image-filter.png 530
PASS image-watermark browser-test-image-watermark.png 3652
PASS image-pixelate browser-test-image-pixelate.png 518
PASS image-color-key browser-test-image-color-key.png 545
PASS image-color-picker browser-color.txt 54
PASS pdf-page-numbers browser-test-pdf-page-numbers.pdf 6220
PASS pdf-watermark browser-test-pdf-watermark.pdf 6345
PASS pdf-remove-pages browser-test-pdf-remove-pages.pdf 5389
PASS pdf-reorder-pages browser-test-pdf-reorder-pages.pdf 5375
PASS pdf-metadata browser-test-pdf-metadata.json 638
LEGACY 17 original tool pages loaded
SUMMARY 22 passed 0 failed []

```

## Static validation
HTML pages 156 internal+external links checked 6577 sitemap URLs 153 errors 0

Limitations: local browser tests used cached copies of exact external libraries. Legacy pages were smoke-tested, not all conversion branches. No production deploy, live PayPal, mobile hardware or Google approval was tested.

Final desktop (1440px and 1024px), mobile (390px) layout checks, RTL pages, and original hash-route redirect passed. Screenshots are in docs/previews/.
