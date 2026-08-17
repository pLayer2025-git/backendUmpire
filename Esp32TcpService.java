package com.project.project;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.ServerSocket;
import java.net.Socket;

@Service
public class Esp32TcpService {

    /*
     * ========================================================
     * TCP PORT
     * ========================================================
     *
     * The LAPTOP listens on port 5000.
     *
     * ESP32 connects to:
     *
     * LAPTOP_IP : 5000
     */

    private static final int TCP_PORT = 5000;


    /*
     * ========================================================
     * SERVER SOCKET
     * ========================================================
     */

    private volatile ServerSocket serverSocket;


    /*
     * ========================================================
     * ESP32 SOCKET
     * ========================================================
     */

    private volatile Socket esp32Socket;


    /*
     * ========================================================
     * RECORDING SESSION STATE
     * ========================================================
     */

    private volatile boolean serverRunning = false;

    private volatile boolean esp32Connected = false;


    /*
     * ========================================================
     * START TCP SERVER
     * ========================================================
     *
     * This is called ONLY when the browser requests:
     *
     * POST /api/record/start
     *
     * It does NOT run when Spring Boot starts.
     */

    public synchronized void startTcpServer()
            throws IOException {

        /*
         * Prevent starting twice.
         */

        if (serverRunning) {

            throw new IOException(
                    "TCP recording server is already running."
            );
        }


        /*
         * Create TCP server.
         *
         * Laptop:
         *
         * :5000
         */

        serverSocket =
                new ServerSocket(TCP_PORT);


        serverRunning = true;

        esp32Connected = false;


        System.out.println(
                "========================================"
        );

        System.out.println(
                "ESP32 TCP SERVER STARTED"
        );

        System.out.println(
                "Listening on TCP port: "
                        + TCP_PORT
        );

        System.out.println(
                "Waiting for ESP32..."
        );

        System.out.println(
                "========================================"
        );


        /*
         * Start a separate thread.
         *
         * We MUST NOT call accept() directly from
         * the HTTP request thread because accept()
         * waits until ESP32 connects.
         */

        Thread listenerThread =
                new Thread(
                        this::waitForEsp32,
                        "ESP32-TCP-Listener"
                );


        listenerThread.setDaemon(true);

        listenerThread.start();
    }


    /*
     * ========================================================
     * WAIT FOR ESP32
     * ========================================================
     */

    private void waitForEsp32() {

        try {

            /*
             * accept() blocks until ESP32 connects.
             */

            Socket socket =
                    serverSocket.accept();


            /*
             * Check if the recording session was
             * cancelled while we were waiting.
             */

            if (!serverRunning) {

                socket.close();

                return;
            }


            /*
             * Store ESP32 socket.
             */

            esp32Socket = socket;

            esp32Connected = true;


            System.out.println(
                    "========================================"
            );

            System.out.println(
                    "ESP32 CONNECTED!"
            );

            System.out.println(
                    "ESP32 IP: "
                            + socket.getInetAddress()
            );

            System.out.println(
                    "ESP32 PORT: "
                            + socket.getPort()
            );

            System.out.println(
                    "========================================"
            );


        } catch (IOException e) {

            /*
             * If the server was intentionally closed,
             * don't print an error.
             */

            if (serverRunning) {

                System.out.println(
                        "TCP server error: "
                                + e.getMessage()
                );
            }
        }
    }


    /*
     * ========================================================
     * CHECK SERVER STATUS
     * ========================================================
     */

    public boolean isServerRunning() {

        return serverRunning;
    }


    /*
     * ========================================================
     * CHECK ESP32 CONNECTION
     * ========================================================
     */

    public boolean isEsp32Connected() {

        return
                esp32Connected &&
                        esp32Socket != null &&
                        !esp32Socket.isClosed();
    }


    /*
     * ========================================================
     * STOP TCP SERVER
     * ========================================================
     *
     * This closes:
     *
     * 1. ESP32 socket
     * 2. ServerSocket
     *
     * Therefore TCP port 5000 becomes free.
     */

    public synchronized void stopTcpServer() {

        System.out.println(
                "========================================"
        );

        System.out.println(
                "STOPPING ESP32 TCP SERVER"
        );


        /*
         * First close ESP32 connection.
         */

        if (esp32Socket != null) {

            try {

                esp32Socket.close();

                System.out.println(
                        "ESP32 TCP connection closed."
                );

            } catch (IOException e) {

                System.out.println(
                        "Error closing ESP32 connection: "
                                + e.getMessage()
                );
            }
        }


        /*
         * Then close ServerSocket.
         *
         * This releases port 5000.
         */

        if (serverSocket != null) {

            try {

                serverSocket.close();

                System.out.println(
                        "TCP port "
                                + TCP_PORT
                                + " closed."
                );

            } catch (IOException e) {

                System.out.println(
                        "Error closing TCP server: "
                                + e.getMessage()
                );
            }
        }


        /*
         * Reset state.
         */

        esp32Socket = null;

        serverSocket = null;

        esp32Connected = false;

        serverRunning = false;


        System.out.println(
                "ESP32 TCP SERVER STOPPED"
        );

        System.out.println(
                "========================================"
        );
    }
}