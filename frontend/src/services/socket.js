import { io } from 'socket.io-client';

// Connect to the backend server (automatically uses the same host/port if served together, or specify exact URL)
const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const socket = io(SOCKET_URL, {
    autoConnect: false // We will connect manually when the user logs in / Layout mounts
});
