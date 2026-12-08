import { chk, colorOpt, num, sel, tool, txt } from "./helpers";
import type { Tool } from "./types";

const image = (
  slug: string,
  name: string,
  tagline: string,
  summary: string,
  opts: Tool["options"] = [],
  extra: Partial<Tool> = {},
): Tool =>
  tool(slug, name, "images", {
    tagline,
    summary,
    keywords: [name.toLowerCase(), "image", "photo", "browser"],
    worksWith: ["image"],
    kind: "custom",
    ui: "image",
    options: opts,
    ...extra,
  });

export const imageTools: Tool[] = [
  image("image-compress", "Image Compressor", "Smaller JPG, PNG, WebP and AVIF with a live preview.",
    "Compress images in your browser with a quality slider and an optional maximum size. Nothing is uploaded.",
    [sel("format", "Output", "auto", [["auto", "Keep format"], ["jpeg", "JPEG"], ["webp", "WebP"], ["avif", "AVIF"]]), num("quality", "Quality", 80, { min: 10, max: 100 }), sel("max", "Max dimension", "0", [["0", "Original"], ["800", "800 px"], ["1280", "1280 px"], ["1920", "1920 px"], ["2560", "2560 px"], ["4096", "4096 px"]])],
    { keywords: ["compress image", "reduce image size", "optimize photo"] }),

  image("image-convert", "Image Converter", "PNG, JPEG, WebP and AVIF in one click.",
    "Convert images between PNG, JPEG, WebP and AVIF directly in the browser.",
    [sel("format", "Convert to", "png", [["png", "PNG"], ["jpeg", "JPEG"], ["webp", "WebP"], ["avif", "AVIF"]]), num("quality", "Quality", 90, { min: 10, max: 100 })],
    { keywords: ["convert image", "png to jpg", "webp converter"] }),

  image("image-resize", "Image Resizer", "Resize by pixels or percentage with an aspect lock.",
    "Resize images by exact pixels or a percentage, keeping the aspect ratio when you want to.",
    [num("width", "Width (px, 0 = auto)", 0), num("height", "Height (px, 0 = auto)", 0), num("percent", "Or scale %", 0, { min: 0, max: 400 }), chk("lock", "Keep aspect ratio", true)],
    { keywords: ["resize image", "scale image", "image dimensions"] }),

  image("image-crop", "Image Cropper", "Crop to a region and export.",
    "Crop an image to a chosen region and export the result at full quality.",
    [num("x", "Left %", 10, { min: 0, max: 100 }), num("y", "Top %", 10, { min: 0, max: 100 }), num("w", "Width %", 80, { min: 1, max: 100 }), num("h", "Height %", 80, { min: 1, max: 100 })],
    { keywords: ["crop image", "cut photo"] }),

  image("image-rotate", "Image Rotator", "Rotate and flip an image.",
    "Rotate an image by 90, 180 or 270 degrees, or flip it horizontally and vertically.",
    [sel("angle", "Rotate", "90", [["90", "90° clockwise"], ["180", "180°"], ["270", "270° clockwise"]]), chk("flipH", "Flip horizontally", false), chk("flipV", "Flip vertically", false)]),

  image("grayscale-image", "Grayscale Image", "Convert a photo to black and white.",
    "Turn any image into grayscale in the browser without uploading it."),

  image("invert-image", "Invert Colours", "Make a negative of an image.",
    "Invert the colours of an image to create a negative."),

  image("sepia-filter", "Sepia Filter", "Warm vintage brown tones.",
    "Apply a warm sepia tone to a photo, entirely on your device."),

  image("blur-image", "Blur Image", "Soften a photo or hide a background.",
    "Apply a Gaussian-style blur to an image with an adjustable radius.",
    [num("radius", "Blur radius (px)", 8, { min: 1, max: 60 })]),

  image("pixelate-image", "Pixelate Image", "Pixelate a photo or part of it.",
    "Pixelate an image into blocks for a retro look or to obscure detail.",
    [num("size", "Block size (px)", 12, { min: 2, max: 80 })]),

  image("image-watermark", "Image Watermark", "Stamp text across an image.",
    "Add a text watermark to an image with a position, size and opacity of your choosing.",
    [txt("text", "Watermark text", "kitforge"), sel("position", "Position", "br", [["br", "Bottom right"], ["bl", "Bottom left"], ["tr", "Top right"], ["tl", "Top left"], ["center", "Centre"]]), num("size", "Font size %", 5, { min: 1, max: 30 }), num("opacity", "Opacity %", 55, { min: 5, max: 100 })]),

  image("image-dimensions", "Image Dimensions", "Width, height, aspect ratio and megapixels.",
    "Inspect an image's width, height, aspect ratio, megapixels and file size.",
    [], { worksWith: ["image"], output: "info" } as Partial<Tool>),

  image("remove-metadata", "Remove Metadata", "Strip EXIF and GPS by re-encoding.",
    "Remove EXIF, GPS and camera metadata from a photo by re-encoding it locally.",
    [], { keywords: ["remove exif", "strip metadata", "gps"] }),

  image("images-to-pdf", "Images to PDF", "Combine images into a single PDF.",
    "Combine several images into one PDF, in the order you choose, with page size options.",
    [sel("page", "Page size", "a4", [["a4", "A4"], ["letter", "Letter"], ["fit", "Fit image"]]), sel("orient", "Orientation", "auto", [["auto", "Auto"], ["portrait", "Portrait"], ["landscape", "Landscape"]])],
    { worksWith: ["image", "pdf"], category: "pdf", also: ["images"], multi: true, keywords: ["jpg to pdf", "images to pdf"] } as Partial<Tool>),

  image("favicon-generator", "Favicon Generator", "A full icon set from one image.",
    "Generate favicon PNGs at 16, 32, 48, 180, 192 and 512 pixels, packaged as a ZIP.",
    [], { output: "zip" } as Partial<Tool>),

  image("image-split", "Image Splitter", "Cut an image into a grid of tiles.",
    "Split an image into a grid of tiles and download them together as a ZIP.",
    [num("rows", "Rows", 2, { min: 1, max: 10 }), num("cols", "Columns", 2, { min: 1, max: 10 })],
    { output: "zip" } as Partial<Tool>),

  image("color-extractor", "Colour Extractor", "Pull a palette out of a photo.",
    "Extract the dominant colours from an image as HEX values you can copy.",
    [num("count", "Colours", 6, { min: 2, max: 12 })],
    { output: "palette", worksWith: ["image", "color"] } as Partial<Tool>),

  image("image-to-base64", "Image to Base64", "Get a data URL for any image.",
    "Convert an image into a Base64 data URL ready to paste into CSS or HTML.",
    [], { output: "text", worksWith: ["image", "code"] } as Partial<Tool>),

  image("base64-to-image", "Base64 to Image", "Turn a data URL back into a file.",
    "Decode a Base64 data URL back into a downloadable image file.",
    [], { kind: "custom", ui: "base64image", worksWith: ["text", "image"] } as Partial<Tool>),

  image("photo-editor", "Photo Editor", "Crop, adjust and export in one workspace.",
    "A compact photo editor: brightness, contrast, saturation, filters, rotate and export — all local.",
    [num("brightness", "Brightness", 100, { min: 0, max: 200 }), num("contrast", "Contrast", 100, { min: 0, max: 200 }), num("saturate", "Saturation", 100, { min: 0, max: 200 }), sel("filter", "Look", "none", [["none", "Original"], ["mono", "Mono"], ["sepia", "Sepia"], ["warm", "Warm"], ["cool", "Cool"], ["noir", "Noir"]])],
    { keywords: ["photo editor", "image editor", "filters"] }),

  image("meme-generator", "Meme Generator", "Top and bottom text on any image.",
    "Add classic meme caption text to the top and bottom of an image, with a bold outlined font.",
    [txt("top", "Top text", ""), txt("bottom", "Bottom text", ""), num("size", "Text size %", 9, { min: 3, max: 20 })],
    { keywords: ["meme generator", "meme maker", "caption image"] }),

  image("duotone-image", "Duotone Image", "Two-colour tint from blacks to whites.",
    "Convert an image to a duotone: shadows become one colour and highlights another, the movie-poster look.",
    [colorOpt("shadow", "Shadow colour", "#111827"), colorOpt("highlight", "Highlight colour", "#f59e0b")],
    { keywords: ["duotone", "two tone image"] }),

  image("color-blind-simulator", "Colour Blindness Simulator", "See an image as common colour-vision types do.",
    "Simulate protanopia, deuteranopia, tritanopia and full colour blindness on any image to check designs are safe.",
    [sel("type", "Vision type", "deuteranopia", [["protanopia", "Protanopia (red-blind)"], ["deuteranopia", "Deuteranopia (green-blind)"], ["tritanopia", "Tritanopia (blue-blind)"], ["achromatopsia", "Achromatopsia (no colour)"]])],
    { keywords: ["color blindness", "colour blind simulator", "accessibility check"] }),

  image("sharpen-image", "Sharpen Image", "Increase edge contrast and perceived detail.",
    "Sharpen a photo with a convolution filter; raise the amount for softer or higher-resolution images.",
    [num("amount", "Strength", 0.8, { min: 0, max: 3, step: 0.1 })],
    { keywords: ["sharpen image", "enhance photo", "deblur"] }),

  image("vignette-image", "Vignette Effect", "Darken the edges to focus the centre.",
    "Add a photographic vignette that darkens the corners while keeping the middle untouched.",
    [num("strength", "Strength %", 55, { min: 5, max: 100 })],
    { keywords: ["vignette", "dark edges photo"] }),

  image("image-to-size", "Compress to KB", "Shrink an image to a target file size.",
    "Fit an image under a chosen size in KB (for uploads with limits) by searching quality, then dimensions, automatically.",
    [num("targetKb", "Target size (KB)", 200, { min: 10, max: 10000 }), sel("format", "Format", "jpeg", [["jpeg", "JPEG"], ["webp", "WebP"]])],
    { keywords: ["compress to 200kb", "image to kb", "reduce image size exact"] }),

  image("image-to-ascii", "Image to ASCII Art", "Turn a photo into text art.",
    "Convert any image into ASCII characters, width you choose — print it, paste it, frame it.",
    [num("width", "Width in characters", 100, { min: 10, max: 400 }), sel("charset", "Character set", "standard", [["standard", "Standard .:-=+*#%@"], ["blocks", "Blocks ░▒▓█"], ["minimal", "Minimal .:oO"]]), chk("invert", "Invert brightness", false)],
    { output: "text", keywords: ["ascii art", "image to text", "ascii image"] }),


  image("image-flip", "Flip Image", "Flip an image horizontally or vertically.",
    "Mirror an image left-to-right or top-to-bottom.",
    [sel("mode", "Direction", "horizontal", [["horizontal", "Horizontal"], ["vertical", "Vertical"], ["both", "Both"]])],
    { output: "file", keywords: ["flip image", "mirror image", "flip horizontal"] }),

  image("image-filters", "Image Filters", "Apply quick filters to a photo.",
    "Apply grayscale, sepia, blur, brightness and contrast filters to an image.",
    [sel("filter", "Filter", "grayscale", [["grayscale", "Grayscale"], ["sepia", "Sepia"], ["invert", "Invert"], ["warm", "Warm"], ["cool", "Cool"], ["dramatic", "Dramatic"]])],
    { output: "file", keywords: ["image filters", "photo filter", "filter image"] }),

  image("add-text-to-image", "Add Text to Image", "Write text on top of an image.",
    "Overlay a caption or label on an image and export it.",
    [txt("text", "Text", "Hello"), num("size", "Font size", 48, { min: 8, max: 200 }), colorOpt("color", "Color", "#ffffff"), sel("position", "Position", "bottom", [["bottom", "Bottom"], ["top", "Top"], ["center", "Center"]])],
    { output: "file", keywords: ["add text to image", "image caption", "text overlay"] }),

  image("image-metadata", "Image Metadata", "See image dimensions and file details.",
    "Inspect an image's dimensions, type and file size in the browser.",
    [],
    { output: "info", keywords: ["image metadata", "image info", "image details", "exif"] }),

  image("image-viewer", "Image Viewer", "Open and inspect an image.",
    "View an image and see its basic details in the browser.",
    [],
    { output: "info", keywords: ["image viewer", "view image", "open image"] }),
];
