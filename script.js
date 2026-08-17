/*
 * ============================================================
 * CRICKET EDGE - VIDEO RECORDER
 * ============================================================
 *
 * FLOW:
 *
 * START BUTTON
 *      ↓
 * Camera permission
 *      ↓
 * 5 second countdown
 *      ↓
 * 10 second recording
 *      ↓
 * Stop recording
 *      ↓
 * Create WebM file
 *      ↓
 * Upload to Spring Boot
 *
 * BACKEND ENDPOINTS USED:
 *
 * GET  /api/server-time
 * POST /api/upload
 *
 * NO ESP32
 * NO TCP
 * NO PORT 5000
 * ============================================================
 */


/*
 * ============================================================
 * CHECK THAT THIS SCRIPT IS ACTUALLY LOADED
 * ============================================================
 */

console.log("======================================");
console.log("CRICKET EDGE VIDEO SCRIPT LOADED");
console.log("======================================");


/*
 * ============================================================
 * HTML ELEMENTS
 * ============================================================
 */

const startBtn = document.getElementById("startBtn");

const preview = document.getElementById("preview");

const countdownEl = document.getElementById("countdown");

const statusEl = document.getElementById("status");


/*
 * ============================================================
 * CHECK HTML ELEMENTS
 * ============================================================
 */

if (!startBtn) {
    console.error("ERROR: startBtn not found.");
}

if (!preview) {
    console.error("ERROR: preview not found.");
}

if (!countdownEl) {
    console.error("ERROR: countdown element not found.");
}

if (!statusEl) {
    console.error("ERROR: status element not found.");
}


/*
 * ============================================================
 * VARIABLES
 * ============================================================
 */

let mediaStream = null;

let mediaRecorder = null;

let recordedChunks = [];

let countdownTimer = null;

let recordingTimer = null;

let recordingStartTime = 0;


/*
 * ============================================================
 * CONSTANTS
 * ============================================================
 */

const COUNTDOWN_SECONDS = 5;

const RECORDING_SECONDS = 10;


/*
 * ============================================================
 * INITIAL UI
 * ============================================================
 */

countdownEl.textContent = "10";

statusEl.textContent = "Tap start to begin.";

startBtn.disabled = false;


/*
 * ============================================================
 * START BUTTON
 * ============================================================
 */

startBtn.addEventListener(
    "click",
    startRecordingProcess
);


/*
 * ============================================================
 * MAIN PROCESS
 * ============================================================
 */

async function startRecordingProcess() {

    console.log("START BUTTON CLICKED");


    /*
     * Prevent duplicate recording.
     */

    if (
        mediaRecorder &&
        mediaRecorder.state === "recording"
    ) {

        console.log(
            "Recording is already running."
        );

        return;
    }


    /*
     * Disable button.
     */

    startBtn.disabled = true;


    try {

        /*
         * ====================================================
         * STEP 1
         * GET CAMERA
         * ====================================================
         */

        statusEl.textContent =
            "Requesting camera access...";


        console.log(
            "Requesting camera..."
        );


        mediaStream =
            await navigator.mediaDevices.getUserMedia({

                video: {
                    facingMode: "environment",

                    width: {
                        ideal: 1280
                    },

                    height: {
                        ideal: 720
                    }
                },

                audio: false
            });


        console.log(
            "Camera access granted."
        );


        /*
         * ====================================================
         * STEP 2
         * SHOW CAMERA
         * ====================================================
         */

        preview.srcObject =
            mediaStream;


        await preview.play();


        statusEl.textContent =
            "Camera ready.";


        /*
         * ====================================================
         * STEP 3
         * 5 SECOND COUNTDOWN
         * ====================================================
         */

        await countdown();


        /*
         * ====================================================
         * STEP 4
         * START VIDEO RECORDING
         * ====================================================
         */

        startVideoRecording();


    } catch (error) {

        console.error(
            "CAMERA / RECORDING ERROR:",
            error
        );


        statusEl.textContent =
            "Recording failed: "
            + error.message;


        startBtn.disabled =
            false;


        stopCamera();
    }
}


/*
 * ============================================================
 * COUNTDOWN
 * ============================================================
 */

function countdown() {

    return new Promise(
        (resolve) => {

            let remaining =
                COUNTDOWN_SECONDS;


            countdownEl.textContent =
                remaining;


            statusEl.textContent =
                "Recording starts in "
                + remaining
                + " seconds";


            countdownTimer =
                setInterval(
                    () => {

                        remaining--;


                        /*
                         * Countdown finished.
                         */

                        if (
                            remaining <= 0
                        ) {

                            clearInterval(
                                countdownTimer
                            );

                            countdownTimer =
                                null;


                            countdownEl.textContent =
                                "REC";


                            statusEl.textContent =
                                "Starting recording...";


                            resolve();

                            return;
                        }


                        countdownEl.textContent =
                            remaining;


                        statusEl.textContent =
                            "Recording starts in "
                            + remaining
                            + " seconds";

                    },
                    1000
                );
        }
    );
}


/*
 * ============================================================
 * START VIDEO RECORDING
 * ============================================================
 */

function startVideoRecording() {

    console.log(
        "Starting MediaRecorder..."
    );


    /*
     * Clear previous chunks.
     */

    recordedChunks = [];


    /*
     * ========================================================
     * SELECT VIDEO FORMAT
     * ========================================================
     */

    let mimeType = "";


    if (
        MediaRecorder.isTypeSupported(
            "video/webm;codecs=vp9"
        )
    ) {

        mimeType =
            "video/webm;codecs=vp9";

    } else if (
        MediaRecorder.isTypeSupported(
            "video/webm;codecs=vp8"
        )
    ) {

        mimeType =
            "video/webm;codecs=vp8";

    } else if (
        MediaRecorder.isTypeSupported(
            "video/webm"
        )
    ) {

        mimeType =
            "video/webm";

    } else {

        statusEl.textContent =
            "Browser does not support WebM recording.";

        startBtn.disabled =
            false;

        stopCamera();

        return;
    }


    console.log(
        "Using MIME type:",
        mimeType
    );


    /*
     * ========================================================
     * CREATE MEDIA RECORDER
     * ========================================================
     */

    try {

        mediaRecorder =
            new MediaRecorder(
                mediaStream,
                {
                    mimeType: mimeType
                }
            );

    } catch (error) {

        console.error(
            "MediaRecorder creation failed:",
            error
        );


        statusEl.textContent =
            "Could not start video recorder.";

        startBtn.disabled =
            false;

        stopCamera();

        return;
    }


    /*
     * ========================================================
     * VIDEO DATA
     * ========================================================
     */

    mediaRecorder.ondataavailable =
        function (event) {

            console.log(
                "Video data received:",
                event.data.size,
                "bytes"
            );


            if (
                event.data &&
                event.data.size > 0
            ) {

                recordedChunks.push(
                    event.data
                );
            }
        };


    /*
     * ========================================================
     * RECORDING STARTED
     * ========================================================
     */

    mediaRecorder.onstart =
        function () {

            console.log(
                "MediaRecorder STARTED"
            );

            statusEl.textContent =
                "RECORDING";

            countdownEl.textContent =
                RECORDING_SECONDS;
        };


    /*
     * ========================================================
     * RECORDING STOPPED
     * ========================================================
     */

    mediaRecorder.onstop =
        async function () {

            console.log(
                "MediaRecorder STOPPED"
            );


            statusEl.textContent =
                "Processing video...";


            /*
             * Create video Blob.
             */

            const videoBlob =
                new Blob(
                    recordedChunks,
                    {
                        type: mimeType
                    }
                );


            console.log(
                "Final video size:",
                videoBlob.size,
                "bytes"
            );


            /*
             * Check video size.
             */

            if (
                videoBlob.size === 0
            ) {

                statusEl.textContent =
                    "Recording produced an empty video.";

                startBtn.disabled =
                    false;

                stopCamera();

                return;
            }


            /*
             * Upload video.
             */

            await uploadVideo(
                videoBlob
            );
        };


    /*
     * ========================================================
     * ERROR HANDLER
     * ========================================================
     */

    mediaRecorder.onerror =
        function (event) {

            console.error(
                "MediaRecorder error:",
                event
            );


            statusEl.textContent =
                "Video recorder error.";

            startBtn.disabled =
                false;

            stopCamera();
        };


    /*
     * ========================================================
     * RECORDING START
     * ========================================================
     */

    recordingStartTime =
        Date.now();


    mediaRecorder.start(
        100
    );


    /*
     * ========================================================
     * 10 SECOND RECORDING TIMER
     * ========================================================
     */

    let remaining =
        RECORDING_SECONDS;


    countdownEl.textContent =
        remaining;


    recordingTimer =
        setInterval(
            () => {

                remaining--;


                countdownEl.textContent =
                    remaining;


                /*
                 * Recording finished.
                 */

                if (
                    remaining <= 0
                ) {

                    clearInterval(
                        recordingTimer
                    );

                    recordingTimer =
                        null;


                    stopVideoRecording();
                }

            },
            1000
        );
}


/*
 * ============================================================
 * STOP VIDEO RECORDING
 * ============================================================
 */

function stopVideoRecording() {

    console.log(
        "Stopping video recording..."
    );


    if (
        !mediaRecorder
    ) {

        return;
    }


    if (
        mediaRecorder.state ===
        "recording"
    ) {

        statusEl.textContent =
            "Stopping recording...";


        mediaRecorder.stop();

    } else {

        console.log(
            "Recorder is not currently recording."
        );
    }
}


/*
 * ============================================================
 * UPLOAD VIDEO TO SPRING BOOT
 * ============================================================
 */

async function uploadVideo(
    videoBlob
) {

    console.log(
        "Uploading video to Spring Boot..."
    );


    try {

        /*
         * ====================================================
         * GET SERVER TIMESTAMP
         * ====================================================
         */

        let timestampMillis =
            Date.now();


        try {

            const timeResponse =
                await fetch(
                    "/api/server-time",
                    {
                        method: "GET"
                    }
                );


            console.log(
                "Server time response:",
                timeResponse.status
            );


            if (
                timeResponse.ok
            ) {

                const timeData =
                    await timeResponse.json();


                console.log(
                    "Server time:",
                    timeData
                );


                timestampMillis =
                    timeData.timestampMillis;
            }

        } catch (error) {

            console.warn(
                "Server time unavailable."
            );

            console.warn(
                "Using browser timestamp."
            );
        }


        /*
         * ====================================================
         * DURATION
         * ====================================================
         *
         * We intentionally use 10 seconds because
         * this is our requested recording duration.
         */

        const durationMillis =
            10000;


        /*
         * ====================================================
         * CREATE FORM DATA
         * ====================================================
         */

        const formData =
            new FormData();


        formData.append(
            "video",
            videoBlob,
            "recording.webm"
        );


        formData.append(
            "timestamp",
            timestampMillis.toString()
        );


        formData.append(
            "durationMillis",
            durationMillis.toString()
        );


        /*
         * ====================================================
         * UPDATE STATUS
         * ====================================================
         */

        statusEl.textContent =
            "Uploading video...";


        /*
         * ====================================================
         * SEND TO SPRING BOOT
         * ====================================================
         */

        console.log(
            "POST /api/upload"
        );


        const response =
            await fetch(
                "/api/upload",
                {
                    method: "POST",
                    body: formData
                }
            );


        console.log(
            "Upload HTTP status:",
            response.status
        );


        /*
         * ====================================================
         * READ SERVER RESPONSE
         * ====================================================
         */

        const result =
            await response.json();


        console.log(
            "Server response:",
            result
        );


        /*
         * ====================================================
         * CHECK RESPONSE
         * ====================================================
         */

        if (
            !response.ok
        ) {

            throw new Error(
                result.message ||
                "Server rejected video upload."
            );
        }


        /*
         * ====================================================
         * SUCCESS
         * ====================================================
         */

        statusEl.textContent =
            "Video uploaded successfully.";


        countdownEl.textContent =
            "10";


        console.log(
            "======================================"
        );

        console.log(
            "VIDEO UPLOAD SUCCESSFUL"
        );

        console.log(
            "Filename:",
            result.filename
        );

        console.log(
            "Saved to:",
            result.savedTo
        );

        console.log(
            "Size:",
            result.sizeBytes,
            "bytes"
        );

        console.log(
            "======================================"
        );


        /*
         * Allow another recording.
         */

        startBtn.disabled =
            false;


    } catch (error) {

        console.error(
            "VIDEO UPLOAD ERROR:",
            error
        );


        statusEl.textContent =
            "Upload failed: "
            + error.message;


        startBtn.disabled =
            false;
    }


    /*
     * ========================================================
     * STOP CAMERA
     * ========================================================
     */

    stopCamera();
}


/*
 * ============================================================
 * STOP CAMERA
 * ============================================================
 */

function stopCamera() {

    console.log(
        "Stopping camera..."
    );


    if (
        !mediaStream
    ) {

        return;
    }


    mediaStream
        .getTracks()
        .forEach(
            function (track) {

                track.stop();
            }
        );


    mediaStream =
        null;


    preview.srcObject =
        null;


    console.log(
        "Camera stopped."
    );
}


/*
 * ============================================================
 * PAGE CLOSE / RELOAD
 * ============================================================
 */

window.addEventListener(
    "beforeunload",
    function () {

        /*
         * Stop countdown.
         */

        if (
            countdownTimer
        ) {

            clearInterval(
                countdownTimer
            );
        }


        /*
         * Stop recording timer.
         */

        if (
            recordingTimer
        ) {

            clearInterval(
                recordingTimer
            );
        }


        /*
         * Stop recorder.
         */

        if (
            mediaRecorder &&
            mediaRecorder.state ===
            "recording"
        ) {

            mediaRecorder.stop();
        }


        /*
         * Stop camera.
         */

        stopCamera();
    }
);