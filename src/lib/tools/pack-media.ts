import { colorOpt, num, sel, tool } from "./helpers";
import type { Tool } from "./types";

const media = (
  slug: string,
  name: string,
  tagline: string,
  summary: string,
  worksWith: Tool["worksWith"],
  opts: Tool["options"] = [],
  extra: Partial<Tool> = {},
): Tool =>
  tool(slug, name, "media", {
    tagline,
    summary,
    keywords: [name.toLowerCase(), "audio", "video", "browser"],
    worksWith,
    kind: "custom",
    ui: "media",
    options: opts,
    ...extra,
  });

export const mediaTools: Tool[] = [
  media(
    "audio-info",
    "Audio Info",
    "Duration, channels, sample rate and bitrate for any audio file.",
    "Inspect an audio file locally: duration, channel count, sample rate, estimated bitrate and peak level.",
    ["audio"],
    [],
    { keywords: ["audio info", "mp3 info", "audio metadata", "bitrate"] },
  ),

  media(
    "video-info",
    "Video Info",
    "Duration, resolution and aspect ratio for any video file.",
    "Inspect a video file locally: duration, dimensions, aspect ratio and file size — without uploading it.",
    ["video"],
    [],
    { keywords: ["video info", "video metadata", "resolution", "dimensions"] },
  ),

  media(
    "video-thumbnail",
    "Video Thumbnail",
    "Pull a frame out of a video as an image.",
    "Seek to any moment in a video and save that frame as a PNG or JPEG image, at the original size or scaled down.",
    ["video"],
    [
      sel("mode", "Seek by", "seconds", [["seconds", "Seconds"], ["percent", "Percent of duration"]]),
      num("at", "Moment", 1, { min: 0, max: 86400, step: 0.1 }),
      sel("format", "Image format", "png", [["png", "PNG"], ["jpeg", "JPEG"]]),
      num("maxWidth", "Max width (0 = original)", 0, { min: 0, max: 3840 }),
    ],
    { output: "file", keywords: ["video thumbnail", "extract frame", "video to image", "screenshot video"] },
  ),

  media(
    "audio-trim",
    "Audio Trim",
    "Cut a section out of an audio file and save it as WAV.",
    "Trim an audio file between a start and end point in the browser and download the result as a WAV file. Nothing is uploaded.",
    ["audio"],
    [
      num("start", "Start (seconds)", 0, { min: 0, max: 86400, step: 0.1 }),
      num("end", "End (seconds, 0 = file end)", 0, { min: 0, max: 86400, step: 0.1 }),
    ],
    { output: "file", keywords: ["trim audio", "cut mp3", "audio cutter", "split audio"] },
  ),

  media(
    "audio-waveform",
    "Audio Waveform",
    "Turn audio into a waveform picture.",
    "Render the waveform of an audio file as a PNG image you can use in docs, slides or a player UI.",
    ["audio"],
    [
      num("width", "Width (px)", 1200, { min: 200, max: 4000 }),
      num("height", "Height (px)", 240, { min: 60, max: 1200 }),
      colorOpt("color", "Wave colour", "#ff4d00"),
      colorOpt("bg", "Background", "#141416"),
    ],
    { output: "file", keywords: ["waveform", "audio waveform image", "sound wave picture"] },
  ),

  media(
    "audio-speed",
    "Audio Speed Changer",
    "Faster or slower audio, saved as WAV.",
    "Change the speed of an audio file (0.25× to 4×) in the browser and download the result as WAV. Pitch follows the speed, like a tape deck.",
    ["audio"],
    [num("rate", "Speed", 1.25, { min: 0.25, max: 4, step: 0.05 })],
    { output: "file", keywords: ["audio speed", "change audio speed", "slow down audio", "sped up audio"] },
  ),

  media(
    "audio-reverse",
    "Audio Reverser",
    "Reverse an audio file sample by sample.",
    "Reverse the audio in a file sample by sample and save it as WAV — the exact opposite of playback.",
    ["audio"],
    [],
    { output: "file", keywords: ["audio reverse", "reverse audio", "backwards audio", "invert audio"] },
  ),

  media(
    "audio-volume",
    "Audio Volume Changer",
    "Lower or boost the volume of an audio file.",
    "Scale the volume of an audio file by a multiplier from 0 to 2 and save it as WAV.",
    ["audio"],
    [num("volume", "Volume", 0.8, { min: 0, max: 2, step: 0.05 })],
    { output: "file", keywords: ["audio volume", "change volume", "audio gain", "audio quieter", "audio louder"] },
  ),

  media(
    "audio-normalize",
    "Audio Normalizer",
    "Peak-normalise the audio to 0.9.",
    "Loudness-normalise an audio file so its peak hits a target level, and save it as WAV.",
    ["audio"],
    [],
    { output: "file", keywords: ["audio normalize", "audio normalise", "audio loudness", "audio peak normalize"] },
  ),

  media(
    "audio-mono",
    "Stereo to Mono",
    "Collapse stereo into one channel.",
    "Mix a stereo file down to a single mono channel and save it as WAV.",
    ["audio"],
    [],
    { output: "file", keywords: ["stereo to mono", "audio mono", "mono mix"] },
  ),


  media(
    "normalize-audio",
    "Normalize Audio",
    "Peak-normalise audio to a target level.",
    "Loudness-normalise an audio file so its peak hits a target level, and save it as WAV.",
    ["audio"],
    [],
    { output: "file", keywords: ["normalize audio", "audio normalize", "loudness"] },
  ),

  media(
    "stereo-to-mono",
    "Stereo to Mono (Alias)",
    "Collapse stereo into one channel.",
    "Mix a stereo file down to a single mono channel and save it as WAV.",
    ["audio"],
    [],
    { output: "file", keywords: ["stereo to mono", "mono", "audio channels"] },
  ),

  media(
    "reverse-audio",
    "Reverse Audio",
    "Play an audio file backwards.",
    "Reverse an audio file and export it as a WAV.",
    ["audio"],
    [],
    { output: "file", keywords: ["reverse audio", "audio reverse", "backwards"] },
  ),

  media(
    "audio-trimmer",
    "Audio Trimmer",
    "Cut audio to a start and end time.",
    "Trim an audio file by start and end time and export as WAV.",
    ["audio"],
    [num("start", "Start (seconds)", 0, { min: 0 }), num("end", "End (seconds, 0 = to end)", 0, { min: 0 })],
    { output: "file", keywords: ["audio trim", "trim audio", "cut audio"] },
  ),

  media(
    "audio-inspector",
    "Audio Inspector",
    "See audio format, duration and size.",
    "Inspect an audio file and report its duration, channels, sample rate and size.",
    ["audio"],
    [],
    { output: "text", keywords: ["audio info", "audio inspector", "audio metadata"] },
  ),

  media(
    "video-inspector",
    "Video Inspector",
    "See video dimensions, duration and size.",
    "Inspect a video file and report its duration, dimensions and size.",
    ["video"],
    [],
    { output: "text", keywords: ["video info", "video inspector", "video metadata"] },
  ),
];
