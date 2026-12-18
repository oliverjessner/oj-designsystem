# Original story media

`overview.svg` is an original neutral interface illustration. `sample.mp4` is an original silent eight-second animation of three horizontal bands; `sample.vtt` describes it. These development fixtures use the package's neutral palette and are covered by the repository MIT license. They are bundled into Storybook and used by browser tests, and are not part of the published library. Consumers supply their own media and captions.

Regenerate the clip with a local FFmpeg installation:

```sh
ffmpeg -f lavfi -i 'color=c=0x0f1114:s=480x270:r=12:d=8' -vf 'drawbox=x=40:y=55:w=400:h=32:color=0xb7c0cb:t=fill,drawbox=x=40:y=119:w=310:h=32:color=0x9ba5b1:t=fill,drawbox=x=40:y=183:w=220:h=32:color=0x687584:t=fill,fade=t=in:st=0:d=1,fade=t=out:st=7:d=1' -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart -y stories/assets/sample.mp4
```

## Product header fixtures

The small product logos are copied unchanged from Oliver Jessner's local app repositories: `pinefetch.png` from PineFetch `src/images/favicon.png`, `bulkpixel.png` from BulkPixel `src-tauri/icons/32x32.png`, and `no-bullshit-rss.png` from NO-BULLSHIT-RSS `public/images/logo/logo_small.png`. They demonstrate consumer-supplied branding in Storybook and are excluded from the published library.

The AboutPanel examples use higher-resolution, unchanged native icons in `about/`: BulkPixel and Pitchary `src-tauri/icons/128x128.png`, PineFetch `src-tauri/icons/icon.iconset/icon_128x128.png`, and NO-BULLSHIT-RSS `src-tauri/icons/icon.png`. These are development-only branding fixtures; the published component expects a consumer-supplied logo.

The Sidebar examples use Pitchary’s `public/favicon.svg` and NO-BULLSHIT-RSS’s `public/images/logo/logo_small.png` (here `rss-sidebar.png`), copied unchanged from the local apps for Storybook only.
