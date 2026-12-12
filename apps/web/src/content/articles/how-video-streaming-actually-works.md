---
title: "How Video Streaming Actually Works"
description: "What happens when we press play? A closer look at video compression, adaptive streaming, buffering and the infrastructure behind everyday video playback."
publishedAt: 2026-12-12T17:45:23.637Z
category: "Systems Engineering"
tags: ["design-systems"]
featured: true
---

I find it interesting how little we think about what happens when we watch a video on the internet.

You press play and the video starts. You leave your house, your phone switches from Wi-Fi to mobile data, and the video continues playing. Sometimes the quality drops, but you rarely have to do anything about it. You can even skip to a part of the video your device hasn’t downloaded yet.

We’ve become so accustomed to this experience that it’s easy to forget how difficult it is to achieve.

The internet is unpredictable. Connections slow down, devices disconnect, and available bandwidth changes constantly. Video, on the other hand, needs to be displayed at a fairly consistent rate.

I wanted to explore how these two things work together, starting with what a video actually is and working our way towards the infrastructure that delivers it.

## What exactly is a video?

At its simplest, a video is a sequence of images displayed quickly enough to create the appearance of motion. A video running at 30 frames per second contains 30 pictures for every second of footage.

Something becomes apparent when you start calculating how much information those pictures contain.

Consider a one-minute video with a resolution of 1920 × 1080, running at 30 frames per second. If we represent each pixel using three bytes of RGB colour information, we get:

```text
1920 × 1080 × 3 × 30 × 60
= 11,197,440,000 bytes
≈ 11.2 GB
```

That’s roughly 11.2 GB for a single minute of uncompressed video, without even considering audio. An hour would require around 672 GB.

Of course, the videos recorded by our phones are nowhere near this size. Most cameras compress footage before saving it. But the calculation gives us an idea of how much information we’re dealing with and why compression is such an important part of video infrastructure.

## Taking advantage of repetition

If you’ve ever recorded yourself speaking in front of a wall, you’ve probably noticed that most of the scene remains unchanged throughout the recording. Your face moves, perhaps your hands move, but the background is largely the same.

Storing that background from scratch in every frame would be wasteful.

Video encoders take advantage of similarities within pictures and between pictures. They can predict parts of a picture using information from other pictures, then encode the information needed to reconstruct the result.

They also use mathematical transformations and quantization to reduce the precision of certain information. This is where some of the quality loss in lossy video compression comes from.

One way to understand this process is through three common types of coded pictures.

<figure class="MediaScroller">
  <img src="https://cdn.dawit.dev/notes/2026-12/c44402da-d939-416a-ab9d-070ec640587e.png" alt="An I-picture encoded without referring to other pictures" />
  <img src="https://cdn.dawit.dev/notes/2026-12/3eaea00a-edcd-4066-98f4-faa3689e3185.png" alt="A P-picture using previously decoded reference pictures" />
  <img src="https://cdn.dawit.dev/notes/2026-12/afbd34b6-a86c-4054-8745-f8f1395b5266.png" alt="A B-picture using references from different positions in the video sequence" />
</figure>

An I-picture is coded without referring to other pictures. A P-picture can use previously decoded reference pictures to predict its contents. A B-picture can use references from earlier and later positions in presentation order.

This is a simplified explanation of what modern codecs do. Much of the actual prediction happens at the block level, and the relationships between pictures can become quite sophisticated.

Now let’s return to our one-minute video. If we encode it at an average video bitrate of 5 Mbps, the calculation becomes:

```text
5,000,000 × 60 ÷ 8
= 37,500,000 bytes
= 37.5 MB
```

We’ve gone from approximately 11.2 GB to 37.5 MB, a reduction of around 99.67%.

That doesn’t mean we can achieve this compression ratio with every video, nor does it mean that the reconstructed pictures are mathematically identical to the originals. The result depends on the content, codec, encoder settings and acceptable quality loss.

Still, it illustrates why compressed video is practical to distribute over the internet.

## A small distinction about MP4

Something worth clarifying before going further is the difference between a codec and a container.

H.264, HEVC, VP9 and AV1 are video codecs. They define how video information is represented and decoded.

MP4, MOV and WebM are containers. They organize encoded media together with timestamps, track information and other metadata.

An MP4 file could contain H.264 video and AAC audio. Another MP4 file could contain HEVC video. Looking at the file extension alone doesn’t tell us which codec was used.

This distinction becomes particularly useful when processing video.

If we only need to change the container, we might be able to copy the encoded tracks into another container without re-encoding them. This is called remuxing.

Transcoding, on the other hand, generally involves decoding and encoding the media again. It requires considerably more computation.

Understanding when we actually need to transcode something can save a surprising amount of processing time.

## Why not simply host the video file?

For a long time, I thought of internet video delivery primarily as serving an MP4 file from a server. And to be fair, that approach works for plenty of applications.

A browser can begin playing a suitably prepared MP4 before the entire file has downloaded. HTTP range requests also allow a player to retrieve specific portions of a file, which can help with seeking.

If you’re building a small website with a few videos, this might be all you need.

Things become more complicated when people start watching under very different conditions.

Someone watching on a television with a fibre connection can comfortably receive a high-bitrate video. Someone watching the same video on a phone with poor mobile coverage might struggle to keep up.

We could encode everything at a lower bitrate, but that would unnecessarily reduce quality for people with good connections.

A more useful approach is to provide several versions of the same video and allow the player to choose between them.

## One video becomes several

When a video is uploaded to a streaming platform, it can be passed to a processing worker that generates multiple versions of the original footage.

These versions are commonly called renditions.

A fairly straightforward bitrate ladder might look something like this:

| Resolution | Average video bitrate |
| --- | --- |
| 360p | 600 Kbps |
| 480p | 1 Mbps |
| 720p | 2.5 Mbps |
| 1080p | 5 Mbps |
| 2160p | 15 Mbps |

These numbers are illustrative. In practice, choosing a bitrate is more complicated than choosing a resolution.

Consider a football match and a screen recording of someone writing code. Both might have a resolution of 1920 × 1080, but their visual complexity is quite different.

The football match contains rapid movement, changing camera angles, spectators and a considerable amount of fine detail. A recording of a code editor might contain long stretches where very little changes.

The two videos don’t necessarily require the same bitrate to achieve comparable visual quality.

Some encoding systems therefore analyse individual videos and adapt their encoding configurations according to the content.

There’s also a cost associated with producing every rendition. Each additional version requires encoding computation and storage. Generating a 4K rendition from a low-resolution source, for instance, would introduce additional costs without recovering the detail that was never captured.

A useful bitrate ladder is one that provides meaningful playback alternatives for the source and its intended audience.

## Breaking the video into pieces

Having multiple versions of a video is useful, but there’s still a problem. How does the player switch between them without starting the entire download again?

This is where segmentation comes in.

Rather than delivering each rendition as one large file, we can divide it into smaller media segments. Imagine a twelve-second video divided into three four-second segments:

```text
segment_000.ts    00:00 to 00:04
segment_001.ts    00:04 to 00:08
segment_002.ts    00:08 to 00:12
```

A ten-minute video packaged this way would contain approximately 150 segments per rendition.

The player can request the first few segments, begin playback and continue retrieving subsequent segments while the video is playing.

If you stop watching after twenty seconds, the player doesn’t necessarily need to download the remaining footage. If you skip to the middle, it can request the relevant segments instead.

More importantly, the player can switch between compatible renditions at appropriate switching points.

Doing this reliably requires some coordination during encoding. Corresponding renditions need aligned switching points, and the placement of keyframes matters. Depending on the packaging format, the player might also need initialization information before decoding a segment.

Segment duration introduces its own trade-offs. Shorter segments allow more frequent playback decisions but increase request frequency. Longer segments reduce some of that overhead but can make certain changes less responsive.

Four seconds is simply the duration we’ll use for the examples in this article.

## A video described by a text file

One of my favourite things about HTTP-based streaming is how much of it can be built on top of ordinary web infrastructure.

HLS, which stands for HTTP Live Streaming, uses playlists to describe the available media.

When a player opens an HLS stream, one of the first things it might receive is a small text file containing something like this:

```text
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360
360p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080
1080p/index.m3u8
```

This is a multivariant playlist, sometimes called a master playlist. It describes the available variants and provides information that helps the player choose between them.

The bandwidth values in this example are hypothetical. In a real HLS playlist, the `BANDWIDTH` attribute needs to describe the peak segment bitrate of the playable variant, including applicable audio. Production playlists also include appropriate metadata about codecs and other playback requirements.

Once the player chooses a variant, it retrieves another playlist.

```text
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXTINF:4.0,
segment_000.ts
#EXTINF:4.0,
segment_001.ts
#EXTINF:4.0,
segment_002.ts
#EXT-X-ENDLIST
```

This is the media playlist. Unlike the multivariant playlist, it describes the actual media segments.

Each `EXTINF` entry specifies a segment’s duration, followed by the URI from which it can be retrieved. The final `EXT-X-ENDLIST` indicates that no more segments will be added.

If we looked at how a small HLS video might be organized in storage, we could see something like this:

```tree
video/
├── master.m3u8
├── 360p/
│   ├── index.m3u8
│   ├── segment_000.ts
│   ├── segment_001.ts
│   └── segment_002.ts
├── 720p/
│   ├── index.m3u8
│   ├── segment_000.ts
│   ├── segment_001.ts
│   └── segment_002.ts
└── 1080p/
    ├── index.m3u8
    ├── segment_000.ts
    ├── segment_001.ts
    └── segment_002.ts
```

Each directory contains a different version of the same footage.

HLS also supports fragmented MP4 instead of MPEG transport stream files. Another widely used approach, MPEG-DASH, uses an XML manifest called an MPD to describe its media.

The interesting part is that playlists and segments can be delivered using regular HTTP requests. We can use much of the infrastructure that already exists for serving files, including object storage and content delivery networks.

## How the player chooses a quality

So far, we’ve prepared several versions of a video and made them available through playlists. But we haven’t decided which version a viewer should receive.

That’s largely the responsibility of the player.

Adaptive bitrate streaming, usually abbreviated as ABR, allows a player to select between available renditions based on changing playback conditions.

Suppose you’re watching a video over a connection with an available throughput of 8 Mbps. The player might choose a 1080p rendition encoded at 5 Mbps.

You leave the house and your phone switches to mobile data. Available throughput falls to 1.5 Mbps.

Continuing to download the 5 Mbps rendition would eventually cause playback to stall. The player can instead request upcoming segments from a lower-bitrate rendition.

When your connection improves, the player can gradually increase the quality again.

It’s worth looking at the arithmetic behind this decision.

A four-second segment encoded at an average bitrate of 5 Mbps contains approximately 20 megabits of video data.

```text
4 seconds × 5 Mbps = 20 megabits
```

On a connection delivering 2 Mbps, downloading that segment would take around ten seconds.

```text
20 megabits ÷ 2 Mbps = 10 seconds
```

We’re spending ten seconds downloading something that will be consumed in four seconds.

Even if the player has some media buffered, it cannot sustain this behaviour indefinitely.

Now consider a rendition encoded at 1 Mbps.

```text
4 seconds × 1 Mbps = 4 megabits
4 megabits ÷ 2 Mbps = 2 seconds
```

We can now download approximately four seconds of video in two seconds, ignoring audio, protocol overhead and network variability. This gives the player an opportunity to replenish its buffer.

Actual ABR algorithms are considerably more sophisticated than comparing two numbers. They often use multiple throughput observations, buffer levels and other playback constraints. They also try to avoid constantly switching between qualities, which can be distracting.

Sometimes the player deliberately chooses a lower quality even when a higher one appears achievable. Leaving some margin is useful when network conditions are uncertain.

## The buffer

The reason a video doesn’t immediately stop when your internet connection briefly disappears is that your device has usually downloaded some media ahead of your current playback position.

Suppose you’re watching second 20 of a video, but the player already has contiguous playable media through second 32.

If the network stops delivering data, you still have approximately twelve seconds of video available.

During those twelve seconds, the player can attempt to recover the connection or adjust its download strategy. If it fails to obtain additional media before the buffer is exhausted, playback stalls.

You might wonder why we don’t simply buffer as much video as possible.

Imagine opening a thirty-minute video, watching for ten seconds and then closing the application. If the player had already downloaded the entire thing, most of that bandwidth would have been wasted.

This becomes especially relevant in applications with short-form videos, where users frequently move from one video to another.

Prefetching can make the next video start almost immediately, but aggressive prefetching can also generate a considerable amount of unnecessary traffic.

Buffer management is therefore a balance between reliable playback, startup performance and resource consumption. The appropriate strategy depends on how people actually use the application.

## Getting the video closer to the viewer

Up to this point, we’ve mostly considered what happens to the video and what the player does with it. There’s another part of the system worth exploring: how the media travels between them.

Imagine storing all your videos on a server in London.

Every viewer in Ethiopia, Japan or Brazil needs to communicate with that server whenever they request a segment.

This might be acceptable when there are relatively few viewers. But once a video becomes popular, the origin server may receive thousands of requests for identical pieces of media.

A content delivery network, or CDN, helps avoid some of this repeated work.

CDNs operate distributed caching infrastructure. When a viewer requests a video segment, an edge server can check whether it already has a usable copy.

If it does, the edge serves that copy. This is a cache hit.

If it doesn’t, the edge retrieves the segment from an upstream cache or the origin. This is a cache miss.

Subsequent requests may then be served from the cached copy.

The edge that handles a request isn’t necessarily the geographically closest server. Network routing, provider configuration and other conditions influence where traffic goes.

An important detail that sometimes gets overlooked is that caching doesn’t eliminate delivery bandwidth. If a viewer watches one gigabyte of video, roughly one gigabyte of media still needs to reach their device.

What caching can reduce is the amount of repeated work and traffic reaching the origin.

Private media introduces another consideration. We need to make sure that a cached video segment cannot be retrieved by someone who isn’t authorized to watch it.

Authorization, signed URLs and cache policies need to be designed together. A storage bucket containing private videos shouldn’t simply be made publicly accessible for the sake of easier delivery.

## Putting the infrastructure together

If I were building a small video-on-demand service, I would start by separating the application’s responsibilities from the actual movement of video data.

The application needs to know who uploaded a video, who can watch it, whether processing has completed and where the media is stored.

It doesn’t necessarily need to receive and transmit every byte of that video.

A possible upload lifecycle would look like this:

```text
Client requests an upload session
         ↓
API generates a temporary upload URL
         ↓
Client uploads directly to object storage
         ↓
Server verifies the completed upload
         ↓
Background worker processes the video
         ↓
Renditions and playlists are stored
         ↓
Video becomes available for playback
```

The processing happens asynchronously. A user shouldn’t have to keep an HTTP request open while the server spends several minutes encoding a video.

The database can maintain the processing state of each asset so that the application knows what to display.

A video might be uploading, processing, ready or failed. Failed processing jobs can be retried when appropriate, without requiring the user to upload the original file again.

For an initial implementation, the components could be quite ordinary:

| Responsibility | Example technology |
| --- | --- |
| Application API | Go or TypeScript |
| Metadata | PostgreSQL |
| Background processing | RabbitMQ or a database-backed queue |
| Video encoding | FFmpeg |
| Object storage | Amazon S3 or Cloudflare R2 |
| Delivery | A suitable CDN |
| iOS playback | AVPlayer |
| Android playback | Media3 ExoPlayer |
| Web playback | hls.js or native HLS |

These are examples rather than requirements. There are several ways to implement each responsibility.

A single processing worker might be enough for an early product. We can introduce additional workers when processing demand increases, rather than designing a complicated distributed encoding system before we understand the workload.

On the playback side, the application authorizes the viewer and provides access to the stream. The player then retrieves the playlists and media through the delivery layer.

This separation is useful because the application API and media infrastructure have very different workloads. They don’t necessarily need to scale together.

## Trying it with FFmpeg

Reading about video segmentation is one thing. Generating a stream yourself makes the process much easier to understand.

We’ll use FFmpeg to convert a local video into a basic HLS stream.

With FFmpeg installed and an `input.mp4` file in the current directory, create an output directory:

```bash
mkdir -p output
```

Then run:

```bash
ffmpeg -i input.mp4 \
  -c:v libx264 -pix_fmt yuv420p \
  -c:a aac \
  -r 30 -g 120 -keyint_min 120 \
  -sc_threshold 0 -flags +cgop \
  -hls_time 4 \
  -hls_playlist_type vod \
  -hls_flags independent_segments \
  -hls_segment_filename 'output/segment_%03d.ts' \
  output/index.m3u8
```

There are a few options worth understanding.

We’re using H.264 for video and AAC for audio. The output frame rate is set to 30 fps, and the GOP size is targeted at 120 frames.

At 30 fps, 120 frames correspond to four seconds. Together with the other encoder settings, this helps produce segment boundaries around our desired four-second intervals.

The HLS muxer generates the playlist and individual media segments.

When this command was tested using a generated nine-second video with audio, the output looked like this:

```tree
output/
├── index.m3u8
├── segment_000.ts
├── segment_001.ts
└── segment_002.ts
```

The first two segments were four seconds long, and the final segment was one second long. FFprobe confirmed a total duration of nine seconds.

You can read the generated playlist directly:

```bash
cat output/index.m3u8
```

Or inspect the stream using FFprobe:

```bash
ffprobe output/index.m3u8
```

To serve the generated files locally, Python’s built-in HTTP server is sufficient for this experiment:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

In another terminal, try opening the stream with FFplay:

```bash
ffplay http://127.0.0.1:8000/output/index.m3u8
```

You now have a basic video-on-demand stream delivered over HTTP.

Some browsers don’t support HLS natively, so a web implementation may require a player library such as hls.js.

We’ve only generated one rendition here. To experiment with adaptive bitrate streaming, the next step would be generating several compatible renditions and creating a multivariant playlist that describes them.

A production implementation would also need to handle malformed uploads, processing failures, resource limits, permissions and monitoring. But this small experiment demonstrates the underlying delivery mechanism without requiring an elaborate infrastructure setup.

## The cost of moving video

Something I think deserves more attention when discussing video infrastructure is the relationship between engineering decisions and operating costs.

Suppose 1,000 people are simultaneously watching videos at an average total media bitrate of 2.5 Mbps.

The aggregate delivery rate is:

```text
1,000 × 2.5 Mbps
= 2.5 Gbps
```

If those viewers continue watching for an hour, the delivered media amounts to:

```text
2.5 Gbps × 3,600 ÷ 8
= 1.125 TB
```

That’s more than a terabyte in a single hour, excluding network overhead.

Here’s how the numbers change at different average bitrates:

| Bitrate | One viewing hour | 1,000 viewing hours |
| --- | --- | --- |
| 600 Kbps | 270 MB | 270 GB |
| 1 Mbps | 450 MB | 450 GB |
| 2.5 Mbps | 1.125 GB | 1.125 TB |
| 5 Mbps | 2.25 GB | 2.25 TB |
| 15 Mbps | 6.75 GB | 6.75 TB |

These calculations use decimal storage units.

Reducing the average delivered bitrate from 5 Mbps to 2.5 Mbps cuts the amount of media transferred in half for the same viewing duration.

If we can achieve that reduction without a noticeable decrease in perceived quality, the improvement becomes increasingly valuable as the number of views grows.

It’s also important to distinguish registered users from actual viewers.

Knowing that an application has 100,000 accounts tells us very little about its video infrastructure requirements. We need to understand how many people watch videos, how long they watch, which renditions they receive and how frequently new media is uploaded.

For a hypothetical application with 100,000 registered users, suppose each daily viewer watches fifteen minutes of video at an average total bitrate of 2.5 Mbps.

| Daily viewers | Daily media delivery |
| --- | --- |
| 1,000 | 281.25 GB |
| 10,000 | 2.8125 TB |
| 25,000 | 7.03125 TB |
| 100,000 | 28.125 TB |

These aren’t actual engagement statistics. They’re simply examples showing how the same number of registered accounts can result in very different infrastructure workloads.

Delivery is also only part of the cost. We need to account for encoding computation, storing original files and generated renditions, processing failures, storage requests and content retention.

Sometimes spending more computation on encoding is worthwhile because the resulting video will be watched thousands of times. Other times, generating additional renditions for rarely watched content might not justify the expense.

I think this is where building video infrastructure becomes particularly interesting. The appropriate optimization depends as much on user behaviour as it does on the technology.

## What about live streaming?

Everything we’ve discussed so far assumes that the original video already exists. This gives us the opportunity to process it before anyone watches it.

Live streaming doesn’t have that luxury.

A live encoder receives footage while the event is happening. As new media becomes available, the streaming system publishes it and updates the information that players use to retrieve it.

The viewer is therefore watching something that is still being produced.

Some delay is unavoidable. Footage needs to be captured, encoded, packaged, transferred, buffered and decoded before it can appear on the screen.

Low-Latency HLS reduces some of these delays by making smaller portions of media available sooner and improving how players discover newly available content.

The acceptable amount of delay depends on the application.

For a football broadcast, a few seconds of delay might be perfectly acceptable. For a conversation between two people, that same delay would make communication frustrating.

Technologies such as WebRTC are designed for highly interactive communication, while HLS and DASH are commonly used for adaptive HTTP-based media delivery.

They’re solving related problems, but the requirements are different enough to influence the architecture considerably.

## How do we know if the system works well?

A streaming service can have excellent server uptime and still provide a terrible viewing experience.

The API might respond quickly. The storage service might be healthy. The CDN might successfully serve every requested segment.

But if the player takes too long to start or repeatedly runs out of buffered media, those infrastructure measurements don’t tell the whole story.

Some useful measurements include:

| Metric | What it tells us |
| --- | --- |
| Time to first frame | How long viewers wait for playback |
| Startup failure rate | How often videos fail to begin playing |
| Rebuffering ratio | How much session time is spent stalled |
| Delivered bitrate | The bitrate of media selected for playback |
| Quality switches | How frequently playback changes quality |
| Processing time | How long uploads take to become playable |
| Cache hit ratio | How effectively cached content is reused |
| Cost per viewing hour | The cost of supporting actual consumption |

These measurements need consistent definitions. For instance, a rebuffering ratio isn’t particularly useful if different clients disagree about what counts as a stall or which duration should be used as the denominator.

Collecting measurements from the player is particularly important because server-side request logs cannot fully describe what someone experienced on their device.

An average startup time might look excellent while hiding problems affecting a specific device model or mobile network.

Looking at the experience across different conditions, while respecting user privacy, helps identify problems that infrastructure dashboards alone might miss.

## Closing thoughts

Working through how video streaming operates has given me a greater appreciation for something I use almost every day.

What initially appears to be a straightforward file transfer turns out to involve compression algorithms, background processing, distributed caching, network estimation, scheduling and careful management of limited resources.

What’s particularly interesting is how these parts influence each other. An encoding decision affects storage and delivery costs. Segment duration affects how quickly a player can respond to changing conditions. Buffer management affects both playback reliability and unnecessary network usage.

None of these decisions exists in isolation.

There are certainly more details to explore, from hardware-accelerated encoding and content-aware bitrate ladders to DRM, low-latency delivery and the internals of video decoders. Each could easily become an article of its own.

For now, the next time a video continues playing while your internet connection changes, you’ll have a better idea of what’s happening behind the screen.

I think that’s a pretty remarkable piece of engineering.

## Further reading

* RFC 8216: HTTP Live Streaming
* Apple: HTTP Live Streaming
* Apple: HLS authoring specification
* MDN: Video processing concepts
* FFmpeg: HLS muxer documentation
* Apple: Low-Latency HLS
* RFC 9317: Operational Considerations for Streaming Media
