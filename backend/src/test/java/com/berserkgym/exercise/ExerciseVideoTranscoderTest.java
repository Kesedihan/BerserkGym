package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class ExerciseVideoTranscoderTest {

    @Test
    void convertsVideoToSmallerMp4WhenFfmpegIsAvailable() throws Exception {
        assumeTrue(ffmpegAvailable(), "FFmpeg is optional for local test runs");
        Path directory = Files.createTempDirectory("exercise-video-test-");
        try {
            Path original = directory.resolve("original.mp4");
            Path generationLog = directory.resolve("generation.log");
            run(List.of(
                    "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                    "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30",
                    "-f", "lavfi", "-i", "sine=frequency=1000:sample_rate=44100",
                    "-t", "3", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
                    "-c:a", "aac", "-b:a", "192k", original.toString()), generationLog);
            byte[] source = Files.readAllBytes(original);

            ExerciseVideoTranscoder.TranscodedVideo result =
                    new ExerciseVideoTranscoder().compress(source, "video/mp4");

            assertThat(result.contentType()).isEqualTo("video/mp4");
            assertThat(result.extension()).isEqualTo("mp4");
            assertThat(result.content().length).isLessThan(source.length);
            assertThat(result.content()).contains((byte) 'f', (byte) 't', (byte) 'y', (byte) 'p');
        } finally {
            try (var files = Files.walk(directory)) {
                for (Path path : files.sorted(Comparator.reverseOrder()).toList()) {
                    Files.deleteIfExists(path);
                }
            }
        }
    }

    private static boolean ffmpegAvailable() {
        try {
            Process process = new ProcessBuilder("ffmpeg", "-version")
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            return process.waitFor(10, TimeUnit.SECONDS) && process.exitValue() == 0;
        } catch (IOException e) {
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private static void run(List<String> command, Path log) throws IOException, InterruptedException {
        Process process = new ProcessBuilder(command)
                .redirectErrorStream(true)
                .redirectOutput(log.toFile())
                .start();
        if (!process.waitFor(Duration.ofSeconds(30).toSeconds(), TimeUnit.SECONDS)) {
            process.destroyForcibly();
            throw new IllegalStateException("FFmpeg test video generation timed out");
        }
        if (process.exitValue() != 0) {
            throw new IllegalStateException("FFmpeg test video generation failed: " + Files.readString(log));
        }
    }
}
