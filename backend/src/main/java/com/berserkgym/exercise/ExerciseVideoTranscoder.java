package com.berserkgym.exercise;

import com.berserkgym.common.ApiException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class ExerciseVideoTranscoder {

    private static final Logger log = LoggerFactory.getLogger(ExerciseVideoTranscoder.class);
    private static final Duration PROCESS_TIMEOUT = Duration.ofMinutes(2);

    public TranscodedVideo compress(byte[] source, String contentType) {
        Path workDirectory = null;
        Process process = null;
        try {
            workDirectory = Files.createTempDirectory("berserk-video-");
            Path input = workDirectory.resolve("input." + extensionFor(contentType));
            Path output = workDirectory.resolve("output.mp4");
            Path processLog = workDirectory.resolve("ffmpeg.log");
            Files.write(input, source);

            List<String> command = List.of(
                    "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                    "-i", input.toString(),
                    "-map", "0:v:0", "-map", "0:a?",
                    "-vf", "scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-threads", "2",
                    "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "-f", "mp4",
                    output.toString());
            process = new ProcessBuilder(command)
                    .redirectErrorStream(true)
                    .redirectOutput(processLog.toFile())
                    .start();
            if (!process.waitFor(PROCESS_TIMEOUT.toSeconds(), TimeUnit.SECONDS)) {
                process.descendants().forEach(ProcessHandle::destroyForcibly);
                process.destroyForcibly();
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "VIDEO_COMPRESSION_TIMEOUT",
                        "No se pudo optimizar el video a tiempo. Prueba con un clip más corto.");
            }
            if (process.exitValue() != 0 || !Files.isRegularFile(output)) {
                log.warn("FFmpeg no pudo optimizar el video: {}", readProcessLog(processLog));
                throw new ApiException(HttpStatus.BAD_REQUEST, "VIDEO_COMPRESSION_FAILED",
                        "No se pudo procesar el video. Prueba con otro archivo.");
            }

            long outputSize = Files.size(output);
            if (outputSize == 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VIDEO_COMPRESSION_FAILED",
                        "No se pudo procesar el video. Prueba con otro archivo.");
            }
            if (outputSize >= source.length) {
                return new TranscodedVideo(source, contentType, extensionFor(contentType));
            }
            return new TranscodedVideo(Files.readAllBytes(output), "video/mp4", "mp4");
        } catch (ApiException e) {
            throw e;
        } catch (IOException e) {
            log.error("No se pudo ejecutar FFmpeg para optimizar un video ({}).", e.getClass().getSimpleName());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "VIDEO_COMPRESSION_UNAVAILABLE",
                    "No está disponible la optimización de videos. Inténtalo más tarde.");
        } catch (InterruptedException e) {
            if (process != null) {
                process.descendants().forEach(ProcessHandle::destroyForcibly);
                process.destroyForcibly();
            }
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "VIDEO_COMPRESSION_INTERRUPTED",
                    "Se interrumpió la optimización del video. Inténtalo de nuevo.");
        } finally {
            deleteTemporaryDirectory(workDirectory);
        }
    }

    private static String extensionFor(String contentType) {
        return switch (contentType.toLowerCase(Locale.ROOT)) {
            case "video/webm" -> "webm";
            case "video/quicktime" -> "mov";
            default -> "mp4";
        };
    }

    private static String readProcessLog(Path processLog) {
        try {
            String output = Files.readString(processLog, StandardCharsets.UTF_8).replaceAll("[\\r\\n\\t]", " ").trim();
            return output.substring(0, Math.min(output.length(), 500));
        } catch (IOException e) {
            return "sin detalle de FFmpeg";
        }
    }

    private static void deleteTemporaryDirectory(Path directory) {
        if (directory == null) return;
        try (var files = Files.walk(directory)) {
            for (Path path : files.sorted(java.util.Comparator.reverseOrder()).toList()) {
                Files.deleteIfExists(path);
            }
        } catch (IOException e) {
            log.warn("No se pudo limpiar el directorio temporal de video ({}).", e.getClass().getSimpleName());
        }
    }

    public record TranscodedVideo(byte[] content, String contentType, String extension) {}
}
