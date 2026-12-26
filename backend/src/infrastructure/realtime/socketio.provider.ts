import type { Server as HttpServer } from "node:http";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import { Server, type Socket } from "socket.io";
import { _config } from "@/config/config.js";
import { registerChatSocket } from "@/modules/chat/socket/chat.socket.js";
import { verifyAccessToken } from "@/modules/identity/sessions/session.service.js";
import { UserRepository } from "@/modules/identity/users/user.repository.js";
import type { RealtimeEvent, RealtimePort } from "@/infrastructure/realtime/realtime.port.js";
import { presenceStore } from "@/infrastructure/realtime/presence.store.js";
import { sessionContextStore } from "@/infrastructure/realtime/session-context.store.js";
import { logger } from "@/utils/logger.js";

const users = new UserRepository();

function allowedOrigins(): string[] {
    return [
        ..._config.WEB_APP_ORIGINS,
        ..._config.ADMIN_APP_ORIGINS,
        process.env.EXPO_PUBLIC_ORIGIN,
        "http://localhost:5173",
        "http://localhost:5174",
    ].filter(Boolean) as string[];
}

function isAllowedOrigin(origin: string | undefined): boolean {
    // Native clients (Expo) and server-side clients send no Origin header.
    if (!origin) return true;
    if (allowedOrigins().includes(origin)) return true;
    if (/^exp:\/\//i.test(origin)) return true;
    if (
        _config.NODE_ENV !== "production" &&
        /^https:\/\/[a-z0-9-]+\.ngrok-free\.app$/i.test(origin)
    ) {
        return true;
    }
    return false;
}

export class SocketIoRealtimeProvider implements RealtimePort {
    private io: Server | null = null;

    async attach(server: HttpServer): Promise<void> {
        this.io = new Server(server, {
            path: process.env.SOCKET_PATH ?? "/socket.io",
            cors: {
                origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
                credentials: true,
            },
        });

        const redisUrl = process.env.REDIS_URL;
        if (redisUrl) {
            const pub = new Redis(redisUrl);
            const sub = pub.duplicate();
            this.io.adapter(createAdapter(pub, sub));
            logger.info("Socket.IO Redis adapter enabled");
        }

        this.io.use((socket, next) => {
            void (async () => {
                try {
                    const token =
                        (socket.handshake.auth?.token as string | undefined) ??
                        socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");
                    if (!token) {
                        next(new Error("unauthorized"));
                        return;
                    }
                    const payload = verifyAccessToken(token);
                    const user = await users.findById(payload.sub);
                    if (!user) {
                        next(new Error("unauthorized"));
                        return;
                    }
                    if (user.status === "blocked") {
                        next(new Error("forbidden"));
                        return;
                    }
                    socket.data.userId = user.id;
                    socket.data.role = user.role;
                    next();
                } catch (err) {
                    next(err instanceof Error ? err : new Error("unauthorized"));
                }
            })();
        });

        this.io.on("connection", (socket: Socket) => {
            const userId = socket.data.userId as string;
            void socket.join(`user:${userId}`);
            presenceStore.setOnline(userId, true);
            sessionContextStore.onConnect(userId);
            logger.info({ userId }, "socket connected");

            registerChatSocket(socket);

            socket.on("disconnect", () => {
                presenceStore.setOnline(userId, false);
                sessionContextStore.onDisconnect(userId);
                logger.info({ userId }, "socket disconnected");
            });
        });

        logger.info("Socket.IO attached");
    }

    async publish(event: RealtimeEvent): Promise<void> {
        if (!this.io) return;
        this.io.to(`user:${event.userId}`).emit(event.event, event.payload);
    }
}
