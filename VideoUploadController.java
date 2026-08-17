package com.project.project;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class VideoUploadController {

    /*
     * ========================================================
     * VIDEO STORAGE DIRECTORY
     * ========================================================
     *
     * Videos will be saved here:
     *
     * D:\project demo\project\project\recording
     */
    private static final Path UPLOAD_DIR =
            Paths.get("D:\\project demo\\project\\project\\recording")
                    .toAbsolutePath();


    /*
     * ========================================================
     * TIMESTAMP FORMAT
     * ========================================================
     *
     * Example:
     *
     * 20260816_201814_506
     */
    private static final DateTimeFormatter FILE_NAME_FORMAT =
            DateTimeFormatter
                    .ofPattern("yyyyMMdd_HHmmss_SSS")
                    .withZone(ZoneId.systemDefault());


    /*
     * ========================================================
     * 1. SERVER TIME
     * ========================================================
     *
     * Frontend calls:
     *
     * GET /api/server-time
     *
     * This is used to synchronize the phone's clock
     * with the Spring Boot server.
     */
    @GetMapping("/server-time")
    public ResponseEntity<Map<String, Object>> serverTime() {

        long now = System.currentTimeMillis();

        Map<String, Object> response = new HashMap<>();

        response.put(
                "timestampMillis",
                now
        );

        response.put(
                "formatted",
                FILE_NAME_FORMAT.format(
                        Instant.ofEpochMilli(now)
                )
        );

        return ResponseEntity.ok(response);
    }


    /*
     * ========================================================
     * 2. VIDEO UPLOAD
     * ========================================================
     *
     * Frontend sends:
     *
     * video
     * timestamp
     * durationMillis
     *
     * POST /api/upload
     */
    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> upload(

            @RequestParam("video")
            MultipartFile video,

            @RequestParam("timestamp")
            long timestampMillis,

            @RequestParam("durationMillis")
            long durationMillis

    ) {

        Map<String, Object> response = new HashMap<>();


        try {

            /*
             * ------------------------------------------------
             * CHECK VIDEO
             * ------------------------------------------------
             */

            if (video == null || video.isEmpty()) {

                response.put(
                        "status",
                        "error"
                );

                response.put(
                        "message",
                        "Uploaded video is empty."
                );

                return ResponseEntity
                        .badRequest()
                        .body(response);
            }


            /*
             * ------------------------------------------------
             * CREATE RECORDING DIRECTORY
             * ------------------------------------------------
             */

            Files.createDirectories(UPLOAD_DIR);


            /*
             * ------------------------------------------------
             * FORMAT TIMESTAMP
             * ------------------------------------------------
             */

            String formattedTimestamp =
                    FILE_NAME_FORMAT.format(
                            Instant.ofEpochMilli(
                                    timestampMillis
                            )
                    );


            /*
             * ------------------------------------------------
             * GET FILE EXTENSION
             * ------------------------------------------------
             */

            String extension = ".webm";

            String originalFilename =
                    video.getOriginalFilename();

            if (originalFilename != null
                    && originalFilename.contains(".")) {

                extension =
                        originalFilename.substring(
                                originalFilename.lastIndexOf(".")
                        );
            }


            /*
             * ------------------------------------------------
             * CREATE FILE NAME
             * ------------------------------------------------
             *
             * Example:
             *
             * recording_20260816_201814_506.webm
             */

            String filename =
                    "recording_"
                            + formattedTimestamp
                            + extension;


            /*
             * ------------------------------------------------
             * CREATE COMPLETE FILE PATH
             * ------------------------------------------------
             */

            Path target =
                    UPLOAD_DIR.resolve(filename);


            /*
             * ------------------------------------------------
             * SAVE VIDEO
             * ------------------------------------------------
             *
             * Using Files.copy() instead of
             * MultipartFile.transferTo().
             */

            Files.copy(
                    video.getInputStream(),
                    target
            );


            /*
             * ------------------------------------------------
             * SUCCESS RESPONSE
             * ------------------------------------------------
             */

            response.put(
                    "status",
                    "success"
            );

            response.put(
                    "message",
                    "Video uploaded successfully."
            );

            response.put(
                    "filename",
                    filename
            );

            response.put(
                    "savedTo",
                    target.toAbsolutePath().toString()
            );

            response.put(
                    "sizeBytes",
                    video.getSize()
            );

            response.put(
                    "timestampMillis",
                    timestampMillis
            );

            response.put(
                    "durationMillis",
                    durationMillis
            );

            response.put(
                    "durationSeconds",
                    durationMillis / 1000.0
            );


            return ResponseEntity.ok(response);


        } catch (IOException e) {

            /*
             * ------------------------------------------------
             * FILE SYSTEM ERROR
             * ------------------------------------------------
             */

            e.printStackTrace();

            response.put(
                    "status",
                    "error"
            );

            response.put(
                    "message",
                    "Could not save video: "
                            + e.getMessage()
            );

            response.put(
                    "directory",
                    UPLOAD_DIR.toString()
            );

            return ResponseEntity
                    .internalServerError()
                    .body(response);
        }
    }
}